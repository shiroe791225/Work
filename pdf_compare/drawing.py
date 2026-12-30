"""單一圖幅的比對：影像差異(自動對位)與文字/尺寸標註差異。"""

from __future__ import annotations

import math
import re
from dataclasses import dataclass, field, replace

import cv2
import numpy as np

from .reader import MAX_PIXELS, PageInfo, PdfDocument, Segment, loose_key

INK_THRESHOLD = 225
MAX_REGIONS = 200
# 墨跡不一致比例超過此值時，多半是配對錯誤或整張重畫
HEAVY_CHANGE = 0.6

# BGR
RED, BLUE, GREY = (40, 40, 220), (210, 110, 20), (165, 165, 165)
ORANGE, PURPLE = (0, 150, 240), (170, 40, 150)


@dataclass
class Region:
    no: int
    bbox: tuple[int, int, int, int]  # 像素 x0, y0, x1, y1
    kind: str  # 新增 / 刪除 / 修改
    zone: str


@dataclass
class TextChange:
    kind: str  # 修改 / 新增 / 刪除 / 移位
    category: str
    old: str
    new: str
    zone: str
    bbox: tuple[float, float, float, float]  # 影像像素
    note: str = ""


@dataclass
class SheetResult:
    images: dict[str, np.ndarray] = field(default_factory=dict)
    regions: list[Region] = field(default_factory=list)
    texts: list[TextChange] = field(default_factory=list)
    mismatch: float = 0.0
    dpi: float = 0.0
    tolerance: int = 0  # 實際採用的線條容許偏差(像素)
    warnings: list[str] = field(default_factory=list)

    @property
    def moved(self) -> list[TextChange]:
        return [t for t in self.texts if t.kind == "移位"]

    @property
    def changed_texts(self) -> list[TextChange]:
        return [t for t in self.texts if t.kind != "移位"]

    @property
    def is_changed(self) -> bool:
        return bool(self.regions or self.texts)


def zone_of(x: float, y: float, width: float, height: float) -> str:
    """圖面分區：橫向 1–8(左→右)、縱向 A–F(上→下)。"""
    col = min(7, max(0, int(x / width * 8)))
    row = min(5, max(0, int(y / height * 6)))
    return f"{'ABCDEF'[row]}{col + 1}"


def compare_sheet(doc_a: PdfDocument, page_a: PageInfo, doc_b: PdfDocument, page_b: PageInfo,
                  dpi: int = 150, tolerance: int = 2, min_ink: int = 15) -> SheetResult:
    result = SheetResult()
    scale = min(dpi / 72, math.sqrt(MAX_PIXELS / (page_a.width * page_a.height)))
    result.dpi = scale * 72
    if result.dpi < dpi * 0.99:
        result.warnings.append(f"圖幅過大，解析度由 {dpi} 降為 {result.dpi:.0f} DPI,細小差異可能無法辨識。")

    # 同比例但圖幅不同(如 A1 與 A3 縮圖)時，將 B 縮放到與 A 相同大小
    scale_b = scale
    if (page_a.width, page_a.height) != (page_b.width, page_b.height):
        same_ratio = abs((page_a.width / page_a.height) / (page_b.width / page_b.height) - 1) < 0.02
        size_changed = abs(page_a.width / page_b.width - 1) > 0.005
        if same_ratio:
            scale_b = scale * page_a.width / page_b.width
        else:
            scale_b = min(scale, math.sqrt(MAX_PIXELS / (page_b.width * page_b.height)))
        if size_changed or not same_ratio:
            result.warnings.append(
                f"圖幅尺寸不同：{_mm(page_a)} → {_mm(page_b)}"
                + (",已縮放至相同大小後比對。" if same_ratio else ",長寬比不同，請人工確認比對結果。")
            )

    img_a = doc_a.render(page_a.index, scale)
    img_b = doc_b.render(page_b.index, scale_b)
    height, width = max(img_a.shape[0], img_b.shape[0]), max(img_a.shape[1], img_b.shape[1])
    img_a, img_b = _pad(img_a, width, height), _pad(img_b, width, height)

    img_b, warp, note = _align(img_a, img_b, tolerance, _text_anchors(page_a, page_b, scale, scale_b))
    if note:
        result.warnings.append(note)

    ink_a, ink_b = _ink(img_a), _ink(img_b)
    used, removed, added, result.mismatch = _finest_difference(ink_a, ink_b, tolerance if note else 0, tolerance)
    result.tolerance = used
    result.regions = _regions(removed, added, scale, min_ink)
    if len(result.regions) > MAX_REGIONS:
        result.warnings.append(f"差異區域共 {len(result.regions)} 處，僅列出面積最大的 {MAX_REGIONS} 處。")
        largest = sorted(result.regions, key=lambda r: -(r.bbox[2] - r.bbox[0]) * (r.bbox[3] - r.bbox[1]))
        result.regions = sorted(largest[:MAX_REGIONS], key=lambda r: r.no)
        for no, region in enumerate(result.regions, 1):
            region.no = no
    if result.mismatch > HEAVY_CHANGE:
        result.warnings.append(f"圖面不一致比例達 {result.mismatch:.0%}，可能是頁面配對錯誤或整張重畫，請先確認配對。")

    if page_a.has_text and page_b.has_text:
        to_px_a = np.array([[scale, 0, 0], [0, scale, 0]], dtype=float)
        to_px_b = warp @ np.array([[scale_b, 0, 0], [0, scale_b, 0], [0, 0, 1]], dtype=float)
        ocr = page_a.used_ocr or page_b.used_ocr
        result.texts = _compare_text(page_a.segments, page_b.segments, to_px_a, to_px_b, width, height, ocr)
        if ocr and used == 0:
            _cross_check(result.texts, removed | added)
        for name, page in (("基準版", page_a), ("比對版", page_b)):
            if page.used_ocr:
                result.warnings.append(f"{name}有 {page.ocr_count} 段文字由 OCR 辨識，其中 {page.ocr_uncertain} 段存疑;"
                                       "標註差異請對照原圖確認。")
            if page.scanned_text:
                result.warnings.append(f"{name}的文字層疊在整頁影像上，應為掃描軟體產生，內容可能有誤;"
                                       "可改用「所有頁面」OCR 模式或對照原圖。")
    else:
        missing = "、".join(n for n, p in (("基準版", page_a), ("比對版", page_b)) if not p.has_text)
        result.warnings.append(
            f"{missing}沒有可比對的文字(未啟用 OCR 或辨識不到文字):僅比對影像，尺寸與標註未比對"
            + (";且影像有些微偏差，小字的數字修改可能無法偵測。" if used >= 2 else "。"))

    result.images = {
        "overlay": _overlay(ink_a, ink_b, removed, added, result.regions, result.changed_texts),
        "old": _mark(img_a, result.regions, RED),
        "new": _mark(img_b, result.regions, BLUE),
    }
    return result


def _mm(page: PageInfo) -> str:
    return f"{page.width / 72 * 25.4:.0f}×{page.height / 72 * 25.4:.0f} mm"


# ---- 影像 ----


def _pad(image: np.ndarray, width: int, height: int) -> np.ndarray:
    h, w = image.shape
    if (h, w) == (height, width):
        return image
    return cv2.copyMakeBorder(image, 0, height - h, 0, width - w, cv2.BORDER_CONSTANT, value=255)


def _ink(image: np.ndarray) -> np.ndarray:
    return (image < INK_THRESHOLD).astype(np.uint8)


def _difference(ink_a: np.ndarray, ink_b: np.ndarray, tolerance: int) -> tuple[np.ndarray, np.ndarray]:
    kernel = np.ones((2 * tolerance + 1, 2 * tolerance + 1), np.uint8)
    removed = ink_a & (1 - cv2.dilate(ink_b, kernel))
    added = ink_b & (1 - cv2.dilate(ink_a, kernel))
    return removed, added


def _finest_difference(ink_a: np.ndarray, ink_b: np.ndarray, start: int, limit: int):
    """由 start 起找最小可用的容差；影像經對位重新取樣時 start 應等於 limit。

    向量圖重出時線條幾乎完全重合，用小容差才抓得到「30→35」這類小字差異;
    若小容差多出大量不一致，代表是掃描或出圖偏差，才放寬到 limit。
    """
    total = int(np.count_nonzero(ink_a)) + int(np.count_nonzero(ink_b))
    outcomes = []
    for tolerance in range(start, limit + 1):
        removed, added = _difference(ink_a, ink_b, tolerance)
        ratio = (np.count_nonzero(removed) + np.count_nonzero(added)) / total if total else 0.0
        outcomes.append((tolerance, removed, added, ratio))
    for outcome in outcomes:
        if outcome[3] <= outcomes[-1][3] + 0.02:
            return outcome
    return outcomes[-1]


def _score(img_a: np.ndarray, img_b: np.ndarray, tolerance: int) -> float:
    ink_a, ink_b = _ink(img_a), _ink(img_b)
    removed, added = _difference(ink_a, ink_b, tolerance)
    total = np.count_nonzero(ink_a) + np.count_nonzero(ink_b)
    return (np.count_nonzero(removed) + np.count_nonzero(added)) / total if total else 0.0


def _text_anchors(page_a: PageInfo, page_b: PageInfo, scale_a: float, scale_b: float) -> np.ndarray | None:
    """兩版都只出現一次的文字,其中心可作為對位基準點(B → A 的變換矩陣)。"""
    sides = []
    for page, scale in ((page_a, scale_a), (page_b, scale_b)):
        centers: dict[str, list[tuple[float, float]]] = {}
        for seg in page.segments:
            centers.setdefault(loose_key(seg.text), []).append((seg.center[0] * scale, seg.center[1] * scale))
        sides.append({key: found[0] for key, found in centers.items() if key and len(found) == 1})
    common = sorted(sides[0].keys() & sides[1].keys())
    if len(common) < 5:
        return None
    return _fit(np.float32([sides[1][k] for k in common]), np.float32([sides[0][k] for k in common]), 8)


def _fit(src: np.ndarray, dst: np.ndarray, threshold: float) -> np.ndarray | None:
    matrix, _ = cv2.estimateAffinePartial2D(src, dst, ransacReprojThreshold=threshold, maxIters=5000)
    if matrix is None or not 0.8 < math.hypot(matrix[0, 0], matrix[1, 0]) < 1.25:
        return None
    return matrix


def _align(img_a: np.ndarray, img_b: np.ndarray, tolerance: int, anchors: np.ndarray | None = None) -> tuple[np.ndarray, np.ndarray, str]:
    """將 B 對位到 A。只有明顯改善不一致比例時才套用，避免把真正的修改「修掉」。"""
    identity = np.eye(3)
    base = _score(img_a, img_b, tolerance)
    if base < 0.02:
        return img_b, identity, ""

    height, width = img_a.shape
    candidates: list[np.ndarray | None] = []

    factor = min(1.0, 1500 / max(height, width))
    small_a = cv2.resize(255 - img_a, None, fx=factor, fy=factor, interpolation=cv2.INTER_AREA).astype(np.float32)
    small_b = cv2.resize(255 - img_b, None, fx=factor, fy=factor, interpolation=cv2.INTER_AREA).astype(np.float32)
    window = cv2.createHanningWindow((small_a.shape[1], small_a.shape[0]), cv2.CV_32F)
    (dx, dy), _ = cv2.phaseCorrelate(small_b, small_a, window)
    candidates.append(np.array([[1, 0, dx / factor], [0, 1, dy / factor]], dtype=float))

    orb = cv2.ORB_create(4000)
    kp_a, des_a = orb.detectAndCompute(img_a, None)
    kp_b, des_b = orb.detectAndCompute(img_b, None)
    if des_a is not None and des_b is not None:
        matches = cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=True).match(des_b, des_a)
        src = np.float32([kp_b[m.queryIdx].pt for m in matches]).reshape(-1, 2)
        dst = np.float32([kp_a[m.trainIdx].pt for m in matches]).reshape(-1, 2)
        if len(matches) >= 20:
            candidates.append(_fit(src, dst, 3))
        if anchors is not None:
            # 文字中心有數像素誤差;以其為初值,只取鄰近的特徵點精修(重複圖樣才不會配錯)
            candidates.append(anchors)
            matcher = cv2.BFMatcher(cv2.NORM_HAMMING)
            guess = np.float32([k.pt for k in kp_b]) @ anchors[:, :2].T + anchors[:, 2]
            points = np.float32([k.pt for k in kp_a])
            near = (np.abs(guess[:, None, :] - points[None]).max(axis=2) < 12).astype(np.uint8)
            pairs = [m[0] for m in matcher.knnMatch(des_b, des_a, k=1, mask=near) if m]
            if len(pairs) >= 20:
                candidates.append(_fit(np.float32([kp_b[m.queryIdx].pt for m in pairs]),
                                       np.float32([kp_a[m.trainIdx].pt for m in pairs]), 2))
    elif anchors is not None:
        candidates.append(anchors)

    best_image, best_matrix, best_score = img_b, None, base * 0.8
    for matrix in candidates:
        if matrix is None:
            continue
        warped = cv2.warpAffine(img_b, matrix, (width, height), flags=cv2.INTER_LINEAR, borderValue=255)
        score = _score(img_a, warped, tolerance)
        if score < best_score:
            best_image, best_matrix, best_score = warped, matrix, score
    if best_matrix is None:
        return img_b, identity, ""

    zoom = math.hypot(best_matrix[0, 0], best_matrix[1, 0])
    angle = math.degrees(math.atan2(best_matrix[1, 0], best_matrix[0, 0]))
    # 以圖面中心的位移描述，避免縮放/旋轉時原點位移造成誤解
    cx, cy = width / 2, height / 2
    mx, my = best_matrix @ np.array([cx, cy, 1])
    note = (f"已自動對位比對版(圖面中心平移約 {(mx - cx) / width:+.1%} 寬、{(my - cy) / height:+.1%} 高,"
            f"縮放 {zoom:.3f}，旋轉 {angle:.2f}°)；若為刻意整體移動，請另行確認。")
    return best_image, np.vstack([best_matrix, [0, 0, 1]]), note


def _regions(removed: np.ndarray, added: np.ndarray, scale: float, min_ink: int) -> list[Region]:
    """把鄰近的差異像素聚成一塊(約 4 mm 內視為同一處)。"""
    height, width = removed.shape
    merged = removed | added
    size = max(3, int(scale * 72 / 25.4 * 4)) | 1
    blob = cv2.dilate(merged, np.ones((size, size), np.uint8))
    count, labels, stats, _ = cv2.connectedComponentsWithStats(blob, connectivity=8)
    if count <= 1:
        return []
    removed_ink = np.bincount(labels[removed > 0], minlength=count)
    added_ink = np.bincount(labels[added > 0], minlength=count)
    pad = size // 2 - 3
    found = []
    for label in range(1, count):
        r, a = int(removed_ink[label]), int(added_ink[label])
        if r + a < min_ink:
            continue
        kind = "刪除" if a < 0.1 * r else "新增" if r < 0.1 * a else "修改"
        x, y, w, h = (int(v) for v in stats[label][:4])
        # 還原膨脹量，讓外框貼近實際差異；靠圖邊時不可縮過頭
        x0, y0, x1, y1 = x + pad, y + pad, x + w - pad, y + h - pad
        if x1 <= x0 or y1 <= y0:
            x0, y0, x1, y1 = x, y, x + w, y + h
        found.append((y0, x0, (x0, y0, x1, y1), kind))
    found.sort()
    return [
        Region(no, box, kind, zone_of((box[0] + box[2]) / 2, (box[1] + box[3]) / 2, width, height))
        for no, (_, _, box, kind) in enumerate(found, 1)
    ]


def _overlay(ink_a: np.ndarray, ink_b: np.ndarray, removed: np.ndarray, added: np.ndarray,
             regions: list[Region], texts: list[TextChange]) -> np.ndarray:
    canvas = np.full((*ink_a.shape, 3), 255, np.uint8)
    canvas[(ink_a | ink_b) > 0] = GREY
    # 加粗差異筆畫，縮小檢視時仍看得到
    kernel = np.ones((3, 3), np.uint8)
    canvas[cv2.dilate(removed, kernel) > 0] = RED
    canvas[cv2.dilate(added, kernel) > 0] = BLUE
    # 未落在任何差異區域內的文字異動另以紫框標示
    thick = max(2, round(max(canvas.shape[:2]) / 1500))
    for text in texts:
        x0, y0, x1, y1 = (int(v) for v in text.bbox)
        if not any(r.bbox[0] < x1 and x0 < r.bbox[2] and r.bbox[1] < y1 and y0 < r.bbox[3] for r in regions):
            cv2.rectangle(canvas, (x0 - 4, y0 - 4), (x1 + 4, y1 + 4), PURPLE, thick)
    return _draw_boxes(canvas, regions, ORANGE)


def _mark(image: np.ndarray, regions: list[Region], color: tuple[int, int, int]) -> np.ndarray:
    return _draw_boxes(cv2.cvtColor(image, cv2.COLOR_GRAY2BGR), regions, color)


def _draw_boxes(canvas: np.ndarray, regions: list[Region], color: tuple[int, int, int]) -> np.ndarray:
    thick = max(2, round(max(canvas.shape[:2]) / 1500))
    font = max(canvas.shape[:2]) / 2600
    for region in regions:
        x0, y0, x1, y1 = region.bbox
        cv2.rectangle(canvas, (x0, y0), (x1, y1), color, thick)
        origin = (x0, y0 - 2 * thick if y0 > 40 * font else y1 + int(28 * font) + thick)
        cv2.putText(canvas, str(region.no), origin, cv2.FONT_HERSHEY_SIMPLEX, font, color, thick, cv2.LINE_AA)
    return canvas


# ---- 文字 ----

_CATEGORIES = [
    ("版次/日期", re.compile(r"REV|版次|修正|日期|DATE|^\d{2,4}[./-]\d{1,2}[./-]\d{1,2}$|^第?\d+版$")),
    ("鋼筋", re.compile(r"#\d+|^D\d{2}\b|D\d{2}@|@\d+|SD\d{3}|主筋|箍筋|號筋")),
    ("材料強度", re.compile(r"F'?[CY]'?=|KGF?/CM|MPA|磅|SN\d{3}|A(36|572|992)\b")),
    ("高程", re.compile(r"^[EFGTB]\.?L\.?[=:+\-±\d]|高程|[HL]WL")),
    ("比例", re.compile(r"^S(CALE)?[:=]?1[:/]\d+$|比例|^1[:/]\d{2,}$")),
    ("尺寸/數值", re.compile(r"^[ØRTLBHW@=:±+\-]*\d[\d,.]*(X[\d,.]+)*(MM|CM|M|M2|M3|KG|T|TON|°|%)?(\(TYP\.?\))?$")),
]


def categorize(*texts: str) -> str:
    for name, pattern in _CATEGORIES:
        if any(t and pattern.search(t) for t in texts):
            return name
    return "尺寸/數值" if any(any(c.isdigit() for c in t) for t in texts) else "文字"


@dataclass
class _Placed:
    seg: Segment
    x: float
    y: float
    size: float
    bbox: tuple[float, float, float, float]
    key: str


def _place(segments: list[Segment], matrix: np.ndarray, ocr: bool) -> list[_Placed]:
    ratio = math.hypot(matrix[0, 0], matrix[1, 0])
    placed = []
    for seg in segments:
        key = loose_key(seg.text) if ocr else seg.key
        if not key:
            continue
        x0, y0, x1, y1 = seg.bbox
        points = matrix @ np.array([[x0, x1, x0, x1], [y0, y0, y1, y1], [1, 1, 1, 1]])
        box = (float(points[0].min()), float(points[1].min()), float(points[0].max()), float(points[1].max()))
        placed.append(_Placed(seg, (box[0] + box[2]) / 2, (box[1] + box[3]) / 2, seg.size * ratio, box, key))
    return placed


def _nearby(pa: list[_Placed], pb: list[_Placed], left: set[int], right: set[int], reach: float,
            max_shift: float = math.inf) -> list[tuple[float, int, int]]:
    """框距在 reach 倍字高內(且中心位移在 max_shift 倍字高內)的配對候選，成本為中心位移。"""
    if not left or not right:
        return []
    js = np.array(sorted(right))
    boxes = np.array([pb[j].bbox for j in js])
    centers = np.array([(pb[j].x, pb[j].y) for j in js])
    sizes = np.array([pb[j].size for j in js])
    found = []
    for i in sorted(left):
        x0, y0, x1, y1 = pa[i].bbox
        dx = np.maximum(np.maximum(x0 - boxes[:, 2], boxes[:, 0] - x1), 0)
        dy = np.maximum(np.maximum(y0 - boxes[:, 3], boxes[:, 1] - y1), 0)
        shift = np.hypot(centers[:, 0] - pa[i].x, centers[:, 1] - pa[i].y)
        size = np.maximum(sizes, pa[i].size)
        for k in np.flatnonzero((np.hypot(dx, dy) <= reach * size) & (shift <= max_shift * size)):
            found.append((float(shift[k]), i, int(js[k])))
    return found


def _group_moves(pa: list[_Placed], pb: list[_Placed], same: list[tuple[float, int, int]],
                 left: set[int], right: set[int], bin_px: float = 4.0):
    """找出整組一起平移的文字(例如表格插入一列後，下方各列同步下移)。"""
    votes: dict[tuple[int, int], list[tuple[float, int, int]]] = {}
    for cost, i, j in same:
        if i in left and j in right:
            key = (round((pb[j].x - pa[i].x) / bin_px), round((pb[j].y - pa[i].y) / bin_px))
            votes.setdefault(key, []).append((cost, i, j))
    for group in sorted(votes.values(), key=lambda g: (-len(g), g[0][0])):
        group = [g for g in group if g[1] in left and g[2] in right]
        if len(group) >= 3 and len({pa[i].key for _, i, _ in group}) >= 2:
            yield from _greedy(group, left, right)


def _follow_neighbours(pa: list[_Placed], pb: list[_Placed], matched: list[tuple[int, int]],
                       left: set[int]) -> list[_Placed]:
    if not matched:
        return pa
    origin = np.array([(pa[i].x, pa[i].y) for i, _ in matched])
    offset = np.array([(pb[j].x - pa[i].x, pb[j].y - pa[i].y) for i, j in matched])
    result = list(pa)
    for i in left:
        item = pa[i]
        dx, dy = offset[np.hypot(origin[:, 0] - item.x, origin[:, 1] - item.y).argmin()]
        x0, y0, x1, y1 = item.bbox
        result[i] = replace(item, x=item.x + dx, y=item.y + dy, bbox=(x0 + dx, y0 + dy, x1 + dx, y1 + dy))
    return result


def _greedy(items: list[tuple[float, int, int]], left: set[int], right: set[int]):
    for cost, i, j in sorted(items):
        if i in left and j in right:
            left.discard(i)
            right.discard(j)
            yield cost, i, j


def _match_splits(whole: list[_Placed], parts: list[_Placed], left: set[int], right: set[int]) -> None:
    for i in sorted(left):
        x0, y0, x1, y1 = whole[i].bbox
        margin = 0.5 * whole[i].size
        inside = [j for j in right
                  if x0 - margin <= parts[j].x <= x1 + margin and y0 - margin <= parts[j].y <= y1 + margin]
        if len(inside) < 2:
            continue
        if x1 - x0 >= y1 - y0:
            inside.sort(key=lambda j: parts[j].x)
        else:
            inside.sort(key=lambda j: -parts[j].y)  # 直向標註由下往上讀
        if "".join(parts[j].key for j in inside) == whole[i].key:
            left.discard(i)
            right.difference_update(inside)


def _cross_check(changes: list[TextChange], difference: np.ndarray) -> None:
    """OCR 說文字不同、影像卻逐像素相同 → 讀錯。只加註，不刪除。

    僅適用容差 0:掃描圖需放寬容差，「30→35」這類真正的修改也會看不出影像差異。
    """
    for change in changes:
        if not change.note or change.kind == "移位":
            continue
        x0, y0, x1, y1 = (max(int(v), 0) for v in change.bbox)
        if not difference[y0:y1 + 1, x0:x1 + 1].any():
            change.note += ",該處兩版影像相同，應為辨識誤差"


def _compare_text(segs_a: list[Segment], segs_b: list[Segment], matrix_a: np.ndarray, matrix_b: np.ndarray,
                  width: int, height: int, ocr: bool = False) -> list[TextChange]:
    pa, pb = _place(segs_a, matrix_a, ocr), _place(segs_b, matrix_b, ocr)
    left, right = set(range(len(pa))), set(range(len(pb)))
    by_key: dict[str, list[int]] = {}
    for j, item in enumerate(pb):
        by_key.setdefault(item.key, []).append(j)

    changes: list[TextChange] = []

    def add(kind: str, old: _Placed | None, new: _Placed | None) -> None:
        place = new or old
        texts = [p.key for p in (old, new) if p]
        changes.append(TextChange(kind, categorize(*texts), old.seg.text if old else "", new.seg.text if new else "",
                                  zone_of(place.x, place.y, width, height), place.bbox,
                                  "OCR 存疑" if any(p.seg.uncertain for p in (old, new) if p)
                                  else "OCR" if any(p.seg.ocr for p in (old, new) if p) else ""))

    # 1) 同文字且位置相同 → 未變更
    same = [
        (math.hypot(item.x - pb[j].x, item.y - pb[j].y), i, j)
        for i, item in enumerate(pa) for j in by_key.get(item.key, [])
    ]
    near = [(d, i, j) for d, i, j in same if d <= max(pa[i].size, 3)]
    matched = [(i, j) for _, i, j in _greedy(near, left, right)]
    if ocr:  # OCR 的斷句可能與另一版不同，先排除「拆開/合併後內容相同」者
        _match_splits(pa, pb, left, right)
        _match_splits(pb, pa, right, left)
    # 2) 整組平移 → 移位
    for _, i, j in _group_moves(pa, pb, same, left, right):
        matched.append((i, j))
        add("移位", pa[i], pb[j])
    # 其餘文字依最近的已配對文字推估新位置，移位後又修改的內容才能對得起來
    moved = _follow_neighbours(pa, pb, matched, left)
    # 3) 原位置文字不同 → 修改(先於單一移位判斷，避免 25→30 被別處的 25 吸走)
    for _, i, j in _greedy(_nearby(moved, pb, left, right, 0, 2), left, right):
        add("移位" if pa[i].key == pb[j].key else "修改", pa[i], pb[j])
    # 4) 同文字但位置不同 → 移位
    for _, i, j in _greedy([s for s in same if s[1] in left and s[2] in right], left, right):
        add("移位", pa[i], pb[j])
    # 5) 剩餘者若距離仍近 → 修改；否則為刪除/新增
    for _, i, j in _greedy(_nearby(moved, pb, left, right, 1.5, 6), left, right):
        add("修改", pa[i], pb[j])
    for i in left:
        add("刪除", pa[i], None)
    for j in right:
        add("新增", None, pb[j])

    order = {"修改": 0, "刪除": 1, "新增": 2, "移位": 3}
    changes.sort(key=lambda c: (order[c.kind], c.bbox[1], c.bbox[0]))
    return changes
