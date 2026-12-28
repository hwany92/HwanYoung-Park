#!/usr/bin/env python3
"""오늘의 한 장 학습자료실 — 초기 1차 자산 빌드 스크립트 (2026-12-28)

`/workspace/downloads/` 아래에 이미 만들어 둔 PDF·미리보기 PNG를 사이트 자산으로 복사·변환한다.
  - PDF  : downloads/... → sites/today-study/assets/pdf/<slug>.pdf
  - 미리보기 : PNG(1241x1754) → assets/previews/<id>-p{n}.webp (폭 900px)
  - 썸네일   : 첫 미리보기 상단을 3:4로 잘라 assets/thumbs/<id>.webp (600x800)
  - OG 이미지(1200x630) · apple-touch-icon(180x180)

앞으로 새 자료를 매일 추가할 때는 이 스크립트를 다시 돌리지 않고,
PDF 1개 + 썸네일 1개를 복사하고 data/materials.json에 1항목만 추가하면 된다.
(새 미리보기 PNG가 있으면 이 스크립트의 ITEMS 표에 항목을 추가해 다시 돌려도 된다.)
"""
from __future__ import annotations

import os
import shutil
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = "/workspace"
SITE = os.path.join(ROOT, "sites/today-study")
DL = os.path.join(ROOT, "downloads")
FONTS = os.path.join(ROOT, "work_today_sheet_06/fonts")

# id → (PDF 원본, 사이트 PDF 파일명, 미리보기 PNG 목록, 썸네일로 쓸 미리보기 인덱스)
ITEMS = {
    "today-01": {
        "pdf": ("blog_today_sheet_01_20261221/오늘의한장_01_예비초초1_합본.pdf", "today-01.pdf"),
        "extras": [
            ("blog_today_sheet_01_20261221/오늘의한장_01_예비초초1_문제편.pdf", "today-01-problems.pdf"),
            ("blog_today_sheet_01_20261221/오늘의한장_01_예비초초1_정답지.pdf", "today-01-answers.pdf"),
        ],
        "previews": [
            "blog_today_sheet_01_20261221/미리보기_1_한글.png",
            "blog_today_sheet_01_20261221/미리보기_2_수학.png",
            "blog_today_sheet_01_20261221/미리보기_3_정답.png",
        ],
        "thumb": 0,
    },
    "today-02": {
        "pdf": ("blog_today_sheet_02_20261222/오늘의한장_02_예비초초1_합본.pdf", "today-02.pdf"),
        "previews": [
            "blog_today_sheet_02_20261222/미리보기_1_한글.png",
            "blog_today_sheet_02_20261222/미리보기_2_수학.png",
            "blog_today_sheet_02_20261222/미리보기_3_정답.png",
        ],
        "thumb": 0,
    },
    "today-03": {
        "pdf": ("blog_today_sheet_03_20261223/오늘의한장_03_예비초초1_합본.pdf", "today-03.pdf"),
        "previews": [
            "blog_today_sheet_03_20261223/미리보기_1_한글.png",
            "blog_today_sheet_03_20261223/미리보기_2_수학.png",
            "blog_today_sheet_03_20261223/미리보기_3_정답.png",
        ],
        "thumb": 0,
    },
    "today-04": {
        "pdf": ("blog_today_sheet_04_20261224/오늘의한장_04_예비초초1_합본.pdf", "today-04.pdf"),
        "previews": [
            "blog_today_sheet_04_20261224/미리보기_1_한글.png",
            "blog_today_sheet_04_20261224/미리보기_2_수학.png",
            "blog_today_sheet_04_20261224/미리보기_3_정답.png",
        ],
        "thumb": 0,
    },
    "today-05": {
        "pdf": ("blog_today_sheet_05_20261225/오늘의한장_05_예비초초1_합본.pdf", "today-05.pdf"),
        "previews": [
            "blog_today_sheet_05_20261225/미리보기_1_한글.png",
            "blog_today_sheet_05_20261225/미리보기_2_수학.png",
            "blog_today_sheet_05_20261225/미리보기_3_정답.png",
        ],
        "thumb": 0,
    },
    "today-06": {
        "pdf": ("blog_today_sheet_06_20261228/오늘의한장_06_예비초초1_합본.pdf", "today-06.pdf"),
        "previews": [
            "blog_today_sheet_06_20261228/미리보기_1_한글.png",
            "blog_today_sheet_06_20261228/미리보기_2_수학.png",
            "blog_today_sheet_06_20261228/미리보기_3_정답.png",
        ],
        "thumb": 0,
    },
    "hanja-9": {
        "pdf": ("blog_hanja9_20261220/한자9급_학습지_합본.pdf", "hanja-9.pdf"),
        "extras": [
            ("blog_hanja9_20261220/한자9급_학습지_문제편.pdf", "hanja-9-problems.pdf"),
            ("blog_hanja9_20261220/한자9급_정답지.pdf", "hanja-9-answers.pdf"),
        ],
        "previews": [
            "blog_hanja9_20261220/미리보기_1_표지.png",
            "blog_hanja9_20261220/미리보기_2_따라쓰기.png",
            "blog_hanja9_20261220/미리보기_3_확인문제.png",
        ],
        "thumb": 0,
    },
    "hanja-8": {
        "pdf": ("blog_hanja8_20261221/한자8급_퀘스트_합본.pdf", "hanja-8.pdf"),
        "extras": [
            ("blog_hanja8_20261221/한자8급_퀘스트_문제편.pdf", "hanja-8-problems.pdf"),
            ("blog_hanja8_20261221/한자8급_퀘스트_정답지.pdf", "hanja-8-answers.pdf"),
        ],
        "previews": [
            "blog_hanja8_20261221/미리보기_1.png",
            "blog_hanja8_20261221/미리보기_2.png",
            "blog_hanja8_20261221/미리보기_3.png",
        ],
        "thumb": 0,
    },
    "hanja-7-1": {
        "pdf": ("blog_hanja7_20261222/한자7급_퀘스트_1편_합본.pdf", "hanja-7-1.pdf"),
        "previews": [
            "blog_hanja7_20261222/미리보기_1.png",
            "blog_hanja7_20261222/미리보기_2.png",
            "blog_hanja7_20261222/미리보기_3.png",
        ],
        "thumb": 0,
    },
    "ebs-1": {
        "pdf": ("ebs_history_sul_20261223/역사가술술_1강_활동지_합본.pdf", "ebs-history-01.pdf"),
        "previews": [
            "ebs_history_sul_20261223/미리보기_1쪽_표지·도장판.png",
            "ebs_history_sul_20261223/미리보기_1강_저학년.png",
            "ebs_history_sul_20261223/미리보기_1강_고학년.png",
            "ebs_history_sul_20261223/미리보기_1강_정답.png",
        ],
        "thumb": 0,
    },
    "ebs-poster": {
        "pdf": ("ebs_history_sul_20261223/역사가술술_한국사연표_유물포스터.pdf", "ebs-history-timeline-poster.pdf"),
        "previews": [
            "ebs_history_sul_20261223/미리보기_2쪽_한국사연표.png",
            "ebs_history_sul_20261223/미리보기_3쪽_유물갤러리.png",
        ],
        "thumb": 0,
    },
}

PREVIEW_W = 900
THUMB_W, THUMB_H = 600, 800


def font(name: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(os.path.join(FONTS, name), size)


def copy_pdf(src_rel: str, dst_name: str) -> int:
    src = os.path.join(DL, src_rel)
    dst = os.path.join(SITE, "assets/pdf", dst_name)
    shutil.copyfile(src, dst)
    return os.path.getsize(dst)


def make_preview(src_rel: str, dst_name: str) -> int:
    src = os.path.join(DL, src_rel)
    im = Image.open(src).convert("RGB")
    w, h = im.size
    nw = PREVIEW_W
    nh = round(h * nw / w)
    im = im.resize((nw, nh), Image.LANCZOS)
    dst = os.path.join(SITE, "assets/previews", dst_name)
    im.save(dst, "WEBP", quality=80, method=6)
    return os.path.getsize(dst)


def make_thumb(src_rel: str, dst_name: str) -> int:
    src = os.path.join(DL, src_rel)
    im = Image.open(src).convert("RGB")
    w, h = im.size
    # 3:4 비율로 위쪽부터 자른다 (A4 1241x1754 → 1241x1655)
    crop_h = min(h, round(w * 4 / 3))
    im = im.crop((0, 0, w, crop_h)).resize((THUMB_W, THUMB_H), Image.LANCZOS)
    dst = os.path.join(SITE, "assets/thumbs", dst_name)
    im.save(dst, "WEBP", quality=82, method=6)
    return os.path.getsize(dst)


def rounded_paste(canvas: Image.Image, page: Image.Image, center: tuple[int, int],
                  size: tuple[int, int], radius: int, angle: float, shadow: bool = True):
    """둥근 모서리 종이 페이지를 회전해 canvas 중앙(center)에 붙인다."""
    pw, ph = size
    page = page.resize((pw, ph), Image.LANCZOS).convert("RGBA")
    # 둥근 모서리 마스크
    mask = Image.new("L", (pw, ph), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, pw - 1, ph - 1), radius=radius, fill=255)
    # 흰 종이 테두리
    bordered = Image.new("RGBA", (pw + 20, ph + 20), (0, 0, 0, 0))
    bd = ImageDraw.Draw(bordered)
    bd.rounded_rectangle((0, 0, pw + 19, ph + 19), radius=radius + 6, fill=(255, 255, 255, 255))
    border_mask = Image.new("L", (pw + 20, ph + 20), 0)
    ImageDraw.Draw(border_mask).rounded_rectangle((0, 0, pw + 19, ph + 19), radius=radius + 6, fill=255)
    bordered.paste(page, (10, 10), mask)
    bordered.putalpha(border_mask)

    rot = bordered.rotate(angle, resample=Image.BICUBIC, expand=True)
    if shadow:
        sh = Image.new("RGBA", (rot.width + 120, rot.height + 120), (0, 0, 0, 0))
        alpha = rot.split()[3].point(lambda a: int(a * 0.28))
        dark = Image.new("RGBA", rot.size, (40, 32, 24, 255))
        dark.putalpha(alpha)
        sh.paste(dark, (60, 74), dark)
        sh = sh.filter(ImageFilter.GaussianBlur(22))
        ox = center[0] - rot.width // 2 - 60
        oy = center[1] - rot.height // 2 - 60
        canvas.alpha_composite(sh, (max(ox, 0), max(oy, 0)))
    rot_layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    pos = (center[0] - rot.width // 2, center[1] - rot.height // 2)
    rot_layer.paste(rot, pos, rot)
    canvas.alpha_composite(rot_layer)


def make_og() -> int:
    W, H = 1200, 630
    im = Image.new("RGBA", (W, H), (250, 246, 239, 255))
    d = ImageDraw.Draw(im)
    # 은은한 배경 장식
    d.ellipse((760, -260, 1500, 480), fill=(255, 233, 208, 255))
    d.ellipse((920, 380, 1420, 880), fill=(232, 241, 255, 255))
    d.ellipse((-120, 500, 260, 880), fill=(255, 241, 227, 255))
    # 점선 격자 느낌의 작은 점
    for gx in range(40, W, 48):
        for gy in range(40, H, 48):
            d.ellipse((gx, gy, gx + 2, gy + 2), fill=(226, 217, 203, 255))

    # 상단 pill
    pill_font = font("Pretendard-SemiBold.ttf", 26)
    pill_text = "예비초 · 초1 무료 학습지 PDF"
    tw = d.textlength(pill_text, font=pill_font)
    d.rounded_rectangle((72, 64, 72 + tw + 56, 122), radius=29, fill=(255, 232, 210, 255))
    d.text((100, 74), pill_text, font=pill_font, fill=(194, 65, 12, 255))

    # 타이틀
    f_title = font("Pretendard-ExtraBold.ttf", 88)
    d.text((68, 146), "오늘의 한 장", font=f_title, fill=(217, 83, 10, 255))
    d.text((68, 250), "학습자료실", font=f_title, fill=(30, 36, 48, 255))
    f_sub = font("Pretendard-SemiBold.ttf", 29)
    d.text((74, 372), "매일 아침 한 장, 한글·수학·한자·한국사", font=f_sub, fill=(72, 80, 94, 255))
    f_small = font("Pretendard-Medium.ttf", 24)
    d.text((74, 428), "무료 PDF · A4 출력 · 가정 내 학습용", font=f_small, fill=(114, 122, 136, 255))
    d.line((74, 500, 560, 500), fill=(221, 211, 196, 255), width=2)
    d.text((74, 520), "hwany92.github.io/today-study", font=font("Pretendard-SemiBold.ttf", 25),
           fill=(194, 65, 12, 255))
    d.text((74, 558), "blog.naver.com/welcome-park", font=font("Pretendard-Medium.ttf", 22),
           fill=(114, 122, 136, 255))

    # 오른쪽: 미리보기 페이지 3장
    p_today = Image.open(os.path.join(SITE, "assets/thumbs/today-06.webp"))
    p_hanja = Image.open(os.path.join(SITE, "assets/thumbs/hanja-9.webp"))
    p_ebs = Image.open(os.path.join(SITE, "assets/thumbs/ebs-1.webp"))
    rounded_paste(im, p_hanja, (742, 360), (250, 333), 10, 12)
    rounded_paste(im, p_ebs, (1062, 372), (250, 333), 10, -10)
    rounded_paste(im, p_today, (900, 318), (310, 413), 12, 3)

    out = im.convert("RGB")
    dst = os.path.join(SITE, "assets/og-image.jpg")
    out.save(dst, "JPEG", quality=88, optimize=True, progressive=True)
    return os.path.getsize(dst)


def make_icons():
    # apple-touch-icon 180x180: 브랜드 오렌지 바탕 + 흰 종이 + 별
    S = 720  # 4배 그려서 줄임
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, S - 1, S - 1), radius=160, fill=(242, 106, 15, 255))
    # 종이
    d.rounded_rectangle((176, 140, 544, 580), radius=40, fill=(255, 255, 255, 255))
    # 접힌 모서리
    d.polygon([(444, 140), (544, 240), (444, 240)], fill=(255, 226, 200, 255))
    # 줄
    for i, y in enumerate((318, 386, 454)):
        d.rounded_rectangle((236, y, 484 if i < 2 else 400, y + 26), radius=13, fill=(245, 178, 120, 255))
    # 별
    import math
    cx, cy, R, r = 360, 250, 58, 25
    pts = []
    for k in range(10):
        ang = -math.pi / 2 + k * math.pi / 5
        rad = R if k % 2 == 0 else r
        pts.append((cx + rad * math.cos(ang), cy + rad * math.sin(ang)))
    d.polygon(pts, fill=(242, 106, 15, 255))
    im.resize((180, 180), Image.LANCZOS).save(os.path.join(SITE, "assets/apple-touch-icon.png"))
    # 파비콘용 64px png도 함께
    im.resize((64, 64), Image.LANCZOS).save(os.path.join(SITE, "assets/favicon.png"))


def main():
    total_pdf = 0
    for item_id, spec in ITEMS.items():
        src_rel, dst_name = spec["pdf"]
        total_pdf += copy_pdf(src_rel, dst_name)
        for ex_src, ex_dst in spec.get("extras", []):
            total_pdf += copy_pdf(ex_src, ex_dst)
        prev_bytes = 0
        for i, prev_rel in enumerate(spec["previews"], 1):
            prev_bytes += make_preview(prev_rel, f"{item_id}-p{i}.webp")
        thumb_bytes = make_thumb(spec["previews"][spec["thumb"]], f"{item_id}.webp")
        print(f"{item_id:11s} previews {prev_bytes/1024:6.0f} KB  thumb {thumb_bytes/1024:5.0f} KB")
    print(f"PDF total {total_pdf/1024/1024:.2f} MB")
    print(f"og-image {make_og()/1024:.0f} KB")
    make_icons()
    print("icons done")


if __name__ == "__main__":
    main()
