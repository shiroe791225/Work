"""掃描檔/文字轉線條頁面的 OCR。模型隨 rapidocr 套件安裝，全程離線。

可靠性設計(工程數字讀錯的代價很高):
- 不使用內建的 180° 翻轉判斷：它會把「95」倒過來讀成「56」，且信心值仍接近 1。
- 每段文字以兩種取樣各讀一次，結果不同或信心偏低者標為「存疑」，由報告提示人工核對。
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field
from typing import Callable

import cv2
import numpy as np

from .reader import Box, Char, PageInfo, PdfDocument, Segment, find_sheet_name, find_sheet_no, loose_key, normalize
from .s2t import TABLE

OCR_DPI = 200
MAX_OCR_PIXELS = 60_000_000
TILE, OVERLAP = 1100, 200
MIN_SCORE = 0.5  # 低於此值視為雜訊(圖案、剖面線)
SURE_SCORE = 0.9


class OcrUnavailable(Exception):
    """OCR 套件無法載入；訊息可直接顯示給使用者。"""


@dataclass
class Layout:
    """已轉正的版面(pt)，供數量表擷取使用。"""

    segments: list[Segment]
    chars: list[Char]
    lines: list[Box] = field(default_factory=list)  # 影像中偵測到的格線


class OcrEngine:
    def __init__(self) -> None:
        try:
            from rapidocr import RapidOCR
            from rapidocr.ch_ppocr_rec import TextRecInput
        except ImportError as exc:
            raise OcrUnavailable(f"OCR 套件無法載入({exc})。請執行 pip install -r requirements.txt;"
                                 "Windows 另需安裝 Microsoft Visual C++ 可轉散發套件。") from exc
        self._engine = RapidOCR(params={"Global.log_level": "error", "Global.max_side_len": 2 * TILE})
        self._engine(np.full((64, 64, 3), 255, np.uint8), use_det=False, use_cls=False, use_rec=True)  # 載入辨識模型
        self._input = TextRecInput

    def detect(self, image: np.ndarray) -> list[np.ndarray]:
        result = self._engine(image, use_det=True, use_cls=False, use_rec=False)
        return [] if result.boxes is None else [np.asarray(b, dtype=np.float32) for b in result.boxes]

    def recognize(self, crops: list[np.ndarray]) -> list[tuple[str, float]]:
        if not crops:
            return []
        result = self._engine.text_rec(self._input(img=crops))
        return [(t.translate(TABLE), float(s)) for t, s in zip(result.txts or [], result.scores)]


def apply_ocr(doc: PdfDocument, engine: OcrEngine, every_page: bool = False,
              progress: Callable[[str], None] = lambda message: None) -> None:
    """對沒有文字層的頁面做 OCR;every_page 時所有頁面都做，只補上文字層沒有的文字。"""
    targets = [p for p in doc.pages if every_page or not p.has_text]
    for number, page in enumerate(targets, 1):
        progress(f"OCR 辨識 {number}/{len(targets)}(第 {page.number} 頁):{doc.name}")
        _ocr_page(doc, page, engine)


def _ocr_page(doc: PdfDocument, page: PageInfo, engine: OcrEngine) -> None:
    scale = min(OCR_DPI / 72, math.sqrt(MAX_OCR_PIXELS / (page.width * page.height)))
    image = doc.render(page.index, scale)
    keep_text = page.has_text
    # 有文字層的頁面是向量圖，不會歪斜；轉正反而會讓兩種座標對不起來
    angle = 0.0 if keep_text else _skew(image)
    height, width = image.shape
    matrix = np.eye(3)
    if angle:
        matrix[:2] = cv2.getRotationMatrix2D((width / 2, height / 2), angle, 1)
        image = cv2.warpAffine(image, matrix[:2], (width, height), flags=cv2.INTER_CUBIC, borderValue=255)

    found = _read(image, engine)
    straight = [
        Segment(text, tuple(v / scale for v in rect), max(size / scale, 1.0), ocr=True, uncertain=uncertain,
                vertical=vertical)
        for text, rect, size, uncertain, vertical in found
    ]
    existing = page.segments if keep_text else []
    straight = [s for s in straight if not any(_covers(e.bbox, s.bbox) for e in existing)]
    chars = [c for s in straight for c in _spread(s)]
    page.ocr_count = len(straight)
    page.ocr_uncertain = sum(s.uncertain for s in straight)
    lines = [tuple(v / scale for v in line) for line in _ruling_lines(image)]
    if keep_text:
        page.segments = existing + straight
        page.chars = page.chars + chars
        page.layout = Layout(page.segments, page.chars, lines) if straight else None
    else:
        page.layout = Layout(straight, chars, lines)
        inverse = np.linalg.inv(matrix)
        page.segments = [_transform(s, inverse, scale) for s in straight] if angle else straight
        page.chars = chars
    page.sheet_no = page.sheet_no or find_sheet_no(page)
    page.sheet_name = page.sheet_name or find_sheet_name(page)


def _covers(existing: Box, new: Box) -> bool:
    """既有文字已涵蓋 OCR 文字框的一部分，視為同一段。"""
    dx = min(existing[2], new[2]) - max(existing[0], new[0])
    dy = min(existing[3], new[3]) - max(existing[1], new[1])
    if dx <= 0 or dy <= 0:
        return False
    area = min((existing[2] - existing[0]) * (existing[3] - existing[1]), (new[2] - new[0]) * (new[3] - new[1]))
    return dx * dy > 0.4 * area


def _transform(seg: Segment, matrix: np.ndarray, scale: float) -> Segment:
    x0, y0, x1, y1 = (v * scale for v in seg.bbox)
    cx, cy, _ = matrix @ np.array([(x0 + x1) / 2, (y0 + y1) / 2, 1])
    w, h = (x1 - x0) / 2, (y1 - y0) / 2
    box = tuple(float(v / scale) for v in (cx - w, cy - h, cx + w, cy + h))
    return Segment(seg.text, box, seg.size, seg.ocr, seg.uncertain, seg.vertical)


def _spread(seg: Segment) -> list[Char]:
    """依字寬把整段文字攤到各字元，讓跨欄的文字框仍可分配到正確儲存格。"""
    weights = [0.3 if c.isspace() else 0.55 if ord(c) < 0x2E80 else 1.0 for c in seg.text]
    total = sum(weights)
    x0, y0, x1, y1 = seg.bbox
    result, at, space = [], 0.0, False
    for char, weight in zip(seg.text, weights):
        a, b = at / total, (at + weight) / total
        at += weight
        if char.isspace():
            space = True
            continue
        if seg.vertical:
            box = (x0, y1 - b * (y1 - y0), x1, y1 - a * (y1 - y0))
        else:
            box = (x0 + a * (x1 - x0), y0, x0 + b * (x1 - x0), y1)
        result.append(Char(f" {char}" if space else char, box, seg.uncertain))
        space = False
    return result


# ---- 影像前處理 ----


def _skew(image: np.ndarray) -> float:
    """由長直線估計歪斜角(度)。找不到足夠直線或角度過小時回傳 0。"""
    factor = min(1.0, 2000 / max(image.shape))
    small = cv2.resize(image, None, fx=factor, fy=factor, interpolation=cv2.INTER_AREA)
    ink = (small < 200).astype(np.uint8) * 255
    lines = cv2.HoughLinesP(ink, 1, np.pi / 3600, 150, minLineLength=max(small.shape) // 8, maxLineGap=6)
    if lines is None:
        return 0.0
    angles, lengths = [], []
    for x0, y0, x1, y1 in np.asarray(lines).reshape(-1, 4):
        angle = math.degrees(math.atan2(int(y1) - int(y0), int(x1) - int(x0)))
        angle = (angle + 45) % 90 - 45  # 水平與垂直線一併使用
        if abs(angle) <= 5:
            angles.append(angle)
            lengths.append(math.hypot(int(x1) - int(x0), int(y1) - int(y0)))
    if not angles:
        return 0.0
    order = np.argsort(angles)
    cumulative = np.cumsum(np.array(lengths)[order])
    median = float(np.array(angles)[order][np.searchsorted(cumulative, cumulative[-1] / 2)])
    return median if abs(median) >= 0.05 else 0.0


def _ruling_lines(image: np.ndarray) -> list[Box]:
    """找出水平/垂直長線，供重建表格格線。座標為像素。"""
    ink = (image < 200).astype(np.uint8)
    length = 45  # 約 6 mm;長於一般字高，避免把筆畫當格線
    lines: list[Box] = []
    for horizontal in (True, False):
        kernel = np.ones((1, length) if horizontal else (length, 1), np.uint8)
        # 先垂直於線方向加粗 1 px,容許掃描線條的鋸齒
        thick = cv2.dilate(ink, np.ones((3, 1) if horizontal else (1, 3), np.uint8))
        mask = cv2.morphologyEx(thick, cv2.MORPH_OPEN, kernel)
        count, _, stats, _ = cv2.connectedComponentsWithStats(mask, connectivity=8)
        for x, y, w, h, _ in stats[1:count]:
            if horizontal and h <= 14:
                lines.append((float(x), y + h / 2, float(x + w), y + h / 2))
            elif not horizontal and w <= 14:
                lines.append((x + w / 2, float(y), x + w / 2, float(y + h)))
    return lines


# ---- 偵測與辨識 ----


def _read(image: np.ndarray, engine: OcrEngine) -> list[tuple[str, Box, float, bool, bool]]:
    """回傳 (文字, 外框, 字高, 存疑, 直向)。"""
    rects: list[Box] = []
    slanted: list[np.ndarray] = []
    height, width = image.shape
    step = TILE - OVERLAP
    for top in range(0, max(height - OVERLAP, 1), step):
        for left in range(0, max(width - OVERLAP, 1), step):
            tile = image[top:top + TILE, left:left + TILE]
            if np.count_nonzero(tile < 200) < 20:
                continue
            for quad in engine.detect(cv2.cvtColor(tile, cv2.COLOR_GRAY2BGR)):
                quad = quad + np.float32([left, top])
                if _is_slanted(quad):
                    slanted.append(quad)
                else:
                    rects.append((*(float(v) for v in quad.min(0)), *(float(v) for v in quad.max(0))))
    rects = _merge(rects)
    rects += [r for r in _glyph_groups(image) if not any(_covers(e, r) for e in rects + _quad_boxes(slanted))]

    results = []
    readings = _recognize_rects(image, rects, engine)
    for rect, (text, score, agreed, vertical) in zip(rects, readings):
        if _is_noise(text, score):
            continue
        size = 0.75 * ((rect[2] - rect[0]) if vertical else (rect[3] - rect[1]))
        results.append((text, rect, size, not agreed or score < SURE_SCORE, vertical))

    crops = [_straighten(image, quad) for quad in slanted]
    for quad, crop, (text, score) in zip(slanted, crops, engine.recognize(crops)):
        box = (*(float(v) for v in quad.min(0)), *(float(v) for v in quad.max(0)))
        if not _is_noise(text, score) and not any(_covers(r, box) for r in rects):
            results.append((text, box, 0.75 * crop.shape[0], True, False))  # 斜向文字只讀一次，一律存疑
    return results


def _quad_boxes(quads: list[np.ndarray]) -> list[Box]:
    return [(*(float(v) for v in q.min(0)), *(float(v) for v in q.max(0))) for q in quads]


def _glyph_groups(image: np.ndarray) -> list[Box]:
    """偵測模型會漏掉零星的小數字(尺寸標註)；以字元大小的連通塊補找候選框。"""
    ink = (image < 200).astype(np.uint8)
    count, labels, stats, _ = cv2.connectedComponentsWithStats(ink, connectivity=8)
    x, y, w, h, area = stats.T
    glyph = (np.maximum(w, h) >= 12) & (np.maximum(w, h) <= 48) & (np.minimum(w, h) >= 3) & (area >= 20)
    glyph[0] = False
    mask = glyph[labels].astype(np.uint8)
    boxes: list[Box] = []
    for kernel in (np.ones((1, 15), np.uint8), np.ones((15, 1), np.uint8)):
        n, _, groups, _ = cv2.connectedComponentsWithStats(cv2.dilate(mask, kernel), connectivity=8)
        px, py = kernel.shape[1] // 2, kernel.shape[0] // 2
        for gx, gy, gw, gh, _ in groups[1:n]:
            gw, gh = gw - 2 * px, gh - 2 * py
            # 水平群組取橫長者、垂直群組取直長者；單一字元由水平群組負責
            if min(gw, gh) > 48 or max(gw, gh) > 400 or (px == 0) != (gh > 1.6 * gw and gh > 30):
                continue
            boxes.append((float(gx + px - 3), float(gy + py - 3), float(gx + px + gw + 3), float(gy + py + gh + 3)))
    return _merge([(max(a, 0.0), max(b, 0.0), c, d) for a, b, c, d in boxes])


def _is_noise(text: str, score: float) -> bool:
    return score < MIN_SCORE or not any(c.isalnum() for c in normalize(text))


def _is_slanted(quad: np.ndarray) -> bool:
    dx, dy = quad[1] - quad[0]
    angle = abs((math.degrees(math.atan2(float(dy), float(dx))) + 45) % 90 - 45)
    long_side = max(np.linalg.norm(quad[1] - quad[0]), np.linalg.norm(quad[2] - quad[1]))
    return angle > 8 and long_side > 40


def _merge(rects: list[Box]) -> list[Box]:
    """合併因切塊重疊而重複或被切斷的文字框。"""
    merged: list[Box] = []
    for rect in sorted(rects, key=lambda r: -(r[2] - r[0]) * (r[3] - r[1])):
        while True:
            for i, other in enumerate(merged):
                dx = min(rect[2], other[2]) - max(rect[0], other[0])
                dy = min(rect[3], other[3]) - max(rect[1], other[1])
                if dx <= 0 or dy <= 0:
                    continue
                along_x = dy > 0.6 * max(rect[3] - rect[1], other[3] - other[1])
                along_y = dx > 0.6 * max(rect[2] - rect[0], other[2] - other[0])
                inside = dx * dy > 0.7 * min((rect[2] - rect[0]) * (rect[3] - rect[1]),
                                             (other[2] - other[0]) * (other[3] - other[1]))
                if inside or (along_x and dx > 6) or (along_y and dy > 6):
                    rect = (min(rect[0], other[0]), min(rect[1], other[1]),
                            max(rect[2], other[2]), max(rect[3], other[3]))
                    del merged[i]
                    break
            else:
                break
        merged.append(rect)
    return merged


def _straighten(image: np.ndarray, quad: np.ndarray) -> np.ndarray:
    w = max(int(np.linalg.norm(quad[1] - quad[0])), 4)
    h = max(int(np.linalg.norm(quad[2] - quad[1])), 4)
    target = np.float32([[0, 0], [w, 0], [w, h], [0, h]])
    crop = cv2.warpPerspective(image, cv2.getPerspectiveTransform(quad, target), (w, h), borderValue=255)
    if h > 1.5 * w:
        crop = np.rot90(crop, -1)
    return cv2.cvtColor(np.ascontiguousarray(crop), cv2.COLOR_GRAY2BGR)


def _recognize_rects(image: np.ndarray, rects: list[Box], engine: OcrEngine) -> list[tuple[str, float, bool, bool]]:
    """每框讀兩次(原框、放大並外擴)，回傳 (文字, 分數, 兩次一致, 直向)。"""
    # (方向, 排序加分):窄框可能是單一直立字元，也可能是直向尺寸標註。
    # 製圖慣例為由下往上讀，因此優先於由上往下。
    jobs: list[tuple[int, str, float]] = []
    crops: list[np.ndarray] = []
    for index, rect in enumerate(rects):
        aspect = (rect[3] - rect[1]) / max(rect[2] - rect[0], 1)
        options = [("up", 0.0)]
        if aspect > 1.15:
            # 直立單字約為 1–2.2 倍高；更窄長者幾乎必為直向文字
            options = [("up", 0.1 if aspect < 1.9 else -0.3), ("cw", 0.05), ("ccw", -0.2)]
        for turn, bonus in options:
            for variant in (0, 1):
                jobs.append((index, turn, bonus))
                crops.append(_crop(image, rect, turn, variant))
    outputs = engine.recognize(crops)

    best: list[tuple[float, tuple[str, float, bool, bool]]] = [(-9.0, ("", 0.0, False, False))] * len(rects)
    for k in range(0, len(jobs), 2):
        index, turn, bonus = jobs[k]
        (text_a, score_a), (text_b, score_b) = outputs[k], outputs[k + 1]
        agreed = loose_key(text_a) == loose_key(text_b)
        text, score = (text_a, score_a) if score_a >= score_b else (text_b, score_b)
        rank = (score_a + score_b) / 2 + bonus - (0 if agreed else 0.1)
        if rank > best[index][0]:
            best[index] = (rank, (text.strip(), score, agreed, turn != "up"))
    return [value for _, value in best]


def _crop(image: np.ndarray, rect: Box, turn: str, variant: int) -> np.ndarray:
    pad = 0 if variant == 0 else 3
    x0, y0 = max(int(rect[0]) - pad, 0), max(int(rect[1]) - pad, 0)
    x1, y1 = int(math.ceil(rect[2])) + pad, int(math.ceil(rect[3])) + pad
    crop = image[y0:max(y1, y0 + 2), x0:max(x1, x0 + 2)]
    if turn == "cw":
        crop = np.rot90(crop, -1)
    elif turn == "ccw":
        crop = np.rot90(crop, 1)
    if variant == 1:
        crop = cv2.resize(crop, None, fx=1.6, fy=1.6, interpolation=cv2.INTER_CUBIC)
    # 過短的框補白，避免單一數字被拉寬變形
    h, w = crop.shape
    if w < 1.5 * h:
        side = int(0.75 * h - w / 2) + 1
        crop = cv2.copyMakeBorder(crop, 0, 0, side, side, cv2.BORDER_CONSTANT, value=255)
    return cv2.cvtColor(np.ascontiguousarray(crop), cv2.COLOR_GRAY2BGR)

