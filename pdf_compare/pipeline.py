"""比對流程：開檔 → 頁面配對 → 圖面比對 → 數量比對 → 輸出報告。"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime
from pathlib import Path
from typing import Callable

import cv2
import numpy as np

from .drawing import SheetResult, compare_sheet
from .pairing import PagePair, pair_pages
from .quantity import QuantityDiff, QuantityTable, SummaryRow, compare_quantities, extract_quantities, summarize
from .reader import PdfDocument

Progress = Callable[[str], None]


@dataclass
class Options:
    dpi: int = 150
    pixel_tolerance: int = 2
    quantity_tolerance: float = 0.0  # 相對值，0.01 = 1%
    pairing: str = "auto"  # auto / order
    manual_pairs: list[tuple[int, int]] | None = None
    drawings: bool = True
    quantities: bool = True


@dataclass
class SheetEntry:
    pair: PagePair
    result: SheetResult | None
    images: dict[str, str] = field(default_factory=dict)  # 名稱 → 相對路徑

    @property
    def title(self) -> str:
        a, b = self.pair.a, self.pair.b
        if a and b:
            return a.label if a.label == b.label else f"{a.label} ↔ {b.label}"
        return (a or b).label

    @property
    def status(self) -> str:
        if self.pair.b is None:
            return "刪除頁"
        if self.pair.a is None:
            return "新增頁"
        if self.result is None:
            return "未比對圖面"
        if self.result.is_changed:
            return "有差異"
        both_text = self.pair.a.has_text and self.pair.b.has_text
        return "未發現差異" if both_text else "影像未發現差異"


@dataclass
class Comparison:
    """一份比對版相對於基準版的結果。"""

    base_name: str
    other_name: str
    sheets: list[SheetEntry]
    table_old: QuantityTable
    table_new: QuantityTable
    quantities: list[QuantityDiff]
    summary: list[SummaryRow]

    @property
    def changed_sheets(self) -> list[SheetEntry]:
        return [s for s in self.sheets if s.status not in ("未發現差異", "影像未發現差異", "未比對圖面")]

    @property
    def changed_quantities(self) -> list[QuantityDiff]:
        return [q for q in self.quantities if q.status != "相同"]

    @property
    def warnings(self) -> list[str]:
        items = [f"[圖面] {s.title}:{w}" for s in self.sheets if s.result for w in s.result.warnings]
        if bool(self.table_old.items) != bool(self.table_new.items):
            side = "比對版" if self.table_old.items else "基準版"
            items.append(f"[數量] 只有一份文件讀到數量表，{side}讀到 0 項；下列新增/刪除可能只是未能讀取。")
        items += [f"[數量-基準版] {w}" for w in self.table_old.warnings]
        items += [f"[數量-比對版] {w}" for w in self.table_new.warnings]
        return items


@dataclass
class Report:
    created: datetime
    options: Options
    comparisons: list[Comparison]


def _save_png(path: Path, image: np.ndarray) -> None:
    # 不用 cv2.imwrite:Windows 上無法寫入含中文的路徑
    ok, data = cv2.imencode(".png", image)
    if not ok:
        raise RuntimeError(f"影像編碼失敗：{path.name}")
    path.write_bytes(data.tobytes())


def run(base: PdfDocument, others: list[PdfDocument], out_dir: str | Path, options: Options | None = None,
        progress: Progress = lambda message: None) -> Report:
    """執行比對並把 report.html / report.xlsx / images 寫入 out_dir。"""
    from .report import write_excel, write_html

    options = options or Options()
    out_dir = Path(out_dir)
    image_dir = out_dir / "images"
    image_dir.mkdir(parents=True, exist_ok=True)

    empty = QuantityTable()
    if options.quantities:
        progress(f"擷取數量表：{base.name}")
        base_table = extract_quantities(base)
    comparisons = []
    for number, other in enumerate(others, 1):
        progress(f"頁面配對：{other.name}")
        pairs = pair_pages(base, other, options.pairing, options.manual_pairs)

        sheets = []
        for position, pair in enumerate(pairs, 1):
            entry = SheetEntry(pair, None)
            if options.drawings:
                progress(f"比對圖面 {position}/{len(pairs)}:{other.name}")
                if pair.a and pair.b:
                    entry.result = compare_sheet(base, pair.a, other, pair.b, options.dpi, options.pixel_tolerance)
                    images = entry.result.images
                    entry.result.images = {}  # 寫檔後即釋放，避免大量圖幅佔滿記憶體
                else:
                    doc, page = (base, pair.a) if pair.a else (other, pair.b)
                    images = {"old" if pair.a else "new": doc.render(page.index, min(options.dpi, 100) / 72)}
                for kind, image in images.items():
                    name = f"c{number}_{position:03d}_{kind}.png"
                    _save_png(image_dir / name, image)
                    entry.images[kind] = f"images/{name}"
            sheets.append(entry)

        if options.quantities:
            progress(f"擷取數量表：{other.name}")
            other_table = extract_quantities(other)
            page_map = {p.a.number: p.b.number for p in pairs if p.a and p.b}
            diffs = compare_quantities(base_table.items, other_table.items, page_map, options.quantity_tolerance)
            summary = summarize(base_table.items, other_table.items)
            comparisons.append(Comparison(base.name, other.name, sheets, base_table, other_table, diffs, summary))
        else:
            comparisons.append(Comparison(base.name, other.name, sheets, empty, empty, [], []))

    report = Report(datetime.now(), options, comparisons)
    progress("產生報告")
    write_html(report, out_dir / "report.html")
    write_excel(report, out_dir / "report.xlsx")
    return report
