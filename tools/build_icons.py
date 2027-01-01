#!/usr/bin/env python3
"""엄마표학습지 — PWA 앱 아이콘 생성 스크립트

  python3 tools/build_icons.py

  · assets/icons/icon-180.png            (apple-touch-icon)
  · assets/icons/icon-192.png            (manifest 192 any)
  · assets/icons/icon-512.png            (manifest 512 any)
  · assets/icons/icon-512-maskable.png   (manifest 512 maskable · 안전영역 80% 안에 심볼)

디자인: 클린 블루 #2563EB 그라데이션 배경 + 흰색 책(모서리 접힘) + 별 심볼 (사이트 brand-mark와 같은 모티브)
  · assets/apple-touch-icon.png · assets/favicon.png 도 같은 마스터에서 함께 만든다.
"""
from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets' / 'icons'

S = 2
D = 512 * S          # 1024 마스터

BRAND = (37, 99, 235)          # #2563EB
BRAND_LIGHT = (59, 130, 246)   # #3B82F6
BRAND_DARK = (29, 78, 216)     # #1D4ED8
LAV = (191, 219, 254)          # #BFDBFE 옅은 블루(접힘·반짝이)
LAV_SOFT = (219, 234, 254)     # #DBEAFE
WHITE = (255, 255, 255)


def sc(v: float) -> int:
    return int(round(v * S))


def star_points(cx, cy, r_out, r_in, n=5, rot=-90.0):
    import math
    pts = []
    for i in range(n * 2):
        r = r_out if i % 2 == 0 else r_in
        a = math.radians(rot + i * 180.0 / n)
        pts.append((sc(cx + r * math.cos(a)), sc(cy + r * math.sin(a))))
    return pts


def sparkle_points(cx, cy, r, waist=0.30):
    """반짝이(4각 별) — 네 꼭짓점 사이를 오목하게."""
    import math
    pts = []
    for i in range(8):
        r_ = r if i % 2 == 0 else r * waist
        a = math.radians(-90 + i * 45.0)
        pts.append((sc(cx + r_ * math.cos(a)), sc(cy + r_ * math.sin(a))))
    return pts


def background(size: int) -> Image.Image:
    """클린 블루 대각 그라데이션 + 은은한 원형 하이라이트."""
    ys = np.linspace(0, 1, size)[:, None]
    xs = np.linspace(0, 1, size)[None, :]
    t = np.clip(xs * 0.45 + ys * 0.55, 0, 1)
    arr = np.zeros((size, size, 3), np.float64)
    for i in range(3):
        arr[:, :, i] = BRAND_LIGHT[i] + (BRAND_DARK[i] - BRAND_LIGHT[i]) * t
    # 왼쪽 위 은은한 밝은 원
    cx, cy, r = size * 0.22, size * 0.18, size * 0.55
    yy, xx = np.mgrid[0:size, 0:size]
    dist = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2)
    glow = np.clip(1 - dist / r, 0, 1) ** 2 * 0.16
    arr = arr * (1 - glow[..., None]) + np.array([255, 255, 255]) * glow[..., None]
    return Image.fromarray(arr.astype('uint8'), 'RGB').convert('RGBA')


def draw_symbol(img: Image.Image, scale: float = 1.0, shadow: bool = True):
    """흰 책 + 별 심볼. (512 좌표계 기준, 가운데 정렬)"""
    def tx(v):
        return 256 + (v - 256) * scale

    def T(box):
        return [sc(tx(v)) for v in box]

    page = (136, 88, 376, 424)
    if shadow:
        mask = Image.new('L', img.size, 0)
        ImageDraw.Draw(mask).rounded_rectangle(
            [T(page)[0] + sc(4), T(page)[1] + sc(14), T(page)[2] - sc(4), T(page)[3] + sc(14)],
            radius=sc(40 * scale), fill=90)
        mask = mask.filter(ImageFilter.GaussianBlur(sc(14 * scale)))
        sh = Image.new('RGBA', img.size, (0, 0, 0, 0))
        sh.putalpha(mask)
        img.alpha_composite(sh)

    d = ImageDraw.Draw(img)
    layer = Image.new('RGBA', img.size, (0, 0, 0, 0))
    ld = ImageDraw.Draw(layer)
    ld.rounded_rectangle(T(page), radius=sc(42 * scale), fill=WHITE)

    # 모서리 접힘 (오른쪽 위) — 잘라낸 자리는 투명하게 비워 그라데이션 배경이 보이게
    cut = [(sc(tx(300)), sc(tx(88))), (sc(tx(376)), sc(tx(88))), (sc(tx(376)), sc(tx(164)))]
    ld.polygon(cut, fill=(0, 0, 0, 0))
    fold = [(sc(tx(300)), sc(tx(88))), (sc(tx(376)), sc(tx(164))), (sc(tx(300)), sc(tx(164)))]
    ld.polygon(fold, fill=LAV)

    # 별 (책 가운데)
    ld.polygon(star_points(256, 250, 74 * scale, 32 * scale), fill=BRAND)

    # 아래 줄 두 개
    ld.rounded_rectangle(T((180, 338, 332, 354)), radius=sc(8 * scale), fill=BRAND)
    ld.rounded_rectangle(T((180, 374, 284, 390)), radius=sc(8 * scale), fill=BRAND)

    # 반짝이 두 개 (옅은 블루)
    ld.polygon(sparkle_points(tx(96), tx(120), 26 * scale), fill=LAV)
    ld.polygon(sparkle_points(tx(424), tx(390), 18 * scale), fill=LAV_SOFT)
    img.alpha_composite(layer)


def render(scale: float = 1.0) -> Image.Image:
    img = background(D)
    draw_symbol(img, scale=scale, shadow=True)
    return img.convert('RGB')


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    master = render(1.0)
    master_m = render(0.84)   # maskable: 심볼을 안전영역(가운데 80%) 안에
    for name, size, src in (
        ('icon-180.png', 180, master),
        ('icon-192.png', 192, master),
        ('icon-512.png', 512, master),
        ('icon-512-maskable.png', 512, master_m),
    ):
        im = src.resize((size, size), Image.LANCZOS)
        im.save(OUT / name, 'PNG', optimize=True)
        print(f'  ✓ {OUT / name}  {size}x{size}')
    # 사이트가 함께 쓰는 옛 이름 아이콘도 같은 마스터로 맞춘다
    for name, size in (('apple-touch-icon.png', 180), ('favicon.png', 64)):
        im = master.resize((size, size), Image.LANCZOS)
        im.save(ROOT / 'assets' / name, 'PNG', optimize=True)
        print(f'  ✓ {ROOT / "assets" / name}  {size}x{size}')


if __name__ == '__main__':
    main()
