# 엄마표학습지 (`sites/today-study`)

예비초·초1 학부모를 위한 무료 학습지 PDF를 모아 두는 정적 사이트(GitHub Pages용)입니다.
빌드 도구 없이 HTML + CSS + JS + `data/materials.json`만으로 동작합니다.

- 배포 주소(예정): https://hwany92.github.io/HwanYoung-Park/
- 운영 핸들: `welcome-park` · 문의/협찬: welcome-park@naver.com · 블로그: https://blog.naver.com/welcome-park

## 폴더 구조

```
sites/today-study/
├── index.html              화면 (슬림 헤더·[앱 추가]·텍스트 탭바·한 줄 기록 바·접히는 필터/검색·카드 그리드·미리보기 대화상자·설치 안내 대화상자·푸터)
├── 404.html                GitHub Pages 404 페이지
├── manifest.webmanifest    PWA 매니페스트 (name 엄마표학습지 · standalone · theme #F26A0F · 아이콘 192/512/maskable)
├── sw.js                   경량 서비스워커 (앱 쉘 캐시 · 네트워크 우선 · materials.json 최신 우선 · 오프라인 폴백)
├── css/style.css           모든 스타일 (1안 초미니멀 · 크림 #FAF6EF + 오렌지 #F26A0F · 활성 탭/칩은 먹색 #1E2430 · 과목 배지만 색 구분 · 모바일 2단 → 태블릿 3단 → 데스크톱 4단)
├── js/app.js               materials.json을 불러와 탭·필터·검색·카드·미리보기 렌더링
├── js/progress.js          공용 '내 공부 기록' 저장 모듈 (localStorage · 완료 목록·마지막 필터·미니게임 최고점수)
├── js/pwa.js               서비스워커 등록 + [앱 추가] 버튼(beforeinstallprompt · iOS 공유→홈 화면에 추가 안내 · standalone이면 자동 숨김)
├── data/materials.json     ★ 모든 자료 목록 (여기에 1항목 추가 = 사이트 자동 갱신)
├── play/                   패드·태블릿에서 앱 없이 바로 푸는 인터랙티브 학습지 + 미니게임
│   ├── arcade.html         미니게임 '별똥별 팡팡! 아케이드' (30초 스피드 · 단독 실행 · 외부 라이브러리 0 · 닉네임·등급 배지·우리 기기 TOP 5 랭킹 localStorage 저장)
│   ├── hanja-6-3.html      한자 6급 퀘스트 3편(70자 완주) 바로 풀기 (한자 6급 마지막 8자 己·心·名·姓·先·生·百·千 · 100% 원탭 선택형 · 문제 데이터 JSON 포함)
│   ├── math-01.html       수학 퀘스트 1편 '10 만들기 & 보물지도 덧셈 놀이' 바로 풀기 (100% 원탭 선택형 · 문제 데이터 JSON 포함)
│   ├── today-10.html       10편 '아기 토끼의 새해 떡국 잔치' 바로 풀기 (100% 원탭 선택형 · 문제 데이터 JSON 포함)
│   ├── today-09.html       09편 '아기 수달의 새해 첫 해맞이' 바로 풀기 (100% 원탭 선택형 · 문제 데이터 JSON 포함)
│   ├── hanja-6-2.html      한자 6급 퀘스트 2편 바로 풀기 (한자 6급 동물 친구 6자 牛·馬·羊·犬·魚·耳 · 100% 원탭 선택형 · 문제 데이터 JSON 포함)
│   ├── hanja-6-1.html      한자 6급 퀘스트 1편 바로 풀기 (한자 6급 첫 6자 天·地·川·林·石·玉 · 100% 원탭 선택형 · 문제 데이터 JSON 포함)
│   ├── hanja-7-2.html      한자 7급 퀘스트 2편 바로 풀기 (한자 7급 마지막 5자 江·年·白·中·靑 · 100% 원탭 선택형 · 문제 데이터 JSON 포함)
│   ├── today-08.html       08편 '아기 여우의 소원 등' 바로 풀기 (100% 원탭 선택형 · 문제 데이터 JSON 포함)
│   ├── today-07.html       07편 '아기 곰의 겨울 딸기 농장' 바로 풀기 (문제 데이터 JSON 포함)
│   ├── today-06.html       06편 '다람쥐의 도토리 호빵' 바로 풀기 (문제 데이터 JSON 포함)
│   ├── play.css            바로 풀기 전용 스타일 (Pretendard + 같은 크림+오렌지 팔레트: 크림 #FAF6EF·흰 카드 #FFFFFF·#1E2430 본문·1px #EFE7DA 선·포인트 오렌지 #F26A0F · 별 퀵 바 · 가−/가+ 글자 크기 · 🔊 읽어주기)
│   └── play.js             채점·별 모으기·따라 쓰기 canvas·도움 영상(유튜브 nocookie) 엔진
├── assets/
│   ├── pdf/                내려받을 PDF 원본들
│   ├── covers/             카드 커버 썸네일 (1400×960 webp · 몬스터디 v3 스타일 볼드 타이포 · 과목별 3색(수학 오렌지 #F26A0F · 한자 그린 #16A34A · 한글·수학/EBS 오렌지 #EA580C) × solid/tint/line 3변주, 검정 배경 0개)
│   ├── thumbs/             (원본) A4 첫 쪽 축소 썸네일 (600×800 webp, 3:4) — cover가 없을 때만 대체용
│   ├── previews/           미리보기 대화상자용 실제 A4 페이지 이미지 (900px webp)
│   ├── icons/              PWA 앱 아이콘 (icon-180.png · icon-192.png · icon-512.png · icon-512-maskable.png · 오렌지 #F26A0F 책+별)
│   ├── play/               바로 풀기용 삽화 (today-10-illus.webp, today-09-illus.webp, today-08-illus.webp, today-07-illus.webp, today-06-illus.webp · 900×900)
│   ├── banners/            진안홍삼 키즈 세트 카드·하단 배너 (광고 OFF 중 · 재개용으로 파일만 보관)
│   ├── og-image.jpg        Open Graph 대표 이미지 (1200×630)
│   ├── favicon.svg / favicon.png / apple-touch-icon.png
├── tools/build_covers.py   카드 커버 20종 생성 스크립트 (몬스터디 v3 타이포: 자간 -2%·장평 98%·getbbox 정렬·한자 cmap 글리프 검증 · 수학 kind와 한자 8자 완주(hanja8) kind는 정중앙 정렬)
├── tools/build_icons.py    PWA 앱 아이콘 4종 생성 스크립트
├── tools/build_assets.py   1차 자산 일괄 변환 스크립트 (초기 11종 생성용 기록)
├── robots.txt              검색 로봇 허용 + sitemap 주소
├── sitemap.xml             사이트맵 (lastmod 갱신 필요)
├── .nojekyll               GitHub Pages에서 Jekyll 처리 건너뛰기
└── README.md               이 문서
```

## PWA (0원 앱 설치 · 홈 화면에 추가)

- `manifest.webmanifest` + `sw.js` + `assets/icons/*` + `js/pwa.js`로 앱처럼 설치할 수 있다(앱스토어·비용 없음).
- 상단 헤더의 **[앱 추가]** 버튼: Android/Chrome은 `beforeinstallprompt`를 잡아 두었다가 클릭 시 네이티브 설치 팝업을 띄우고,
  iPhone/Safari 등 prompt를 지원하지 않으면 `하단 공유(↑) → 홈 화면에 추가 → 추가` 안내 모달을 보여 준다.
  이미 standalone(앱)으로 실행 중이면 버튼은 자동으로 숨는다.
- 서비스워커는 앱 쉘(HTML·CSS·JS·manifest·아이콘)을 미리 캐시하고 **네트워크 우선**으로 받으며, `data/materials.json`은 항상 네트워크에서 최신을 먼저 받는다. 오프라인일 때만 캐시로 연다(PDF는 용량이 커서 캐시하지 않음).
- 아이콘을 다시 만들려면 `python3 tools/build_icons.py`.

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
2. **커버 만들기** — `tools/build_covers.py`의 `SPECS`에 그 id의 항목(변주 A/B/C · 배지 · 헤드라인 · 한자 6자 등)을 넣고
   `python3 tools/build_covers.py --only <id>` 를 돌리면 `assets/covers/<id>.webp` (1400×960, 몬스터디 v3 스타일)가 나온다.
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

- `category`: `math`(수학) / `hanja`(한자 급수별) / `today`(한글·수학) / `ebs`(EBS 한국사) / `reading`(국어 지문·읽기 — 자료가 생기면 자동으로 "준비 중" 안내가 사라짐). 탭은 이 배열 순서대로 그려지며 `전체 → 수학 → 한자 → …` 순서다. `reading`에는 `"upcoming": true`가 붙어 있어 히어로의 `N개 분류` 통계에는 포함되지 않는다(현재 4개: 수학·한자 급수별·한글·수학·EBS 한국사).
- `grades`: `pre`(예비초) · `g1` · `g2` · `g3` · `g4` · `g5` · `g6` — 학년 필터는 `예비초 / 초1 / 초2~3 / 초4~6`으로 묶여 있다.
- `subjects`: `korean` · `math` · `hanja` · `history`
- 선택 필드: `extras: [{ "label": "문제편", "pdf": "assets/pdf/..." }, ...]` (함께 받기 링크), `credit` (사진 출처 안내), `play: "play/today-06.html"` (아래 '바로 풀기' 페이지가 있는 자료에만 카드에 버터옐로우 **바로 풀기** 버튼이 붙는다)
- `NEW` 배지는 데이터에서 가장 최신 `date`인 자료에 자동으로 붙는다.

## 광고·협찬 슬롯 (2027-01-01 전체 OFF)

**현재 라이브에는 광고가 하나도 표시되지 않는다.** `index.html`의 슬롯 3곳이 모두 HTML 주석 상태라 `.ad-slot` DOM 자체가 만들어지지 않고(빈 여백·"광고" 라벨 0px), `js/app.js`의 `#ad-mid` 이동 코드는 `adMid == null`이라 아무 일도 하지 않는다. 배너 이미지 2장은 다시 켤 때를 위해 `assets/banners/`에 그대로 남겨 두었다(렌더링 안 됨). 켜려면 `index.html`에서 해당 슬롯 주석을 풀고 `?v=` 캐시버전과 `sw.js`의 `CACHE` 이름을 올린다.

`index.html` 안에 슬롯이 3곳 있다.

1. 상단 배너 — `<div class="controls">` 바로 위 (`.ad-slot-top`) · 주석 상태(광고 코드를 넣을 자리)
2. 목록 사이 — `<aside id="ad-mid" class="ad-slot ad-slot-mid ad-slot-banner">`, 카드가 5개 넘을 때 자동으로 6번째 카드 뒤에 들어감 · 진안홍삼 키즈 세트 카드 배너 · **주석 상태**
3. 목록 하단 — 카드 그리드 아래 (`.ad-slot-bottom.ad-slot-banner`) · 진안홍삼 키즈 세트 배너 (PC 가로형 `kids-hongsam-bottom.webp` / 639px 이하 카드형 `kids-hongsam-card.webp`) · **주석 상태**

- 배너 이미지: `assets/banners/kids-hongsam-bottom.webp` (1600×320), `assets/banners/kids-hongsam-card.webp` (960×640)
- 연결: `https://smartstore.naver.com/merit_store/products/13893193622` (`target="_blank" rel="noopener sponsored"`)
- 이미지 배너 슬롯은 `.ad-slot-banner`를 함께 붙인다: 감싸는 박스 없이 "광고" 라벨 + 배너만 보이고, 목록 사이 슬롯은 2칸 폭(`grid-column: span 2`) 카드로 들어간다.
- 대기 상태의 `#ad-mid`(그리드 밖)는 CSS로 숨겨 둔다.

## 바로 풀기(인터랙티브 학습지) 추가하는 법

`play/` 폴더의 엔진(`play.css`·`play.js`)은 공용이고, 편별 내용은 각 HTML 안의
`<script id="play-data" type="application/json">` 데이터로만 바뀐다.

1. `play/today-10.html`을 복사해 `play/today-11.html`로 이름을 바꾼다.
2. HTML의 `<title>`·meta·`#play-data` JSON만 11편 내용으로 바꾼다.
   - **필수 UX 원칙(2026-12-29 사용자 확정)**: 쓰기·타이핑·펜이 필요한 문항은 넣지 않는다. 모든 문항은 **원탭 선택형**(O/X·3~4지선다·터치로 글자 고르기)이고, 각 문항 카드에 **1~2문장 미니 지문(`passage`)** 을 넣어 스크롤 없이 그 자리에서 푼다.
   - `sections[].questions` 유형: `choice`(객관식)·`match`(터치 짝맞추기 — `left`·`right`·`answer`[왼쪽→오른쪽 index], 한자 7급 2편 신규)·`bearing`(받침 있는 글자를 눌러 ○표, 08편 신규)·`text`(단답 입력)·`trace`(따라 쓰기 canvas + 받침 ○표)·`clock`(SVG 시계 + 시각 고르기). `choice`의 `visual`은 `share`·`add`·`compare`(호빵·도토리), 07편의 `tenBerries`·`addBerries`·`takeBerries`·`baskets`(딸기), 08편의 `lanternTen`·`lanternAdd`·`lanternTake`·`lanternGroups`·`lanternPattern`(소원 등), 09편의 `boatTen`·`boatAdd`·`boatTake`·`boatGroups`·`boatPattern`(해맞이 배 · `tones`: coral/sky/yellow), 10편의 `tteokTen`·`tteokTake`(떡국 떡) · `pouchAdd`·`pouchGroups`·`pouchPattern`(복주머니 · `tones`: red/blue/yellow), 한자 7급 2편의 `hanja`(`char` 한자 카드, 세로 3·4지선다), **수학 1편의 `tenframe`(`filled`·`total` 10칸 상자) · `dotAdd`(`a`·`b` 점 더하기, `null`은 모르는 수 상자)**를 지원한다.
   - `sections[].illustration`(08편 신규): 삽화를 지문 없이 섹션 머리에 띠 그림으로 보여 준다(`image`·`imageSmall`·`imageAlt`).
   - `sections[].videos`: `{ id, title, channel, duration, note, afterQuestion, label }` — 해당 문제 아래에 접혀 있는 **📺 도움 영상 보기** 카드가 붙는다. `label`을 생략하면 `도움 영상 보기`, 같은 `afterQuestion`에 여러 개를 두면 순서대로 쌓인다.
   - `finaleVideos`: 별을 다 모으면 열리는 **🎬 다 풀고 함께 봐요** 카드의 영상 목록.
3. `data/materials.json`의 해당 항목에 `"play": "play/today-07.html"`를 추가하면 카드와 미리보기 창에 **바로 풀기** 버튼이 자동으로 생긴다.

같은 엔진·영상 블록을 EBS 「역사가 술술」 등 다른 분류의 인터랙티브 학습지에도 그대로 쓸 수 있다. `sections[].videos`와 `finaleVideos`는 선택 항목이라 비우면 영상 카드가 아예 그려지지 않는다.

- 영상은 `youtube-nocookie.com/embed/{id}?rel=0&modestbranding=1`로만 넣고, 접혀 있을 때는 iframe을 비워 두었다가 펼칠 때만 불러온다.
- 별 개수는 문제 수(또는 `totalStars`)를 따른다. 진행 상태는 브라우저 `localStorage`에 저장되어 새로고침해도 이어서 풀 수 있고, **다시 풀기**는 두 번 눌러 초기화한다.
- 새 편 HTML을 만들 때는 아래 두 줄을 그대로 넣는다(공용 스크립트). 별을 다 모으면 이 학습지 `id`가 `momstudy-done-v1`에 저장되어 메인 카드에 `✓ 완료` 배지가 붙고, 완료한 학습지를 다시 열면 `이미 완료한 학습지예요 · 다시 풀어볼까요?` 안내가 뜬다. `다시 풀기`는 지금 화면만 비우고 완료 도장은 유지한다.
  ```html
  <script src="../js/progress.js?v=20270101b" defer></script>
  <script src="play.js?v=20270101b" defer></script>
  ```
- `play/today-06.html`의 도움 영상 — oEmbed 200과 실제 `youtube-nocookie.com/embed/{id}` 재생 화면까지 확인한 공식 채널 영상만 넣었다: 인천광역시교육청 `xhGpmVLYNkM`(대표받침 노래·2:40), 한국교육학술정보원 제작 리안의 수학 모험 `WTgPM4kQW1M`(똑같이 나누기·3:10), 키출판사 `QxtzEG90vMU`(□시·1:39) · `OCHVhtq6m8U`(□시 30분·3:41), EBSMath `o2xkcO6w0Gw`(시간 용어·0:53) · `mg9u8whrxb4`(시간·3:07).
- **EBS 키즈(수학이 야호·곰끼와 처음 수학) 영상은 oEmbed는 200이지만 실제 임베드 화면에서 “이 동영상은 볼 수 없습니다”로 막혀 있어 넣지 않았다.** EBS Learning(돌도끼수학 등)과 YTN 사이언스도 같은 이유로 제외. 영상을 바꿀 때는 oEmbed만 확인하지 말고, 로컬 서버에서 카드를 펼쳐 임베드 화면이 실제로 뜨는지 확인한다.

## 내 공부 기록 (로그인 없는 브라우저 저장 · `js/progress.js`)

서버·로그인 없이 **이 브라우저(localStorage)에만** 저장한다. 저장소를 못 쓰는 환경(사생활 보호 모드 등)에서는 조용히 무시하고 화면만 정상 동작한다.

| 키 | 내용 |
| --- | --- |
| `momstudy-done-v1` | 완료한 학습지 `id` 배열 (예: `["today-10","hanja-6-2"]`) |
| `momstudy-filter-v1` | 마지막으로 고른 필터 `{ tab, grade, subject, sort }` — 다시 방문하면 그대로 복원 |
| `todayStudy:play:fs` | 바로 풀기 글자 크기 단계 (`0`=90% · `1`=100% · `2`=115% · `3`=130%) — 모든 회차 공통 |
| `arcade-star-best-v1` | 미니게임 최고 점수 (메인 요약 바에 `🎮 미니게임 최고 N점`으로 표시) |
| `arcade-player-nick-v1` | 아케이드 닉네임 (기본 `별사냥꾼`, 최대 10글자) |
| `arcade-ranking-v1` | 우리 기기 TOP 5 `[{ nick, score, rank, date }]` |

- 메인 상단 **한 줄 공부 기록 바**: `📒 N/18 · ⭐ N · 🎮 최고 N`(아이콘은 단색 SVG) + 바 아래 2px 진행선(`#F26A0F`) + 오른쪽 `[필터 · 검색]` 토글.
- `[필터 · 검색]` 패널은 **기본 닫힘**. 누르면 검색창·정렬·학년 칩·결과 문구·`기록 초기화`가 부드럽게 펼쳐진다(과목 칩은 탭과 겹쳐 제거, `subject`는 저장 시 항상 `all`). 필터·검색이 적용된 상태면 접힌 채로도 토글이 `필터 (1)`로 바뀐다.
- 각 카드 본문 배지 줄 오른쪽의 작은 체크 아이콘 버튼(26×26, `aria-label="… 완료 표시"`)으로 종이 PDF로 푼 학습지도 직접 체크/해제할 수 있고, 완료하면 썸네일 우상단에 `✓ 완료` 미니 배지(`#F26A0F`)와 카드 테두리 표시가 붙는다. (썸네일 글자를 가리지 않도록 버튼은 썸네일 밖에 둔다.)
- `기록 초기화`는 완료 목록과 그 학습지들의 `todayStudy:play:<id>`(이어 풀기 상태)를 함께 지운다. 미니게임 최고 점수는 남는다.
- 아케이드 점수 등급: `0~99 🌱 새싹` / `100~299 ⭐ 별 사냥꾼` / `300~599 🥇 골드` / `600~999 💎 다이아` / `1000+ 👑 별빛 마스터`. 0점은 랭킹에 남기지 않는다.
- `data/materials.json`의 `categories[].upcoming: true`는 '아직 안내하지 않는 새 분류'로, 탭에 `준비 중`으로 표시되고 자료가 생기면 일반 탭이 된다(현재 `reading`: 국어 지문·읽기).

## 디자인 시스템 (크림 + 오렌지 팔레트 · 2027-01-02 적용)

| 역할 | 값 |
| --- | --- |
| 배경 | 크림 `#FAF6EF`(88% -140px에 은은한 피치 라디얼 `#FFE9D2`) · 보조면 `#F7F0E6` · 포인트 tint `#FFF1E3` |
| 카드·입력·모달 표면 | `#FFFFFF` |
| 글자 | `#1E2430` · 보조 `#48505E` · 흐린 글자 `#6B655D` |
| 선 | `#EFE7DA` · `#E7DFD3` |
| 포인트 컬러 (버튼·진행바·별·NEW·선택 테두리·정답) | `#F26A0F` (hover·진한 글씨 `#C2410C`) |
| 활성 탭 · 필터 칩 | 먹색 `#1E2430` 배경(탭은 먹색 글씨 + 2px 밑줄) + 흰 글씨 |
| 주요 CTA (`바로 풀기`) | `#F26A0F` 배경 + 흰 글씨 / 보조 버튼(`PDF 열기`)은 흰 배경 + `#E7DFD3` 테두리 + `#1E2430` 글씨 |
| 과목 배지 (배지에서만) | 수학·한글·EBS `#EA580C`/`#FFF7ED`/`#C2410C` · 한자 `#16A34A`/`#F0FDF4`/`#15803D` (수학 배지 tint는 `#FFF1E3`) |

- 과목 탭은 텍스트 탭 + 선택 시 `#1E2430` 굵은 글씨 + 2px 밑줄. 버튼·칩은 6~8px 라운드의 플랫 스타일(그림자 없음), 활성 필터 칩만 `#1E2430` 단색 배경+흰 글씨.
- 카드 배지·`NEW`·완료 표시는 무채색(`#F4EDE2`+`#48505E`)과 오렌지 `#F26A0F`/`#FFF1E3`만 사용하고, **과목 배지(`.badge-cat`)만** 과목 색(수학·한글·EBS 오렌지 · 한자 그린)으로 구분한다.
- `play/*.html` 바로 풀기 페이지도 같은 팔레트로 통일: 크림 배경 `#FAF6EF` · 흰 카드 `#FFFFFF` · 보조면 `#FBF6EE` · 본문 `#1E2430` · 1px `#EFE7DA`/`#E7DFD3` 선 · 단일 포인트 `#F26A0F`(+`#FFF1E3` 극소량). 알록달록한 배경·배지·그라데이션 버튼은 없다.
- 바로 풀기 정답/오답 피드백: **정답** = `#F26A0F` 2px 실선 + `#FFF1E3` 배경 + 굵은 `✓`, **오답** = 회색(`#6B655D`) 2px 점선 테두리 + `#FBF6EE` 배경 + `✗`(흔들림). 문제 그림(떡·복주머니·배·한자 등)은 내용이라 원래 색을 유지한다.
- 바로 풀기 **상단 고정 바**(`play-bar` · sticky)는 3줄 구조: ① 목록 버튼 + 회차 제목 ② **별 퀵 바**(`star-quick` — 문제 수만큼 `★`/`☆` 아이콘 + `2 / 8` 숫자, 별을 얻으면 색이 채워지며 팝 애니메이션 + `+1 별!` 토스트, 우측에 글자 크기 `가− 100% 가+`) ③ 진행 막대.
- 바로 풀기 **글자 크기 조절**: `가−` / `가+` 로 90% · 100% · 115% · 130% 4단계(`--fs-scale`). 지문(`.reading-text`) · 문제 제목(`.q-prompt`) · 보기(`.choice`, `.match-item`) · 힌트(`.q-hint`) · 피드백(`.q-feedback`) · 미니 지문(`.q-passage`) 크기가 함께 바뀌고, 고른 단계는 `localStorage`(`todayStudy:play:fs`)에 저장돼 새로고침·다른 회차에서도 유지된다.
- 바로 풀기 **가독성 기준**: 본문 `#1E2430`, 지문 21px(PC 27px)·줄간격 1.85, 문제 제목 18.5px(PC 22px), 선택지 최소 높이 58px(숫자 선택지 60px)·17.5px·줄간격 1.5.
- 바로 풀기 **🔊 읽어주기 / ■ 정지**(`play.js` · 기기 기본 한국어 음성 `Web Speech API`): `lang=ko-KR` · `rate 0.92` · `pitch 1.0` · 설치된 한국어 음성(`ko-*`, `localService` 우선) 사용. 지문 카드 머리(`.reading-head`)와 문제 제목 바로 아래(`.q-tools`)의 오렌지 아웃라인 버튼(`.tts-btn`). **버튼을 누를 때만 재생(자동 재생 없음)**, 재생 중 다른 버튼을 누르면 `cancel()` 후 새 글을 읽고, 같은 버튼을 다시 누르면 정지. 긴 글은 문장 단위로 나눠 차례로 읽으며 `pagehide`·`beforeunload`에 정지한다. 문제 읽기 범위는 (미니 지문 → 보기 안내 → 예시 → 질문 → 제목) 순서. `speechSynthesis` 미지원 브라우저는 `html.no-tts`로 버튼을 숨긴다.
- `play/arcade.html`(미니게임)은 별도 스타일을 쓰는 독립 페이지지만, 상단·배경·포인트는 사이트와 같은 크림+오렌지(`#FAF6EF`·`#F26A0F`) 톤으로 맞췄다(게임 별·하트·등급 배지 등 놀이 색은 그대로).

## 저작권 문구

푸터에 고정: `가정 내 개인 학습용 무료 배포 · 무단 재배포·2차 수정·상업적 이용 금지 · 문의/협찬 welcome-park@naver.com`
