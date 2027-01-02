#!/usr/bin/env python3
"""엄마표학습지 — 공유 대표 이미지(og-image.jpg, 1200×630) 생성 스크립트

  python3 tools/build_og.py                 # → assets/og-image.jpg
  python3 tools/build_og.py --out /tmp/og.jpg --keep-html

디자인 (2027-01-02 크림 + 오렌지 팔레트)
  · 배경 크림 #FAF6EF + 은은한 도트 종이 질감 + 모서리 연한 복숭아빛 글로우
  · 브랜드명 「엄마표학습지」 — '엄마표' 먹색 #1E2430 · '학습지' 오렌지 #F26A0F (ExtraBold)
  · 한 줄 「예비초 · 초1 무료 학습지 PDF · 매일 한 장」
  · 과목 배지 3개 수학 · 한자 · 국어 (흰 알약 + 작은 과목색 점, 단정한 톤)
  · 검정 배경·파랑(#2563EB) 미사용, 여백 넉넉한 중앙 정렬
  · HTML/CSS → Playwright(Chromium) 2배 렌더 → LANCZOS 축소 → JPEG(q=90)

Pretendard 폰트는 /workspace/fonts 의 OTF(Medium·SemiBold·Bold·ExtraBold·Black)를
HTML 안에 data URI로 넣어 외부 CDN 없이도 같은 결과가 나오게 한다.
"""
from __future__ import annotations

import argparse
import base64
import io
import sys
import tempfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent          # sites/today-study
FONTS = ROOT.parent.parent / 'fonts'                    # /workspace/fonts
OUT_DEFAULT = ROOT / 'assets' / 'og-image.jpg'

W, H = 1200, 630
SCALE = 2

BRAND = '#F26A0F'
BRAND_STRONG = '#C2410C'
INK = '#1E2430'
INK_2 = '#48505E'
MUTED = '#6B655D'
BG = '#FAF6EF'
LINE = '#EFE7DA'

# 과목 배지 — 점 색만 과목 구분 (지나치게 알록달록하지 않게)
BADGES = [
    ('수학', '#F26A0F'),
    ('한자', '#16A34A'),
    ('국어', '#1E2430'),
]


def _font_uri(name: str) -> str:
    p = FONTS / name
    if not p.exists():
        raise SystemExit(f'font not found: {p}')
    b64 = base64.b64encode(p.read_bytes()).decode('ascii')
    return f"data:font/otf;base64,{b64}"


def build_html() -> str:
    faces = [
        (500, 'Pretendard-Medium.otf'),
        (600, 'Pretendard-SemiBold.otf'),
        (700, 'Pretendard-Bold.otf'),
        (800, 'Pretendard-ExtraBold.otf'),
        (900, 'Pretendard-Black.otf'),
    ]
    font_css = '\n'.join(
        f"@font-face{{font-family:'Pretendard';font-style:normal;font-weight:{w};"
        f"src:url('{_font_uri(f)}') format('opentype');}}"
        for w, f in faces
    )
    badges_html = '\n'.join(
        f'<span class="badge"><span class="dot" style="background:{c}"></span>{t}</span>'
        for t, c in BADGES
    )
    return f"""<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8">
<style>
{font_css}
*{{margin:0;padding:0;box-sizing:border-box;}}
html,body{{width:{W}px;height:{H}px;}}
body{{
  position:relative;overflow:hidden;background:{BG};color:{INK};
  font-family:'Pretendard',sans-serif;-webkit-font-smoothing:antialiased;
  text-rendering:geometricPrecision;
}}
/* 모서리 연한 복숭아빛 글로우 (사이트 body 배경과 같은 결) */
.glow{{position:absolute;inset:0;
  background:
    radial-gradient(680px 420px at 94% -14%, #FFE1C1 0%, rgba(255,225,193,0) 68%),
    radial-gradient(600px 380px at 3% 114%, #FFEBD4 0%, rgba(255,235,212,0) 66%);
}}
/* 은은한 도트 종이 질감 — 가운데 글자 뒤는 비우고 가장자리에만 */
.dots{{position:absolute;inset:0;
  background-image:radial-gradient(circle, rgba(194,65,12,.16) 1.7px, transparent 1.9px);
  background-size:30px 30px;background-position:15px 15px;
  -webkit-mask-image:radial-gradient(ellipse 58% 62% at 50% 50%, transparent 30%, #000 78%);
          mask-image:radial-gradient(ellipse 58% 62% at 50% 50%, transparent 30%, #000 78%);
}}
/* 옅은 오렌지 링 장식 (모서리 밖으로 살짝) */
.ring{{position:absolute;border-radius:50%;border:2px solid rgba(242,106,15,.14);}}
.ring.r1{{width:360px;height:360px;left:-150px;bottom:-170px;}}
.ring.r2{{width:300px;height:300px;right:-120px;top:-150px;border-color:rgba(242,106,15,.12);}}

.spark{{position:absolute;}}
.sp1{{left:126px;top:150px;}}
.sp2{{right:134px;top:206px;}}
.sp3{{left:196px;top:412px;}}

.stage{{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;
  justify-content:center;padding-bottom:44px;}}

.mark{{width:84px;height:84px;display:block;
  filter:drop-shadow(0 10px 20px rgba(242,106,15,.24));}}

h1{{margin-top:22px;font-weight:800;font-size:128px;line-height:1.0;
  letter-spacing:-0.045em;white-space:nowrap;}}
h1 .o{{color:{BRAND};}}

.sub{{margin-top:24px;display:flex;align-items:center;gap:14px;
  font-size:32px;font-weight:600;color:{INK_2};letter-spacing:-0.025em;line-height:1.2;}}
.sub .sep{{width:8px;height:8px;border-radius:50%;background:#E2A070;display:inline-block;}}
.sub strong{{font-weight:700;color:{INK};}}

.badges{{margin-top:34px;display:flex;align-items:center;gap:14px;}}
.badge{{display:inline-flex;align-items:center;gap:12px;height:60px;padding:0 32px 0 26px;
  background:#FFFFFF;border:2px solid {LINE};border-radius:999px;
  font-size:28px;font-weight:700;color:{INK};letter-spacing:-0.02em;line-height:1;}}
.badge .dot{{width:12px;height:12px;border-radius:50%;flex:none;}}

.url{{position:absolute;left:0;right:0;bottom:46px;text-align:center;
  font-size:23px;font-weight:600;color:{MUTED};letter-spacing:-0.01em;}}
.url .u{{color:{BRAND_STRONG};}}
</style></head>
<body>
  <div class="glow"></div>
  <div class="dots"></div>
  <div class="ring r1"></div>
  <div class="ring r2"></div>

  <!-- 반짝이(4각 별) — 브랜드 마크 별 모티브 -->
  <svg class="spark sp1" width="30" height="30" viewBox="0 0 32 32"><path d="M16 1c1.9 7.6 5.4 11.1 13 13-7.6 1.9-11.1 5.4-13 13-1.9-7.6-5.4-11.1-13-13 7.6-1.9 11.1-5.4 13-13z" fill="{BRAND}" opacity=".85"/></svg>
  <svg class="spark sp2" width="40" height="40" viewBox="0 0 32 32"><path d="M16 1c1.9 7.6 5.4 11.1 13 13-7.6 1.9-11.1 5.4-13 13-1.9-7.6-5.4-11.1-13-13 7.6-1.9 11.1-5.4 13-13z" fill="#FFB37A"/></svg>
  <svg class="spark sp3" width="20" height="20" viewBox="0 0 32 32"><path d="M16 1c1.9 7.6 5.4 11.1 13 13-7.6 1.9-11.1 5.4-13 13-1.9-7.6-5.4-11.1-13-13 7.6-1.9 11.1-5.4 13-13z" fill="#FFC79B"/></svg>

  <div class="stage">
    <svg class="mark" viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="14" fill="#F26A0F"/>
      <path d="M21 10h16l10 10v30a3 3 0 0 1-3 3H21a3 3 0 0 1-3-3V13a3 3 0 0 1 3-3z" fill="#fff"/>
      <path d="M37 10v7a3 3 0 0 0 3 3h7z" fill="#FFD9B8"/>
      <path d="M32 23.2l2.4 4.9 5.4.8-3.9 3.8 1 5.4-4.9-2.6-4.9 2.6 1-5.4-3.9-3.8 5.4-.8z" fill="#F26A0F"/>
      <rect x="23" y="43" width="18" height="3.2" rx="1.6" fill="#F26A0F"/>
      <rect x="23" y="49" width="12" height="3.2" rx="1.6" fill="#F26A0F"/>
    </svg>

    <h1>엄마표<span class="o">학습지</span></h1>

    <div class="sub">
      <span>예비초 · 초1</span><i class="sep"></i><strong>무료 학습지 PDF</strong><i class="sep"></i><span>매일 한 장</span>
    </div>

    <div class="badges">
      {badges_html}
    </div>
  </div>

  <div class="url"><span class="u">hwany92.github.io</span>/HwanYoung-Park</div>
</body></html>
"""


def render(out: Path, keep_html: bool = False) -> None:
    html = build_html()
    tmpdir = Path(tempfile.mkdtemp(prefix='og_build_'))
    html_path = tmpdir / 'og.html'
    html_path.write_text(html, encoding='utf-8')

    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        raise SystemExit('playwright가 필요합니다: pip install playwright && playwright install chromium')

    png = tmpdir / 'og@2x.png'
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=['--force-color-profile=srgb', '--font-render-hinting=none'])
        page = browser.new_page(viewport={'width': W, 'height': H}, device_scale_factor=SCALE)
        page.goto(html_path.as_uri())
        page.evaluate('document.fonts.ready')
        page.wait_for_timeout(250)
        page.screenshot(path=str(png), clip={'x': 0, 'y': 0, 'width': W, 'height': H})
        browser.close()

    im = Image.open(png).convert('RGB')
    if im.size != (W, H):
        im = im.resize((W, H), Image.LANCZOS)
    out.parent.mkdir(parents=True, exist_ok=True)
    buf = io.BytesIO()
    im.save(buf, format='JPEG', quality=90, optimize=True, progressive=True)
    out.write_bytes(buf.getvalue())
    print(f'saved {out} ({out.stat().st_size:,} bytes, {im.size[0]}x{im.size[1]})')
    if keep_html:
        print('html:', html_path)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=str(OUT_DEFAULT))
    ap.add_argument('--keep-html', action='store_true')
    a = ap.parse_args()
    render(Path(a.out), a.keep_html)
