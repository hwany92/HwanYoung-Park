/* ==========================================================================
   엄마표학습지 — progress.js (공용 '내 공부 기록' 저장 모듈)
   - 서버·로그인 없이 이 브라우저(localStorage)에만 저장한다.
   - 키 규칙
       momstudy-done-v1    완료한 학습지 id 배열  (예: ["today-10", "hanja-6-2"])
       momstudy-filter-v1  마지막으로 고른 필터    { tab, grade, subject, sort }
       arcade-star-best-v1 미니게임 최고 점수      (play/arcade.html이 저장)
   - 사생활 보호 모드·용량 초과처럼 localStorage를 못 쓰는 환경에서도 화면이
     그대로 동작하도록, 읽기/쓰기 실패는 조용히 넘기고 메모리 값으로 대신한다.
   - 쓰임
       메인(index.html + js/app.js)  : 요약 바·카드 완료 도장·필터 기억
       바로 풀기(play/*.html + play.js): 다 풀면 markDone(id), 완료 안내
   ========================================================================== */
(function (global) {
  'use strict';

  const DONE_KEY = 'momstudy-done-v1';
  const FILTER_KEY = 'momstudy-filter-v1';
  const ARCADE_BEST_KEY = 'arcade-star-best-v1';
  const PLAY_KEY_PREFIX = 'todayStudy:play:';

  const memory = {}; // localStorage를 못 쓸 때 대신 쓰는 임시 저장소

  function hasMemory(key) {
    return Object.prototype.hasOwnProperty.call(memory, key);
  }

  function readRaw(key) {
    try {
      const value = global.localStorage.getItem(key);
      if (value !== null) return value;
    } catch (_) { /* 저장소 사용 불가 → 메모리 값 사용 */ }
    return hasMemory(key) ? memory[key] : null;
  }

  function writeRaw(key, value) {
    memory[key] = value;
    try { global.localStorage.setItem(key, value); } catch (_) { /* 무시 */ }
  }

  function removeRaw(key) {
    delete memory[key];
    try { global.localStorage.removeItem(key); } catch (_) { /* 무시 */ }
  }

  function readJSON(key, fallback) {
    const raw = readRaw(key);
    if (raw === null || raw === '') return fallback;
    try {
      const parsed = JSON.parse(raw);
      return (parsed === null || parsed === undefined) ? fallback : parsed;
    } catch (_) {
      return fallback; // 깨진 값은 안전하게 무시
    }
  }

  function writeJSON(key, value) {
    try {
      writeRaw(key, JSON.stringify(value));
    } catch (_) {
      removeRaw(key);
    }
  }

  function uniqueIds(list) {
    const out = [];
    const seen = new Set();
    (Array.isArray(list) ? list : []).forEach((id) => {
      if (typeof id !== 'string') return;
      const clean = id.trim();
      if (!clean || seen.has(clean)) return;
      seen.add(clean);
      out.push(clean);
    });
    return out;
  }

  function emit() {
    try {
      global.dispatchEvent(new CustomEvent('momstudy:progress'));
    } catch (_) { /* CustomEvent 미지원 환경은 무시 */ }
  }

  /* ── 완료한 학습지 (momstudy-done-v1) ─────────────────────────────── */
  function getDone() {
    return uniqueIds(readJSON(DONE_KEY, []));
  }

  function isDone(id) {
    if (!id) return false;
    return getDone().includes(String(id));
  }

  function markDone(id) {
    if (!id) return false;
    const list = getDone();
    const key = String(id);
    if (list.includes(key)) return false;
    list.push(key);
    writeJSON(DONE_KEY, list);
    emit();
    return true;
  }

  function unmarkDone(id) {
    if (!id) return false;
    const list = getDone();
    const key = String(id);
    if (!list.includes(key)) return false;
    writeJSON(DONE_KEY, list.filter((x) => x !== key));
    emit();
    return true;
  }

  /* 완료 표시를 켜고 끈다. 켜졌으면 true, 꺼졌으면 false를 돌려준다. */
  function toggleDone(id) {
    if (!id) return false;
    if (isDone(id)) {
      unmarkDone(id);
      return false;
    }
    markDone(id);
    return true;
  }

  /* 기록 초기화 — 완료 목록과, 그 학습지들의 '바로 풀기' 이어 풀기 상태를 함께 지운다.
     (이어 풀기 상태가 남아 있으면 페이지를 다시 열 때 곧바로 '완료'로 되살아나므로) */
  function clearDone() {
    const list = getDone();
    list.forEach((id) => removeRaw(PLAY_KEY_PREFIX + id));
    removeRaw(DONE_KEY);
    emit();
    return list.length;
  }

  /* ── 미니게임 최고 점수 (arcade-star-best-v1, 읽기 전용) ──────────── */
  function getArcadeBest() {
    const raw = readRaw(ARCADE_BEST_KEY);
    const value = parseInt(raw || '0', 10);
    return (Number.isFinite(value) && value > 0) ? value : 0;
  }

  /* ── 마지막으로 고른 필터 (momstudy-filter-v1) ────────────────────── */
  function getFilter() {
    const saved = readJSON(FILTER_KEY, null);
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return null;
    const out = {};
    ['tab', 'grade', 'subject', 'sort'].forEach((key) => {
      if (typeof saved[key] === 'string' && saved[key]) out[key] = saved[key];
    });
    return Object.keys(out).length ? out : null;
  }

  function saveFilter(filter) {
    if (!filter || typeof filter !== 'object') return;
    const out = {};
    ['tab', 'grade', 'subject', 'sort'].forEach((key) => {
      if (typeof filter[key] === 'string' && filter[key]) out[key] = filter[key];
    });
    writeJSON(FILTER_KEY, out);
  }

  function clearFilter() {
    removeRaw(FILTER_KEY);
  }

  global.MomStudy = {
    DONE_KEY,
    FILTER_KEY,
    ARCADE_BEST_KEY,
    getDone,
    isDone,
    markDone,
    unmarkDone,
    toggleDone,
    clearDone,
    getArcadeBest,
    getFilter,
    saveFilter,
    clearFilter,
  };
})(window);
