#!/usr/bin/env python3
"""엄마표학습지 — 카드 커버 썸네일(1안 · 심플 커버형) 생성 스크립트

  python3 tools/build_covers.py            # 19종 전부 → assets/covers/<id>.webp (600×760)
  python3 tools/build_covers.py --only hanja-6-2
  python3 tools/build_covers.py --out /tmp/cover_test

디자인 규칙 (2a82e63 초미니멀 팔레트 그대로)
  · 순백 #FFFFFF · 연보라 #F7F1FA · 연회색 #F7F7F7 · 글자 #222/#666 · 선 #E5E5E5
  · 유일한 포인트 컬러 #5F0080 (딥 퍼플) — 그 외 유채색 금지
  · 600×760 (15:19 세로형). 카드 CSS `.card-thumb { aspect-ratio: 600 / 760; }` 와 짝.
  · 상단 작은 라벨(1줄) + 중앙 큰 주인공 + 하단 짧은 제목(≤2줄) + 얇은 #5F0080 포인트 라인
      - 한자 급수별(6종): 핵심 한자 6자 3×2 격자 (Noto Serif KR · 흰 타일)
      - 한글·수학(10종): 수채화 삽화를 연보라 매트 안 둥근 사각형에 크게
      - EBS 한국사(2종): 큼직한 키워드 타이포 + 타임라인 라인 아이콘
  · 원래 A4 학습지 미리보기(assets/thumbs·assets/previews)는 건드리지 않는다.
    카드 썸네일은 이 스크립트가 만드는 assets/covers/<id>.webp 를 쓴다.

한자 글리프(□ 깨짐) 방지
  · 한자는 Noto Serif KR(가변 폰트)만 사용하고, 그리기 전에 글자별로 폰트 cmap에 있는지 확인한다.
  · 확인되지 않은 글자가 있으면 그리지 않고 오류로 멈춘다.

새 회차를 추가할 때
  1) 아래 SPECS에 그 id의 항목을 넣는다 (라벨·제목 줄바꿈·한자 6자 또는 EBS 키워드).
  2) python3 tools/build_covers.py --only <id>
  3) materials.json 항목에 "cover": "assets/covers/<id>.webp" 를 추가한다.
  · 'today' 분류는 assets/pdf/<id>.pdf 첫 쪽에 박힌 삽화를 자동으로 꺼내 쓴다.
    PDF에 삽화가 없으면 assets/play/<id>-illus.webp → assets/play/<id>-illus-480.webp 순으로 찾는다.
"""
from __future__ import annotations

import argparse
import io
import json
import os
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent          # sites/today-study
FONTS = ROOT.parent.parent / 'fonts'                    # /workspace/fonts
OUT_DEFAULT = ROOT / 'assets' / 'covers'

S = 2                    # 2배로 그린 뒤 LANCZOS로 줄여 획·곡선을 매끄럽게
W, H = 600, 760

# ── 팔레트 (2a82e63 팔레트만) ───────────────────────────────────────────────
WHITE = (255, 255, 255)
TINT = (247, 241, 250)          # #F7F1FA 연보라
SOFT = (247, 247, 247)          # #F7F7F7 연회색
INK = (34, 34, 34)              # #222222
INK2 = (85, 85, 85)             # #555555
MUTED = (118, 118, 118)         # #767676
LINE = (229, 229, 229)          # #E5E5E5
BRAND = (95, 0, 128)            # #5F0080 단일 포인트 컬러
BRAND_SOFT = (233, 216, 242)    # 포인트 컬러의 아주 옅은 선용(타일 테두리)

PRET = FONTS / 'Pretendard-{}.otf'
SERIF = FONTS / 'NotoSerifKR.ttf'

_glyph_cache: dict[str, set[int]] = {}


def cmap_of(path: Path) -> set[int]:
    key = str(path)
    if key not in _glyph_cache:
        from fontTools.ttLib import TTFont
        f = TTFont(str(path), fontNumber=0, lazy=True)
        _glyph_cache[key] = set(f.getBestCmap().keys())
        f.close()
    return _glyph_cache[key]


def assert_glyphs(text: str, path: Path, label: str):
    cmap = cmap_of(path)
    missing = sorted({ch for ch in text if ch.strip() and ord(ch) not in cmap})
    if missing:
        raise SystemExit(f'[글리프 없음] {label} "{text}" — {path.name}에 없는 글자: {" ".join(missing)}')


def pf(weight: str, size: float) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(PRET).format(weight), int(round(size * S)))


def sf(size: float, weight: str = 'Bold') -> ImageFont.FreeTypeFont:
    f = ImageFont.truetype(str(SERIF), int(round(size * S)))
    f.set_variation_by_name(weight)
    return f


# ── 글자 그리기 ─────────────────────────────────────────────────────────────
def text_w(font, text, tracking=0.0):
    return sum(font.getlength(ch) for ch in text) + tracking * S * max(0, len(text) - 1)


def draw_center(draw, cx, cy, text, font, fill, tracking=0.0):
    total = text_w(font, text, tracking)
    x = cx * S - total / 2.0
    for ch in text:
        draw.text((x, cy * S), ch, font=font, fill=fill, anchor='lm')
        x += font.getlength(ch) + tracking * S
    return total / S


def fit_font(weight, text, size, max_w, tracking=0.0, min_size=26):
    s = size
    while s > min_size:
        f = pf(weight, s)
        if text_w(f, text, tracking) / S <= max_w:
            return f, s
        s -= 1
    return pf(weight, min_size), min_size


# ── 도형 ────────────────────────────────────────────────────────────────────
def rrect(draw, box, r, fill=None, outline=None, width=1.0):
    x0, y0, x1, y1 = box
    draw.rounded_rectangle([x0 * S, y0 * S, x1 * S, y1 * S], radius=r * S,
                           fill=fill, outline=outline, width=max(1, int(round(width * S))))


def hairline_frame(draw, color=LINE, inset=20, r=24, width=1.2):
    rrect(draw, (inset, inset, W - inset, H - inset), r, outline=color, width=width)


def accent_line(draw, cy=563, w=44, h=5):
    rrect(draw, (W / 2 - w / 2, cy - h / 2, W / 2 + w / 2, cy + h / 2), h / 2, fill=BRAND)


def put_illus(canvas, im: Image.Image, box, r, inset_pct=0.025):
    x0, y0, x1, y1 = [int(v * S) for v in box]
    w, h = x1 - x0, y1 - y0
    im = im.convert('RGB')
    sw, sh = im.size
    side = min(sw, sh)
    ins = int(side * inset_pct)
    im = im.crop(((sw - side) // 2 + ins, (sh - side) // 2 + ins,
                  (sw + side) // 2 - ins, (sh + side) // 2 - ins)).resize((w, h), Image.LANCZOS)
    mask = Image.new('L', (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, w - 1, h - 1], radius=r * S, fill=255)
    canvas.paste(im, (x0, y0), mask)


def draw_label(draw, text, cy=68, size=24, color=BRAND, tracking=1.6):
    assert_glyphs(text, Path(str(PRET).format('Bold')), '라벨')
    draw_center(draw, W / 2, cy, text, pf('Bold', size), color, tracking)


def draw_title(draw, lines, cy=650, size=46, color=INK, tracking=-1.2, lh=58):
    n = len(lines)
    top = cy - (n * lh) / 2.0
    for i, ln in enumerate(lines):
        assert_glyphs(ln, Path(str(PRET).format('ExtraBold')), '제목')
        f, _ = fit_font('ExtraBold', ln, size, 520, tracking)
        draw_center(draw, W / 2, top + lh * i + lh / 2, ln, f, color, tracking)


def icon_timeline(draw, cx, cy, color=BRAND, w=210):
    """타임라인 라인 아이콘 — 가운데 노드가 채워진 점."""
    x0, x1 = cx - w / 2, cx + w / 2
    th = 2.4
    draw.rounded_rectangle([x0 * S, (cy - th / 2) * S, x1 * S, (cy + th / 2) * S],
                           radius=th * S / 2, fill=color)
    r = 8
    for i, px in enumerate((x0 + r, cx, x1 - r)):
        b = [(px - r) * S, (cy - r) * S, (px + r) * S, (cy + r) * S]
        if i == 1:
            draw.ellipse(b, fill=color)
        else:
            draw.ellipse(b, fill=SOFT, outline=color, width=int(2.4 * S))


# ── 커버 종류별 그리기 ──────────────────────────────────────────────────────
def finish(img: Image.Image, out_path: Path):
    img = img.resize((W, H), Image.LANCZOS)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    img.save(out_path, 'WEBP', quality=92, method=6)


def cover_today(spec, illus: Image.Image, out_path):
    img = Image.new('RGB', (W * S, H * S), WHITE)
    d = ImageDraw.Draw(img)
    hairline_frame(d)
    draw_label(d, spec['label'])
    rrect(d, (82, 106, 518, 542), 42, fill=TINT)
    put_illus(img, illus, (94, 118, 506, 530), 32)
    d = ImageDraw.Draw(img)
    accent_line(d)
    draw_title(d, spec['title'])
    finish(img, out_path)


def cover_hanja(spec, out_path):
    img = Image.new('RGB', (W * S, H * S), TINT)
    d = ImageDraw.Draw(img)
    draw_label(d, spec['label'])
    chars = spec['chars']
    assert_glyphs(''.join(chars) + ''.join(spec.get('bonus', ())), SERIF, '한자')
    cols, rows = 3, 2
    tw, th, gx, gy = 160, 204, 14, 16
    x0 = (W - (cols * tw + (cols - 1) * gx)) / 2
    y0 = 106
    f = sf(126, spec.get('weight', 'Bold'))
    for i in range(6):
        r, c = divmod(i, cols)
        x = x0 + c * (tw + gx)
        y = y0 + r * (th + gy)
        if i < len(chars):
            rrect(d, (x, y, x + tw, y + th), 22, fill=WHITE, outline=BRAND_SOFT, width=1.4)
            d.text(((x + tw / 2) * S, (y + th / 2 + 1) * S), chars[i], font=f, fill=INK, anchor='mm')
        elif spec.get('bonus'):
            rrect(d, (x, y, x + tw, y + th), 22, fill=BRAND)
            d.text(((x + tw / 2) * S, (y + th / 2 - 16) * S), spec['bonus'][0],
                   font=pf('Black', 86), fill=WHITE, anchor='mm')
            d.text(((x + tw / 2) * S, (y + th / 2 + 46) * S), spec['bonus'][1],
                   font=pf('Bold', 25), fill=WHITE, anchor='mm')
    accent_line(d)
    draw_title(d, spec['title'])
    finish(img, out_path)


def cover_ebs(spec, out_path):
    img = Image.new('RGB', (W * S, H * S), SOFT)
    d = ImageDraw.Draw(img)
    hairline_frame(d, color=(224, 224, 224))
    draw_label(d, spec['label'])
    icon_timeline(d, W / 2, 138)
    for i, ln in enumerate(spec['hero']):
        assert_glyphs(ln, Path(str(PRET).format('Black')), 'EBS 키워드')
        f, _ = fit_font('Black', ln, spec.get('size', 140), 500, tracking=-3.0)
        draw_center(d, W / 2, spec['hero_cy'][i], ln, f, INK, -3.0)
    if spec.get('sub'):
        assert_glyphs(spec['sub'], Path(str(PRET).format('SemiBold')), 'EBS 부제')
        draw_center(d, W / 2, spec['sub_cy'], spec['sub'], pf('SemiBold', 30), MUTED, 0.4)
    accent_line(d)
    draw_title(d, spec['title'])
    finish(img, out_path)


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


# ── 커버 스펙 (id → 라벨 · 제목 줄 · 주인공) ────────────────────────────────
SPECS = [
    dict(id='today-10', kind='today', label='한글·수학 · 10편', title=['아기 토끼의', '새해 떡국 잔치']),
    dict(id='hanja-6-2', kind='hanja', label='한자 6급 · 2편', chars='牛馬羊犬魚耳', title=['한자 6급 퀘스트 2편']),
    dict(id='hanja-6-1', kind='hanja', label='한자 6급 · 1편', chars='天地川林石玉', title=['한자 6급 퀘스트 1편']),
    dict(id='today-09', kind='today', label='한글·수학 · 09편', title=['아기 수달의', '새해 첫 해맞이']),
    dict(id='hanja-7-2', kind='hanja', label='한자 7급 · 2편', chars='江年白中靑', bonus=('50', '완성'), title=['한자 7급 퀘스트 2편']),
    dict(id='today-08', kind='today', label='한글·수학 · 08편', title=['아기 여우의 소원 등']),
    dict(id='today-07', kind='today', label='한글·수학 · 07편', title=['아기 곰의', '겨울 딸기 농장']),
    dict(id='today-06', kind='today', label='한글·수학 · 06편', title=['다람쥐의', '도토리 호빵']),
    dict(id='today-05', kind='today', label='한글·수학 · 05편', title=['작은 펭귄의', '빙판 썰매']),
    dict(id='today-04', kind='today', label='한글·수학 · 04편', title=['눈사람의', '빨간 목도리']),
    dict(id='today-03', kind='today', label='한글·수학 · 03편', title=['산타 마을의', '쿠키 배달']),
    dict(id='ebs-1', kind='ebs', label='EBS 한국사 · 1강', hero=['소서노'], hero_cy=[300],
         sub='두 나라를 세운', sub_cy=418, size=156, title=['역사가 술술 1강']),
    dict(id='ebs-poster', kind='ebs', label='EBS 한국사 · 부록', hero=['한국사', '전체 연표'], hero_cy=[252, 372],
         sub='삼국 지도 · 유물 사진', sub_cy=456, size=112, title=['유물 포스터']),
    dict(id='hanja-7-1', kind='hanja', label='한자 7급 · 1편', chars='上下大小左右', title=['한자 7급 퀘스트 1편']),
    dict(id='today-02', kind='today', label='한글·수학 · 02편', title=['붕어빵 가게의 비밀']),
    dict(id='hanja-8', kind='hanja', label='한자 8급', chars='日月火水木金', title=['한자 8급 퀘스트']),
    dict(id='today-01', kind='today', label='한글·수학 · 01편', title=['눈사람 마을의 비밀']),
    dict(id='hanja-9', kind='hanja', label='한자 9급 입문', chars='一二三四五六', title=['한자 9급 입문 학습지']),
]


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

    out_dir = Path(a.out)
    made = 0
    for sp in SPECS:
        if a.only and sp['id'] != a.only:
            continue
        if sp['id'] not in ids:
            print(f'! materials.json에 없는 id: {sp["id"]}', file=sys.stderr)
            continue
        out = out_dir / f'{sp["id"]}.webp'
        k = sp['kind']
        if k == 'today':
            im = illus_for(sp['id'])
            if im is None:
                raise SystemExit(f'[삽화 없음] {sp["id"]} — PDF 첫 쪽 삽화나 assets/play 일러스트가 필요합니다.')
            cover_today(sp, im, out)
        elif k == 'hanja':
            cover_hanja(sp, out)
        elif k == 'ebs':
            cover_ebs(sp, out)
        else:
            raise SystemExit(f'알 수 없는 kind: {k}')
        made += 1
        print(f'  ✓ {sp["id"]:18s} → {out}')
    print(f'완료 {made}장 · {out_dir}')


if __name__ == '__main__':
    main()
