#!/usr/bin/env python3
"""엄마표학습지 — 카드 커버 썸네일(몬스터디 v3 스타일 · 볼드 타이포) 생성 스크립트

  python3 tools/build_covers.py            # 18종 전부 → assets/covers/<id>.webp (1400×960)
  python3 tools/build_covers.py --only hanja-6-2
  python3 tools/build_covers.py --out /tmp/cover_test

디자인 규칙 (어린이 눈높이 3색 역할 분담 · 몬스터디 v3 타이포 기준)
  · 공통: 순백 #FFFFFF · 차콜 #222222 본문 · 연회색 #767676 보조 글자
  · 과목별 3색 (썸네일에서만 구분 · 검정 배경 0개, 모두 밝고 산뜻한 톤)
      수학(math)        = 클린 블루  #2563EB · 연틴트 #EFF6FF
      한자(hanja)       = 프레시 그린 #16A34A · 연틴트 #F0FDF4
      한글·수학(today)·EBS(ebs) = 웜 코랄/오렌지 #EA580C · 연틴트 #FFF7ED
  · 1400×960 (가로형 35:24 ≈ 700:480). 카드 CSS `.card-thumb { aspect-ratio: 700 / 480; }` 와 짝.
  · 표지 3가지 변주를 카드 순서에 맞춰 번갈아 배치 (모두 과목 색이 주인공)
      solid = 과목 컬러 솔리드 + 화이트 볼드 타이포 (강조 단어는 연틴트)
      tint  = 과목 연틴트 배경 + 과목 컬러 굵은 타이포
      line  = 퓨어 화이트 + 과목 컬러 라인 프레임 + 차콜 타이포 + 컬러 한 단어
  · 구도: ① 상단 좌측 작은 각진 배지(getbbox 픽셀 정중앙) ② 중앙~하단 거대한 2줄 헤드라인
           (한 단어만 반전 컬러 강조 · 자간 -2% · 장평 98%) ③ 수채화 삽화는 우측 깔끔한 프레임
  · 한자 급수별(6종): 초대형 2×3 글자(Noto Serif KR Black) + 아래 한 줄 카피
  · 원래 A4 학습지 미리보기(assets/thumbs·assets/previews)는 건드리지 않는다.
    카드 썸네일은 이 스크립트가 만드는 assets/covers/<id>.webp 를 쓴다.

한자 글리프(□ 깨짐) 방지
  · 한자는 Noto Serif KR(가변 폰트)만 사용하고, 그리기 전에 글자별로 폰트 cmap에 있는지 확인한다.
  · 확인되지 않은 글자가 있으면 그리지 않고 오류로 멈춘다.

새 회차를 추가할 때
  1) 아래 SPECS에 그 id의 항목을 넣는다 (variant A/B/C · 배지 · 헤드라인 · 한자 6자 등).
  2) python3 tools/build_covers.py --only <id>
  3) materials.json 항목에 "cover": "assets/covers/<id>.webp" 를 추가한다.
  · 'today' 분류는 assets/pdf/<id>.pdf 첫 쪽에 박힌 삽화를 자동으로 꺼내 쓴다.
    PDF에 삽화가 없으면 assets/play/<id>-illustration.webp → assets/play/<id>-illus.webp 순으로 찾는다.
"""
from __future__ import annotations

import argparse
import io
import json
import sys
from functools import lru_cache
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent          # sites/today-study
FONTS = ROOT.parent.parent / 'fonts'                    # /workspace/fonts
OUT_DEFAULT = ROOT / 'assets' / 'covers'

S = 2                    # 2배로 그린 뒤 LANCZOS로 줄여 획·곡선을 매끄럽게
W, H = 1400, 960

# ── 팔레트 (어린이 눈높이 3색: 블루 · 그린 · 오렌지) ─────────────────────────
WHITE = (255, 255, 255)
CHAR = (34, 34, 34)             # #222222 차콜 본문
MUTED = (118, 118, 118)         # #767676
LINE = (229, 229, 229)          # #E5E5E5


def _mix(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


# 과목별 3색 — main(대표 컬러) · strong(진한 톤) · grad_light(솔리드 그라데이션 밝은 쪽)
#                tint(연한 틴트 배경) · light(강조 단어용 옅은 톤) · ring(옅은 라인/워드마크)
SUBJECTS = {
    'math':  dict(main=(37, 99, 235),  strong=(29, 78, 216),  grad_light=(59, 130, 246),
                  tint=(239, 246, 255), light=(191, 219, 254), ring=(147, 197, 253)),   # #2563EB
    'hanja': dict(main=(22, 163, 74),  strong=(21, 128, 61),  grad_light=(34, 197, 94),
                  tint=(240, 253, 244), light=(187, 247, 208), ring=(134, 239, 172)),   # #16A34A
    'today': dict(main=(234, 88, 12),  strong=(194, 65, 12),  grad_light=(251, 146, 60),
                  tint=(255, 247, 237), light=(254, 215, 170), ring=(253, 186, 116)),   # #EA580C
    'ebs':   dict(main=(234, 88, 12),  strong=(194, 65, 12),  grad_light=(251, 146, 60),
                  tint=(255, 247, 237), light=(254, 215, 170), ring=(253, 186, 116)),   # #EA580C
}
KIND_SUBJECT = {'today': 'today', 'hanja': 'hanja', 'ebs': 'ebs', 'math': 'math'}

_PRET_FILE = {'Black': 'Black', 'ExtraBold': 'ExtraBold', 'Bold': 'Bold',
              'SemiBold': 'SemiBold', 'Medium': 'Medium'}
PRET = FONTS / 'Pretendard-{}.otf'
SERIF = FONTS / 'NotoSerifKR.ttf'

TRACKING = -0.02   # 자간 -2%
HSCALE = 0.98      # 장평 98%


def sc(v: float) -> int:
    """디자인 px → S배 캔버스 px."""
    return int(round(v * S))


def bx(b) -> list[int]:
    return [int(round(v * S)) for v in b]


# ── 글꼴 ────────────────────────────────────────────────────────────────────
@lru_cache(maxsize=None)
def _cmap(path: str) -> frozenset[int]:
    from fontTools.ttLib import TTFont
    f = TTFont(path, fontNumber=0, lazy=True)
    keys = frozenset(f.getBestCmap().keys())
    f.close()
    return keys


def assert_glyphs(text: str, path: Path, label: str):
    cmap = _cmap(str(path))
    missing = sorted({ch for ch in text if ch.strip() and ord(ch) not in cmap})
    if missing:
        raise SystemExit(f'[글리프 없음] {label} "{text}" — {path.name}에 없는 글자: {" ".join(missing)}')


@lru_cache(maxsize=None)
def pf(weight: str, size: int) -> ImageFont.FreeTypeFont:
    path = Path(str(PRET).format(_PRET_FILE[weight]))
    return ImageFont.truetype(str(path), sc(size))


@lru_cache(maxsize=None)
def sf(size: int, wght: int = 900) -> ImageFont.FreeTypeFont:
    f = ImageFont.truetype(str(SERIF), sc(size))
    f.set_variation_by_axes([wght])
    return f


# ── 글자 렌더 (자간 -2% · 장평 98% · getbbox 기준 정렬) ─────────────────────
def render_runs(runs, font, size, tracking=TRACKING, hscale=HSCALE, stroke_width=0, stroke_fill=None):
    """runs=[(text, rgb), ...] → 잉크(getbbox)만 잘라낸 RGBA 이미지."""
    text = ''.join(t for t, _ in runs)
    colors = []
    for t, c in runs:
        colors += [c] * len(t)
    track_px = tracking * size * S
    adv = [font.getlength(ch) for ch in text]
    total = sum(adv) + track_px * max(0, len(text) - 1)
    pad = int(size * S * 1.1) + stroke_width * S + 4
    layer = Image.new('RGBA', (int(total) + pad * 2, int(size * S * 2.6) + pad * 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    x = float(pad)
    base_y = pad + int(size * S * 1.35)
    for i, ch in enumerate(text):
        if not ch.isspace():
            kw = {}
            if stroke_width:
                kw = dict(stroke_width=sc(stroke_width), stroke_fill=stroke_fill)
            d.text((x, base_y), ch, font=font, fill=colors[i], anchor='ls', **kw)
        x += adv[i] + track_px
    bbox = layer.getbbox()
    if bbox is None:
        raise ValueError(f'빈 텍스트: {text!r}')
    crop = layer.crop(bbox)
    if hscale != 1.0:
        crop = crop.resize((max(1, int(round(crop.width * hscale))), crop.height), Image.LANCZOS)
    return crop


def text_width(text: str, font, size: int, tracking=TRACKING, hscale=HSCALE) -> float:
    track_px = tracking * size * S
    advance = sum(font.getlength(ch) for ch in text) + track_px * max(0, len(text) - 1)
    return advance * hscale / S


def fit_font(weight: str, text: str, max_w: float, max_size: int, min_size: int = 28):
    s = max_size
    while s > min_size:
        f = pf(weight, s)
        if text_width(text, f, s) <= max_w:
            return f, s
        s -= 1
    return pf(weight, min_size), min_size


def key_runs(text: str, base, accent, key: str | None = None):
    if not key or key not in text:
        return [(text, base)]
    i = text.index(key)
    out = []
    if i > 0:
        out.append((text[:i], base))
    out.append((key, accent))
    if i + len(key) < len(text):
        out.append((text[i + len(key):], base))
    return out


def put_ink(img: Image.Image, ink: Image.Image, x: float, y: float):
    """잉크 이미지의 좌상단을 (x, y) 디자인 px에 정확히 붙인다."""
    px, py = sc(x), sc(y)
    # 캔버스 밖으로 잘려 나가지 않게 안전 클리핑
    pw, ph = ink.size
    cx0, cy0 = max(0, px), max(0, py)
    cx1, cy1 = min(img.width, px + pw), min(img.height, py + ph)
    if cx1 <= cx0 or cy1 <= cy0:
        return
    part = ink.crop((cx0 - px, cy0 - py, cx1 - px, cy1 - py))
    img.alpha_composite(part, (cx0, cy0))


def put_ink_bottom(img, ink, x, bottom_y):
    put_ink(img, ink, x, bottom_y - ink.height / S)


def put_ink_right(img, ink, right_x, top_y):
    put_ink(img, ink, right_x - ink.width / S, top_y)


# ── 도형 ────────────────────────────────────────────────────────────────────
def gradient_bg(c1, c2, diag=0.55) -> Image.Image:
    ys = np.linspace(0, 1, H * S)[:, None]
    xs = np.linspace(0, 1, W * S)[None, :]
    t = np.clip(xs * diag + ys * (1 - diag), 0, 1)
    arr = np.zeros((H * S, W * S, 3), np.float64)
    for i in range(3):
        arr[:, :, i] = c1[i] + (c2[i] - c1[i]) * t
    return Image.fromarray(arr.astype('uint8'), 'RGB').convert('RGBA')


def overlay(img: Image.Image, fn) -> Image.Image:
    ov = Image.new('RGBA', img.size, (0, 0, 0, 0))
    fn(ImageDraw.Draw(ov))
    return Image.alpha_composite(img, ov)


# ── 표지 변주 3종 (과목 색을 받아 색만 바꿔 끼운다) ─────────────────────────
VARIANTS = ('solid', 'tint', 'line')


def variant_style(variant: str, pal: dict) -> dict:
    if variant == 'solid':      # 과목 컬러 솔리드 + 화이트 볼드 타이포
        return dict(
            badge_bg=WHITE, badge_fg=pal['main'], base=WHITE, accent=pal['light'],
            muted=pal['light'], word=_mix(pal['tint'], WHITE, .45),
            mat=WHITE, mat_outline=None, illus_shadow=True,
        )
    if variant == 'tint':       # 과목 연틴트 배경 + 과목 컬러 굵은 타이포
        return dict(
            badge_bg=pal['main'], badge_fg=WHITE, base=pal['strong'], accent=pal['main'],
            muted=pal['strong'], word=pal['ring'],
            mat=WHITE, mat_outline=None, illus_shadow=True,
        )
    if variant == 'line':       # 퓨어 화이트 + 과목 컬러 라인 프레임 + 차콜 타이포 + 컬러 한 단어
        return dict(
            badge_bg=pal['main'], badge_fg=WHITE, base=CHAR, accent=pal['main'],
            muted=MUTED, word=MUTED,
            mat=WHITE, mat_outline=pal['main'], illus_shadow=False,
        )
    raise SystemExit(f'알 수 없는 표지 변주: {variant}')


def make_bg(variant: str, pal: dict) -> Image.Image:
    if variant == 'solid':
        img = gradient_bg(pal['grad_light'], pal['strong'])
        img = overlay(img, lambda d: (
            d.ellipse(bx((1140 - 340, 170 - 340, 1140 + 340, 170 + 340)), outline=(255, 255, 255, 36), width=sc(4)),
            d.ellipse(bx((110 - 260, 880 - 260, 110 + 260, 880 + 260)), outline=(255, 255, 255, 24), width=sc(4)),
        ))
    elif variant == 'tint':
        img = Image.new('RGBA', (W * S, H * S), pal['tint'] + (255,))
        img = overlay(img, lambda d: (
            d.ellipse(bx((1180 - 330, 120 - 330, 1180 + 330, 120 + 330)), fill=pal['light'] + (150,)),
            d.ellipse(bx((-30 - 240, 950 - 240, -30 + 240, 950 + 240)), fill=pal['light'] + (110,)),
            d.ellipse(bx((1180 - 214, 120 - 214, 1180 + 214, 120 + 214)), outline=pal['main'] + (70,), width=sc(4)),
        ))
    else:
        img = Image.new('RGBA', (W * S, H * S), WHITE + (255,))
        img = overlay(img, lambda d: (
            d.ellipse(bx((1180 - 300, 120 - 300, 1180 + 300, 120 + 300)), fill=pal['tint']),
            d.ellipse(bx((-20 - 200, 950 - 200, -20 + 200, 950 + 200)), fill=pal['light'] + (150,)),
        ))
        img = overlay(img, lambda d: d.rounded_rectangle(
            bx((22, 22, W - 22, H - 22)), radius=sc(30), outline=pal['main'], width=sc(5)))
    return img


# ── 부품 ────────────────────────────────────────────────────────────────────
def draw_badge(img: Image.Image, x: float, y: float, text: str, bg, fg,
               size=36, pad_x=22, pad_y=13, radius=8):
    """상단 좌측 작은 각진 배지 — 글자는 getbbox 기준 픽셀 정중앙."""
    assert_glyphs(text, Path(str(PRET).format('Bold')), '배지')
    font = pf('Bold', size)
    ink = render_runs([(text, fg)], font, size, tracking=-0.01, hscale=1.0)
    iw, ih = ink.width / S, ink.height / S
    bw, bh = iw + pad_x * 2, ih + pad_y * 2
    d = ImageDraw.Draw(img)
    d.rounded_rectangle(bx((x, y, x + bw, y + bh)), radius=sc(radius), fill=bg)
    put_ink(img, ink, x + (bw - iw) / 2, y + (bh - ih) / 2)
    return bw, bh


def draw_wordmark(img: Image.Image, V: dict):
    color = V['word']
    text = '엄마표학습지'
    assert_glyphs(text, Path(str(PRET).format('Bold')), '워드마크')
    font = pf('Bold', 26)
    ink = render_runs([(text, color)], font, 26, tracking=0.06, hscale=1.0)
    put_ink_bottom(img, ink, W - 84 - ink.width / S, 918)


def draw_wordmark_center(img: Image.Image, V: dict, bottom=918):
    """수학(정중앙 정렬) 커버용 — 워드마크를 가로 정중앙에 놓는다."""
    color = V['word']
    text = '엄마표학습지'
    assert_glyphs(text, Path(str(PRET).format('Bold')), '워드마크')
    font = pf('Bold', 26)
    ink = render_runs([(text, color)], font, 26, tracking=0.06, hscale=1.0)
    put_ink_bottom(img, ink, W / 2 - ink.width / S / 2, bottom)


def draw_timeline(img: Image.Image, x: float, cy: float, width: float, color, bg):
    """EBS 한국사용 타임라인 라인 아이콘 (가운데 노드 채움)."""
    d = ImageDraw.Draw(img)
    th = 6
    d.rounded_rectangle(bx((x, cy - th / 2, x + width, cy + th / 2)), radius=sc(th / 2), fill=color)
    r = 12
    for i, cxp in enumerate((x + r, x + width / 2, x + width - r)):
        d.ellipse(bx((cxp - r, cy - r, cxp + r, cy + r)), fill=color)
        if i != 1:
            ri = r - 6
            d.ellipse(bx((cxp - ri, cy - ri, cxp + ri, cy + ri)), fill=bg)


def paste_illustration(img: Image.Image, illus: Image.Image, box, radius=40, mat=12,
                       mat_color=WHITE, mat_outline=None, shadow=True):
    x0, y0, x1, y1 = box
    if shadow:
        mask = Image.new('L', img.size, 0)
        ImageDraw.Draw(mask).rounded_rectangle(
            bx((x0 + 6, y0 + 14, x1 - 6, y1 + 14)), radius=sc(radius), fill=120)
        mask = mask.filter(ImageFilter.GaussianBlur(sc(16)))
        sh = Image.new('RGBA', img.size, (0, 0, 0, 0))
        sh.putalpha(mask)
        img.alpha_composite(sh)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle(bx(box), radius=sc(radius), fill=mat_color)
    inner = (x0 + mat, y0 + mat, x1 - mat, y1 - mat)
    ix0, iy0, ix1, iy1 = bx(inner)
    w, h = ix1 - ix0, iy1 - iy0
    im = illus.convert('RGB')
    sw, sh_ = im.size
    side = min(sw, sh_)
    im = im.crop(((sw - side) // 2, (sh_ - side) // 2, (sw + side) // 2, (sh_ + side) // 2))
    im = im.resize((w, h), Image.LANCZOS)
    layer = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    layer.paste(im, (0, 0))
    a = Image.new('L', (w, h), 0)
    ImageDraw.Draw(a).rounded_rectangle([0, 0, w - 1, h - 1], radius=sc(max(4, radius - mat)), fill=255)
    layer.putalpha(a)
    img.alpha_composite(layer, (ix0, iy0))
    if mat_outline:
        d = ImageDraw.Draw(img)
        d.rounded_rectangle(bx(box), radius=sc(radius), outline=mat_outline, width=sc(2.5))


# ── 커버 종류별 그리기 ──────────────────────────────────────────────────────
def cover_today(spec: dict, illus: Image.Image, pal: dict) -> Image.Image:
    v = spec['variant']
    V = variant_style(v, pal)
    img = make_bg(v, pal)

    # 우측 수채화 삽화 (깔끔한 라운드 프레임)
    paste_illustration(img, illus, (996, 118, 1316, 438), radius=44, mat=12,
                       mat_color=V['mat'], mat_outline=V['mat_outline'], shadow=V['illus_shadow'])

    # 상단 좌측 배지
    draw_badge(img, 84, 62, spec['label'], V['badge_bg'], V['badge_fg'])

    # 거대한 2줄 헤드라인 (한 단어 반전 컬러) — 아래줄 바닥을 846에 고정하고 윗줄을 그 위에 쌓는다
    l1, l2 = spec['l1'], spec['l2']
    f1, s1 = fit_font('ExtraBold', l1, 1232, 150)
    f2, s2 = fit_font('Black', l2, 1232, 230)
    i1 = render_runs(key_runs(l1, V['base'], V['accent'], spec.get('k1')), f1, s1)
    i2 = render_runs(key_runs(l2, V['base'], V['accent'], spec.get('k2')), f2, s2)

    line2_bottom = 846
    line2_top = line2_bottom - i2.height / S
    line1_bottom = line2_top - 34
    line1_top = line1_bottom - i1.height / S
    put_ink(img, i2, 84, line2_top)
    put_ink_bottom(img, i1, 84, line1_bottom)

    # 큰 회차 숫자 + '편' — 헤드라인 윗줄 위 46px에 바닥을 맞춰 겹침 0
    num = spec['num']
    assert_glyphs(num + '편', Path(str(PRET).format('Black')), '회차 숫자')
    nf, ns = fit_font('Black', num, 560, 360)
    n_ink = render_runs([(num, V['accent'])], nf, ns, tracking=-0.03)
    ef = pf('ExtraBold', 92)
    e_ink = render_runs([('편', V['base'])], ef, 92, tracking=-0.02)
    num_bottom = line1_top - 46
    put_ink_bottom(img, n_ink, 84, num_bottom)
    put_ink_bottom(img, e_ink, 84 + n_ink.width / S + 14, num_bottom - 4)

    draw_wordmark(img, V)
    return img


def cover_hanja(spec: dict, pal: dict) -> Image.Image:
    v = spec['variant']
    V = variant_style(v, pal)
    img = make_bg(v, pal)
    draw_badge(img, 84, 62, spec['label'], V['badge_bg'], V['badge_fg'])

    chars = spec['chars']
    assert_glyphs(chars, SERIF, '한자')
    cols = 3
    cell_w = 1232 / cols
    cell_h, gap = 286, 24
    grid_top = 148
    row_cy = [grid_top + cell_h / 2, grid_top + cell_h + gap + cell_h / 2]
    font = sf(264, 900)

    if len(chars) == 6:
        positions = [(c, r) for r in range(2) for c in range(3)]
    elif len(chars) == 5:
        positions = [(0, 0), (1, 0), (2, 0), (0.5, 1), (1.5, 1)]
    else:
        raise SystemExit(f'한자 개수(5 또는 6)가 아님: {chars}')
    for ch, (c, r) in zip(chars, positions):
        cx = 84 + cell_w * (c + 0.5)
        cy = row_cy[r]
        ink = render_runs([(ch, V['base'])], font, 264, tracking=0, hscale=1.0)
        put_ink(img, ink, cx - ink.width / S / 2, cy - ink.height / S / 2)

    # 아래 한 줄 카피 (한 단어 강조)
    line = spec['line']
    f_line, s_line = fit_font('Black', line, 940, 132)
    li = render_runs(key_runs(line, V['base'], V['accent'], spec.get('key')), f_line, s_line)
    put_ink_bottom(img, li, 84, 878)

    draw_wordmark(img, V)
    return img


def cover_hanja8(spec: dict, pal: dict) -> Image.Image:
    """한자 8자 완주편 — 정중앙 정렬 · 4×2 초대형 한자 + 볼드 헤드라인(한 단어 강조)."""
    v = spec['variant']
    V = variant_style(v, pal)
    img = make_bg(v, pal)

    label = spec['label']
    assert_glyphs(label, Path(str(PRET).format('Bold')), '배지')
    bfont = pf('Bold', 36)
    b_ink = render_runs([(label, V['badge_fg'])], bfont, 36, tracking=-0.01, hscale=1.0)
    bw = b_ink.width / S + 22 * 2
    draw_badge(img, W / 2 - bw / 2, 56, label, V['badge_bg'], V['badge_fg'])

    chars = spec['chars']
    assert len(chars) == 8
    assert_glyphs(chars, SERIF, '한자')
    cols = 4
    cell_w = 1232 / cols
    cell_h, gap = 226, 18
    grid_top = 152
    row_cy = [grid_top + cell_h / 2, grid_top + cell_h + gap + cell_h / 2]
    font = sf(224, 900)
    for i, ch in enumerate(chars):
        r, c = divmod(i, cols)
        cx = 84 + cell_w * (c + 0.5)
        cy = row_cy[r]
        ink = render_runs([(ch, V['base'])], font, 224, tracking=0, hscale=1.0)
        put_ink(img, ink, cx - ink.width / S / 2, cy - ink.height / S / 2)

    line = spec['line']
    f_line, s_line = fit_font('Black', line, 1180, 160)
    li = render_runs(key_runs(line, V['base'], V['accent'], spec.get('key')), f_line, s_line)
    put_ink_bottom(img, li, W / 2 - li.width / S / 2, 866)

    draw_wordmark_center(img, V)
    return img


def cover_math(spec: dict, pal: dict) -> Image.Image:
    """수학(math) 커버 — 정중앙 정렬 · 볼드 헤드라인 + 한 단어 강조 + 10칸 점 줄."""
    v = spec['variant']
    V = variant_style(v, pal)
    img = make_bg(v, pal)

    # 상단 정중앙 작은 배지
    label = spec['label']
    assert_glyphs(label, Path(str(PRET).format('Bold')), '배지')
    bfont = pf('Bold', 36)
    b_ink = render_runs([(label, V['badge_fg'])], bfont, 36, tracking=-0.01, hscale=1.0)
    bw = b_ink.width / S + 22 * 2
    draw_badge(img, W / 2 - bw / 2, 58, label, V['badge_bg'], V['badge_fg'])

    # 헤드라인 2줄 (정중앙 · 한 단어 반전 컬러)
    l1, l2 = spec['l1'], spec['l2']
    f1, s1 = fit_font('Black', l1, 1180, 252)
    f2, s2 = fit_font('ExtraBold', l2, 1180, 148)
    i1 = render_runs(key_runs(l1, V['base'], V['accent'], spec.get('k1')), f1, s1)
    i2 = render_runs(key_runs(l2, V['base'], V['accent'], spec.get('k2')), f2, s2)

    y = 196.0
    put_ink(img, i1, W / 2 - i1.width / S / 2, y)
    y += i1.height / S + 40.0
    put_ink(img, i2, W / 2 - i2.width / S / 2, y)
    y += i2.height / S

    # 10칸 점 줄 — 7개는 채우고 3개는 비어 ‘10 만들기’를 그림으로
    filled = spec.get('filled', 7)
    total = 10
    r, gap = 22.0, 18.0
    row_w = total * 2 * r + (total - 1) * gap
    cy = y + 68.0
    d = ImageDraw.Draw(img)
    x0 = W / 2 - row_w / 2 + r
    for i in range(total):
        cx = x0 + i * (2 * r + gap)
        if i < filled:
            d.ellipse(bx((cx - r, cy - r, cx + r, cy + r)), fill=pal['light'])
        else:
            d.ellipse(bx((cx - r, cy - r, cx + r, cy + r)), outline=pal['light'], width=sc(4))

    cap = spec.get('caption')
    if cap:
        assert_glyphs(cap, Path(str(PRET).format('SemiBold')), '캡션')
        cf = pf('SemiBold', 32)
        ci = render_runs([(cap, V['muted'])], cf, 32, tracking=-0.01, hscale=1.0)
        put_ink_bottom(img, ci, W / 2 - ci.width / S / 2, cy + 118.0)

    draw_wordmark_center(img, V)
    return img


def cover_ebs(spec: dict, pal: dict) -> Image.Image:
    v = spec['variant']
    V = variant_style(v, pal)
    img = make_bg(v, pal)

    draw_badge(img, 84, 62, spec['label'], V['badge_bg'], V['badge_fg'])
    bg_approx = {'solid': pal['strong'], 'tint': pal['tint'], 'line': WHITE}[v]
    draw_timeline(img, 84, 214, 190, V['accent'], bg_approx)

    l1, l2 = spec['l1'], spec['l2']
    f1, s1 = fit_font('ExtraBold', l1, 1232, 175)
    f2, s2 = fit_font('Black', l2, 1232, 320)
    i1 = render_runs(key_runs(l1, V['base'], V['accent'], spec.get('k1')), f1, s1)
    i2 = render_runs(key_runs(l2, V['base'], V['accent'], spec.get('k2')), f2, s2)

    put_ink(img, i1, 84, 262)
    put_ink(img, i2, 84, 262 + i1.height / S + 46)

    cap = spec.get('caption')
    if cap:
        assert_glyphs(cap, Path(str(PRET).format('SemiBold')), '캡션')
        cf = pf('SemiBold', 38)
        ci = render_runs([(cap, V['muted'])], cf, 38, tracking=-0.01, hscale=1.0)
        put_ink_bottom(img, ci, 84, 858)

    draw_wordmark(img, V)
    return img


def illus_for(idr: str):
    """PDF 첫 쪽에 박힌 삽화 → assets/play 일러스트 순으로 찾는다."""
    pdf = ROOT / 'assets' / 'pdf' / f'{idr}.pdf'
    if pdf.exists():
        try:
            import pymupdf
            doc = pymupdf.open(str(pdf))
            imgs = doc[0].get_images(full=True)
            if imgs:
                info = doc.extract_image(imgs[0][0])
                im = Image.open(io.BytesIO(info['image'])).convert('RGB')
                if min(im.size) >= 500:
                    return im
        except Exception as e:  # noqa: BLE001
            print(f'  · {idr}: PDF 삽화 추출 실패({e}) — play 일러스트로 대체', file=sys.stderr)
    for name in (f'{idr}-illus.webp', f'{idr}-illus-480.webp'):
        p = ROOT / 'assets' / 'play' / name
        if p.exists():
            return Image.open(p).convert('RGB')
    return None


# ── 커버 스펙 (표시 순서 = 최신순. variant A/B/C 를 번갈아 배치) ───────────────
SPECS = [
    dict(id='hanja-6-3', kind='hanja8', subject='hanja', variant='solid', label='한자 6급 · 3편',
         chars='己心名姓先生百千', line='6급 70자 완성!', key='70자'),
    dict(id='math-01', kind='math', variant='solid', label='수학 · 1편',
         l1='10 만들기', k1='10', l2='보물지도 덧셈 놀이', k2='보물지도', filled=7,
         caption='예비초 · 초1 무료 학습지 · 하루 10분'),
    dict(id='today-10', kind='today', variant='solid', label='한글·수학 · 10편', num='10',
         l1='아기 토끼의', l2='새해 떡국 잔치', k2='떡국'),
    dict(id='hanja-6-2', kind='hanja', variant='tint', label='한자 6급 · 2편', chars='牛馬羊犬魚耳',
         line='동물 친구 6자', key='동물'),
    dict(id='hanja-6-1', kind='hanja', variant='line', label='한자 6급 · 1편', chars='天地川林石玉',
         line='자연 한자 6자', key='자연'),
    dict(id='today-09', kind='today', variant='tint', label='한글·수학 · 09편', num='09',
         l1='아기 수달의', l2='새해 첫 해맞이', k2='해맞이'),
    dict(id='hanja-7-2', kind='hanja', variant='solid', label='한자 7급 · 2편', chars='江年白中靑',
         line='50자 완성!', key='완성'),
    dict(id='today-08', kind='today', variant='line', label='한글·수학 · 08편', num='08',
         l1='아기 여우의', l2='소원 등', k2='소원'),
    dict(id='today-07', kind='today', variant='solid', label='한글·수학 · 07편', num='07',
         l1='아기 곰의', l2='겨울 딸기 농장', k2='딸기'),
    dict(id='today-06', kind='today', variant='tint', label='한글·수학 · 06편', num='06',
         l1='다람쥐의', l2='도토리 호빵', k2='호빵'),
    dict(id='today-05', kind='today', variant='line', label='한글·수학 · 05편', num='05',
         l1='작은 펭귄의', l2='빙판 썰매', k2='썰매'),
    dict(id='today-04', kind='today', variant='solid', label='한글·수학 · 04편', num='04',
         l1='눈사람의', l2='빨간 목도리', k2='목도리'),
    dict(id='today-03', kind='today', variant='tint', label='한글·수학 · 03편', num='03',
         l1='산타 마을의', l2='쿠키 배달', k2='쿠키'),
    dict(id='ebs-1', kind='ebs', variant='line', label='EBS 한국사 · 1강',
         l1='두 나라를 세운', l2='소서노', k2='소서노', caption='역사가 술술 1강 · 활동지 + 연표 + 유물 사진'),
    dict(id='ebs-poster', kind='ebs', variant='solid', label='EBS 한국사 · 부록',
         l1='한국사 전체 연표', l2='유물 포스터', k1='연표',
         caption='벽에 붙이는 연표 · 삼국 지도 · 유물 사진'),
    dict(id='hanja-7-1', kind='hanja', variant='tint', label='한자 7급 · 1편', chars='上下大小左右',
         line='반대 한자 6자', key='반대'),
    dict(id='today-02', kind='today', variant='line', label='한글·수학 · 02편', num='02',
         l1='붕어빵 가게의', l2='비밀', k2='비밀'),
    dict(id='hanja-8', kind='hanja', variant='solid', label='한자 8급', chars='日月火水木金',
         line='8급 배정한자 30자', key='30자'),
    dict(id='today-01', kind='today', variant='tint', label='한글·수학 · 01편', num='01',
         l1='눈사람 마을의', l2='비밀', k2='비밀'),
    dict(id='hanja-9', kind='hanja', variant='line', label='한자 9급 입문', chars='一二三四五六',
         line='숫자 한자 6자', key='숫자'),
]


def finish(img: Image.Image, out_path: Path):
    img = img.convert('RGB').resize((W, H), Image.LANCZOS)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    img.save(out_path, 'WEBP', quality=90, method=6)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--only', help='이 id 하나만 다시 만든다')
    ap.add_argument('--out', default=str(OUT_DEFAULT), help='출력 폴더 (기본 assets/covers)')
    a = ap.parse_args()

    data = json.loads((ROOT / 'data' / 'materials.json').read_text(encoding='utf-8'))
    ids = [m['id'] for m in data['materials']]
    spec_ids = [s['id'] for s in SPECS]
    missing = [i for i in ids if i not in spec_ids]
    if missing:
        print(f'! SPECS에 없는 자료: {", ".join(missing)}', file=sys.stderr)
    extra = [i for i in spec_ids if i not in ids]
    if extra:
        print(f'! materials.json에 없는 SPECS id: {", ".join(extra)}', file=sys.stderr)

    out_dir = Path(a.out)
    made = 0
    for sp in SPECS:
        if a.only and sp['id'] != a.only:
            continue
        if sp['id'] not in ids:
            continue
        out = out_dir / f'{sp["id"]}.webp'
        k = sp['kind']
        pal = SUBJECTS[sp.get('subject', KIND_SUBJECT.get(k, k))]
        if k == 'today':
            im = illus_for(sp['id'])
            if im is None:
                raise SystemExit(f'[삽화 없음] {sp["id"]} — PDF 첫 쪽 삽화나 assets/play 일러스트가 필요합니다.')
            img = cover_today(sp, im, pal)
        elif k == 'hanja':
            img = cover_hanja(sp, pal)
        elif k == 'hanja8':
            img = cover_hanja8(sp, pal)
        elif k == 'ebs':
            img = cover_ebs(sp, pal)
        elif k == 'math':
            img = cover_math(sp, pal)
        else:
            raise SystemExit(f'알 수 없는 kind: {k}')
        finish(img, out)
        made += 1
        print(f'  ✓ {sp["id"]:18s} [{sp["variant"]:5s}] → {out}')
    print(f'완료 {made}장 · {out_dir}')


if __name__ == '__main__':
    main()
