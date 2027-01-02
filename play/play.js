/* ==========================================================================
   엄마표학습지 — 바로 풀기 (play.js)
   - today-06.html 안의 <script id="play-data" type="application/json"> 데이터만
     갈아끼우면 07편부터도 같은 엔진으로 바로 푼다.
   - 객관식·단답·따라 쓰기(canvas)·시계 읽기 자동 채점, 별 7개 모으기,
     접혀 있는 도움 영상(유튜브 nocookie 임베드) 렌더링.
   ========================================================================== */
(() => {
  'use strict';

  const dataEl = document.getElementById('play-data');
  if (!dataEl) return;

  let DATA;
  try {
    DATA = JSON.parse(dataEl.textContent);
  } catch (err) {
    console.error('play-data JSON을 읽지 못했습니다.', err);
    return;
  }

  const qMap = new Map();
  (DATA.sections || []).forEach((section) => {
    (section.questions || []).forEach((q) => qMap.set(q.id, q));
  });
  const TOTAL = Number(DATA.totalStars) || qMap.size;

  const STORAGE_KEY = `todayStudy:play:${DATA.id || 'sheet'}`;
  const state = {
    solved: [],
    attempts: {},
    completed: false,
    pen: { color: '#1B2B3F', eraser: false },
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (value = '') => String(value).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
  const reduced = () => Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const sectionsEl = $('#play-sections');
  const quickBar = $('#star-quick');
  const sqStarsEl = $('#sq-stars');
  const sqCountEl = $('#sq-count');
  const sqCountBox = $('#sq-count-box');
  const sqToastEl = $('#sq-toast');
  const progressFill = $('#progress-fill');
  const progressBar = $('#progress-bar');
  const starSlots = $$('#star-board .star-slot');
  const starNote = $('#star-board-note');
  const celebrationEl = $('#celebration');
  const finaleDetails = $('#finale-details');
  const finaleLockMsg = $('#finale-lock-msg');
  const confettiLayer = $('#confetti-layer');

  let confettiTimer = 0;
  let resetTimer = 0;
  let toastTimer = 0;
  let sqStars = [];
  const resetHtml = new Map();
  const resetBtns = $$('.js-reset');
  resetBtns.forEach((b) => resetHtml.set(b, b.innerHTML));

  /* ── 그림 조각 SVG ──────────────────────────────────────────────────── */
  const BUN_SVG = `<svg class="ico-bun" viewBox="0 0 48 48" aria-hidden="true">
    <path d="M18 12c-1.7-1.7.4-3 .1-4.6M28.5 12c-1.7-1.7.4-3 .1-4.6" fill="none" stroke="#9FB6CC" stroke-width="2" stroke-linecap="round"/>
    <path d="M7 32.2C7 21.6 14.6 14 24 14s17 7.6 17 18.2c0 2.5-2 4.3-4.4 4.3H11.4C9 36.5 7 34.7 7 32.2z" fill="#D9A15E"/>
    <path d="M13.5 25.5c1.6-4.6 5-7.6 9-8.7" fill="none" stroke="#F6DCB4" stroke-width="2.8" stroke-linecap="round" opacity=".85"/>
    <path d="M8.2 33.4c3.8 1.5 9.6 2.4 15.8 2.4s12-.9 15.8-2.4c-.3 1.9-2 3.1-4.2 3.1H12.4c-2.2 0-3.9-1.2-4.2-3.1z" fill="#EFD0A0"/>
  </svg>`;

  const ACORN_SVG = `<svg class="ico-acorn" viewBox="0 0 48 48" aria-hidden="true">
    <path d="M24 16c-7.4 0-11 5.8-11 11.6C13 35 18 42 24 42s11-7 11-14.4C35 21.8 31.4 16 24 16z" fill="#C98B4B"/>
    <path d="M24 42c-2.4 0-4.8-1.5-6.8-4.3 2 .8 4.3 1.2 6.8 1.2s4.8-.4 6.8-1.2C28.8 40.5 26.4 42 24 42z" fill="#B27439"/>
    <path d="M10 20.4c0-5.8 6.3-9.4 14-9.4s14 3.6 14 9.4c0 1.8-1.4 2.9-3.2 2.9H13.2C11.4 23.3 10 22.2 10 20.4z" fill="#8A5A2B"/>
    <path d="M24 11c0-3.1 1-5.3 3-6.7" fill="none" stroke="#8A5A2B" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M20.2 31.2c.6-3 2-5 3.6-6.5" fill="none" stroke="#E7B679" stroke-width="2.4" stroke-linecap="round" opacity=".75"/>
  </svg>`;

  const BERRY_SVG = `<svg class="ico-berry" viewBox="0 0 48 48" aria-hidden="true">
    <path d="M24 18.2c-1.1-2.4-3.6-3.8-6.8-3.8-1.3-1.6-3.3-2.4-5-2.6 1.1 1.7 1.7 3.2 1.9 4.7-2.6.9-4.1 3.2-4.1 6.4C10 32 16.8 38.4 24 43c7.2-4.6 14-11 14-20.1 0-3.2-1.5-5.5-4.1-6.4.2-1.5.8-3 1.9-4.7-1.7.2-3.7 1-5 2.6-3.2 0-5.7 1.4-6.8 3.8z" fill="#E24E4E" stroke="#B0302E" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M24 16.8 17.6 10l4.6 1.6L20.4 6l3.6 3.4L27.6 6l-1.8 5.6L30.4 10z" fill="#5DA352"/>
    <ellipse cx="18" cy="23" rx="1.4" ry="2" fill="#FFE7A0"/>
    <ellipse cx="24" cy="21.5" rx="1.4" ry="2" fill="#FFE7A0"/>
    <ellipse cx="30" cy="23" rx="1.4" ry="2" fill="#FFE7A0"/>
    <ellipse cx="20.8" cy="29.5" rx="1.4" ry="2" fill="#FFE7A0"/>
    <ellipse cx="27.2" cy="29.5" rx="1.4" ry="2" fill="#FFE7A0"/>
    <ellipse cx="24" cy="36" rx="1.4" ry="2" fill="#FFE7A0"/>
  </svg>`;

  /* 소원 등 — tone: warm / yellow / orange / blue */
  const LANTERN_TONES = {
    warm: ['#F4B45C', '#D98B3A', '#FFE6B0'],
    yellow: ['#F7D060', '#D9A62E', '#FFF3C4'],
    orange: ['#E8802F', '#B95C1D', '#FFD2A3'],
    blue: ['#9FC2E4', '#5C86B0', '#E6F2FB'],
  };
  function lanternSvg(tone = 'warm', extraClass = '') {
    const t = LANTERN_TONES[tone] || LANTERN_TONES.warm;
    return `<svg class="ico-lantern${extraClass ? ' ' + extraClass : ''}" viewBox="0 0 48 48" aria-hidden="true">
      <ellipse cx="24" cy="27" rx="16" ry="16" fill="${t[2]}" opacity=".30"/>
      <path d="M17.2 13.4c-6 5.2-6 19.4 0 24.6h13.6c6-5.2 6-19.4 0-24.6z" fill="${t[0]}" stroke="${t[1]}" stroke-width="1.6" stroke-linejoin="round"/>
      <ellipse cx="24" cy="26" rx="6.2" ry="8.4" fill="${t[2]}" opacity=".92"/>
      <rect x="16.2" y="10.4" width="15.6" height="3.6" rx="1.8" fill="${t[1]}"/>
      <rect x="15" y="37.8" width="18" height="3.4" rx="1.7" fill="${t[1]}"/>
    </svg>`;
  }

  /* 해맞이 배 — tone: coral(분홍) / sky(하늘) / yellow(노랑) */
  const BOAT_TONES = {
    coral: ['#F28B7D', '#D0604A', '#FFE2D8'],
    sky: ['#8FCBEA', '#4E97C4', '#E3F4FD'],
    yellow: ['#F7C64F', '#D79A2A', '#FFF1C9'],
  };
  function boatSvg(tone = 'sky', extraClass = '') {
    const t = BOAT_TONES[tone] || BOAT_TONES.sky;
    return `<svg class="ico-boat${extraClass ? ' ' + extraClass : ''}" viewBox="0 0 48 48" aria-hidden="true">
      <path d="M6 41.5q3.3-2.6 6.6 0t6.6 0 6.6 0 6.6 0 6.6 0 6.6 0" fill="none" stroke="#9BD0DA" stroke-width="1.5" stroke-linecap="round" opacity=".9"/>
      <path d="M22 13.5 13 26h9z" fill="${t[2]}" stroke="${t[1]}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M25 9 37.5 26H25z" fill="${t[0]}" stroke="${t[1]}" stroke-width="1.6" stroke-linejoin="round"/>
      <line x1="23.5" y1="6" x2="23.5" y2="27" stroke="#8A6244" stroke-width="2" stroke-linecap="round"/>
      <path d="M23.5 4 29.5 6.5 23.5 9z" fill="#E2603F"/>
      <path d="M5 27h38l-4.5 8.1a2 2 0 0 1-1.7 1H11.2a2 2 0 0 1-1.7-1z" fill="#2E7D8A" stroke="#1B5661" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M8.2 29.6h31.6" fill="none" stroke="#86C5CF" stroke-width="1.2" stroke-linecap="round"/>
    </svg>`;
  }

  /* 떡국 떡 — 하얀 타원 조각 (gone = 먹은 떡, 점선 + ×) */
  function tteokSvg(gone = false) {
    if (gone) {
      return `<svg class="ico-tteok is-gone" viewBox="0 0 48 48" aria-hidden="true">
        <ellipse cx="24" cy="24.5" rx="17" ry="11.5" fill="#FBF8F2" stroke="#C9BCA6" stroke-width="1.8" stroke-dasharray="4 3.4"/>
        <path d="M18.5 20.5 29.5 28.5M29.5 20.5 18.5 28.5" fill="none" stroke="#D8A79C" stroke-width="2.6" stroke-linecap="round"/>
      </svg>`;
    }
    return `<svg class="ico-tteok" viewBox="0 0 48 48" aria-hidden="true">
      <ellipse cx="24" cy="27.5" rx="17" ry="11.5" fill="#E9D8BC"/>
      <ellipse cx="24" cy="24.5" rx="17" ry="11.5" fill="#FFFFFF" stroke="#CDB58C" stroke-width="1.8"/>
      <path d="M14.5 22.5c3-4.2 9.6-6 15.4-4" fill="none" stroke="#F1E0C2" stroke-width="2.2" stroke-linecap="round"/>
    </svg>`;
  }

  /* 복주머니 — tone: red(빨강) / blue(파랑) / yellow(노랑) */
  const POUCH_TONES = {
    red: ['#E0685B', '#B23C31', '#FFE3DC'],
    blue: ['#74A9DC', '#3E73A8', '#E2F0FC'],
    yellow: ['#F3C64B', '#C4921D', '#FFF3CC'],
  };
  function pouchSvg(tone = 'red') {
    const t = POUCH_TONES[tone] || POUCH_TONES.red;
    return `<svg class="ico-pouch" viewBox="0 0 48 48" aria-hidden="true">
      <path d="M17.3 15.6h13.4c1.8 4 8 6.4 8 15.3 0 8.1-5.2 10.5-14.7 10.5S9.3 39 9.3 30.9c0-8.9 6.2-11.3 8-15.3z" fill="${t[0]}" stroke="${t[1]}" stroke-width="1.8" stroke-linejoin="round"/>
      <ellipse cx="24" cy="24.6" rx="6.6" ry="5.2" fill="${t[2]}" opacity=".55"/>
      <circle cx="24" cy="30.6" r="3.7" fill="#FFEBC0" stroke="#E0A32C" stroke-width="1.3"/>
      <circle cx="24" cy="30.6" r="1.4" fill="#E0A32C"/>
      <rect x="17" y="12.2" width="14" height="4.4" rx="2.2" fill="#E0A32C" stroke="#B27F1E" stroke-width="1"/>
      <ellipse cx="17.6" cy="10" rx="3.4" ry="2.1" fill="#E0A32C" stroke="#B27F1E" stroke-width="1"/>
      <ellipse cx="30.4" cy="10" rx="3.4" ry="2.1" fill="#E0A32C" stroke="#B27F1E" stroke-width="1"/>
      <circle cx="24" cy="10.6" r="1.8" fill="#F3C64B" stroke="#B27F1E" stroke-width="1"/>
    </svg>`;
  }

  const CHEVRON_SVG = '<svg class="video-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

  /* ── 데이터 조회 · 저장 ─────────────────────────────────────────────── */
  function getQuestion(qid) {
    return qMap.get(qid) || null;
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ solved: state.solved }));
    } catch (_) { /* 저장소를 못 쓰는 환경이어도 풀이는 계속된다 */ }
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.solved)) {
        return Array.from(new Set(parsed.solved.filter((id) => qMap.has(id))));
      }
    } catch (_) {}
    return [];
  }

  /* ── 내 공부 기록 (메인 사이트와 공유하는 localStorage · js/progress.js) ── */
  const PROGRESS = window.MomStudy || null;

  function sheetIsDone() {
    return Boolean(PROGRESS && PROGRESS.isDone(DATA.id));
  }

  // 별을 다 모으면 메인 사이트의 완료 목록(momstudy-done-v1)에 이 학습지 id를 남긴다.
  // '다시 풀기'로 문제를 비워도 완료 도장은 그대로 유지된다.
  function markSheetDone() {
    if (PROGRESS && PROGRESS.markDone(DATA.id)) updateDoneNote();
  }

  // 완료한 학습지에 다시 들어오면 작게 안내를 보여 준다 (풀기 시작하면 숨김)
  function ensureDoneNote() {
    if (document.getElementById('done-note')) return;
    const anchor = document.getElementById('play-sections');
    if (!anchor || !anchor.parentNode) return;
    const note = document.createElement('p');
    note.className = 'done-note';
    note.id = 'done-note';
    note.hidden = true;
    note.innerHTML = '<span class="done-note-in"><span class="done-note-ico" aria-hidden="true">✅</span> 이미 완료한 학습지예요 · 다시 풀어볼까요?</span>';
    anchor.parentNode.insertBefore(note, anchor);
  }

  function updateDoneNote() {
    const note = document.getElementById('done-note');
    if (!note) return;
    // 완료한 학습지를 다시 열었을 때(새로 시작 또는 다 푼 상태) 보여 주고,
    // 다시 푸는 중에는 방해되지 않게 숨긴다.
    const reSolving = state.solved.length > 0 && state.solved.length < TOTAL;
    note.hidden = !(sheetIsDone() && !reSolving);
  }

  /* ── 시계 SVG ───────────────────────────────────────────────────────── */
  function clockSvg(hour, minute, label) {
    const cx = 100;
    const cy = 100;
    let ticks = '';
    for (let i = 0; i < 60; i += 1) {
      const rad = ((i * 6) - 90) * Math.PI / 180;
      const isHour = i % 5 === 0;
      const r1 = isHour ? (i % 15 === 0 ? 77 : 81) : 84;
      const r2 = 88;
      const x1 = (cx + r1 * Math.cos(rad)).toFixed(2);
      const y1 = (cy + r1 * Math.sin(rad)).toFixed(2);
      const x2 = (cx + r2 * Math.cos(rad)).toFixed(2);
      const y2 = (cy + r2 * Math.sin(rad)).toFixed(2);
      ticks += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${isHour ? '#222222' : '#BDBDBD'}" stroke-width="${isHour ? 3.2 : 1.6}" stroke-linecap="round"/>`;
    }
    let nums = '';
    for (let n = 1; n <= 12; n += 1) {
      const rad = ((n * 30) - 90) * Math.PI / 180;
      const x = (cx + 63 * Math.cos(rad)).toFixed(2);
      const y = (cy + 63 * Math.sin(rad)).toFixed(2);
      nums += `<text x="${x}" y="${y}" dy="0.35em" text-anchor="middle" font-size="19" font-weight="800" fill="#222222">${n}</text>`;
    }
    const hourDeg = (((hour % 12) + (minute / 60)) * 30) - 90;
    const minDeg = (minute * 6) - 90;
    const hRad = hourDeg * Math.PI / 180;
    const mRad = minDeg * Math.PI / 180;
    const hx = (cx + 38 * Math.cos(hRad)).toFixed(2);
    const hy = (cy + 38 * Math.sin(hRad)).toFixed(2);
    const mx = (cx + 52 * Math.cos(mRad)).toFixed(2);
    const my = (cy + 52 * Math.sin(mRad)).toFixed(2);
    return `<svg class="clock-svg" viewBox="0 0 200 200" role="img" aria-label="${esc(label)}">
      <circle cx="100" cy="100" r="94" fill="#FFFFFF" stroke="#222222" stroke-width="5"/>
      <circle cx="100" cy="100" r="85" fill="none" stroke="#EEEEEE" stroke-width="2"/>
      ${ticks}
      ${nums}
      <line x1="100" y1="100" x2="${mx}" y2="${my}" stroke="#F26A0F" stroke-width="6" stroke-linecap="round"/>
      <line x1="100" y1="100" x2="${hx}" y2="${hy}" stroke="#222222" stroke-width="9" stroke-linecap="round"/>
      <circle cx="100" cy="100" r="6.5" fill="#F26A0F" stroke="#222222" stroke-width="2.5"/>
    </svg>`;
  }

  /* ── 수학 그림 ──────────────────────────────────────────────────────── */
  function bunRow(n) {
    return Array.from({ length: n }, () => BUN_SVG).join('');
  }
  function acornRow(n) {
    return Array.from({ length: n }, () => ACORN_SVG).join('');
  }
  function berryRow(n, goneCount = 0) {
    return Array.from({ length: n }, (_, i) => (
      i >= n - goneCount ? BERRY_SVG.replace('class="ico-berry"', 'class="ico-berry is-gone"') : BERRY_SVG
    )).join('');
  }

  function renderVisual(v) {
    if (!v) return '';
    if (v.type === 'share') {
      const squirrels = Array.from({ length: v.squirrels || 2 }, () => '<span aria-hidden="true">🐿️</span>').join('');
      return `<div class="visual">
        <div class="share-scene" role="img" aria-label="다람쥐 ${v.squirrels || 2}마리와 호빵 ${v.buns || 0}개">
          <div class="share-group"><div class="squirrel-pair">${squirrels}</div></div>
          <div class="share-divider" aria-hidden="true"></div>
          <div class="share-group"><div class="item-row">${bunRow(v.buns || 0)}</div></div>
        </div>
      </div>`;
    }
    if (v.type === 'add') {
      return `<div class="visual">
        <div class="add-scene" role="img" aria-label="호빵 ${v.a}개 더하기 호빵 ${v.b}개">
          <div class="item-row">${bunRow(v.a || 0)}</div>
          <span class="plus-sign" aria-hidden="true">+</span>
          <div class="item-row">${bunRow(v.b || 0)}</div>
        </div>
      </div>`;
    }
    if (v.type === 'compare') {
      return `<div class="visual">
        <div class="compare-scene" role="img" aria-label="호빵 ${v.buns}개와 도토리 ${v.acorns}개">
          <div class="compare-row"><span class="compare-label" aria-hidden="true">호빵</span><div class="item-row">${bunRow(v.buns || 0)}</div></div>
          <div class="compare-row"><span class="compare-label" aria-hidden="true">도토리</span><div class="item-row">${acornRow(v.acorns || 0)}</div></div>
        </div>
      </div>`;
    }
    if (v.type === 'tenBerries') {
      const filled = v.filled || 0;
      const total = v.total || 10;
      const slots = Array.from({ length: Math.max(total - filled, 0) }, () => '<span class="berry-slot" aria-hidden="true"></span>').join('');
      return `<div class="visual">
        <div class="item-row ten-row" role="img" aria-label="딸기 ${filled}개와 빈자리 ${total - filled}개">${berryRow(filled)}${slots}</div>
      </div>`;
    }
    if (v.type === 'addBerries') {
      return `<div class="visual">
        <div class="add-scene" role="img" aria-label="딸기 ${v.a}개 더하기 딸기 ${v.b}개">
          <div class="item-row">${berryRow(v.a || 0)}</div>
          <span class="plus-sign" aria-hidden="true">+</span>
          <div class="item-row">${berryRow(v.b || 0)}</div>
        </div>
      </div>`;
    }
    if (v.type === 'takeBerries') {
      const total = v.total || 0;
      const eaten = v.eaten || 0;
      return `<div class="visual">
        <div class="item-row" role="img" aria-label="딸기 ${total}개 중 ${eaten}개를 먹음">${berryRow(total, eaten)}</div>
      </div>`;
    }
    if (v.type === 'lanternTen') {
      const filled = v.filled || 0;
      const total = v.total || 10;
      const slots = Array.from({ length: Math.max(total - filled, 0) }, () => '<span class="lantern-slot" aria-hidden="true"></span>').join('');
      const icons = Array.from({ length: filled }, () => lanternSvg('warm')).join('');
      return `<div class="visual">
        <div class="item-row lantern-row" role="img" aria-label="소원 등 ${filled}개와 빈자리 ${total - filled}개">${icons}${slots}</div>
      </div>`;
    }
    if (v.type === 'lanternAdd') {
      return `<div class="visual">
        <div class="add-scene" role="img" aria-label="소원 등 ${v.a}개 더하기 ${v.b}개">
          <div class="item-row">${Array.from({ length: v.a || 0 }, () => lanternSvg('warm')).join('')}</div>
          <span class="plus-sign" aria-hidden="true">+</span>
          <div class="item-row">${Array.from({ length: v.b || 0 }, () => lanternSvg('warm')).join('')}</div>
        </div>
      </div>`;
    }
    if (v.type === 'lanternTake') {
      const total = v.total || 0;
      const gone = v.gone || 0;
      const icons = Array.from({ length: total }, (_, i) => (
        i >= total - gone ? lanternSvg('warm', 'is-gone') : lanternSvg('warm')
      )).join('');
      return `<div class="visual">
        <div class="item-row lantern-row" role="img" aria-label="소원 등 ${total}개 중 ${gone}개는 불이 꺼져 못 띄움">${icons}</div>
      </div>`;
    }
    if (v.type === 'lanternGroups') {
      const labels = v.labels || [];
      const cols = (v.counts || []).map((n, i) => `<div class="lantern-group" role="img" aria-label="${(labels[i] || (i + 1))}번 무리 소원 등 ${n}개">
          <div class="item-row">${Array.from({ length: n }, () => lanternSvg('warm')).join('')}</div>
          <span class="basket-label" aria-hidden="true">${esc(labels[i] || '')}</span>
        </div>`).join('');
      return `<div class="visual">
        <div class="lantern-groups">${cols}</div>
      </div>`;
    }
    if (v.type === 'lanternPattern') {
      const tones = v.tones || [];
      const icons = tones.map((t) => lanternSvg(t)).join('');
      return `<div class="visual">
        <div class="item-row lantern-row" role="img" aria-label="소원 등 색 순서 ${tones.map((t) => (t === 'yellow' ? '노랑' : t === 'orange' ? '주황' : t)).join(', ')} 다음은 물음표">
          ${icons}<span class="lantern-slot is-question" aria-hidden="true">?</span>
        </div>
      </div>`;
    }
    if (v.type === 'boatTen') {
      const filled = v.filled || 0;
      const total = v.total || 10;
      const slots = Array.from({ length: Math.max(total - filled, 0) }, () => '<span class="boat-slot" aria-hidden="true"></span>').join('');
      const icons = Array.from({ length: filled }, () => boatSvg('sky')).join('');
      return `<div class="visual">
        <div class="item-row boat-row" role="img" aria-label="해맞이 배 ${filled}척과 빈자리 ${total - filled}개">${icons}${slots}</div>
      </div>`;
    }
    if (v.type === 'boatAdd') {
      return `<div class="visual">
        <div class="add-scene" role="img" aria-label="해맞이 배 ${v.a}척 더하기 ${v.b}척">
          <div class="item-row">${Array.from({ length: v.a || 0 }, () => boatSvg('coral')).join('')}</div>
          <span class="plus-sign" aria-hidden="true">+</span>
          <div class="item-row">${Array.from({ length: v.b || 0 }, () => boatSvg('coral')).join('')}</div>
        </div>
      </div>`;
    }
    if (v.type === 'boatTake') {
      const total = v.total || 0;
      const gone = v.gone || 0;
      const icons = Array.from({ length: total }, (_, i) => (
        i >= total - gone ? boatSvg('yellow', 'is-gone') : boatSvg('yellow')
      )).join('');
      return `<div class="visual">
        <div class="item-row boat-row" role="img" aria-label="해맞이 배 ${total}척 중 ${gone}척은 바람이 세서 못 나감">${icons}</div>
      </div>`;
    }
    if (v.type === 'boatGroups') {
      const labels = v.labels || [];
      const cols = (v.counts || []).map((n, i) => `<div class="boat-group" role="img" aria-label="${(labels[i] || (i + 1))}번 무리 해맞이 배 ${n}척">
          <div class="item-row">${Array.from({ length: n }, () => boatSvg('sky')).join('')}</div>
          <span class="basket-label" aria-hidden="true">${esc(labels[i] || '')}</span>
        </div>`).join('');
      return `<div class="visual">
        <div class="boat-groups">${cols}</div>
      </div>`;
    }
    if (v.type === 'boatPattern') {
      const tones = v.tones || [];
      const names = { coral: '분홍', sky: '하늘', yellow: '노랑' };
      const icons = tones.map((t) => boatSvg(t)).join('');
      return `<div class="visual">
        <div class="item-row boat-row" role="img" aria-label="해맞이 배 돛 색 순서 ${tones.map((t) => names[t] || t).join(', ')} 다음은 물음표">
          ${icons}<span class="boat-slot is-question" aria-hidden="true">?</span>
        </div>
      </div>`;
    }
    if (v.type === 'tteokTen') {
      const filled = v.filled || 0;
      const total = v.total || 10;
      const slots = Array.from({ length: Math.max(total - filled, 0) }, () => '<span class="tteok-slot" aria-hidden="true"></span>').join('');
      const icons = Array.from({ length: filled }, () => tteokSvg(false)).join('');
      return `<div class="visual">
        <div class="item-row tteok-row" role="img" aria-label="떡국 떡 ${filled}개와 빈자리 ${total - filled}개">${icons}${slots}</div>
      </div>`;
    }
    if (v.type === 'tteokTake') {
      const total = v.total || 0;
      const gone = v.gone || 0;
      const icons = Array.from({ length: total }, (_, i) => tteokSvg(i >= total - gone)).join('');
      return `<div class="visual">
        <div class="item-row tteok-row" role="img" aria-label="떡 ${total}개 중 ${gone}개를 먹음">${icons}</div>
      </div>`;
    }
    if (v.type === 'pouchAdd') {
      return `<div class="visual">
        <div class="add-scene" role="img" aria-label="복주머니 ${v.a}개 더하기 ${v.b}개">
          <div class="item-row">${Array.from({ length: v.a || 0 }, () => pouchSvg('red')).join('')}</div>
          <span class="plus-sign" aria-hidden="true">+</span>
          <div class="item-row">${Array.from({ length: v.b || 0 }, () => pouchSvg('red')).join('')}</div>
        </div>
      </div>`;
    }
    if (v.type === 'pouchGroups') {
      const labels = v.labels || [];
      const cols = (v.counts || []).map((n, i) => `<div class="pouch-group" role="img" aria-label="${(labels[i] || (i + 1))}번 무리 복주머니 ${n}개">
          <div class="item-row">${Array.from({ length: n }, () => pouchSvg('red')).join('')}</div>
          <span class="basket-label" aria-hidden="true">${esc(labels[i] || '')}</span>
        </div>`).join('');
      return `<div class="visual">
        <div class="pouch-groups">${cols}</div>
      </div>`;
    }
    if (v.type === 'pouchPattern') {
      const tones = v.tones || [];
      const names = { red: '빨강', blue: '파랑', yellow: '노랑' };
      const icons = tones.map((t) => pouchSvg(t)).join('');
      return `<div class="visual">
        <div class="item-row pouch-row" role="img" aria-label="복주머니 색 순서 ${tones.map((t) => names[t] || t).join(', ')} 다음은 물음표">
          ${icons}<span class="pouch-slot is-question" aria-hidden="true">?</span>
        </div>
      </div>`;
    }
    if (v.type === 'baskets') {
      const labels = v.labels || [];
      const cols = (v.counts || []).map((n, i) => `<div class="basket-col" role="img" aria-label="${labels[i] || (i + 1)}번 바구니 딸기 ${n}개">
          <div class="item-row">${berryRow(n)}</div>
          <span class="basket-label" aria-hidden="true">${esc(labels[i] || '')}</span>
        </div>`).join('');
      return `<div class="visual">
        <div class="basket-row">${cols}</div>
      </div>`;
    }
    if (v.type === 'hanja') {
      const sub = v.sub ? `<span class="hanja-visual-sub">${esc(v.sub)}</span>` : '';
      return `<div class="visual hanja-visual" role="img" aria-label="한자 ${esc(v.char || '')}">
        <span class="hanja-visual-char">${esc(v.char || '')}</span>${sub}
      </div>`;
    }
    if (v.type === 'tenframe') {
      const total = Number(v.total) || 10;
      const filled = Math.max(0, Math.min(Number(v.filled) || 0, total));
      const cells = Array.from({ length: total }, (_, i) => `<span class="tf-cell${i < filled ? ' is-on' : ''}"></span>`).join('');
      return `<div class="visual">
        <div class="tf-frame" role="img" aria-label="10칸 상자에 점 ${filled}개, 빈칸 ${total - filled}개">${cells}</div>
      </div>`;
    }
    if (v.type === 'dotAdd') {
      const box = (n, label) => {
        if (n === null || n === undefined) {
          return `<span class="dot-box is-unknown" aria-hidden="true">?</span>`;
        }
        return `<span class="dot-box" aria-hidden="true">${Array.from({ length: Number(n) || 0 }, () => '<span class="dot"></span>').join('')}</span>`;
      };
      const name = (n) => ((n === null || n === undefined) ? '모르는 수' : `점 ${n}개`);
      return `<div class="visual">
        <div class="dot-add" role="img" aria-label="${name(v.a)} 더하기 ${name(v.b)}">
          ${box(v.a, '왼쪽')}
          <span class="plus-sign" aria-hidden="true">+</span>
          ${box(v.b, '오른쪽')}
        </div>
      </div>`;
    }
    return '';
  }

  /* ── 문제 HTML ──────────────────────────────────────────────────────── */
  function questionBodyHtml(q) {
    if (q.type === 'choice') {
      const numeric = Boolean(q.visual) && q.visual.type !== 'hanja';
      const circled = ['①', '②', '③', '④', '⑤'];
      let html = '';
      if (q.guide) html += `<div class="q-guide"><span class="badge-mini">보기</span><span>${esc(q.guide)}</span></div>`;
      if (q.visual) html += renderVisual(q.visual);
      html += `<div class="choice-list${numeric ? ' is-num' : ''}" role="group" aria-label="보기 고르기">
        ${q.choices.map((c, i) => `<button class="choice" type="button" data-qid="${esc(q.id)}" data-choice="${i}">
          ${numeric ? '' : `<span class="choice-mark" aria-hidden="true">${circled[i] || (i + 1)}</span>`}
          <span class="choice-text">${esc(c)}</span>
        </button>`).join('')}
      </div>`;
      return html;
    }

    if (q.type === 'match') {
      const left = (q.left || []).map((it, i) => {
        const text = (it && typeof it === 'object') ? it.text : it;
        const isHanja = Boolean(it && typeof it === 'object' && it.kind === 'hanja');
        return `<button class="match-item match-left${isHanja ? ' is-hanja' : ''}" type="button" data-qid="${esc(q.id)}" data-match-left="${i}" aria-pressed="false">${esc(text)}</button>`;
      }).join('');
      const right = (q.right || []).map((it, j) => {
        const text = (it && typeof it === 'object') ? it.text : it;
        const emojiOnly = /^[\p{Extended_Pictographic}\u2600-\u27BF\uFE0F\u200D\s]+$/u.test(String(text));
        return `<button class="match-item match-right${emojiOnly ? ' is-emoji' : ''}" type="button" data-qid="${esc(q.id)}" data-match-right="${j}" aria-pressed="false">${esc(text)}</button>`;
      }).join('');
      return `${q.guide ? `<div class="q-guide"><span class="badge-mini">보기</span><span>${esc(q.guide)}</span></div>` : ''}
        <div class="match-grid" role="group" aria-label="${esc(q.prompt || '짝 맞추기')}">
          <div class="match-col match-col-left">${left}</div>
          <div class="match-col match-col-right">${right}</div>
        </div>`;
    }

    if (q.type === 'text') {
      return `${q.example ? `<div class="q-example"><span class="badge-mini">보기</span><span>${esc(q.example)}</span></div>` : ''}
        <p class="q-subq">${esc(q.question || '')}</p>
        <form class="text-answer" data-qid="${esc(q.id)}" novalidate>
          <label class="answer-label" for="in-${esc(q.id)}">답</label>
          <input class="answer-input" id="in-${esc(q.id)}" type="text" inputmode="text" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="${esc(q.placeholder || '답을 써 보세요')}">
          <button class="btn-check" type="submit">정답 확인</button>
        </form>`;
    }

    if (q.type === 'trace') {
      const swatches = [
        ['#222222', '검정 펜'],
        ['#F26A0F', '주황 펜'],
        ['#767676', '회색 펜'],
      ].map(([color, label]) => {
        const active = state.pen.color === color && !state.pen.eraser;
        return `<button class="swatch${active ? ' is-active' : ''}" type="button" data-color="${color}" style="--sw:${color}" aria-label="${label}" aria-pressed="${active}"></button>`;
      }).join('');

      const words = (q.words || []).map((w, wi) => {
        const wordText = esc(w.text);
        const letters = (w.letters || []).map((ch, li) => `<button class="letter" type="button" data-word="${wi}" data-letter="${li}" aria-pressed="false" aria-label="${wordText}의 ${esc(ch)}"><span class="letter-char">${esc(ch)}</span><span class="letter-ring" aria-hidden="true"></span></button>`).join('');
        return `<div class="trace-word" data-word="${wi}">
          <div class="trace-meta">
            <span class="word-label">${wordText}</span>
            <button class="trace-clear" type="button" data-clear-word="${wi}" aria-label="${wordText} 따라 쓰기 지우기">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 21-4.3-4.3a1 1 0 0 1 0-1.4l10-10a1 1 0 0 1 1.4 0l7.2 7.2a1 1 0 0 1 0 1.4L14 21"/><path d="M22 21H7"/><path d="m5 14 6-6"/></svg>
              지우기
            </button>
          </div>
          <div class="trace-pad">
            <svg class="trace-guide" viewBox="0 0 1200 320" aria-hidden="true">
              <text x="250" y="212" text-anchor="middle" font-size="146" fill="#E7DFD3">${wordText}</text>
              <text x="870" y="212" text-anchor="middle" font-size="146" fill="none" stroke="#E7DFD3" stroke-width="2.5" stroke-dasharray="8 8">${wordText}</text>
            </svg>
            <canvas class="trace-canvas" data-word="${wi}" width="1200" height="320" aria-label="${wordText} 따라 쓰기 칸"></canvas>
          </div>
          <div class="bearing-row" role="group" aria-label="${wordText}에서 받침이 있는 글자에 동그라미 하기">
            <span class="bearing-label">받침 글자에 ○표</span>
            ${letters}
          </div>
        </div>`;
      }).join('');

      return `${q.guide ? `<div class="q-guide"><span class="badge-mini">보기</span><span>${esc(q.guide)}</span></div>` : ''}
        <div class="trace-toolbar" role="group" aria-label="따라 쓰기 도구">
          <span class="toolbar-label">색</span>
          ${swatches}
          <button class="tool-btn${state.pen.eraser ? ' is-active' : ''}" type="button" data-tool="eraser" aria-pressed="${state.pen.eraser}">🧽 지우개</button>
        </div>
        <div class="trace-words">${words}</div>
        <div class="check-row"><button class="btn-check" type="button" data-check="${esc(q.id)}">확인</button></div>`;
    }

    if (q.type === 'bearing') {
      const words = (q.words || []).map((w, wi) => {
        const wordText = esc(w.text);
        const letters = (w.letters || []).map((ch, li) => `<button class="letter" type="button" data-word="${wi}" data-letter="${li}" aria-pressed="false" aria-label="${wordText}의 ${esc(ch)}"><span class="letter-char">${esc(ch)}</span><span class="letter-ring" aria-hidden="true"></span></button>`).join('');
        return `<div class="bearing-word" data-word="${wi}">
          <div class="bearing-row" role="group" aria-label="${wordText}에서 받침이 있는 글자를 눌러 ○표 하기">
            <span class="bearing-label">○표</span>
            ${letters}
          </div>
        </div>`;
      }).join('');
      return `${q.guide ? `<div class="q-guide"><span class="badge-mini">보기</span><span>${esc(q.guide)}</span></div>` : ''}
        <div class="bearing-words">${words}</div>
        <div class="check-row"><button class="btn-check" type="button" data-check="${esc(q.id)}">확인</button></div>`;
    }

    if (q.type === 'clock') {
      const guide = q.guide ? `<div class="q-guide"><span class="badge-mini">보기</span><span>${esc(q.guide)}</span></div>` : '';
      const blocks = (q.clocks || []).map((c, ci) => `<div class="clock-block" data-clock="${ci}">
        <div class="clock-wrap">
          <span class="clock-label" aria-hidden="true">${esc(c.label)}</span>
          ${clockSvg(c.hour, c.minute, `${ci + 1}번째 시계`)}
        </div>
        <div class="choice-list is-num" role="group" aria-label="${esc(c.label)}번 시계가 가리키는 시각">
          ${(c.choices || []).map((t, i) => `<button class="choice" type="button" data-qid="${esc(q.id)}" data-clock="${ci}" data-choice="${i}" aria-pressed="false">${esc(t)}</button>`).join('')}
        </div>
      </div>`).join('');
      return `${guide}
        <div class="clock-grid">${blocks}</div>
        <div class="check-row"><button class="btn-check" type="button" data-check="${esc(q.id)}">확인</button></div>`;
    }

    return '';
  }

  function passageHtml(q) {
    if (!q.passage) return '';
    return `<div class="q-passage"><span class="badge-mini">지문</span><span>${esc(q.passage)}</span></div>`;
  }

  // 읽어주기 버튼이 읽을 글: (지문 → 보기 안내 → 예시 → 질문 → 제목) 순서
  function ttsQuestionText(q) {
    return [q.passage, q.guide, q.example, q.question, q.prompt]
      .filter((t) => typeof t === 'string' && t.trim())
      .join(' ');
  }

  function ttsBtnHtml(text, label) {
    if (!text) return '';
    return `<button class="tts-btn" type="button" data-tts="1" data-tts-text="${esc(text)}" aria-pressed="false" aria-label="${esc(label || '읽어주기')}"><span class="tts-ico" aria-hidden="true">🔊</span><span class="tts-label">읽어주기</span></button>`;
  }

  function questionCardHtml(q) {
    const hint = q.hint
      ? `<div class="q-hint" id="hint-${esc(q.id)}" hidden><strong>💡 힌트</strong>${esc(q.hint)}</div>`
      : '';
    const hintBtn = q.hint
      ? `<button class="hint-btn" type="button" data-hint="${esc(q.id)}" aria-expanded="false" aria-controls="hint-${esc(q.id)}">💡 힌트</button>`
      : '';
    return `<article class="q-card" id="q-${esc(q.id)}" data-qid="${esc(q.id)}" data-type="${esc(q.type)}" aria-labelledby="qp-${esc(q.id)}">
      <div class="q-head">
        <span class="q-num" aria-hidden="true">${esc(String(q.number))}</span>
        <div class="q-head-main">
          <h3 class="q-prompt" id="qp-${esc(q.id)}">${esc(q.prompt)}</h3>
          <div class="q-tools">
            ${ttsBtnHtml(ttsQuestionText(q), `문제 ${q.number} 읽어주기: ${q.prompt}`)}
          </div>
        </div>
        <span class="q-star" aria-label="아직 모은 별이 아니에요" title="다 풀면 색칠!">☆</span>
      </div>
      ${passageHtml(q)}
      ${questionBodyHtml(q)}
      <div class="q-foot">
        ${hintBtn}
        <div class="q-feedback" id="fb-${esc(q.id)}" role="status" aria-live="polite"></div>
      </div>
      ${hint}
    </article>`;
  }

  function readingHtml(r) {
    const figure = r.image
      ? `<figure class="reading-figure">
          <img src="${esc(r.image)}"${r.imageSmall ? ` srcset="${esc(r.imageSmall)} 480w, ${esc(r.image)} 900w" sizes="(min-width: 720px) 236px, 200px"` : ''} width="900" height="900" alt="${esc(r.imageAlt || '')}" decoding="async">
        </figure>`
      : '';
    const readingText = (r.lines || []).join(' ');
    return `<div class="reading-card">
      <div class="reading-body">
        <div class="reading-head">
          <span class="reading-label">${esc(r.label || '짧은 글')}</span>
          ${ttsBtnHtml(readingText, '읽기 글 읽어주기')}
        </div>
        <div class="reading-text">${(r.lines || []).map((line) => `<p>${esc(line)}</p>`).join('')}</div>
      </div>
      ${figure}
    </div>`;
  }

  function sectionIllustrationHtml(sec) {
    const r = sec.illustration;
    if (!r || !r.image) return '';
    return `<figure class="section-banner">
        <img src="${esc(r.image)}"${r.imageSmall ? ` srcset="${esc(r.imageSmall)} 480w, ${esc(r.image)} 900w" sizes="(min-width: 720px) 560px, min(86vw, 560px)"` : ''} width="900" height="900" alt="${esc(r.imageAlt || '')}" decoding="async">
      </figure>`;
  }

  function sectionHtml(section) {
    return `<section class="quest-section" id="section-${esc(section.id)}" data-section="${esc(section.id)}" aria-labelledby="sec-${esc(section.id)}-title">
      <div class="section-head">
        <div class="section-meta">
          <span class="section-quest">${esc(section.quest || '')}</span>
          <span class="section-label">${esc(section.label || '')}</span>
        </div>
        <h2 class="section-title" id="sec-${esc(section.id)}-title">${esc(section.title || '')}</h2>
      </div>
      ${section.reading ? readingHtml(section.reading) : ''}
      ${sectionIllustrationHtml(section)}
      ${(section.questions || []).map(questionCardHtml).join('')}
    </section>`;
  }

  /* ── 영상 카드 ──────────────────────────────────────────────────────── */
  function videoItemHtml(v) {
    const id = String(v.id || '').replace(/[^A-Za-z0-9_-]/g, '');
    if (!id) return '';
    const src = `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&hl=ko`;
    return `<div class="video-item">
      ${v.note ? `<p class="video-note">${esc(v.note)}</p>` : ''}
      <div class="video-frame">
        <iframe data-src="${src}" title="${esc(v.title)}" loading="lazy"
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
          referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
      </div>
      <div class="video-meta">
        <span><strong>${esc(v.title)}</strong> · ${esc(v.channel || '')}${v.duration ? ` · ${esc(v.duration)}` : ''}</span>
        <a class="video-link" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">유튜브에서 보기 ↗</a>
      </div>
    </div>`;
  }

  function videoFoldHtml(v) {
    return `<details class="video-fold">
      <summary>
        <span class="video-sum-icon" aria-hidden="true">📺</span>
        <span class="video-sum-text">${esc(v.label || '도움 영상 보기')}</span>
        <span class="video-dur">${esc(v.duration || '영상')}</span>
        ${CHEVRON_SVG}
      </summary>
      <div class="video-body">${videoItemHtml(v)}</div>
    </details>`;
  }

  function renderFinaleVideos() {
    const wrap = $('#finale-videos');
    const list = DATA.finaleVideos || [];
    if (!wrap) return;
    if (!list.length) {
      const finale = $('#finale');
      if (finale) finale.hidden = true;
      return;
    }
    wrap.innerHTML = list.map(videoItemHtml).join('');
  }

  /* 접었을 때는 iframe을 비워 두고, 펼칠 때만 불러온다 (영상 자동 로드 방지) */
  document.addEventListener('toggle', (e) => {
    const det = e.target;
    if (!det || det.tagName !== 'DETAILS' || !det.classList.contains('video-fold')) return;
    const frames = det.querySelectorAll('iframe[data-src]');
    if (det.open) {
      frames.forEach((f) => { if (!f.getAttribute('src')) f.setAttribute('src', f.dataset.src); });
    } else {
      frames.forEach((f) => f.removeAttribute('src'));
    }
  }, true);

  /* ── 피드백·힌트 ────────────────────────────────────────────────────── */
  function feedback(qid, msg, kind) {
    const fb = document.getElementById(`fb-${qid}`);
    if (!fb) return;
    fb.textContent = msg || '';
    fb.className = `q-feedback${msg && kind ? ` is-${kind}` : ''}`;
  }

  function revealHint(qid, forceOpen) {
    const card = document.getElementById(`q-${qid}`);
    if (!card) return;
    const hint = card.querySelector('.q-hint');
    const btn = card.querySelector('.hint-btn');
    if (!hint) return;
    if (!hint.hidden && !forceOpen) return;
    hint.hidden = false;
    if (btn) btn.setAttribute('aria-expanded', 'true');
  }

  function toggleHint(qid) {
    const card = document.getElementById(`q-${qid}`);
    if (!card) return;
    const hint = card.querySelector('.q-hint');
    const btn = card.querySelector('.hint-btn');
    if (!hint) return;
    const open = hint.hidden;
    hint.hidden = !open;
    if (btn) btn.setAttribute('aria-expanded', String(open));
  }

  function hideHint(qid) {
    const card = document.getElementById(`q-${qid}`);
    if (!card) return;
    const hint = card.querySelector('.q-hint');
    const btn = card.querySelector('.hint-btn');
    if (hint) hint.hidden = true;
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }

  function registerWrong(qid) {
    state.attempts[qid] = (state.attempts[qid] || 0) + 1;
  }

  /* ── 채점 ───────────────────────────────────────────────────────────── */
  function solveQuestion(qid) {
    if (state.solved.includes(qid)) return;
    const q = getQuestion(qid);
    if (!q) return;
    state.solved.push(qid);
    saveState();
    updateDoneNote();

    const card = document.getElementById(`q-${qid}`);
    if (card) {
      card.classList.add('is-solved');
      const star = card.querySelector('.q-star');
      if (star) {
        star.textContent = '★';
        star.setAttribute('aria-label', '별을 모았어요');
      }
      const hintBtn = card.querySelector('.hint-btn');
      if (hintBtn) hintBtn.hidden = true;
      hideHint(qid);
    }
    feedback(qid, q.success || '참 잘했어요! 별을 하나 모았어요.', 'ok');
    updateProgress(true);

    if (state.solved.length >= TOTAL && !state.completed) {
      state.completed = true;
      markSheetDone();
      showCelebration({ confetti: true, scroll: true });
    }
  }

  function handleChoiceClick(btn) {
    const qid = btn.dataset.qid;
    const q = getQuestion(qid);
    const card = btn.closest('.q-card');
    if (!q || !card || state.solved.includes(qid)) return;

    if (q.type === 'clock') {
      const block = btn.closest('.clock-block');
      if (!block) return;
      block.querySelectorAll('.choice').forEach((b) => {
        b.classList.remove('is-selected', 'is-wrong');
        b.setAttribute('aria-pressed', 'false');
      });
      btn.classList.add('is-selected');
      btn.setAttribute('aria-pressed', 'true');
      feedback(qid, '', null);
      return;
    }

    const idx = Number(btn.dataset.choice);
    if (idx === Number(q.answer)) {
      card.querySelectorAll('.choice').forEach((b) => {
        b.disabled = true;
        b.classList.remove('is-wrong');
        if (Number(b.dataset.choice) === Number(q.answer)) b.classList.add('is-correct');
      });
      solveQuestion(qid);
    } else {
      registerWrong(qid);
      btn.classList.remove('is-wrong');
      void btn.offsetWidth;
      btn.classList.add('is-wrong');
      window.setTimeout(() => btn.classList.remove('is-wrong'), 750);
      feedback(qid, '아직이에요. 다시 한번 생각해 보고 골라 보세요.', 'retry');
      if (state.attempts[qid] >= 2) revealHint(qid);
    }
  }

  /* 터치 짝맞추기(match): 왼쪽 항목 → 오른쪽 항목을 차례로 눌러 짝을 만든다. */
  function handleMatchClick(btn) {
    const qid = btn.dataset.qid;
    const q = getQuestion(qid);
    const card = btn.closest('.q-card');
    if (!q || !card || state.solved.includes(qid) || btn.classList.contains('is-matched')) return;
    const grid = card.querySelector('.match-grid');
    if (!grid) return;

    if (btn.dataset.matchLeft !== undefined) {
      const wasSelected = btn.classList.contains('is-selected');
      grid.querySelectorAll('.match-left').forEach((b) => {
        b.classList.remove('is-selected');
        b.setAttribute('aria-pressed', 'false');
      });
      if (!wasSelected) {
        btn.classList.add('is-selected');
        btn.setAttribute('aria-pressed', 'true');
      }
      return;
    }

    const leftBtn = grid.querySelector('.match-left.is-selected');
    if (!leftBtn) {
      feedback(qid, '먼저 왼쪽 항목을 누르고, 알맞은 짝을 눌러 주세요.', 'retry');
      return;
    }
    const li = Number(leftBtn.dataset.matchLeft);
    const rj = Number(btn.dataset.matchRight);
    const want = Number((q.answer || [])[li]);

    if (want === rj) {
      leftBtn.classList.remove('is-selected');
      leftBtn.classList.add('is-matched');
      leftBtn.setAttribute('aria-pressed', 'false');
      leftBtn.disabled = true;
      btn.classList.add('is-matched');
      btn.disabled = true;
      btn.setAttribute('aria-pressed', 'true');
      feedback(qid, '짝이 맞아요! 다음 짝을 이어 보세요.', 'ok');
      const total = (q.left || []).length;
      if (grid.querySelectorAll('.match-left.is-matched').length >= total) {
        solveQuestion(qid);
      }
    } else {
      registerWrong(qid);
      leftBtn.classList.remove('is-selected');
      leftBtn.setAttribute('aria-pressed', 'false');
      btn.classList.remove('is-wrong');
      void btn.offsetWidth;
      btn.classList.add('is-wrong');
      window.setTimeout(() => btn.classList.remove('is-wrong'), 750);
      feedback(qid, '아직 짝이 아니에요. 다시 한번 생각해 보고 알맞은 짝을 골라 보세요.', 'retry');
      if (state.attempts[qid] >= 2) revealHint(qid);
    }
  }

  function normalizeAnswer(text) {
    return String(text || '').replace(/\s+/g, '').replace(/[.,!?~·'"“”‘’()]/g, '').toLowerCase();
  }

  function checkTextAnswer(form) {
    const qid = form.dataset.qid;
    const q = getQuestion(qid);
    const card = form.closest('.q-card');
    if (!q || !card || state.solved.includes(qid)) return;
    const input = form.querySelector('.answer-input');
    if (!input) return;
    const value = input.value.trim();
    if (!value) {
      feedback(qid, '답을 먼저 써 보세요.', 'retry');
      input.focus();
      return;
    }
    const ok = (q.answers || []).some((a) => normalizeAnswer(a) === normalizeAnswer(value));
    if (ok) {
      input.classList.remove('is-wrong');
      input.classList.add('is-correct');
      input.readOnly = true;
      const btn = form.querySelector('.btn-check');
      if (btn) { btn.disabled = true; btn.textContent = '정답!'; }
      solveQuestion(qid);
    } else {
      registerWrong(qid);
      input.classList.remove('is-wrong');
      void input.offsetWidth;
      input.classList.add('is-wrong');
      window.setTimeout(() => input.classList.remove('is-wrong'), 750);
      feedback(qid, '아직이에요. 글을 다시 읽어 보고 찾아서 써 보세요.', 'retry');
      if (state.attempts[qid] >= 2) revealHint(qid);
      input.focus();
      input.select();
    }
  }

  function toggleLetter(btn) {
    const wordEl = btn.closest('.trace-word') || btn.closest('.bearing-word');
    const card = btn.closest('.q-card');
    if (!wordEl || !card || state.solved.includes(card.dataset.qid)) return;
    const pressed = btn.getAttribute('aria-pressed') === 'true';
    btn.setAttribute('aria-pressed', String(!pressed));
    btn.classList.toggle('is-marked', !pressed);
    wordEl.classList.remove('is-wrong-row', 'is-ok-row');
  }

  function checkTrace(qid) {
    const q = getQuestion(qid);
    const card = document.getElementById(`q-${qid}`);
    if (!q || !card || state.solved.includes(qid)) return;
    const wordEls = $$('.trace-word', card);
    const wrongIdx = [];
    wordEls.forEach((wEl, wi) => {
      const word = (q.words || [])[wi];
      if (!word) return;
      const btns = $$('.letter', wEl);
      let rowOk = true;
      btns.forEach((b, li) => {
        const pressed = b.getAttribute('aria-pressed') === 'true';
        const should = (word.bearing || []).includes(li);
        if (pressed !== should) rowOk = false;
      });
      wEl.classList.remove('is-wrong-row', 'is-ok-row');
      if (rowOk) wEl.classList.add('is-ok-row');
      else wrongIdx.push(wi);
    });

    if (wrongIdx.length === 0) {
      wordEls.forEach((wEl, wi) => {
        const word = (q.words || [])[wi];
        $$('.letter', wEl).forEach((b) => {
          const li = Number(b.dataset.letter);
          b.disabled = true;
          b.classList.remove('is-marked');
          b.classList.add('is-correct-letter');
          b.setAttribute('aria-pressed', String((word.bearing || []).includes(li)));
        });
        wEl.classList.remove('is-wrong-row');
      });
      const checkBtn = card.querySelector(`[data-check="${qid}"]`);
      if (checkBtn) checkBtn.disabled = true;
      solveQuestion(qid);
    } else {
      registerWrong(qid);
      wrongIdx.forEach((wi) => {
        const wEl = wordEls[wi];
        if (!wEl) return;
        wEl.classList.remove('is-wrong-row');
        void wEl.offsetWidth;
        wEl.classList.add('is-wrong-row');
      });
      window.setTimeout(() => wordEls.forEach((w) => w.classList.remove('is-wrong-row')), 850);
      const names = wrongIdx.map((wi) => `'${(q.words || [])[wi].text}'`).join(', ');
      feedback(qid, `아직이에요. ${names} 낱말을 다시 살펴보세요. 받침이 있는 글자에만 동그라미를 해요.`, 'retry');
      if (state.attempts[qid] >= 2) revealHint(qid);
    }
  }

  function checkBearing(qid) {
    const q = getQuestion(qid);
    const card = document.getElementById(`q-${qid}`);
    if (!q || !card || state.solved.includes(qid)) return;
    const wordEls = $$('.bearing-word', card);
    const wrongIdx = [];
    wordEls.forEach((wEl, wi) => {
      const word = (q.words || [])[wi];
      if (!word) return;
      let rowOk = true;
      $$('.letter', wEl).forEach((b, li) => {
        const pressed = b.getAttribute('aria-pressed') === 'true';
        const should = (word.bearing || []).includes(li);
        if (pressed !== should) rowOk = false;
      });
      wEl.classList.remove('is-wrong-row', 'is-ok-row');
      if (rowOk) wEl.classList.add('is-ok-row');
      else wrongIdx.push(wi);
    });

    if (wrongIdx.length === 0) {
      wordEls.forEach((wEl, wi) => {
        const word = (q.words || [])[wi];
        $$('.letter', wEl).forEach((b) => {
          const li = Number(b.dataset.letter);
          b.disabled = true;
          b.classList.remove('is-marked');
          const on = (word.bearing || []).includes(li);
          b.classList.toggle('is-correct-letter', on);
          b.setAttribute('aria-pressed', String(on));
        });
        wEl.classList.remove('is-wrong-row');
      });
      const checkBtn = card.querySelector(`[data-check="${qid}"]`);
      if (checkBtn) checkBtn.disabled = true;
      solveQuestion(qid);
    } else {
      registerWrong(qid);
      wrongIdx.forEach((wi) => {
        const wEl = wordEls[wi];
        if (!wEl) return;
        wEl.classList.remove('is-wrong-row');
        void wEl.offsetWidth;
        wEl.classList.add('is-wrong-row');
      });
      window.setTimeout(() => wordEls.forEach((w) => w.classList.remove('is-wrong-row')), 850);
      const names = wrongIdx.map((wi) => `‘${(q.words || [])[wi].text}’`).join(', ');
      feedback(qid, `아직이에요. ${names} 낱말을 다시 살펴보세요. 받침이 있는 글자에만 ○표를 해요.`, 'retry');
      if (state.attempts[qid] >= 2) revealHint(qid);
    }
  }

  function checkClock(qid) {
    const q = getQuestion(qid);
    const card = document.getElementById(`q-${qid}`);
    if (!q || !card || state.solved.includes(qid)) return;
    const blocks = $$('.clock-block', card);
    const chosen = blocks.map((b) => b.querySelector('.choice.is-selected'));
    if (chosen.some((c) => !c)) {
      feedback(qid, '두 시계 모두 답을 골라 주세요.', 'retry');
      return;
    }
    const wrongIdx = [];
    blocks.forEach((b, i) => {
      const idx = Number(chosen[i].dataset.choice);
      if (!q.clocks[i] || idx !== Number(q.clocks[i].answer)) wrongIdx.push(i);
    });

    if (wrongIdx.length === 0) {
      blocks.forEach((b, i) => {
        $$('.choice', b).forEach((btn) => {
          btn.disabled = true;
          btn.classList.remove('is-wrong');
          if (Number(btn.dataset.choice) === Number(q.clocks[i].answer)) {
            btn.classList.add('is-correct');
            btn.classList.remove('is-selected');
          }
        });
      });
      const checkBtn = card.querySelector(`[data-check="${qid}"]`);
      if (checkBtn) checkBtn.disabled = true;
      solveQuestion(qid);
    } else {
      registerWrong(qid);
      wrongIdx.forEach((i) => {
        const c = chosen[i];
        c.classList.remove('is-wrong');
        void c.offsetWidth;
        c.classList.add('is-wrong');
        window.setTimeout(() => c.classList.remove('is-wrong'), 750);
      });
      const msgs = wrongIdx.map((i) => (i === 0
        ? '①번 시계를 다시 봐요. 긴바늘이 12를 가리키면 정각이에요.'
        : '②번 시계를 다시 봐요. 긴바늘이 6을 가리키면 30분이에요.'));
      feedback(qid, `아직이에요. ${msgs.join(' ')}`, 'retry');
      if (state.attempts[qid] >= 2) revealHint(qid);
    }
  }

  /* ── 따라 쓰기 캔버스 ───────────────────────────────────────────────── */
  function setupCanvas(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = canvas.width;
    const H = canvas.height;
    const wordEl = canvas.closest('.trace-word');
    let drawing = false;
    let last = null;
    let activePointer = null;

    const getPos = (e) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (e.clientX - rect.left) * (W / rect.width),
        y: (e.clientY - rect.top) * (H / rect.height),
      };
    };

    const applyStroke = () => {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (state.pen.eraser) {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.strokeStyle = 'rgba(0,0,0,1)';
        ctx.fillStyle = 'rgba(0,0,0,1)';
        ctx.lineWidth = 72;
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = state.pen.color;
        ctx.fillStyle = state.pen.color;
        ctx.lineWidth = 22;
      }
    };

    const onDown = (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      drawing = true;
      activePointer = e.pointerId;
      try { canvas.setPointerCapture(activePointer); } catch (_) {}
      const p = getPos(e);
      last = p;
      applyStroke();
      ctx.beginPath();
      ctx.arc(p.x, p.y, ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
      if (wordEl && !state.pen.eraser) wordEl.classList.add('has-ink');
    };

    const onMove = (e) => {
      if (!drawing) return;
      if (activePointer !== null && e.pointerId !== activePointer) return;
      e.preventDefault();
      const p = getPos(e);
      applyStroke();
      ctx.beginPath();
      ctx.moveTo(last.x, last.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      last = p;
    };

    const onEnd = (e) => {
      if (!drawing) return;
      if (activePointer !== null && e.pointerId !== activePointer) return;
      drawing = false;
      try { canvas.releasePointerCapture(activePointer); } catch (_) {}
      activePointer = null;
      last = null;
      ctx.globalCompositeOperation = 'source-over';
    };

    canvas.addEventListener('pointerdown', onDown, { passive: false });
    canvas.addEventListener('pointermove', onMove, { passive: false });
    canvas.addEventListener('pointerup', onEnd);
    canvas.addEventListener('pointercancel', onEnd);
    canvas.addEventListener('lostpointercapture', onEnd);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  function setPenColor(color) {
    state.pen.color = color;
    state.pen.eraser = false;
    $$('.swatch', sectionsEl).forEach((s) => {
      const on = s.dataset.color === color;
      s.classList.toggle('is-active', on);
      s.setAttribute('aria-pressed', String(on));
    });
    $$('[data-tool="eraser"]', sectionsEl).forEach((b) => {
      b.classList.remove('is-active');
      b.setAttribute('aria-pressed', 'false');
    });
  }

  function toggleEraser() {
    const next = !state.pen.eraser;
    if (!next) {
      setPenColor(state.pen.color);
      return;
    }
    state.pen.eraser = true;
    $$('.swatch', sectionsEl).forEach((s) => {
      s.classList.remove('is-active');
      s.setAttribute('aria-pressed', 'false');
    });
    $$('[data-tool="eraser"]', sectionsEl).forEach((b) => {
      b.classList.add('is-active');
      b.setAttribute('aria-pressed', 'true');
    });
  }

  function clearTrace(clearBtn) {
    const wordEl = clearBtn.closest('.trace-word');
    if (!wordEl) return;
    const canvas = wordEl.querySelector('canvas.trace-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    wordEl.classList.remove('has-ink', 'is-wrong-row', 'is-ok-row');
  }

  /* ── 🔊 읽어주기 (기기 기본 한국어 음성 · 버튼을 누를 때만 재생 · 자동 재생 없음) ── */
  const TTS_OK = typeof window.speechSynthesis !== 'undefined' && typeof window.SpeechSynthesisUtterance !== 'undefined';
  let ttsToken = 0;
  let ttsBtn = null;
  let ttsVoices = [];

  function loadTtsVoices() {
    if (!TTS_OK) return;
    try { ttsVoices = window.speechSynthesis.getVoices() || []; } catch (_) { ttsVoices = []; }
  }

  function pickKoreanVoice() {
    if (!ttsVoices.length) loadTtsVoices();
    const ko = ttsVoices.filter((v) => /^ko([-_]|$)/i.test(String(v.lang || '')));
    if (!ko.length) return null;
    return ko.find((v) => v.localService) || ko[0];
  }

  // 긴 글은 문장 단위로 끊어 차례로 읽는다 (긴 문장이 중간에 끊기는 기기 문제 방지)
  function splitForSpeech(text) {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    if (!clean) return [];
    const parts = clean.match(/[^.!?…。？！]+[.!?…。？！]*\s*/g) || [clean];
    const out = [];
    parts.forEach((p) => {
      const t = p.trim();
      if (!t) return;
      if (out.length && t.length < 12) out[out.length - 1] += ' ' + t;
      else out.push(t);
    });
    return out;
  }

  function setTtsBtn(btn, speaking) {
    if (!btn) return;
    btn.classList.toggle('is-speaking', speaking);
    btn.setAttribute('aria-pressed', speaking ? 'true' : 'false');
    const ico = btn.querySelector('.tts-ico');
    const lab = btn.querySelector('.tts-label');
    if (ico) ico.textContent = speaking ? '■' : '🔊';
    if (lab) lab.textContent = speaking ? '정지' : '읽어주기';
  }

  function stopSpeaking() {
    ttsToken += 1;
    if (TTS_OK) { try { window.speechSynthesis.cancel(); } catch (_) {} }
    if (ttsBtn) setTtsBtn(ttsBtn, false);
    ttsBtn = null;
  }

  function speakFromButton(btn) {
    if (!TTS_OK || !btn) return;
    const wasSpeaking = Boolean(window.speechSynthesis.speaking || window.speechSynthesis.pending);
    const same = ttsBtn === btn && btn.classList.contains('is-speaking');
    const text = btn.dataset.ttsText || '';
    stopSpeaking();                       // 다른 버튼이면 기존 음성 cancel, 같은 버튼이면 정지
    if (same || !text) return;
    const chunks = splitForSpeech(text);
    if (!chunks.length) return;
    const token = ttsToken;
    ttsBtn = btn;
    setTtsBtn(btn, true);
    const start = () => {
      if (token !== ttsToken) return;
      const voice = pickKoreanVoice();
      chunks.forEach((chunk, i) => {
        const utter = new window.SpeechSynthesisUtterance(chunk);
        utter.lang = 'ko-KR';
        utter.rate = 0.92;
        utter.pitch = 1.0;
        if (voice) utter.voice = voice;
        const isLast = i === chunks.length - 1;
        const finish = () => {
          if (token !== ttsToken) return;
          if (isLast) { ttsBtn = null; setTtsBtn(btn, false); }
        };
        utter.onend = finish;
        utter.onerror = finish;
        window.speechSynthesis.speak(utter);
      });
    };
    // cancel() 직후 곧바로 speak() 하면 무시하는 브라우저가 있어 아주 짧게 쉰다
    if (wasSpeaking) window.setTimeout(start, 80);
    else start();
  }

  /* ── 상단 별 퀵 바 (스크롤해도 따라오는 ☆/★ + 숫자 + "+1 별!" 토스트) ── */
  function buildQuickStars() {
    if (!sqStarsEl) return;
    sqStarsEl.innerHTML = Array.from({ length: TOTAL }, () => '<span class="sq-star">★</span>').join('');
    sqStars = $$('.sq-star', sqStarsEl);
  }

  function showQuickToast(text) {
    if (!sqToastEl) return;
    window.clearTimeout(toastTimer);
    sqToastEl.textContent = text;
    sqToastEl.classList.remove('is-show');
    void sqToastEl.offsetWidth;
    sqToastEl.classList.add('is-show');
    toastTimer = window.setTimeout(() => sqToastEl.classList.remove('is-show'), 1600);
  }

  /* ── 글자 크기 조절 (가− / 가+ · 4단계 · 이 기기의 모든 회차에 공통 저장) ── */
  const FS_KEY = 'todayStudy:play:fs';
  const FS_STEPS = [0.9, 1, 1.15, 1.3];
  const FS_LABELS = ['90%', '100%', '115%', '130%'];
  const fsState = { idx: 1 };

  function applyFontScale(idx, { save = true, announce = false } = {}) {
    const i = Math.max(0, Math.min(FS_STEPS.length - 1, idx));
    fsState.idx = i;
    document.documentElement.style.setProperty('--fs-scale', String(FS_STEPS[i]));
    const pct = $('#font-pct');
    if (pct) pct.textContent = FS_LABELS[i];
    const dec = $('#font-dec');
    const inc = $('#font-inc');
    if (dec) { dec.disabled = i === 0; dec.setAttribute('aria-label', `글자 작게 (지금 ${FS_LABELS[i]})`); }
    if (inc) { inc.disabled = i === FS_STEPS.length - 1; inc.setAttribute('aria-label', `글자 크게 (지금 ${FS_LABELS[i]})`); }
    if (save) { try { localStorage.setItem(FS_KEY, String(i)); } catch (_) {} }
    if (announce) showQuickToast(`글자 크기 ${FS_LABELS[i]}`);
  }

  function loadFontScale() {
    let i = 1;
    try {
      const raw = Number.parseInt(localStorage.getItem(FS_KEY), 10);
      if (Number.isFinite(raw) && raw >= 0 && raw < FS_STEPS.length) i = raw;
    } catch (_) {}
    applyFontScale(i, { save: false });
  }

  function bindFontControls() {
    const dec = $('#font-dec');
    const inc = $('#font-inc');
    if (dec) dec.addEventListener('click', () => applyFontScale(fsState.idx - 1, { announce: true }));
    if (inc) inc.addEventListener('click', () => applyFontScale(fsState.idx + 1, { announce: true }));
  }

  /* ── 진행률 · 축하 ──────────────────────────────────────────────────── */
  function updateProgress(animate) {
    const count = state.solved.length;
    const pct = TOTAL ? Math.round((count / TOTAL) * 100) : 0;
    if (progressFill) progressFill.style.width = `${pct}%`;
    if (progressBar) {
      progressBar.setAttribute('aria-valuenow', String(count));
      progressBar.setAttribute('aria-valuemax', String(TOTAL));
    }
    if (sqStars.length !== TOTAL) buildQuickStars();
    if (sqCountEl) sqCountEl.textContent = String(count);
    if (quickBar) quickBar.setAttribute('aria-label', `모은 별 ${count}개, 모두 ${TOTAL}개`);
    sqStars.forEach((star, i) => star.classList.toggle('is-on', i < count));
    starSlots.forEach((slot, i) => slot.classList.toggle('is-on', i < count));
    if (starNote) {
      if (count >= TOTAL) starNote.textContent = `별 ${TOTAL}개를 모두 모았어요! 🎉`;
      else if (count === 0) starNote.textContent = '문제를 맞히면 별이 하나씩 켜져요!';
      else starNote.textContent = `별 ${count}개 모았어요! ${TOTAL - count}개 남았어요.`;
    }
    if (animate) {
      const lastStar = sqStars[count - 1];
      if (lastStar) {
        lastStar.classList.remove('is-pop');
        void lastStar.offsetWidth;
        lastStar.classList.add('is-pop');
        window.setTimeout(() => lastStar.classList.remove('is-pop'), 720);
      }
      if (sqCountBox) {
        sqCountBox.classList.remove('is-pop');
        void sqCountBox.offsetWidth;
        sqCountBox.classList.add('is-pop');
        window.setTimeout(() => sqCountBox.classList.remove('is-pop'), 560);
      }
      showQuickToast(count >= TOTAL ? `+1 별! ${TOTAL}개 모두 모았어요! 🎉` : '+1 별!');
      const lastSlot = starSlots[count - 1];
      if (lastSlot) {
        lastSlot.style.transform = 'scale(1.55) rotate(14deg)';
        window.setTimeout(() => { lastSlot.style.transform = ''; }, 430);
      }
    }
  }

  function lockFinale(locked) {
    if (!finaleDetails) return;
    finaleDetails.classList.toggle('is-locked', locked);
    if (locked) {
      finaleDetails.open = false;
      if (finaleLockMsg) finaleLockMsg.textContent = `별 ${TOTAL}개 모으면 열려요`;
    } else if (finaleLockMsg) {
      finaleLockMsg.textContent = '열렸어요! 🎉';
    }
  }

  function clearConfetti() {
    window.clearTimeout(confettiTimer);
    if (confettiLayer) confettiLayer.innerHTML = '';
  }

  function launchConfetti() {
    if (reduced() || !confettiLayer) return;
    clearConfetti();
    const colors = ['#F26A0F', '#FFD9B8', '#FFF1E3', '#1E2430', '#FFFFFF'];
    for (let i = 0; i < 72; i += 1) {
      const piece = document.createElement('i');
      piece.className = 'confetti';
      piece.style.left = `${(Math.random() * 100).toFixed(1)}vw`;
      piece.style.background = colors[i % colors.length];
      piece.style.setProperty('--dx', `${(Math.random() * 180 - 90).toFixed(0)}px`);
      piece.style.setProperty('--rot', `${(Math.random() * 900 - 300).toFixed(0)}deg`);
      piece.style.animationDuration = `${(2.6 + Math.random() * 1.9).toFixed(2)}s`;
      piece.style.animationDelay = `${(Math.random() * 0.55).toFixed(2)}s`;
      if (i % 3 === 0) {
        piece.style.width = '9px';
        piece.style.height = '9px';
        piece.style.borderRadius = '50%';
      }
      confettiLayer.appendChild(piece);
    }
    confettiTimer = window.setTimeout(clearConfetti, 5600);
  }

  function showCelebration({ confetti = true, scroll = true } = {}) {
    if (!celebrationEl) return;
    celebrationEl.hidden = false;
    lockFinale(false);
    if (confetti) launchConfetti();
    if (scroll) {
      window.setTimeout(() => {
        celebrationEl.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'center' });
      }, 140);
    }
  }

  function hideCelebration() {
    if (celebrationEl) celebrationEl.hidden = true;
    clearConfetti();
  }

  /* ── 저장된 정답 화면 복원 ──────────────────────────────────────────── */
  function applySolvedUI(qid) {
    const q = getQuestion(qid);
    const card = document.getElementById(`q-${qid}`);
    if (!q || !card) return;
    card.classList.add('is-solved');
    const star = card.querySelector('.q-star');
    if (star) {
      star.textContent = '★';
      star.setAttribute('aria-label', '별을 모았어요');
    }
    const hintBtn = card.querySelector('.hint-btn');
    if (hintBtn) hintBtn.hidden = true;
    hideHint(qid);

    if (q.type === 'choice') {
      $$('.choice', card).forEach((b) => {
        b.disabled = true;
        if (Number(b.dataset.choice) === Number(q.answer)) b.classList.add('is-correct');
      });
    } else if (q.type === 'match') {
      $$('.match-left', card).forEach((b) => {
        b.disabled = true;
        b.classList.remove('is-selected');
        b.classList.add('is-matched');
        b.setAttribute('aria-pressed', 'false');
      });
      $$('.match-right', card).forEach((b) => {
        b.disabled = true;
        b.classList.add('is-matched');
        b.setAttribute('aria-pressed', 'true');
      });
    } else if (q.type === 'text') {
      const input = card.querySelector('.answer-input');
      if (input) {
        input.value = (q.answers || [])[0] || '';
        input.readOnly = true;
        input.classList.add('is-correct');
      }
      const btn = card.querySelector('.btn-check');
      if (btn) { btn.disabled = true; btn.textContent = '정답!'; }
    } else if (q.type === 'trace') {
      $$('.trace-word', card).forEach((wEl, wi) => {
        const word = (q.words || [])[wi];
        if (!word) return;
        $$('.letter', wEl).forEach((b) => {
          const li = Number(b.dataset.letter);
          const on = (word.bearing || []).includes(li);
          b.disabled = true;
          b.classList.remove('is-marked');
          b.classList.toggle('is-correct-letter', on);
          b.setAttribute('aria-pressed', String(on));
        });
      });
      const btn = card.querySelector(`[data-check="${qid}"]`);
      if (btn) btn.disabled = true;
    } else if (q.type === 'bearing') {
      $$('.bearing-word', card).forEach((wEl, wi) => {
        const word = (q.words || [])[wi];
        if (!word) return;
        $$('.letter', wEl).forEach((b) => {
          const li = Number(b.dataset.letter);
          const on = (word.bearing || []).includes(li);
          b.disabled = true;
          b.classList.remove('is-marked');
          b.classList.toggle('is-correct-letter', on);
          b.setAttribute('aria-pressed', String(on));
        });
      });
      const btn = card.querySelector(`[data-check="${qid}"]`);
      if (btn) btn.disabled = true;
    } else if (q.type === 'clock') {
      $$('.clock-block', card).forEach((block, i) => {
        $$('.choice', block).forEach((b) => {
          b.disabled = true;
          if (q.clocks[i] && Number(b.dataset.choice) === Number(q.clocks[i].answer)) b.classList.add('is-correct');
        });
      });
      const btn = card.querySelector(`[data-check="${qid}"]`);
      if (btn) btn.disabled = true;
    }
    feedback(qid, q.success || '참 잘했어요!', 'ok');
  }

  /* ── 렌더링 ─────────────────────────────────────────────────────────── */
  function render() {
    if (!sectionsEl) return;
    stopSpeaking();
    sectionsEl.innerHTML = (DATA.sections || []).map(sectionHtml).join('');

    // 문제 아래에 도움 영상 카드 배치 (같은 문제 뒤에 여러 개면 순서대로 쌓는다)
    const cursorMap = new Map();
    (DATA.sections || []).forEach((section) => {
      const lastQ = (section.questions || [])[section.questions.length - 1];
      (section.videos || []).forEach((v) => {
        const anchorId = v.afterQuestion || (lastQ ? lastQ.id : '');
        const anchor = anchorId ? document.getElementById(`q-${anchorId}`) : null;
        if (!anchor) return;
        const block = document.createElement('div');
        block.className = 'video-block';
        block.innerHTML = videoFoldHtml(v);
        const cursor = cursorMap.get(anchorId) || anchor;
        cursor.after(block);
        cursorMap.set(anchorId, block);
      });
    });

    $$('canvas.trace-canvas', sectionsEl).forEach(setupCanvas);
    state.solved.forEach(applySolvedUI);
    updateProgress(false);

    if (TOTAL > 0 && state.solved.length >= TOTAL) {
      state.completed = true;
      markSheetDone();
      showCelebration({ confetti: false, scroll: false });
    } else {
      state.completed = false;
      hideCelebration();
      lockFinale(true);
    }
    updateDoneNote();
  }

  /* ── 다시 풀기 (두 번 눌러야 실행) ──────────────────────────────────── */
  function disarmReset() {
    window.clearTimeout(resetTimer);
    resetBtns.forEach((b) => {
      b.classList.remove('is-armed');
      if (resetHtml.has(b)) b.innerHTML = resetHtml.get(b);
    });
  }

  function armOrReset(btn) {
    if (!btn.classList.contains('is-armed')) {
      resetBtns.forEach((b) => {
        if (!resetHtml.has(b)) resetHtml.set(b, b.innerHTML);
        b.classList.add('is-armed');
        b.textContent = '한 번 더 누르면 다시 시작!';
      });
      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(disarmReset, 3200);
      return;
    }
    performReset();
  }

  function performReset() {
    disarmReset();
    try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
    state.solved = [];
    state.attempts = {};
    state.completed = false;
    state.pen = { color: '#222222', eraser: false };
    hideCelebration();
    render();
    window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' });
  }

  /* ── 이벤트 바인딩 ──────────────────────────────────────────────────── */
  function bindStaticEvents() {
    if (sectionsEl) {
      sectionsEl.addEventListener('click', (e) => {
        const ttsEl = e.target.closest('[data-tts]');
        if (ttsEl) { speakFromButton(ttsEl); return; }
        const swatch = e.target.closest('.swatch');
        if (swatch) { setPenColor(swatch.dataset.color); return; }
        const eraser = e.target.closest('[data-tool="eraser"]');
        if (eraser) { toggleEraser(); return; }
        const clearBtn = e.target.closest('[data-clear-word]');
        if (clearBtn) { clearTrace(clearBtn); return; }
        const letter = e.target.closest('.letter');
        if (letter) { toggleLetter(letter); return; }
        const matchBtn = e.target.closest('.match-item');
        if (matchBtn) { handleMatchClick(matchBtn); return; }
        const hintBtn = e.target.closest('[data-hint]');
        if (hintBtn) { toggleHint(hintBtn.dataset.hint); return; }
        const checkBtn = e.target.closest('[data-check]');
        if (checkBtn) {
          const qid = checkBtn.dataset.check;
          const q = getQuestion(qid);
          if (!q) return;
          if (q.type === 'trace') checkTrace(qid);
          else if (q.type === 'bearing') checkBearing(qid);
          else if (q.type === 'clock') checkClock(qid);
          return;
        }
        const choice = e.target.closest('.choice[data-qid]');
        if (choice) handleChoiceClick(choice);
      });

      sectionsEl.addEventListener('submit', (e) => {
        const form = e.target.closest('form.text-answer');
        if (!form) return;
        e.preventDefault();
        checkTextAnswer(form);
      });
    }

    // 다시 풀기 버튼 (하단 + 축하 배너)
    resetBtns.forEach((b) => b.addEventListener('click', () => armOrReset(b)));

    // 축하 배너 → 마무리 영상 열기
    const celebVideoBtn = $('#celeb-video-btn');
    if (celebVideoBtn) {
      celebVideoBtn.addEventListener('click', () => {
        if (!finaleDetails || finaleDetails.classList.contains('is-locked')) return;
        finaleDetails.open = true;
        finaleDetails.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
      });
    }

    // 페이지를 떠나면 읽어주기 정지
    window.addEventListener('pagehide', stopSpeaking);
    window.addEventListener('beforeunload', stopSpeaking);

    // 잠긴 마무리 영상 카드
    if (finaleDetails) {
      const summary = finaleDetails.querySelector('summary');
      if (summary) {
        summary.addEventListener('click', (e) => {
          if (!finaleDetails.classList.contains('is-locked')) return;
          e.preventDefault();
          finaleDetails.classList.remove('is-shake');
          void finaleDetails.offsetWidth;
          finaleDetails.classList.add('is-shake');
          window.setTimeout(() => finaleDetails.classList.remove('is-shake'), 520);
        });
      }
    }
  }

  /* ── 시작 ───────────────────────────────────────────────────────────── */
  function init() {
    state.solved = loadState();
    if (TTS_OK) {
      loadTtsVoices();
      try { window.speechSynthesis.addEventListener('voiceschanged', loadTtsVoices); } catch (_) {}
    } else {
      document.documentElement.classList.add('no-tts');
    }
    loadFontScale();
    buildQuickStars();
    bindFontControls();
    ensureDoneNote();
    renderFinaleVideos();
    bindStaticEvents();
    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
