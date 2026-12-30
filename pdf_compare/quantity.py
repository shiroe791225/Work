"""數量表擷取與比對。

流程：找出含「項目 + 數量」表頭的表格 → 轉成 QuantityItem → 跨版本配對 → 列出差異。
擷取失敗或有疑慮的列一律留下警告，不會默默略過。
"""

from __future__ import annotations

import re
import unicodedata
from collections import Counter, defaultdict
from dataclasses import dataclass, field
from difflib import SequenceMatcher

import pdfplumber

from .reader import Box, Char, PageInfo, PdfDocument, Segment, loose_key, normalize

# 表頭欄位辨識；比對前已去空白、轉半形大寫
_HEADERS: list[tuple[str, re.Pattern]] = [
    ("item_no", re.compile(r"^(項次|項目編號|編號|序號|NO\.?|ITEM(NO\.?)?|項目代碼)$")),
    ("name", re.compile(r"^(工程項目|工作項目|工程名稱|項目及說明|項目名稱|項目說明|項目|工項(名稱)?|名稱|品名|"
                        r"材料名稱|構件(名稱|編號)?|說明|名稱及規格|品名及?規格|DESCRIPTION|ITEMS?)$")),
    ("spec", re.compile(r"^(規格|尺寸|型號|號數|鋼筋號數|SIZE|SPEC\.?)$")),
    ("unit", re.compile(r"^(單位|UNIT)$")),
    ("quantity", re.compile(r"^((設計|契約|工程|預算|估算|變更[前後]?|原|合計|總)?數量(\(.*\))?|支數|QTY\.?|QUANTITY)$")),
    ("unit_price", re.compile(r"^(單價(\(.*\))?|UNITPRICE)$")),
    ("amount", re.compile(r"^(複價|複價\(.*\)|總價(\(.*\))?|金額(\(.*\))?|AMOUNT)$")),
    ("measure", re.compile(r"^((單位|單|總|合計)?(重量?|長度?|面積|體積)(\(.*\))?|TOTAL(LENGTH|WEIGHT))$")),
]
_HINT = re.compile(r"數量|支數|QTY|QUANTITY|重量|體積")

_UNITS = {
    "立方公尺": "M3", "立方米": "M3", "CUM": "M3", "平方公尺": "M2", "平方米": "M2", "SQM": "M2",
    "公尺": "M", "米": "M", "公斤": "KG", "KGS": "KG", "公噸": "T", "噸": "T", "TON": "T", "MT": "T",
    "PCS": "支", "SET": "組", "LS": "式", "L.S.": "式", "公分": "CM", "公厘": "MM",
}
_NUMBER = re.compile(r"^[NT$]*\$?\(?(-?[\d,]*\.?\d+)\)?%?$")
_TOTAL = re.compile(r"^(小計|合計|總計|總價|共計|SUBTOTAL|TOTAL)|(小計|合計|總計)(\(.*\))?$")


@dataclass
class QuantityItem:
    page: int  # 1 起算
    item_no: str
    name: str
    unit: str
    values: dict[str, float]  # 欄名 → 數值
    raw: dict[str, str]
    section: str = ""
    primary: str = ""  # 主要數量欄名
    ocr: bool = False
    doubts: list[str] = field(default_factory=list)  # OCR 存疑之處

    @property
    def name_key(self) -> str:
        return loose_key(self.name)

    @property
    def unit_key(self) -> str:
        return normalize_unit(self.unit)

    @property
    def quantity(self) -> float | None:
        return self.values.get(self.primary)

    @property
    def is_total(self) -> bool:
        return bool(_TOTAL.search(self.name_key))


@dataclass
class QuantityTable:
    items: list[QuantityItem] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)


@dataclass
class QuantityDiff:
    status: str  # 數量變更 / 名稱/規格變更 / 單位變更 / 其他欄位變更 / 新增 / 刪除 / 相同
    old: QuantityItem | None
    new: QuantityItem | None
    notes: list[str] = field(default_factory=list)

    @property
    def delta(self) -> float | None:
        """主要數量差；單位不同時不計算。"""
        if not (self.old and self.new) or self.old.unit_key != self.new.unit_key:
            return None
        if self.old.quantity is None or self.new.quantity is None:
            return None
        return round(self.new.quantity - self.old.quantity, 6)

    @property
    def percent(self) -> float | None:
        delta = self.delta
        return None if delta is None or not self.old.quantity else delta / self.old.quantity


@dataclass
class SummaryRow:
    name: str
    unit: str
    old: float | None
    new: float | None
    old_count: int
    new_count: int

    @property
    def delta(self) -> float:
        return round((self.new or 0) - (self.old or 0), 6)


def normalize_unit(unit: str) -> str:
    key = normalize(unit).rstrip(".")
    return _UNITS.get(key, key)


def parse_number(text: str) -> float | None:
    key = normalize(text)
    match = _NUMBER.match(key)
    if not match:
        return None
    # 逗號只接受千分位，避免把「1,2」這類標註誤讀成 12
    digits = match.group(1)
    if "," in digits and not re.fullmatch(r"-?\d{1,3}(,\d{3})+(\.\d+)?", digits):
        return None
    value = float(digits.replace(",", ""))
    return -value if key.lstrip("NT$").startswith("(") and key.endswith(")") else value


# ---- 擷取 ----


class _Cell(str):
    """儲存格文字；uncertain 表示含 OCR 存疑的字。"""

    uncertain = False

    @classmethod
    def of(cls, text: str, uncertain: bool) -> "_Cell":
        cell = cls(text)
        cell.uncertain = uncertain
        return cell


@dataclass
class _Columns:
    roles: list[str]
    labels: list[str]
    primary: str
    edges: list[tuple[float, float]] = field(default_factory=list)  # 無框線表格的欄位範圍


def extract_quantities(doc: PdfDocument) -> QuantityTable:
    result = QuantityTable()
    columns: _Columns | None = None
    section = ""
    last_page = -1
    with pdfplumber.open(doc.path, password=doc.password) as pdf:
        for info in doc.pages:
            text = "".join(s.key for s in info.segments)
            hinted = bool(_HINT.search(text))
            # 續頁可能沒有重複表頭：上一頁有數量表時也要檢查本頁
            if not info.has_text or not (hinted or last_page == info.index - 1):
                continue
            page = pdf.pages[info.index]
            before = len(result.items)
            header_found = False
            for rows in _ruled_tables(page, info):
                start, found = _find_header(rows)
                if found:
                    header_found = True
                    columns = found
                    if last_page != info.index - 1:
                        section = ""
                    rows = rows[start:]
                elif not (columns and not columns.edges and last_page == info.index - 1
                          and rows and len(rows[0]) == len(columns.roles)):
                    continue
                section = _read_rows(rows, columns, info.number, section, result)
            if not header_found and len(result.items) == before:
                continued = last_page == info.index - 1
                found_text, section = _read_borderless(info, columns, continued, section if continued else "", result)
                if found_text:
                    columns, header_found = found_text, True
            if info.used_ocr:
                _review_ocr(result, before, info.number, columns)
            if len(result.items) > before:
                last_page = info.index
            elif header_found:
                result.warnings.append(f"第 {info.number} 頁找到數量表表頭，但未讀到任何數量列，請人工核對。")
            elif hinted and re.search(r"單位|單價|UNIT|數量(計算|統計)?表|鋼筋表|材料表|價目表", text):
                result.warnings.append(f"第 {info.number} 頁疑似有數量表，但無法辨識表格結構，請人工核對。")
            page.close()
    return result


def _ruled_tables(page, info: PageInfo) -> list[list[list[str]]]:
    """有框線表格。pdfplumber 只用來找格線；文字一律取自 pdfium,
    因為部分中文字型(未內嵌 ToUnicode)用 pdfminer 會解成錯字。"""
    ox, oy = page.cropbox[0], page.cropbox[1]
    chars = info.layout.chars if info.layout else info.chars
    if info.layout:
        found = _tables_from_lines(page, info.layout.lines, ox, oy)
    else:
        found = page.find_tables()
    tables = []
    for table in found:
        x0, y0, x1, y1 = table.bbox
        inside = [
            char for char in chars
            if x0 - ox <= (char.box[0] + char.box[2]) / 2 <= x1 - ox
            and y0 - oy <= (char.box[1] + char.box[3]) / 2 <= y1 - oy
        ]
        tables.append([
            [_cell_text(inside, (c[0] - ox, c[1] - oy, c[2] - ox, c[3] - oy)) if c else "" for c in row.cells]
            for row in table.rows
        ])
    return tables


def _tables_from_lines(page, lines: list[Box], ox: float, oy: float) -> list:
    """OCR 頁面：以影像偵測到的格線重建表格。"""
    vertical, horizontal = [], []
    for x0, y0, x1, y1 in lines:
        edge = {"x0": x0 + ox, "x1": x1 + ox, "top": y0 + oy, "bottom": y1 + oy, "width": x1 - x0,
                "height": y1 - y0, "object_type": "line"}
        (vertical if x0 == x1 else horizontal).append({**edge, "orientation": "v" if x0 == x1 else "h"})
    if len(vertical) < 2 or len(horizontal) < 2:
        return []
    return page.find_tables({
        "vertical_strategy": "explicit", "horizontal_strategy": "explicit",
        "explicit_vertical_lines": vertical, "explicit_horizontal_lines": horizontal,
        "snap_tolerance": 3, "join_tolerance": 5, "intersection_tolerance": 5,
    })


def _review_ocr(result: QuantityTable, start: int, page: int, columns: _Columns | None) -> None:
    """標記 OCR 讀出的項目，並以「數量×單價=複價」反查讀錯的數字。"""
    items = result.items[start:]
    if not items:
        return
    label = {role: name for role, name in zip(columns.roles, columns.labels)} if columns else {}
    for item in items:
        item.ocr = True
        price, amount = (item.values.get(label.get(role, "")) for role in ("unit_price", "amount"))
        if None not in (item.quantity, price, amount):
            if abs(item.quantity * price - amount) > max(1.0, 0.005 * abs(amount)):
                item.doubts.append("數量×單價≠複價")
    doubtful = [i for i in items if i.doubts]
    text = f"第 {page} 頁數量表由 OCR 讀取，共 {len(items)} 項"
    if doubtful:
        text += f",其中 {len(doubtful)} 項存疑:" + "、".join(f"{i.name}({'/'.join(i.doubts)})" for i in doubtful)
    result.warnings.append(text + "。數量請對照原圖抽核。")


def _cell_text(chars: list[Char], cell: Box) -> str:
    text = ""
    uncertain = False
    previous: Box | None = None
    for char, box, doubt in chars:
        cx, cy = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2
        if not (cell[0] <= cx < cell[2] and cell[1] <= cy < cell[3]):
            continue
        if previous and box[0] < previous[0] and box[1] > previous[1]:
            text += "\n"
        text += char
        uncertain |= doubt
        previous = box
    return _Cell.of(text.strip(), uncertain)


def _classify(cell: str) -> str:
    key = normalize(cell)
    for role, pattern in _HEADERS:
        if pattern.match(key):
            return role
    return ""


def _find_header(rows: list[list[str]]) -> tuple[int, _Columns | None]:
    """回傳(資料起始列, 欄位定義)。支援最多兩列合併的表頭。"""
    for i, row in enumerate(rows[:15]):
        columns = _build_columns(row)
        if columns:
            # 第二列若仍是表頭(無數字且可辨識出欄名)則一併略過
            following = rows[i + 1] if i + 1 < len(rows) else []
            if following and not any(parse_number(c) is not None for c in following):
                merged = _build_columns([f"{a}{b}" if _classify(a + b) else (a or b) for a, b in zip(row, following)])
                if merged and sum(map(bool, merged.roles)) > sum(map(bool, columns.roles)):
                    return i + 2, merged
            return i + 1, columns
    return 0, None


def _build_columns(cells: list[str]) -> _Columns | None:
    roles = [_classify(c) for c in cells]
    has_key = "name" in roles or "spec" in roles or "item_no" in roles
    numeric = [i for i, r in enumerate(roles) if r in ("quantity", "measure")]
    if not has_key or not numeric or sum(map(bool, roles)) < 3:
        return None
    labels, seen = [], Counter()
    for cell in cells:
        label = re.sub(r"\s+", "", unicodedata.normalize("NFKC", cell))
        seen[label] += 1
        labels.append(label if seen[label] == 1 else f"{label}#{seen[label]}")
    quantity = [i for i, r in enumerate(roles) if r == "quantity"]
    # 多個數量欄(如 原數量/變更數量)時以最後一欄為主；各欄仍分別比對
    return _Columns(roles, labels, labels[(quantity or numeric)[-1]])


def _read_rows(rows: list[list[str]], columns: _Columns, page: int, section: str, result: QuantityTable) -> str:
    for row in rows:
        cells = list(row) + [""] * (len(columns.roles) - len(row))
        if not any(cells) or _build_columns(cells):
            continue
        by_role: dict[str, list[str]] = defaultdict(list)
        for role, cell in zip(columns.roles, cells):
            if role and cell:
                by_role[role].append(re.sub(r"\s*\n\s*", "", cell))
        item_no = " ".join(by_role["item_no"])
        name = " ".join(by_role["name"] + by_role["spec"])
        unit = " ".join(by_role["unit"])

        values, raw, unread = {}, {}, []
        for role, label, cell in zip(columns.roles, columns.labels, cells):
            if role not in ("quantity", "unit_price", "amount", "measure") or not cell:
                continue
            raw[label] = cell
            number = parse_number(cell)
            if number is not None:
                values[label] = number
            elif normalize(cell).strip("-/.*") != "":
                unread.append(f"{label}「{cell}」")

        if not name:
            if not values:
                continue
            # 鋼筋表等以編號識別構件
            name = item_no or ""
            if not name:
                result.warnings.append(f"第 {page} 頁有數值列缺少項目名稱：{'、'.join(raw.values())}，未納入比對。")
                continue
        if unread:
            result.warnings.append(f"第 {page} 頁「{name}」的{'、'.join(unread)}無法解析為數字，請人工核對。")
        if not values:
            if not raw and not unit:
                section = f"{item_no} {name}".strip()
            elif not unread:
                result.warnings.append(f"第 {page} 頁「{name}」沒有數量，未納入比對。")
            continue
        doubts = [label for label, cell in zip(columns.labels, cells) if label and getattr(cell, "uncertain", False)]
        result.items.append(QuantityItem(page, item_no, name, unit, values, raw, section, columns.primary,
                                         doubts=doubts))
    return section


def _read_borderless(info: PageInfo, previous: _Columns | None, continued: bool, section: str,
                     result: QuantityTable) -> tuple[_Columns | None, str]:
    """無框線表格：以表頭文字的水平位置推定欄位範圍。"""
    number = info.number
    lines = _group_lines(info.layout.segments if info.layout else info.segments)
    columns: _Columns | None = previous if continued and previous and previous.edges else None
    start = 0
    for i, line in enumerate(lines):
        cells = _merge_header_words(line)
        found = _build_columns([c[0] for c in cells])
        if found:
            found.edges = [(c[1], c[2]) for c in cells]
            columns, start = found, i + 1
            break
    if not columns:
        return None, section

    rows: list[list[str]] = []
    for line in lines[start:]:
        cells = [""] * len(columns.roles)
        for word in line:
            index = _column_of(word, columns)
            doubt = word.uncertain or getattr(cells[index], "uncertain", False)
            cells[index] = _Cell.of(f"{cells[index]} {word.text}".strip(), doubt)
        filled = {columns.roles[i] for i, c in enumerate(cells) if c}
        name_index = columns.roles.index("name") if "name" in columns.roles else -1
        # 只有名稱、沒有項次的列視為上一列名稱換行
        if rows and filled == {"name"} and name_index >= 0 and not _TOTAL.search(normalize(cells[name_index])):
            above, below = rows[-1][name_index], cells[name_index]
            rows[-1][name_index] = _Cell.of(above + below, any(getattr(c, "uncertain", False) for c in (above, below)))
            continue
        rows.append(cells)
    before = len(result.items)
    section = _read_rows(rows, columns, number, section, result)
    if len(result.items) > before:
        result.warnings.append(f"第 {number} 頁為無框線表格，欄位以文字位置推定，請抽核數量是否讀取正確。")
    return columns, section


def _group_lines(words: list[Segment]) -> list[list[Segment]]:
    lines: list[list[Segment]] = []
    for word in sorted(words, key=lambda w: (w.center[1], w.bbox[0])):
        middle = word.center[1]
        if lines:
            last = lines[-1][0]
            if abs(middle - last.center[1]) < 0.5 * max(last.size, word.size):
                lines[-1].append(word)
                continue
        lines.append([word])
    return [sorted(line, key=lambda w: w.bbox[0]) for line in lines]


def _merge_header_words(line: list[Segment]) -> list[tuple[str, float, float]]:
    """「數 量」「單 位」這類拆開的表頭合併後再辨識。"""
    cells: list[tuple[str, float, float]] = []
    i = 0
    while i < len(line):
        for size in (4, 3, 2, 1):
            group = line[i:i + size]
            text = "".join(w.text for w in group)
            if len(group) == size and (size == 1 or (_classify(text) and not _classify(group[0].text))):
                cells.append((text, group[0].bbox[0], group[-1].bbox[2]))
                i += size
                break
    return cells


def _column_of(word: Segment, columns: _Columns) -> int:
    x0, x1 = word.bbox[0], word.bbox[2]
    overlaps = [min(x1, e1) - max(x0, e0) for e0, e1 in columns.edges]
    best = max(range(len(overlaps)), key=overlaps.__getitem__)
    if overlaps[best] > 0:
        return best
    # 不在任何表頭正下方：文字靠左、數字靠右，取文字型/數字型欄位中最近者
    numeric = parse_number(word.text) is not None
    candidates = [
        i for i, role in enumerate(columns.roles)
        if (role in ("quantity", "unit_price", "amount", "measure")) == numeric
    ] or range(len(columns.edges))
    return min(candidates, key=lambda i: abs(columns.edges[i][1 if numeric else 0] - (x1 if numeric else x0)))


# ---- 比對 ----


def _digits(text: str) -> list[str]:
    return re.findall(r"\d+(?:\.\d+)?", text)


def compare_quantities(old: list[QuantityItem], new: list[QuantityItem],
                       page_map: dict[int, int] | None = None, tolerance: float = 0.0) -> list[QuantityDiff]:
    """page_map:基準版頁碼 → 比對版頁碼(圖面配對結果)，用來區分各圖幅內的同名項目。
    tolerance:相對容許差(0.01 = 1%)，範圍內視為相同。"""
    page_map = page_map or {}
    left, right = set(range(len(old))), set(range(len(new)))
    pairs: dict[int, int] = {}

    def context(a: QuantityItem, b: QuantityItem) -> float:
        """同名項目之間的優先順序：同圖幅 > 同章節 > 同項次 > 同單位。"""
        return (4 * (page_map.get(a.page) == b.page) + 3 * (normalize(a.section) == normalize(b.section))
                + 2 * (bool(a.item_no) and normalize(a.item_no) == normalize(b.item_no))
                + 1 * (a.unit_key == b.unit_key))

    def assign(candidates: list[tuple[float, int, int]]) -> None:
        for _, i, j in sorted(candidates, key=lambda c: (-c[0], abs(c[1] - c[2]), c[1], c[2])):
            if i in left and j in right:
                left.discard(i)
                right.discard(j)
                pairs[i] = j

    # 1) 名稱完全相同
    by_name: dict[str, list[int]] = defaultdict(list)
    for j, item in enumerate(new):
        by_name[item.name_key].append(j)
    assign([(context(item, new[j]), i, j) for i, item in enumerate(old) for j in by_name.get(item.name_key, [])])

    # 2) 名稱相近，且項次或單位相同 → 可能是規格/名稱變更，需人工確認
    fuzzy = []
    for i in sorted(left):
        for j in sorted(right):
            a, b = old[i], new[j]
            if a.is_total != b.is_total:
                continue
            same_no = bool(a.item_no) and normalize(a.item_no) == normalize(b.item_no)
            if not same_no and a.unit_key != b.unit_key:
                continue
            ratio = SequenceMatcher(None, a.name_key, b.name_key).ratio()
            if ratio >= (0.6 if same_no and normalize(a.section) == normalize(b.section) else 0.8):
                fuzzy.append((ratio * 10 + context(a, b) / 10, i, j))
    assign(fuzzy)

    def alone(status: str, a: QuantityItem | None, b: QuantityItem | None) -> QuantityDiff:
        doubts = (a or b).doubts
        return QuantityDiff(status, a, b, [f"OCR 存疑：{'、'.join(doubts)}"] if doubts else [])

    diffs = [_diff(old[i], new[pairs[i]], tolerance) if i in pairs else alone("刪除", old[i], None)
             for i in range(len(old))]
    diffs += [alone("新增", None, new[j]) for j in sorted(right)]
    return diffs


def _diff(a: QuantityItem, b: QuantityItem, tolerance: float) -> QuantityDiff:
    notes = [f"{side} OCR 存疑：{'、'.join(item.doubts)}" for side, item in (("基準版", a), ("比對版", b)) if item.doubts]
    renamed = a.name_key != b.name_key
    if renamed:
        reason = "規格數字不同" if _digits(a.name_key) != _digits(b.name_key) else "文字不同"
        notes.append(f"名稱{reason}，系統依相似度配對，請確認是否為同一工項")
    unit_changed = a.unit_key != b.unit_key
    if unit_changed:
        notes.append(f"單位 {a.unit or '(空白)'} → {b.unit or '(空白)'}，數量不可直接相減")

    changed = False
    for label in dict.fromkeys([*a.raw, *b.raw]):
        va, vb = a.values.get(label), b.values.get(label)
        if va is None and vb is None:
            if normalize(a.raw.get(label, "")) != normalize(b.raw.get(label, "")):
                changed = True
                notes.append(f"{label} {a.raw.get(label, '(無)')} → {b.raw.get(label, '(無)')}")
            continue
        if va is None or vb is None:
            # 兩份表格欄位不同(如一份沒有單價欄)不算差異；主要數量缺漏才算
            if label in (a.primary, b.primary) and a.primary == b.primary:
                changed = True
                notes.append(f"{label} {a.raw.get(label, '(無)')} → {b.raw.get(label, '(無)')}")
            continue
        if abs(va - vb) > max(1e-9, tolerance * abs(va)):
            changed = True
            if label != a.primary or label != b.primary:
                notes.append(f"{label} {format_number(va)} → {format_number(vb)}")
    if a.primary != b.primary:
        notes.append(f"數量欄名稱不同：{a.primary} / {b.primary}")
        if a.quantity is not None and b.quantity is not None:
            changed |= abs(a.quantity - b.quantity) > max(1e-9, tolerance * abs(a.quantity))

    primary_changed = (a.quantity is None) != (b.quantity is None) or (
        a.quantity is not None and b.quantity is not None
        and abs(a.quantity - b.quantity) > max(1e-9, tolerance * abs(a.quantity)))
    if unit_changed:
        status = "單位變更"
    elif renamed:
        status = "名稱/規格變更"
    elif primary_changed:
        status = "數量變更"
    elif changed:
        status = "其他欄位變更"
    else:
        status = "相同"
    return QuantityDiff(status, a, b, notes)


def summarize(old: list[QuantityItem], new: list[QuantityItem]) -> list[SummaryRow]:
    """同名同單位工項加總(不含小計/合計列)，適合兩份文件表格拆分方式不同時使用。"""
    totals: dict[tuple[str, str], list] = {}
    for side, items in enumerate((old, new)):
        for item in items:
            if item.is_total or item.quantity is None:
                continue
            row = totals.setdefault((item.name_key, item.unit_key), [item.name, item.unit, [None, None], [0, 0]])
            row[2][side] = (row[2][side] or 0) + item.quantity
            row[3][side] += 1
    return [SummaryRow(n, u, *(None if v is None else round(v, 6) for v in q), *c) for n, u, q, c in totals.values()]


def format_number(value: float | None) -> str:
    if value is None:
        return ""
    return f"{value:,.6f}".rstrip("0").rstrip(".")
