# 오늘의 한 장 학습자료실 (`sites/today-study`)

예비초·초1 학부모를 위한 무료 학습지 PDF를 모아 두는 정적 사이트(GitHub Pages용)입니다.
빌드 도구 없이 HTML + CSS + JS + `data/materials.json`만으로 동작합니다.

- 배포 주소(예정): https://hwany92.github.io/HwanYoung-Park/
- 운영 핸들: `welcome-park` · 문의/협찬: welcome-park@naver.com · 블로그: https://blog.naver.com/welcome-park

## 폴더 구조

```
sites/today-study/
├── index.html              화면 (헤더·히어로·탭바·검색/필터·카드 그리드·미리보기 대화상자·푸터)
├── 404.html                GitHub Pages 404 페이지
├── css/style.css           모든 스타일 (모바일 2단 → 태블릿 3단 → 데스크톱 4단)
├── js/app.js               materials.json을 불러와 탭·필터·검색·카드·미리보기 렌더링
├── data/materials.json     ★ 모든 자료 목록 (여기에 1항목 추가 = 사이트 자동 갱신)
├── assets/
│   ├── pdf/                내려받을 PDF 원본들
│   ├── thumbs/             카드 썸네일 (600×800 webp, 3:4)
│   ├── previews/           미리보기 대화상자용 페이지 이미지 (900px webp)
│   ├── og-image.jpg        Open Graph 대표 이미지 (1200×630)
│   ├── favicon.svg / favicon.png / apple-touch-icon.png
├── tools/build_assets.py   1차 자산 일괄 변환 스크립트 (초기 11종 생성용 기록)
├── robots.txt              검색 로봇 허용 + sitemap 주소
├── sitemap.xml             사이트맵 (lastmod 갱신 필요)
├── .nojekyll               GitHub Pages에서 Jekyll 처리 건너뛰기
└── README.md               이 문서
```

## 로컬에서 확인

`fetch('data/materials.json')`을 쓰므로 파일을 더블클릭(`file://`)해서 열면 목록이 나오지 않습니다.
폴더에서 간단한 서버를 띄워 확인하세요.

```bash
cd sites/today-study
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000
```

## GitHub Pages 배포 (메인에서 진행)

1. 저장소: `hwany92/HwanYoung-Park` (Public) — 이 폴더(`sites/today-study/`)가 저장소 루트입니다.
2. 이 폴더의 **내용물**을 저장소 루트에 push한다 (`index.html`이 루트에 오도록).
3. 저장소 Settings → Pages → Build and deployment: **Deploy from a branch** → `main` / `/ (root)`.
4. 잠시 뒤 https://hwany92.github.io/HwanYoung-Park/ 확인.
5. 사이트맵은 Google Search Console에 `sitemap.xml`을 제출한다.

## 매일 아침 새 자료 추가하는 법 (3단계)

> 목표: **PDF 1개 + 썸네일 1개 + `data/materials.json` 1항목**만 추가하면 사이트가 자동으로 갱신된다.

1. **PDF 복사** — `assets/pdf/`에 새 파일을 넣는다. 파일명은 영문·숫자 슬러그 권장
   (예: `today-07.pdf`, `hanja-7-2.pdf`, `ebs-history-02.pdf`). 한글 파일명도 되지만 링크 복사·공유 시 안전하게 영문을 쓴다.
2. **썸네일 만들기** — 첫 쪽 미리보기 PNG를 위쪽 기준 3:4로 잘라 600×800 webp로 저장해 `assets/thumbs/`에 넣는다.
   (예: `today-07.webp`). 미리보기 대화상자에 여러 쪽을 보여 주려면 900px 폭 webp를 `assets/previews/`에 추가한다.
   → `tools/build_assets.py`의 `ITEMS` 표에 항목을 추가해 돌리면 PDF 복사·변환까지 한 번에 된다.
3. **`data/materials.json`에 항목 추가** — `materials` 배열 맨 위에 아래 형식으로 1항목을 넣고,
   `site.updated`와 `sitemap.xml`의 `lastmod`를 그날 날짜로 고친다.

```json
{
  "id": "today-07",
  "category": "today",
  "stage": "07편",
  "title": "학습지 제목",
  "subtitle": "한 줄 설명 · A4 3쪽",
  "grade": "예비초·초1",
  "grades": ["pre", "g1"],
  "subjects": ["korean", "math"],
  "date": "2026-12-29",
  "tags": ["겨울방학", "한글 읽기", "수학"],
  "thumb": "assets/thumbs/today-07.webp",
  "pdf": "assets/pdf/today-07.pdf",
  "previews": [
    "assets/previews/today-07-p1.webp",
    "assets/previews/today-07-p2.webp",
    "assets/previews/today-07-p3.webp"
  ]
}
```

- `category`: `today`(오늘의 한 장) / `hanja`(한자 급수별) / `ebs`(EBS 한국사) / `reading`(국어 지문·읽기 — 자료가 생기면 자동으로 "준비 중" 안내가 사라짐)
- `grades`: `pre`(예비초) · `g1` · `g2` · `g3` · `g4` · `g5` · `g6` — 학년 필터는 `예비초 / 초1 / 초2~3 / 초4~6`으로 묶여 있다.
- `subjects`: `korean` · `math` · `hanja` · `history`
- 선택 필드: `extras: [{ "label": "문제편", "pdf": "assets/pdf/..." }, ...]` (함께 받기 링크), `credit` (사진 출처 안내)
- `NEW` 배지는 데이터에서 가장 최신 `date`인 자료에 자동으로 붙는다.

## 광고·협찬 슬롯 (승인 후 사용)

`index.html` 안에 주석 처리된 슬롯이 3곳 있다. 주석을 풀고 광고 코드를 넣으면 된다.

1. 상단 배너 — `<div class="controls">` 바로 위 (`.ad-slot-top`)
2. 목록 사이 — `<aside id="ad-mid" class="ad-slot ad-slot-mid">`, 카드가 5개 넘을 때 자동으로 6번째 카드 뒤에 들어감
3. 목록 하단 — 카드 그리드 아래 (`.ad-slot-bottom`)

주석인 동안에는 화면에 빈 박스도 보이지 않는다.

## 저작권 문구

푸터에 고정: `가정 내 개인 학습용 무료 배포 · 무단 재배포·2차 수정·상업적 이용 금지 · 문의/협찬 welcome-park@naver.com`
