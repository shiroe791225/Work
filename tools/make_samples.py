"""產生示範 PDF(箱涵圖說 + 數量表,新舊兩版),供試用與自動測試。

用法:python -m tools.make_samples samples
"""

from __future__ import annotations

import sys
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.pagesizes import A3, A4, landscape
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.cidfonts import UnicodeCIDFont
from reportlab.pdfgen import canvas
from reportlab.platypus import PageBreak, SimpleDocTemplate, Table, TableStyle

FONT = "MSung-Light"
pdfmetrics.registerFont(UnicodeCIDFont(FONT))


def frame(c: canvas.Canvas, no: str, name: str, rev: str) -> None:
    w, h = c._pagesize
    c.setLineWidth(1.2)
    c.rect(28, 28, w - 56, h - 56)
    c.setLineWidth(0.6)
    c.rect(w - 288, 28, 260, 66)
    for y in (50, 72):
        c.line(w - 288, y, w - 28, y)
    c.line(w - 228, 28, w - 228, 94)
    c.setFont(FONT, 11)
    for y, label, value in ((78, "圖名", name), (56, "圖號", no), (34, "版次", rev)):
        c.drawString(w - 280, y, label)
        c.drawString(w - 220, y, value)


def section(c: canvas.Canvas, wall: str = "30", rebar: str = "D16@15", haunch: bool = True, dy: float = 0) -> None:
    """箱涵標準斷面。"""
    c.setLineWidth(1)
    c.rect(250, 250 + dy, 420, 340)
    c.rect(290, 290 + dy, 340, 260)
    if haunch:
        c.line(290, 320 + dy, 320, 290 + dy)
        c.line(600, 290 + dy, 630, 320 + dy)
    c.setLineWidth(0.4)
    c.line(250, 220 + dy, 670, 220 + dy)
    c.setFont(FONT, 12)
    c.drawString(450, 226 + dy, "420")
    c.drawString(258, 420 + dy, wall)
    c.drawString(700, 480 + dy, f"主筋 {rebar}")
    c.drawString(700, 455 + dy, "箍筋 D13@20")
    c.drawString(700, 430 + dy, "fc'=280 kgf/cm2")
    c.saveState()  # 直向尺寸標註
    c.translate(236, 410 + dy)
    c.rotate(90)
    c.drawString(0, 0, "340")
    c.restoreState()


def plan(c: canvas.Canvas, stations: int = 6) -> None:
    c.setLineWidth(1)
    c.line(120, 400, 1000, 400)
    c.line(120, 460, 1000, 460)
    c.setFont(FONT, 11)
    for i in range(stations):
        x = 150 + i * 150
        c.line(x, 390, x, 470)
        c.drawString(x + 4, 476, f"STA.0+{i * 20:03d}")


def notes(c: canvas.Canvas, lines: list[str]) -> None:
    c.setFont(FONT, 13)
    for i, line in enumerate(lines):
        c.drawString(100, 700 - i * 26, line)


def drawing_set(path: Path, new: bool) -> None:
    c = canvas.Canvas(str(path), pagesize=landscape(A3))
    general = ["一般說明", "1. 混凝土保護層厚度 7.5 cm。", "2. 鋼筋採用 SD420W。", "3. 回填須分層夯實,每層 30 cm。"]
    rev = "B" if new else "A"

    def sheet(no: str, name: str, draw, *args, **kwargs) -> None:
        frame(c, no, name, rev if no == "S-101" else "A")
        draw(c, *args, **kwargs)
        c.showPage()

    sheet("S-001", "一般說明", notes, general)
    if new:
        sheet("S-002", "施工說明", notes, ["施工說明", "1. 開挖前應辦理試挖確認管線位置。"])  # 插入新頁,後續頁碼順延
        sheet("S-101", "箱涵標準斷面圖", section, wall="35", rebar="D19@15", haunch=False)
    else:
        sheet("S-101", "箱涵標準斷面圖", section)
    sheet("S-201", "箱涵平面圖", plan)
    if not new:
        sheet("S-901", "臨時擋土示意圖", notes, ["臨時擋土示意", "鋼板樁 L=9 m"])
    c.save()


HEADER = ["項次", "工程項目", "單位", "數量", "單價", "複價"]


def rows(new: bool) -> list[list[str]]:
    return [
        ["壹", "結構工程", "", "", "", ""],
        ["1", "280kgf/cm2 預拌混凝土", "m3" if not new else "立方公尺", "1,250.50" if not new else "1,310.50", "2,900", ""],
        ["2", "鋼筋加工及組立 SD420W", "t", "152.3" if not new else "168.75", "32,000", ""],
        ["3", "普通模板" if not new else "清水模板", "m2", "3,480", "650", ""],
        ["4", "伸縮縫" if not new else "止水帶", "m", "86", "480", ""],
        ["貳", "土方工程", "", "", "", ""],
        ["1", "基礎開挖", "m3", "4,200", "95", ""],
        ["2", "回填夯實", "m3", "1,860", "120" if not new else "135", ""],
        *([["3", "剩餘土石方處理", "m3", "2,340", "380", ""]] if new else []),
    ]


def bill(path: Path, new: bool, ruled: bool = True, split: int | None = None) -> None:
    """數量表;ruled=False 產生無框線表格,split 指定在第幾列換頁(續頁無表頭)。"""
    data = rows(new)
    chunks = [data] if split is None else [data[:split], data[split:]]
    story = []
    for i, chunk in enumerate(chunks):
        table = Table(([HEADER] if i == 0 else []) + chunk, colWidths=[40, 190, 60, 70, 60, 60], rowHeights=24)
        style = [("FONT", (0, 0), (-1, -1), FONT, 11), ("ALIGN", (3, 0), (-1, -1), "RIGHT")]
        if ruled:
            style.append(("GRID", (0, 0), (-1, -1), 0.5, colors.black))
        table.setStyle(TableStyle(style))
        story.append(table)
        if i < len(chunks) - 1:
            story.append(PageBreak())
    SimpleDocTemplate(str(path), pagesize=A4).build(story)


def main(target: str) -> None:
    folder = Path(target)
    folder.mkdir(parents=True, exist_ok=True)
    for name, new in (("舊版", False), ("新版", True)):
        drawing_set(folder / f"圖說_{name}.pdf", new)
        bill(folder / f"數量表_{name}.pdf", new)
    print(f"已產生示範檔於 {folder.resolve()}")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "samples")
