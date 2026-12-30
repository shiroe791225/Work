"""輸出 HTML 與 Excel 報告。"""

from __future__ import annotations

from pathlib import Path

from jinja2 import Environment, PackageLoader, select_autoescape
from openpyxl import Workbook
from openpyxl.cell import WriteOnlyCell
from openpyxl.cell.cell import ILLEGAL_CHARACTERS_RE
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

from .pipeline import Report
from .quantity import format_number

_FILLS = {
    "新增": "DCE9F9", "新增頁": "DCE9F9", "刪除": "F9DEDC", "刪除頁": "F9DEDC",
    "數量變更": "FFF0C8", "名稱/規格變更": "FFF0C8", "單位變更": "FFF0C8", "其他欄位變更": "FFF0C8",
    "修改": "FFF0C8", "有差異": "FFF0C8",
}


def environment() -> Environment:
    env = Environment(loader=PackageLoader("pdf_compare"), autoescape=select_autoescape(["html"]))
    env.filters["num"] = format_number
    return env


def write_html(report: Report, path: Path) -> None:
    path.write_text(environment().get_template("report.html").render(report=report), encoding="utf-8")


def write_excel(report: Report, path: Path) -> None:
    book = Workbook(write_only=True)
    many = len(report.comparisons) > 1

    overview = _Sheet(book, "總覽", ["基準版", "比對版", "圖面頁數", "有差異頁數", "數量項目(基準)", "數量項目(比對)",
                                    "數量差異項", "警示數"], [36, 36, 10, 12, 16, 16, 12, 10])
    sheets = _Sheet(book, "圖面差異", ["比對版", "狀態", "基準頁", "比對頁", "圖號", "圖名", "配對依據", "差異區域數",
                                     "文字變更數", "文字移位數", "圖面不一致比例"], [28, 14, 8, 8, 14, 28, 18, 12, 12, 12, 15])
    texts = _Sheet(book, "文字與尺寸差異", ["比對版", "基準頁", "比對頁", "圖號", "圖面分區", "異動", "類別", "基準版內容", "比對版內容",
                                             "備註"],
                   [28, 8, 8, 14, 10, 8, 12, 45, 45, 40])
    quantity = _Sheet(book, "數量差異", ["比對版", "狀態", "章節", "項次", "工程項目(基準)", "工程項目(比對)", "單位(基準)",
                                       "單位(比對)", "數量(基準)", "數量(比對)", "差值", "差異%", "基準頁", "比對頁", "說明"],
                      [28, 14, 20, 8, 38, 38, 10, 10, 14, 14, 14, 10, 8, 8, 60])
    summary = _Sheet(book, "同名工項加總", ["比對版", "工程項目", "單位", "基準版合計", "比對版合計", "差值", "基準筆數", "比對筆數"],
                     [28, 40, 8, 16, 16, 16, 10, 10])
    warnings = _Sheet(book, "警示與限制", ["比對版", "內容"], [28, 120])

    for comp in report.comparisons:
        name = comp.other_name
        overview.add([comp.base_name, name, len(comp.sheets), len(comp.changed_sheets), len(comp.table_old.items),
                      len(comp.table_new.items), len(comp.changed_quantities), len(comp.warnings)])
        for entry in comp.sheets:
            a, b, result = entry.pair.a, entry.pair.b, entry.result
            page = a or b
            sheets.add([name, entry.status, a and a.number, b and b.number, page.sheet_no, page.sheet_name,
                        entry.pair.basis, *([len(result.regions), len(result.changed_texts), len(result.moved),
                                             result.mismatch] if result else [None] * 4)],
                       fill=entry.status, formats={10: "0.0%"})
            for change in result.texts if result else []:
                texts.add([name, a.number, b.number, page.sheet_no, change.zone, change.kind, change.category,
                           change.old, change.new, change.note], fill=change.kind)
        for diff in comp.quantities:
            a, b = diff.old, diff.new
            item = b or a
            quantity.add([name, diff.status, item.section, item.item_no, a and a.name, b and b.name, a and a.unit,
                          b and b.unit, a and a.quantity, b and b.quantity, diff.delta, diff.percent, a and a.page,
                          b and b.page, ";".join(diff.notes)],
                         fill=diff.status, formats={8: "#,##0.###", 9: "#,##0.###", 10: "+#,##0.###;-#,##0.###;0",
                                                    11: "+0.0%;-0.0%;0%"})
        for row in comp.summary:
            summary.add([name, row.name, row.unit, row.old, row.new, row.delta, row.old_count, row.new_count],
                        fill="修改" if row.delta else "", formats={3: "#,##0.###", 4: "#,##0.###",
                                                                  5: "+#,##0.###;-#,##0.###;0"})
        for warning in comp.warnings:
            warnings.add([name, warning])

    for sheet in (overview, sheets, texts, quantity, summary, warnings):
        sheet.finish(hide_first=not many and sheet is not overview)
    book.save(path)


class _Sheet:
    def __init__(self, book: Workbook, title: str, headers: list[str], widths: list[int]):
        self.sheet = book.create_sheet(title)
        self.columns = len(headers)
        self.rows = 1
        self.sheet.freeze_panes = "A2"
        for i, width in enumerate(widths, 1):
            self.sheet.column_dimensions[get_column_letter(i)].width = width
        cells = []
        for header in headers:
            cell = WriteOnlyCell(self.sheet, header)
            cell.font = Font(bold=True, color="FFFFFF")
            cell.fill = PatternFill("solid", fgColor="2F4858")
            cell.alignment = Alignment(vertical="center", wrap_text=True)
            cells.append(cell)
        self.sheet.append(cells)

    def add(self, values: list, fill: str = "", formats: dict[int, str] | None = None) -> None:
        color = _FILLS.get(fill)
        cells = []
        for i, value in enumerate(values):
            if isinstance(value, str):
                value = ILLEGAL_CHARACTERS_RE.sub("", value)
            cell = WriteOnlyCell(self.sheet, value)
            if isinstance(value, str):
                cell.data_type = "s"  # PDF 文字可能以 = 開頭，不可被當成公式
                cell.alignment = Alignment(vertical="top", wrap_text=True)
            if formats and i in formats:
                cell.number_format = formats[i]
            if color:
                cell.fill = PatternFill("solid", fgColor=color)
            cells.append(cell)
        self.sheet.append(cells)
        self.rows += 1

    def finish(self, hide_first: bool) -> None:
        self.sheet.auto_filter.ref = f"A1:{get_column_letter(self.columns)}{self.rows}"
        if hide_first:
            self.sheet.column_dimensions["A"].hidden = True
