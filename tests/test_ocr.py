import numpy as np
import pypdfium2 as pdfium
import pytest
from reportlab.lib.pagesizes import A3, landscape
from reportlab.pdfgen import canvas

from pdf_compare import ocr, pipeline
from pdf_compare.quantity import _Columns, _review_ocr, QuantityItem, QuantityTable, extract_quantities
from pdf_compare.reader import PdfDocument, loose_key
from tests.test_compare import by_name, compare, one_sheet, rasterize
from tools import make_samples as samples


@pytest.fixture(scope="module")
def engine():
    return ocr.OcrEngine()


def read(path, engine, every_page=False):
    with PdfDocument(path) as doc:
        ocr.apply_ocr(doc, engine, every_page)
        return doc.pages[0], extract_quantities(doc)


def test_skewed_scan_against_vector_original(tmp_path):
    """掃描檔對向量檔:只能列出真正的差異,不可因 OCR 斷句或歪斜產生假差異。"""
    one_sheet(tmp_path / "a.pdf")
    one_sheet(tmp_path / "b.pdf", wall="35", rebar="D19@15")
    rasterize(tmp_path / "b.pdf", tmp_path / "scan.pdf", dpi=200, angle=0.6, shift=(12, -8))
    sheet = compare(tmp_path / "a.pdf", tmp_path / "scan.pdf", tmp_path / "o").sheets[0]
    assert sheet.pair.b.sheet_no == "S-101"
    assert {(loose_key(t.old), loose_key(t.new)) for t in sheet.result.texts} == {("30", "35"), ("主筋D16@15", "主筋D19@15")}
    assert all(t.note.startswith("OCR") and "辨識誤差" not in t.note for t in sheet.result.texts)
    assert any("由 OCR 辨識" in w for w in sheet.result.warnings)


def test_unchanged_scan_reports_no_text_change(tmp_path):
    one_sheet(tmp_path / "a.pdf")
    rasterize(tmp_path / "a.pdf", tmp_path / "scan.pdf", dpi=200, angle=-0.5)
    sheet = compare(tmp_path / "a.pdf", tmp_path / "scan.pdf", tmp_path / "o").sheets[0]
    assert not sheet.result.texts
    assert sheet.status == "OCR 未發現差異"


@pytest.mark.parametrize("ruled,angle", [(True, 0.7), (True, 0), (False, 0)])
def test_scanned_bill_reads_like_the_original(tmp_path, engine, ruled, angle):
    samples.bill(tmp_path / "a.pdf", False, ruled=ruled)
    rasterize(tmp_path / "a.pdf", tmp_path / "scan.pdf", dpi=200, angle=angle)
    with PdfDocument(tmp_path / "a.pdf") as doc:
        expected = extract_quantities(doc).items
    page, table = read(tmp_path / "scan.pdf", engine)
    assert page.used_ocr
    assert [(i.name_key, i.unit_key, i.values) for i in table.items] == \
           [(i.name_key, i.unit_key, i.values) for i in expected]  # 含單價 95(曾被讀成 56)
    assert any("OCR 讀取" in w for w in table.warnings)


def test_scanned_bill_comparison(tmp_path):
    samples.bill(tmp_path / "a.pdf", False)
    samples.bill(tmp_path / "b.pdf", True)
    rasterize(tmp_path / "b.pdf", tmp_path / "scan.pdf", dpi=200, angle=0.4)
    comp = compare(tmp_path / "a.pdf", tmp_path / "scan.pdf", tmp_path / "o", drawings=False)
    status = {loose_key(name): (d.status, d.delta) for name, d in by_name(comp.quantities).items()}
    assert status[loose_key("280kgf/cm2 預拌混凝土壹")] == ("數量變更", 60)
    assert status["鋼筋加工及組立SD420W壹"] == ("數量變更", 16.45)
    assert status["基礎開挖貳"] == ("相同", 0)
    assert status["剩餘土石方處理貳"][0] == "新增"


def test_all_mode_adds_outlined_text_to_text_layer(tmp_path, engine):
    """圖框是文字、圖面標註已轉線條:auto 不處理,all 會補上且不重複。"""
    one_sheet(tmp_path / "section.pdf")
    pdf = pdfium.PdfDocument(str(tmp_path / "section.pdf"))
    pdf[0].render(scale=3, crop=(200, 200, 280, 200)).to_pil().save(tmp_path / "section.png")
    pdf.close()
    width, height = landscape(A3)
    c = canvas.Canvas(str(tmp_path / "mixed.pdf"), pagesize=(width, height))
    c.drawImage(str(tmp_path / "section.png"), 200, 200, width - 480, height - 400)
    samples.frame(c, "S-101", "箱涵標準斷面圖", "A")
    c.save()
    page, _ = read(tmp_path / "mixed.pdf", engine)
    assert not page.used_ocr
    page, _ = read(tmp_path / "mixed.pdf", engine, every_page=True)
    texts = [loose_key(s.text) for s in page.segments]
    assert {"420", "340", "30", "主筋D16@15"} <= set(texts)
    assert texts.count("S-101") == 1


def test_wrong_digit_is_caught_by_arithmetic():
    columns = _Columns(["name", "quantity", "unit_price", "amount"], ["項目", "數量", "單價", "複價"], "數量")
    good = QuantityItem(1, "", "開挖", "m3", {"數量": 4200, "單價": 95, "複價": 399000}, {}, "", "數量")
    bad = QuantityItem(1, "", "回填", "m3", {"數量": 1860, "單價": 56, "複價": 176700}, {}, "", "數量")
    table = QuantityTable([good, bad])
    _review_ocr(table, 0, 1, columns)
    assert not good.doubts and bad.doubts == ["數量×單價≠複價"]
    assert "1 項存疑" in table.warnings[0] and "回填" in table.warnings[0]


def test_disagreeing_readings_are_uncertain():
    class Fake:
        def recognize(self, crops):
            return [("95", 0.99), ("56", 0.98)]

    (text, _, agreed, _), = ocr._recognize_rects(np.full((60, 200), 255, np.uint8), [(10, 10, 60, 40)], Fake())
    assert text == "95" and not agreed


def test_missing_ocr_package_falls_back_with_warning(tmp_path, monkeypatch):
    def unavailable():
        raise ocr.OcrUnavailable("OCR 套件無法載入")

    monkeypatch.setattr(pipeline, "OcrEngine", unavailable)
    one_sheet(tmp_path / "a.pdf")
    rasterize(tmp_path / "a.pdf", tmp_path / "scan.pdf")
    comp = compare(tmp_path / "a.pdf", tmp_path / "scan.pdf", tmp_path / "o")
    assert comp.sheets[0].status == "影像未發現差異"
    assert any("OCR 套件無法載入" in w for w in comp.warnings)


def test_misreading_note_requires_identical_pixels():
    from pdf_compare.drawing import TextChange, _cross_check

    changes = [TextChange("修改", "", "95", "56", "A1", (10, 10, 20, 20), "OCR"),
               TextChange("修改", "", "30", "35", "A1", (40, 40, 50, 50), "OCR")]
    difference = np.zeros((60, 60), np.uint8)
    difference[45, 45] = 1
    _cross_check(changes, difference)
    assert "辨識誤差" in changes[0].note and changes[1].note == "OCR"
