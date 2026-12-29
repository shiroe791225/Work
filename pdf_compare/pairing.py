"""頁面配對：先比圖號，再比內容相似度，最後才依頁序。"""

from __future__ import annotations

from collections import Counter
from dataclasses import dataclass

import cv2
import numpy as np

from .reader import PageInfo, PdfDocument, normalize

MIN_SIMILARITY = 0.35
# 兩頁都有圖號但不同時，需非常相似才視為「改圖號」，否則當成不同圖
MIN_SIMILARITY_RENUMBERED = 0.85
_THUMB = 256


@dataclass
class PagePair:
    a: PageInfo | None
    b: PageInfo | None
    basis: str  # 配對依據，會寫入報告供人工複核


def pair_pages(doc_a: PdfDocument, doc_b: PdfDocument, mode: str = "auto",
               manual: list[tuple[int, int]] | None = None) -> list[PagePair]:
    """回傳配對結果；沒有對應頁者另一側為 None。manual 為 1 起算頁碼。"""
    if manual:
        return _finish(doc_a, doc_b, {a - 1: (b - 1, "人工指定") for a, b in manual})
    if mode == "order":
        count = min(len(doc_a.pages), len(doc_b.pages))
        return _finish(doc_a, doc_b, {i: (i, "頁序") for i in range(count)})

    matched: dict[int, tuple[int, str]] = {}

    # 1) 圖號(兩側都唯一才採用)
    nos_a, nos_b = _unique_sheet_nos(doc_a.pages), _unique_sheet_nos(doc_b.pages)
    for no, i in nos_a.items():
        if no in nos_b:
            matched[i] = (nos_b[no], "圖號相同")

    # 2) 內容相似度
    rest_a = [p for p in doc_a.pages if p.index not in matched]
    used_b = {j for j, _ in matched.values()}
    rest_b = [p for p in doc_b.pages if p.index not in used_b]
    if len(doc_a.pages) == len(doc_b.pages) == 1 and rest_a:
        return _finish(doc_a, doc_b, {0: (0, "單頁對單頁")})
    if rest_a and rest_b:
        thumbs_a = {p.index: _thumbnail(doc_a, p) for p in rest_a}
        thumbs_b = {p.index: _thumbnail(doc_b, p) for p in rest_b}
        scores = []
        for pa in rest_a:
            for pb in rest_b:
                score = _similarity(pa, pb, thumbs_a[pa.index], thumbs_b[pb.index])
                # 頁序僅作為同分時的依據(同一套圖的圖框、版面通常很像)
                order = abs(pa.index - pb.index) / max(len(doc_a.pages), len(doc_b.pages))
                scores.append((score - 0.05 * order, score, pa.index, pb.index))
        scores.sort(key=lambda s: (-s[0], s[2], s[3]))
        used_b = set(used_b)
        for _, score, i, j in scores:
            no_a, no_b = doc_a.pages[i].sheet_no, doc_b.pages[j].sheet_no
            renumbered = bool(no_a and no_b) and normalize(no_a) != normalize(no_b)
            if i in matched or j in used_b or score < (MIN_SIMILARITY_RENUMBERED if renumbered else MIN_SIMILARITY):
                continue
            matched[i] = (j, f"內容相似度 {score:.0%}" + (f",圖號不同({no_a} / {no_b})" if renumbered else ""))
            used_b.add(j)
    return _finish(doc_a, doc_b, matched)


def _finish(doc_a: PdfDocument, doc_b: PdfDocument, matched: dict[int, tuple[int, str]]) -> list[PagePair]:
    pairs = []
    for page in doc_a.pages:
        if page.index in matched:
            j, basis = matched[page.index]
            pairs.append(PagePair(page, doc_b.pages[j], basis))
        else:
            pairs.append(PagePair(page, None, "新版無對應頁"))
    used = {j for j, _ in matched.values()}
    pairs += [PagePair(None, p, "基準版無對應頁") for p in doc_b.pages if p.index not in used]
    return pairs


def _unique_sheet_nos(pages: list[PageInfo]) -> dict[str, int]:
    counts = Counter(normalize(p.sheet_no) for p in pages if p.sheet_no)
    return {normalize(p.sheet_no): p.index for p in pages if p.sheet_no and counts[normalize(p.sheet_no)] == 1}


def _thumbnail(doc: PdfDocument, page: PageInfo) -> np.ndarray:
    """縮圖墨跡密度，供影像相似度使用。"""
    image = doc.render(page.index, 768 / max(page.width, page.height))
    ink = (image < 225).astype(np.float32)
    small = cv2.resize(ink, (_THUMB, _THUMB), interpolation=cv2.INTER_AREA)
    small = cv2.GaussianBlur(small, (0, 0), 1.5)
    small -= small.mean()
    norm = float(np.linalg.norm(small))
    return small / norm if norm else small


def _similarity(pa: PageInfo, pb: PageInfo, ta: np.ndarray, tb: np.ndarray) -> float:
    if not ta.any() and not tb.any():
        return 1.0  # 兩頁皆空白
    image = max(0.0, float((ta * tb).sum()))
    if not (pa.has_text and pb.has_text):
        return image
    ca, cb = Counter(s.key for s in pa.segments), Counter(s.key for s in pb.segments)
    text = 2 * sum((ca & cb).values()) / (sum(ca.values()) + sum(cb.values()))
    return 0.6 * text + 0.4 * image
