"""讀取 PDF:文字區塊(含座標)、圖號/圖名、頁面影像。

所有座標一律換算為「顯示方向」的 pt(左上為原點)，已處理頁面旋轉與裁切框。
"""

from __future__ import annotations

import ctypes
import math
import re
import statistics
import unicodedata
from dataclasses import dataclass, field
from pathlib import Path
from typing import TYPE_CHECKING, NamedTuple

import numpy as np
import pypdfium2 as pdfium
import pypdfium2.raw as pdfium_c

if TYPE_CHECKING:
    from .ocr import Layout

# 單頁渲染的像素上限；超大圖幅會自動降低 DPI,避免耗盡記憶體。
MAX_PIXELS = 40_000_000
# 少於此字數視為無文字層(掃描檔，或 CAD 出圖時字型被炸成線條)。
MIN_TEXT_CHARS = 10


Box = tuple[float, float, float, float]  # x0, y0, x1, y1


class PdfReadError(Exception):
    """PDF 無法開啟；訊息可直接顯示給使用者。"""


class Char(NamedTuple):
    text: str  # 前有空白者帶前導空白
    box: Box
    uncertain: bool = False


@dataclass
class Segment:
    """一段連續文字。bbox 為 (x0, y0, x1, y1)。"""

    text: str
    bbox: Box
    size: float  # 字高
    ocr: bool = False
    uncertain: bool = False  # OCR 結果存疑
    vertical: bool = False

    @property
    def key(self) -> str:
        return normalize(self.text)

    @property
    def center(self) -> tuple[float, float]:
        x0, y0, x1, y1 = self.bbox
        return (x0 + x1) / 2, (y0 + y1) / 2


@dataclass
class PageInfo:
    index: int  # 0 起算
    width: float
    height: float
    segments: list[Segment] = field(default_factory=list)
    chars: list[Char] = field(default_factory=list, repr=False)
    sheet_no: str = ""
    sheet_name: str = ""
    layout: Layout | None = field(default=None, repr=False)  # 經 OCR 的頁面才有
    ocr_count: int = 0
    ocr_uncertain: int = 0
    scanned_text: bool = False  # 文字層疊在整頁影像上(掃描軟體產生)

    @property
    def number(self) -> int:
        return self.index + 1

    @property
    def has_text(self) -> bool:
        return sum(len(s.key) for s in self.segments) >= MIN_TEXT_CHARS

    @property
    def used_ocr(self) -> bool:
        return self.ocr_count > 0

    @property
    def label(self) -> str:
        parts = [f"第 {self.number} 頁"]
        if self.sheet_no:
            parts.append(self.sheet_no)
        if self.sheet_name:
            parts.append(self.sheet_name)
        return " ".join(parts)


def normalize(text: str) -> str:
    """比對用正規化：全形轉半形、去空白、統一大小寫與常見同義符號。"""
    text = unicodedata.normalize("NFKC", text)
    text = re.sub(r"[‐‑‒–—−]", "-", text)
    text = re.sub(r"[×✕]", "x", text)
    text = re.sub(r"[∅⌀ø]", "Ø", text)
    text = re.sub(r"[′’‘`´]", "'", text)
    return re.sub(r"\s+", "", text).upper()


def loose_key(text: str) -> str:
    """OCR 比對用:再忽略撇號與句讀(數字之間的小數點、逗號、比例號保留)。"""
    return re.sub(r"'|(?<!\d)[.,:;。、·]|[.,:;。、·](?!\d)", "", normalize(text))


class PdfDocument:
    def __init__(self, path: str | Path, name: str | None = None, password: str | None = None):
        self.path = Path(path)
        self.name = name or self.path.name
        self.password = password
        try:
            self._doc = pdfium.PdfDocument(str(self.path), password=password)
        except FileNotFoundError as exc:
            raise PdfReadError(f"找不到檔案：{self.path}") from exc
        except pdfium.PdfiumError as exc:
            if "password" in str(exc).lower():
                raise PdfReadError(f"「{self.name}」有密碼保護，請先解除密碼或提供正確密碼。") from exc
            raise PdfReadError(f"「{self.name}」不是有效的 PDF 或檔案已損毀。") from exc
        self.pages = [self._read_page(i) for i in range(len(self._doc))]

    def close(self) -> None:
        self._doc.close()

    def __enter__(self) -> "PdfDocument":
        return self

    def __exit__(self, *exc) -> None:
        self.close()

    # ---- 影像 ----

    def render(self, index: int, scale: float) -> np.ndarray:
        """渲染為灰階影像(uint8)。scale = 像素 / pt。"""
        page = self._doc[index]
        try:
            bitmap = page.render(scale=scale, grayscale=True)
            image = bitmap.to_numpy()
            if image.ndim == 3:
                image = image[:, :, 0]
            image = np.array(image, copy=True)
            bitmap.close()
            return image
        finally:
            page.close()

    # ---- 文字 ----

    def _read_page(self, index: int) -> PageInfo:
        page = self._doc[index]
        try:
            width, height = page.get_size()
            info = PageInfo(index, width, height)
            textpage = page.get_textpage()
            try:
                info.segments, info.chars = _extract_text(textpage, _display_matrix(page, width, height))
            finally:
                textpage.close()
            info.scanned_text = info.has_text and _is_page_image(page, width, height)
        finally:
            page.close()
        info.sheet_no = find_sheet_no(info)
        info.sheet_name = find_sheet_name(info)
        return info


def _is_page_image(page, width: float, height: float) -> bool:
    for image in page.get_objects(filter=[pdfium_c.FPDF_PAGEOBJ_IMAGE], max_depth=2):
        x0, y0, x1, y1 = image.get_bounds()
        if (x1 - x0) * (y1 - y0) > 0.8 * width * height:
            return True
    return False


def _display_matrix(page, width: float, height: float) -> np.ndarray:
    """由三點求 PDF 使用者座標 → 顯示座標(pt, 左上原點)的仿射矩陣。"""
    res = 100
    size_x, size_y = round(width * res), round(height * res)

    def device(x: float, y: float) -> tuple[float, float]:
        out_x, out_y = ctypes.c_int(), ctypes.c_int()
        pdfium_c.FPDF_PageToDevice(page, 0, 0, size_x, size_y, 0, x, y, out_x, out_y)
        return out_x.value / res, out_y.value / res

    ox, oy = device(0, 0)
    ax, ay = device(1000, 0)
    bx, by = device(0, 1000)
    return np.array([[(ax - ox) / 1000, (bx - ox) / 1000, ox], [(ay - oy) / 1000, (by - oy) / 1000, oy]])


def _extract_text(textpage, matrix: np.ndarray) -> tuple[list[Segment], list[Char]]:
    raw = textpage.raw
    count = pdfium_c.FPDFText_CountChars(raw)
    left, right, bottom, top = (ctypes.c_double() for _ in range(4))

    segments: list[Segment] = []
    page_chars: list[Char] = []
    chars: list[tuple[str, Box]] = []
    pending_space = False
    high_surrogate = 0

    def flush() -> None:
        nonlocal chars, pending_space
        text = "".join(c for c, _ in chars).strip()
        boxes = [b for c, b in chars if not c.isspace()]
        if text and boxes:
            # 直書/旋轉文字的字高以較長邊估計，取中位數避免標點影響
            size = statistics.median(max(b[2] - b[0], b[3] - b[1]) for b in boxes)
            segments.append(
                Segment(
                    text,
                    (min(b[0] for b in boxes), min(b[1] for b in boxes),
                     max(b[2] for b in boxes), max(b[3] for b in boxes)),
                    max(size, 1.0),
                )
            )
        chars = []
        pending_space = False

    for i in range(count):
        code = pdfium_c.FPDFText_GetUnicode(raw, i)
        if 0xD800 <= code < 0xDC00:
            high_surrogate = code
            continue
        if 0xDC00 <= code < 0xE000:
            if not high_surrogate:
                continue
            code = 0x10000 + ((high_surrogate - 0xD800) << 10) + (code - 0xDC00)
        high_surrogate = 0
        if code in (0x0A, 0x0D):
            flush()
            continue
        if code == 0 or code == 0xFFFE:
            continue
        char = chr(code)
        if char.isspace():
            pending_space = True
            continue
        pdfium_c.FPDFText_GetCharBox(raw, i, left, right, bottom, top)
        corners = np.array([[left.value, right.value], [bottom.value, top.value], [1, 1]])
        points = matrix @ corners
        (x0, x1), (y0, y1) = np.sort(points[0]), np.sort(points[1])
        box = (float(x0), float(y0), float(x1), float(y1))
        if chars:
            prev = chars[-1][1]
            gap = math.hypot(max(box[0] - prev[2], prev[0] - box[2], 0), max(box[1] - prev[3], prev[1] - box[3], 0))
            size = max(prev[2] - prev[0], prev[3] - prev[1], box[2] - box[0], box[3] - box[1])
            # 間距過大視為不同欄位/不同標註
            if gap > 1.2 * size:
                flush()
            elif pending_space:
                chars.append((" ", box))
        chars.append((char, box))
        page_chars.append(Char(f" {char}" if pending_space else char, box))
        pending_space = False
    flush()
    return segments, page_chars


# ---- 圖號 / 圖名 ----

_NO_LABEL = re.compile(r"^(?:圖號|圖紙編號|圖說編號|DWG\.?NO\.?|DRAWINGNO\.?|SHEETNO\.?)[:.]?")
_NAME_LABEL = re.compile(r"^(?:圖名|圖說名稱|DRAWINGTITLE|TITLE)[:.]?")
_SHEET_NO = re.compile(
    r"^(?:[A-Z]{1,4}|[\u4e00-\u9fff]{1,4})\d{0,3}(?:[-_.]?[A-Z]{0,2}\d{1,4}[A-Z]?){1,3}$|^\d{1,3}-\d{1,4}$"
)


def _is_sheet_no(text: str) -> bool:
    return len(text) <= 20 and any(c.isdigit() for c in text) and bool(_SHEET_NO.match(text))


def _find_labeled(page: PageInfo, label: re.Pattern, accept) -> str:
    """找「標籤：值」。值可與標籤同段，或位於標籤右側/下方最近處。"""
    for seg in page.segments:
        match = label.match(seg.key)
        if not match:
            continue
        rest = seg.key[match.end():]
        if rest:
            if accept(rest):
                return rest
            continue
        lx0, ly0, lx1, ly1 = seg.bbox
        best: tuple[float, str] | None = None
        for other in page.segments:
            if other is seg or not accept(other.key) or _NO_LABEL.match(other.key) or _NAME_LABEL.match(other.key):
                continue
            ox0, oy0, ox1, oy1 = other.bbox
            right_of = ox0 >= lx1 - 1 and min(ly1, oy1) - max(ly0, oy0) > 0
            below = oy0 >= ly1 - 1 and min(lx1, ox1) - max(lx0, ox0) > 0
            if right_of:
                distance = ox0 - lx1
            elif below:
                distance = (oy0 - ly1) * 1.5
            else:
                continue
            if distance < seg.size * 15 and (best is None or distance < best[0]):
                best = (distance, other.text)
        if best:
            return best[1].strip()
    return ""


def find_sheet_no(page: PageInfo) -> str:
    return _find_labeled(page, _NO_LABEL, _is_sheet_no)


def find_sheet_name(page: PageInfo) -> str:
    return _find_labeled(page, _NAME_LABEL, lambda v: 2 <= len(v) <= 40)
