"""命令列介面。"""

from __future__ import annotations

import argparse
import sys
from datetime import datetime
from pathlib import Path

from .pipeline import Options, run
from .reader import PdfDocument, PdfReadError


def _pairs(text: str) -> list[tuple[int, int]]:
    try:
        pairs = [tuple(int(n) for n in part.split(":")) for part in text.split(",")]
    except ValueError:
        pairs = []
    if not pairs or any(len(p) != 2 or min(p) < 1 for p in pairs):
        raise argparse.ArgumentTypeError("格式應為 基準頁：比對頁，例如 1:1,2:3")
    if len({a for a, _ in pairs}) < len(pairs) or len({b for _, b in pairs}) < len(pairs):
        raise argparse.ArgumentTypeError("同一頁不可重複指定")
    return pairs


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="pdf_compare", description="PDF 圖說與數量差異比對工具")
    commands = parser.add_subparsers(dest="command", required=True)

    compare = commands.add_parser("compare", help="比對 PDF 並輸出報告")
    compare.add_argument("base", type=Path, help="基準版 PDF")
    compare.add_argument("others", type=Path, nargs="+", help="比對版 PDF(可多份，各自與基準版比對)")
    compare.add_argument("-o", "--output", type=Path, help="輸出資料夾(預設 output/日期時間)")
    compare.add_argument("--dpi", type=int, default=150, help="圖面比對解析度(預設 150)")
    compare.add_argument("--pixel-tolerance", type=int, default=2, help="線條位置容許偏差像素(預設 2;掃描圖可調為 3–5)")
    compare.add_argument("--qty-tolerance", type=float, default=0.0, metavar="百分比", help="數量容許差 %%(預設 0)")
    compare.add_argument("--pair-by", choices=["auto", "order"], default="auto", help="頁面配對方式：自動或依頁序")
    compare.add_argument("--map", type=_pairs, dest="manual", help="人工指定頁面配對，例如 1:1,2:3(僅限單一比對版)")
    compare.add_argument("--skip-drawings", action="store_true", help="不比對圖面")
    compare.add_argument("--skip-quantities", action="store_true", help="不比對數量")
    compare.add_argument("--ocr", choices=["auto", "all", "off"], default="auto",
                         help="auto:只辨識沒有文字層的頁面(預設);all:所有頁面；off:停用")
    compare.add_argument("--password", help="PDF 密碼(所有檔案共用)")

    web = commands.add_parser("web", help="啟動本機網頁介面")
    web.add_argument("--port", type=int, default=8765)
    web.add_argument("--no-browser", action="store_true", help="不自動開啟瀏覽器")
    return parser


def main(argv: list[str] | None = None) -> int:
    # Windows 主控台預設編碼可能無法輸出部分中文字
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(errors="replace")
    parser = build_parser()
    args = parser.parse_args(argv)
    if args.command == "web":
        from .webapp import serve

        serve(args.port, not args.no_browser)
        return 0

    if args.manual and len(args.others) > 1:
        parser.error("--map 只能用於一份比對版")
    if not 50 <= args.dpi <= 600:
        parser.error("--dpi 需介於 50 與 600")
    if args.pixel_tolerance < 0 or args.qty_tolerance < 0:
        parser.error("容許值不可為負")

    output = args.output or Path("output") / datetime.now().strftime("%Y%m%d-%H%M%S")
    options = Options(args.dpi, args.pixel_tolerance, args.qty_tolerance / 100, args.pair_by, args.manual,
                      not args.skip_drawings, not args.skip_quantities,
                      args.ocr)
    documents: list[PdfDocument] = []
    try:
        for path in [args.base, *args.others]:
            print(f"讀取 {path.name}", flush=True)
            documents.append(PdfDocument(path, password=args.password))
        if args.manual:
            for a, b in args.manual:
                if a > len(documents[0].pages) or b > len(documents[1].pages):
                    parser.error(f"--map {a}:{b} 超出頁數範圍")
        report = run(documents[0], documents[1:], output, options, lambda m: print(m, flush=True))
    except PdfReadError as exc:
        print(f"錯誤：{exc}", file=sys.stderr)
        return 2
    finally:
        for document in documents:
            document.close()

    for comp in report.comparisons:
        print(f"\n{comp.base_name} ↔ {comp.other_name}")
        print(f"  圖面：{len(comp.sheets)} 組，{len(comp.changed_sheets)} 組有差異")
        if comp.quantities:
            print(f"  數量：基準 {len(comp.table_old.items)} 項 / 比對 {len(comp.table_new.items)} 項,"
                  f"{len(comp.changed_quantities)} 項有差異")
        else:
            print("  數量：未比對(" + ("已停用" if args.skip_quantities else "兩份文件都沒有讀到數量表") + ")")
        if comp.warnings:
            print(f"  警示：{len(comp.warnings)} 則(詳見報告)")
    print(f"\n報告：{(output / 'report.html').resolve()}\n      {(output / 'report.xlsx').resolve()}")
    return 0
