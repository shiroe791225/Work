import io
import re
import time

import numpy as np
import openpyxl
import pytest
from PIL import Image
from pypdfium2 import PdfDocument as RawPdf
from reportlab.lib.pagesizes import A3, landscape
from reportlab.pdfgen import canvas

from pdf_compare.cli import main
from pdf_compare.pipeline import Options, run
from pdf_compare.quantity import QuantityItem, compare_quantities, extract_quantities, parse_number, summarize
from pdf_compare.reader import PdfDocument, PdfReadError, Segment
from pdf_compare.webapp import create_app
from tools import make_samples as samples


@pytest.fixture(scope="module")
def drawings(tmp_path_factory):
    folder = tmp_path_factory.mktemp("圖說")
    for new in (False, True):
        samples.drawing_set(folder / f"{'new' if new else 'old'}.pdf", new)
    return folder / "old.pdf", folder / "new.pdf"


def compare(old, new, out, **options):
    with PdfDocument(old) as a, PdfDocument(new) as b:
        return run(a, [b], out, Options(**options)).comparisons[0]


def one_sheet(path, transform=None, **kwargs):
    c = canvas.Canvas(str(path), pagesize=landscape(A3))
    if transform:
        transform(c)
    samples.frame(c, "S-101", "箱涵標準斷面圖", "A")
    samples.section(c, **kwargs)
    c.save()


def rasterize(source, target, dpi=150, angle=0.0, shift=(0, 0)):
    """模擬掃描檔:整頁影像、無文字層。"""
    pdf = RawPdf(str(source))
    image = pdf[0].render(scale=dpi / 72).to_pil().convert("L")
    pdf.close()
    image = image.rotate(angle, resample=Image.Resampling.BICUBIC, fillcolor=255, translate=shift)
    image.save(target, resolution=dpi)


# ---- 圖面 ----


def test_sheets_pair_by_number_despite_inserted_page(drawings, tmp_path):
    comp = compare(*drawings, tmp_path)
    status = {s.pair.a.sheet_no if s.pair.a else s.pair.b.sheet_no: s for s in comp.sheets}
    assert status["S-101"].pair.b.number == 3
    assert {k: v.status for k, v in status.items()} == {
        "S-001": "未發現差異", "S-101": "有差異", "S-201": "未發現差異", "S-901": "刪除頁", "S-002": "新增頁"}
    result = status["S-101"].result
    changes = {(t.category, t.old, t.new) for t in result.changed_texts}
    assert ("鋼筋", "主筋 D16@15", "主筋 D19@15") in changes
    assert ("尺寸/數值", "30", "35") in changes
    assert [r.kind for r in result.regions].count("刪除") >= 2  # 兩處倒角
    assert not comp.warnings


def test_identical_files_report_nothing(drawings, tmp_path):
    comp = compare(drawings[0], drawings[0], tmp_path)
    assert not comp.changed_sheets and not comp.warnings


def test_blank_pages_pair_with_each_other(tmp_path):
    c = canvas.Canvas(str(tmp_path / "a.pdf"))
    c.drawString(100, 700, "GENERAL NOTES")
    c.showPage()
    c.showPage()
    c.save()
    assert not compare(tmp_path / "a.pdf", tmp_path / "a.pdf", tmp_path / "o").changed_sheets


def test_whole_section_shift_is_reported_as_moved_text(tmp_path):
    one_sheet(tmp_path / "a.pdf")
    one_sheet(tmp_path / "b.pdf", dy=40, wall="35")
    result = compare(tmp_path / "a.pdf", tmp_path / "b.pdf", tmp_path / "o").sheets[0].result
    assert [(t.old, t.new) for t in result.changed_texts] == [("30", "35")]
    assert len(result.moved) == 5


def test_half_size_print_is_scaled(tmp_path):
    one_sheet(tmp_path / "a.pdf")
    c = canvas.Canvas(str(tmp_path / "b.pdf"), pagesize=(A3[1] / 2, A3[0] / 2))
    c.scale(0.5, 0.5)
    c._pagesize = landscape(A3)
    samples.frame(c, "S-101", "箱涵標準斷面圖", "A")
    samples.section(c, wall="35")
    c._pagesize = (A3[1] / 2, A3[0] / 2)
    c.save()
    result = compare(tmp_path / "a.pdf", tmp_path / "b.pdf", tmp_path / "o").sheets[0].result
    assert [(t.old, t.new) for t in result.texts] == [("30", "35")]
    assert any("圖幅尺寸不同" in w for w in result.warnings)


def test_scan_without_ocr_is_flagged_as_image_only(tmp_path):
    one_sheet(tmp_path / "a.pdf")
    one_sheet(tmp_path / "b.pdf", haunch=False)
    rasterize(tmp_path / "b.pdf", tmp_path / "scan.pdf", angle=0.4, shift=(14, -9))
    comp = compare(tmp_path / "a.pdf", tmp_path / "scan.pdf", tmp_path / "o", ocr="off")
    result = comp.sheets[0].result
    assert [r.kind for r in result.regions] == ["刪除", "刪除"]
    assert any("自動對位" in w for w in result.warnings)
    assert any("比對版沒有可比對的文字" in w for w in result.warnings)


def test_outlined_text_change_is_visible_in_image_diff(tmp_path):
    """文字被炸成線條時,小字數字修改仍要由影像差異抓到。"""
    for name, wall in (("a", "30"), ("b", "35")):
        one_sheet(tmp_path / f"{name}.pdf", wall=wall)
        rasterize(tmp_path / f"{name}.pdf", tmp_path / f"{name}_img.pdf")
    result = compare(tmp_path / "a_img.pdf", tmp_path / "b_img.pdf", tmp_path / "o", ocr="off").sheets[0].result
    assert len(result.regions) == 1


def test_text_coordinates_follow_rotation_and_cropbox(tmp_path):
    import pypdfium2 as pdfium

    one_sheet(tmp_path / "a.pdf")
    pdf = pdfium.PdfDocument(str(tmp_path / "a.pdf"))
    pdf[0].set_rotation(90)
    pdf[0].set_cropbox(20, 10, 1100, 800)
    pdf.save(str(tmp_path / "r.pdf"))
    pdf.close()
    with PdfDocument(tmp_path / "r.pdf") as doc:
        page = doc.pages[0]
        assert page.sheet_no == "S-101"
        ink = doc.render(0, 1.0) < 200
        for seg in page.segments:
            x0, y0, x1, y1 = (int(round(v)) for v in seg.bbox)
            assert ink[max(y0 - 1, 0):y1 + 2, max(x0 - 1, 0):x1 + 2].any(), seg.text


# ---- 數量 ----


def by_name(diffs):
    return {(d.new or d.old).name + (d.new or d.old).section[:1]: d for d in diffs}


def test_ruled_bill(tmp_path):
    samples.bill(tmp_path / "a.pdf", False)
    samples.bill(tmp_path / "b.pdf", True)
    comp = compare(tmp_path / "a.pdf", tmp_path / "b.pdf", tmp_path / "o")
    diffs = by_name(comp.quantities)
    concrete = diffs["280kgf/cm2 預拌混凝土壹"]
    assert (concrete.status, concrete.delta) == ("數量變更", 60)  # m3 與「立方公尺」視為同單位
    assert diffs["鋼筋加工及組立 SD420W壹"].percent == pytest.approx(16.45 / 152.3)
    assert diffs["基礎開挖貳"].status == "相同"
    assert diffs["回填夯實貳"].status == "其他欄位變更"
    assert diffs["剩餘土石方處理貳"].status == "新增"
    assert diffs["普通模板壹"].status == "刪除" and diffs["清水模板壹"].status == "新增"


@pytest.mark.parametrize("kwargs", [{"split": 4}, {"ruled": False}, {"ruled": False, "split": 4}])
def test_other_layouts_read_the_same_items(tmp_path, kwargs):
    samples.bill(tmp_path / "a.pdf", True)
    samples.bill(tmp_path / "b.pdf", True, **kwargs)
    with PdfDocument(tmp_path / "a.pdf") as a, PdfDocument(tmp_path / "b.pdf") as b:
        expected, actual = extract_quantities(a), extract_quantities(b)
    assert len(expected.items) == 7
    simple = [[(i.section, i.item_no, i.name, i.unit, i.values) for i in t.items] for t in (expected, actual)]
    assert simple[0] == simple[1]
    assert bool(actual.warnings) == ("ruled" in kwargs)


def item(name, qty, unit="m3", page=1, no="", section=""):
    return QuantityItem(page, no, name, unit, {"數量": qty}, {"數量": str(qty)}, section, "數量")


def test_duplicate_names_are_matched_by_sheet():
    old = [item("混凝土", 10, page=1), item("混凝土", 20, page=2)]
    new = [item("混凝土", 20, page=1), item("混凝土", 11, page=3)]
    diffs = compare_quantities(old, new, {1: 3, 2: 1})
    assert [(d.old.quantity, d.new.quantity) for d in diffs] == [(10, 11), (20, 20)]


def test_spec_change_and_unit_change_are_never_silent():
    diff = compare_quantities([item("預拌混凝土210kgf/cm2", 5)], [item("預拌混凝土280kgf/cm2", 5)])[0]
    assert diff.status == "名稱/規格變更" and "規格數字不同" in diff.notes[0]
    diff = compare_quantities([item("鋼筋", 1.2, "t")], [item("鋼筋", 1200, "kg")])[0]
    assert diff.status == "單位變更" and diff.delta is None


def test_tolerance_and_summary():
    old, new = [item("A料", 100), item("合計", 100)], [item("A料", 60), item("A料", 40.5), item("合計", 100.5)]
    assert compare_quantities([old[1]], [new[2]], tolerance=0.01)[0].status == "相同"
    (row,) = summarize(old, new)
    assert (row.old, row.new, row.delta) == (100, 100.5, 0.5)


@pytest.mark.parametrize("text,value", [
    ("1,234.50", 1234.5), ("1,234", 1234), ("(12.5)", -12.5), ("-3", -3), (".5", 0.5), ("NT$1,000", 1000),
    ("1,2", None), ("一式", None), ("D13", None), ("12-3", None), ("", None),
])
def test_parse_number(text, value):
    assert parse_number(text) == value


def test_unreadable_quantity_is_warned(tmp_path, monkeypatch):
    monkeypatch.setattr(samples, "rows", lambda new: [["1", "混凝土", "m3", "詳圖", "", ""], ["2", "模板", "m2", "5", "", ""]])
    samples.bill(tmp_path / "a.pdf", False)
    with PdfDocument(tmp_path / "a.pdf") as doc:
        table = extract_quantities(doc)
    assert [i.name for i in table.items] == ["模板"]
    assert "詳圖" in table.warnings[0]


# ---- 介面 ----


def test_cli_and_excel(drawings, tmp_path, capsys):
    assert main(["compare", *map(str, drawings), "-o", str(tmp_path / "報告")]) == 0
    book = openpyxl.load_workbook(tmp_path / "報告" / "report.xlsx")
    assert book.sheetnames == ["總覽", "圖面差異", "文字與尺寸差異", "數量差異", "同名工項加總", "警示與限制"]
    html = (tmp_path / "報告" / "report.html").read_text(encoding="utf-8")
    for source in re.findall(r'src="(images/[^"]+)"', html):
        assert (tmp_path / "報告" / source).is_file()


def test_cli_manual_map(drawings, tmp_path):
    comp = compare(*drawings, tmp_path, manual_pairs=[(2, 3)], quantities=False)
    assert [s.pair.basis for s in comp.sheets].count("人工指定") == 1
    with pytest.raises(SystemExit):
        main(["compare", *map(str, drawings), "--map", "9:1", "-o", str(tmp_path)])


def test_formula_like_text_stays_text(tmp_path):
    for name, text in (("a", "=1+1"), ("b", "=1+2")):
        c = canvas.Canvas(str(tmp_path / f"{name}.pdf"))
        c.drawString(100, 700, "SOME NOTES HERE")
        c.drawString(100, 600, text)
        c.save()
    compare(tmp_path / "a.pdf", tmp_path / "b.pdf", tmp_path / "o")
    sheet = openpyxl.load_workbook(tmp_path / "o" / "report.xlsx")["文字與尺寸差異"]
    assert sheet["H2"].value == "=1+1" and sheet["H2"].data_type == "s"


def test_bad_and_encrypted_files(tmp_path):
    (tmp_path / "bad.pdf").write_bytes(b"not a pdf")
    with pytest.raises(PdfReadError, match="損毀"):
        PdfDocument(tmp_path / "bad.pdf")
    c = canvas.Canvas(str(tmp_path / "lock.pdf"), encrypt="secret")
    c.drawString(100, 700, "LOCKED DOCUMENT")
    c.save()
    with pytest.raises(PdfReadError, match="密碼"):
        PdfDocument(tmp_path / "lock.pdf")
    with PdfDocument(tmp_path / "lock.pdf", password="secret") as doc:
        assert doc.pages[0].has_text


def test_web_flow(drawings, tmp_path):
    client = create_app(tmp_path).test_client()
    assert client.post("/compare", data={}).status_code == 400
    assert client.get("/", headers={"Host": "evil.example"}).status_code == 400
    assert client.post("/compare", headers={"Origin": "http://evil.example"}).status_code == 403

    def submit(first, second):
        response = client.post("/compare", data={"base": (io.BytesIO(first), "舊版.pdf"),
                                                 "others": [(io.BytesIO(second), "<b>新版.pdf")]})
        url = response.headers["Location"]
        for _ in range(300):
            state = client.get(url + "/state").json
            if state["status"] != "running":
                return url, state
            time.sleep(0.1)
        raise AssertionError("逾時")

    url, state = submit(drawings[0].read_bytes(), drawings[1].read_bytes())
    assert state["status"] == "done", state
    html = client.get(url + "/files/report.html").get_data(as_text=True)
    assert "舊版.pdf" in html and "<b>新版" not in html
    assert client.get(url + "/report.zip").data[:2] == b"PK"
    assert client.get(url + "/files/../../secret").status_code == 404
    assert submit(b"x", b"y")[1]["status"] == "error"


def test_repetitive_scan_is_aligned_by_text_positions(tmp_path):
    """重複圖樣會讓影像特徵點配錯,需靠文字位置對位。"""
    from pdf_compare.drawing import compare_sheet

    c = canvas.Canvas(str(tmp_path / "a.pdf"), pagesize=landscape(A3))
    for i in range(140):
        x, y = 50 + i % 14 * 80, 50 + i // 14 * 75
        c.drawString(x, y, str(1000 + i * 37))
        c.rect(x, y + 14, 50, 40)
    c.save()
    rasterize(tmp_path / "a.pdf", tmp_path / "scan.pdf", angle=0.5)
    with PdfDocument(tmp_path / "a.pdf") as a, PdfDocument(tmp_path / "scan.pdf") as b:
        # 以已知旋轉推得文字位置,代替 OCR 結果
        page, angle = b.pages[0], np.radians(-0.5)
        for seg in a.pages[0].segments:
            dx, dy = seg.center[0] - a.pages[0].width / 2, seg.center[1] - a.pages[0].height / 2
            x = page.width / 2 + dx * np.cos(angle) - dy * np.sin(angle)
            y = page.height / 2 + dx * np.sin(angle) + dy * np.cos(angle)
            page.segments.append(Segment(seg.text, (x - 12, y - 5, x + 12, y + 5), seg.size, ocr=True))
        result = compare_sheet(a, a.pages[0], b, page)
    assert result.mismatch < 0.02 and not result.texts
