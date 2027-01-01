/* ==========================================================================
   엄마표학습지 — app.js
   data/materials.json 하나만 불러와 탭·필터·검색·카드·미리보기를 렌더링한다.
   새 자료를 올릴 때는 JSON에 1항목 + PDF·썸네일 파일 2개만 추가하면 된다.
   ========================================================================== */
(() => {
  'use strict';

  const ICON_DOWNLOAD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11"/><path d="m7.5 11 4.5 4.5L16.5 11"/><path d="M5 20h14"/></svg>';
  const ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5z"/></svg>';
  const ICON_BOOK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="M8.5 7H16"/><path d="M8.5 11H14"/></svg>';
  const ICON_SEARCH_EMPTY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/><path d="M8.5 11h5"/></svg>';

  const state = { tab: 'all', grade: 'all', subject: 'all', query: '', sort: 'newest' };
  let data = null;
  let newestDate = '';
  let adMid = null;
  const catMap = new Map();
  const subjMap = new Map();
  const orderMap = new Map();
  let searchTimer = 0;

  // 미리보기 대화상자 상태
  const pv = { material: null, items: [], index: 0 };
  let pvTouchX = null;
  let pvTouchY = null;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const els = {
    tabs: $('#tabs'),
    materials: $('#materials'),
    controls: $('#controls'),
    filters: $('.filters'),
    grid: $('#card-grid'),
    loading: $('#loading'),
    empty: $('#empty-state'),
    error: $('#error-state'),
    retry: $('#retry-btn'),
    gradeFilters: $('#grade-filters'),
    search: $('#search-input'),
    searchClear: $('#search-clear'),
    sort: $('#sort-select'),
    resultCount: $('#result-count'),
    resetFilters: $('#reset-filters'),
    filterToggle: $('#filter-toggle'),
    filterToggleLabel: $('#filter-toggle-label'),
    filterPanel: $('#filter-panel'),
    toTop: $('#to-top'),
    dialog: $('#preview-dialog'),
    pvStage: $('#pv-stage'),
    pvTitle: $('#pv-title'),
    pvBadges: $('#pv-badges'),
    pvImage: $('#pv-image'),
    pvCounter: $('#pv-counter'),
    pvPrev: $('#pv-prev'),
    pvNext: $('#pv-next'),
    pvThumbs: $('#pv-thumbs'),
    pvDesc: $('#pv-desc'),
    pvMeta: $('#pv-meta'),
    pvActions: $('#pv-actions'),
    pvCredit: $('#pv-credit'),
    pvClose: $('#pv-close'),
    // 내 공부 기록 요약 바
    mpDone: $('#mp-done'),
    mpTotal: $('#mp-total'),
    mpFill: $('#mp-fill'),
    mpTrack: $('#mp-track'),
    mpStars: $('#mp-stars'),
    mpArcade: $('#mp-arcade'),
    mpArcadeBest: $('#mp-arcade-best'),
    mpReset: $('#mp-reset'),
  };

  /* ── 유틸 ─────────────────────────────────────────────────────────── */
  const esc = (value = '') => String(value).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));

  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const formatDate = (iso) => String(iso || '').replace(/-/g, '.');
  const formatDateShort = (iso) => {
    const parts = String(iso || '').split('-');
    return parts.length === 3 ? `${parts[1]}.${parts[2]}` : String(iso || '');
  };
  const formatDateLong = (iso) => {
    const parts = String(iso || '').split('-');
    return parts.length === 3 ? `${parts[0]}년 ${Number(parts[1])}월 ${Number(parts[2])}일` : String(iso || '');
  };

  const countForTab = (tabId) => (
    tabId === 'all' ? data.materials.length : data.materials.filter((m) => m.category === tabId).length
  );

  /* ── 내 공부 기록 (localStorage · js/progress.js) ──────────────────── */
  const progress = () => window.MomStudy || null;
  const doneSet = () => new Set(progress() ? progress().getDone() : []);

  // 마지막으로 고른 필터(탭·학년·정렬)를 저장한다 (키 형식 호환을 위해 subject는 항상 'all')
  function persistFilter() {
    if (!progress()) return;
    progress().saveFilter({ tab: state.tab, grade: state.grade, subject: 'all', sort: state.sort });
  }

  // 저장해 둔 필터를 되살린다. 데이터에 없는 값은 안전하게 무시한다
  // (과목 칩은 탭과 겹쳐서 없앴으므로 예전에 저장된 subject 값은 적용하지 않는다)
  function restoreFilter() {
    if (!progress()) return;
    const saved = progress().getFilter();
    if (!saved) return;
    const tabIds = ['all', ...(data.categories || []).map((c) => c.id)];
    const gradeIds = ['all', ...(data.grades || []).map((g) => g.id)];
    if (saved.tab && tabIds.includes(saved.tab)) state.tab = saved.tab;
    if (saved.grade && gradeIds.includes(saved.grade)) state.grade = saved.grade;
    state.subject = 'all';
    if (saved.sort && ['newest', 'oldest', 'title'].includes(saved.sort)) {
      state.sort = saved.sort;
      if (els.sort) els.sort.value = state.sort;
    }
  }

  // 카드 한 장의 완료 표시(도장·체크 버튼)를 켜거나 끈다
  function applyCardDone(card, on) {
    if (!card) return;
    card.classList.toggle('is-done', on);
    const stamp = card.querySelector('[data-done-stamp]');
    if (stamp) stamp.hidden = !on;
    const btn = card.querySelector('[data-done-toggle]');
    if (btn) {
      const title = (card.querySelector('.card-title') || {}).textContent || '학습지';
      btn.setAttribute('aria-pressed', String(on));
      btn.setAttribute('aria-label', `${title} ${on ? '완료 해제' : '완료로 표시'}`);
      btn.title = on ? '완료 해제' : '완료로 표시';
    }
  }

  // 요약 바(완료 장수·진행바·별·미니게임 최고 점수)와 카드 완료 표시를 한 번에 갱신
  function refreshProgressUI() {
    if (!els.mpDone) return;
    const ids = doneSet();
    const total = data ? data.materials.length : 0;
    const doneCount = data ? data.materials.filter((m) => ids.has(m.id)).length : ids.size;
    const pct = total ? Math.round((doneCount / total) * 100) : 0;

    els.mpDone.textContent = String(doneCount);
    if (els.mpTotal) els.mpTotal.textContent = String(total);
    if (els.mpStars) els.mpStars.textContent = String(doneCount);
    if (els.mpFill) els.mpFill.style.width = `${pct}%`;
    if (els.mpTrack) {
      els.mpTrack.setAttribute('aria-valuemax', String(total));
      els.mpTrack.setAttribute('aria-valuenow', String(doneCount));
      els.mpTrack.setAttribute('aria-valuetext', `${total}장 중 ${doneCount}장 완료`);
    }
    const best = progress() ? progress().getArcadeBest() : 0;
    if (els.mpArcade) els.mpArcade.hidden = best <= 0;
    if (els.mpArcadeBest) els.mpArcadeBest.textContent = String(best);
    if (els.mpReset) els.mpReset.disabled = doneCount === 0;

    $$('.card', els.grid).forEach((card) => applyCardDone(card, ids.has(card.dataset.id)));
  }

  /* ── 필터 패널 접기/펼치기 (기본 닫힘) ─────────────────────────────── */
  function setFilterPanel(open) {
    if (!els.filterPanel || !els.filterToggle) return;
    els.filterToggle.setAttribute('aria-expanded', String(open));
    els.filterPanel.classList.toggle('is-open', open);
    els.filterPanel.setAttribute('aria-hidden', String(!open));
    if ('inert' in els.filterPanel) els.filterPanel.inert = !open;
    else els.filterPanel.toggleAttribute('inert', !open);
  }

  // 탭과 겹치는 과목 칩은 없앴으므로, 접힌 상태에서도 적용 중인 필터가 있으면 버튼에 표시한다
  function activeFilterCount() {
    let n = 0;
    if (state.grade !== 'all') n += 1;
    if (state.subject !== 'all') n += 1;
    if (state.query.trim()) n += 1;
    return n;
  }

  function updateFilterToggle() {
    if (!els.filterToggle) return;
    const n = activeFilterCount();
    if (els.filterToggleLabel) {
      els.filterToggleLabel.textContent = n > 0 ? `필터 (${n})` : '필터 · 검색';
    }
    els.filterToggle.classList.toggle('is-active', n > 0);
  }

  /* ── 탭 ───────────────────────────────────────────────────────────── */
  function renderTabs() {
    const tabs = [{ id: 'all', label: '전체' }, ...data.categories];
    els.tabs.innerHTML = tabs.map((t) => {
      const count = countForTab(t.id);
      const active = state.tab === t.id;
      const catAttr = t.id === 'all' ? '' : ` data-cat="${esc(t.id)}"`;
      const countHtml = count > 0
        ? `<span class="tab-count">${count}</span>`
        : '<span class="tab-count tab-count-soon">준비 중</span>';
      return `<button class="tab${active ? ' is-active' : ''}" type="button" role="tab"
        id="tab-${esc(t.id)}" aria-selected="${active}" aria-controls="card-grid"
        tabindex="${active ? '0' : '-1'}" data-tab="${esc(t.id)}"${catAttr}>
        <span class="tab-label">${esc(t.label)}</span>${countHtml}
      </button>`;
    }).join('');
  }

  function setTab(tabId, opts = {}) {
    if (!data) return;
    if (state.tab === tabId && !opts.force) {
      if (opts.focus !== false) focusActiveTab();
      return;
    }
    state.tab = tabId;
    state.grade = 'all';
    state.subject = 'all';
    state.query = '';
    els.search.value = '';
    els.searchClear.hidden = true;

    renderTabs();
    renderFilterChips();
    renderGrid();
    persistFilter();

    if (opts.focus !== false) focusActiveTab();
    if (opts.scroll !== false) scrollToMaterialsTop();
  }

  function focusActiveTab() {
    const active = document.getElementById(`tab-${state.tab}`);
    if (active) active.focus({ preventScroll: true });
  }

  function scrollToMaterialsTop() {
    const barH = $('.tabbar') ? $('.tabbar').offsetHeight : 60;
    const top = els.materials.getBoundingClientRect().top + window.scrollY - barH - 6;
    if (window.scrollY > top + 8) {
      window.scrollTo({ top: Math.max(0, top), behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    }
  }

  /* ── 필터 칩 ──────────────────────────────────────────────────────── */
  function chipHtml(kind, id, label) {
    const active = state[kind] === id;
    return `<button class="chip${active ? ' is-active' : ''}" type="button"
      data-filter="${kind}" data-value="${esc(id)}" aria-pressed="${active}">${esc(label)}</button>`;
  }

  function renderFilterChips() {
    els.gradeFilters.innerHTML = [{ id: 'all', label: '전체' }, ...data.grades]
      .map((g) => chipHtml('grade', g.id, g.label)).join('');
  }

  /* ── 필터링 · 정렬 ────────────────────────────────────────────────── */
  function haystack(item) {
    const cat = catMap.get(item.category);
    const subjLabels = (item.subjects || []).map((id) => (subjMap.get(id) || {}).label || '').join(' ');
    return [
      item.title, item.subtitle, item.stage, item.grade,
      cat ? cat.label : '', subjLabels, (item.tags || []).join(' '),
    ].join(' ').toLowerCase();
  }

  function matchesGrade(item, gradeId) {
    if (gradeId === 'all') return true;
    const def = data.grades.find((g) => g.id === gradeId);
    if (!def) return true;
    return (item.grades || []).some((code) => def.codes.includes(code));
  }

  function getVisible() {
    const tokens = state.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const list = data.materials.filter((m) => {
      if (state.tab !== 'all' && m.category !== state.tab) return false;
      if (!matchesGrade(m, state.grade)) return false;
      if (state.subject !== 'all' && !(m.subjects || []).includes(state.subject)) return false;
      if (tokens.length) {
        const hay = haystack(m);
        if (!tokens.every((t) => hay.includes(t))) return false;
      }
      return true;
    });

    const order = (m) => orderMap.get(m.id) || 0;
    if (state.sort === 'oldest') {
      list.sort((a, b) => a.date.localeCompare(b.date) || order(a) - order(b));
    } else if (state.sort === 'title') {
      list.sort((a, b) => a.title.localeCompare(b.title, 'ko'));
    } else {
      list.sort((a, b) => b.date.localeCompare(a.date) || order(a) - order(b));
    }
    return list;
  }

  /* ── 카드 ─────────────────────────────────────────────────────────── */
  function cardHtml(m, doneIds) {
    const cat = catMap.get(m.category);
    const isNew = m.date === newestDate;
    const done = Boolean(doneIds && doneIds.has(m.id));
    const extras = (m.extras || []).map((x) => (
      `<a class="extra-link" href="${esc(x.pdf)}" target="_blank" rel="noopener">${esc(x.label)}</a>`
    )).join('');
    // 카드에 보이는 것은 심플 커버(cover, 600×760). 클릭하면 미리보기 창에서 실제 A4 학습지(previews)를 보여 준다.
    const cover = m.cover || m.thumb;
    return `
    <article class="card${done ? ' is-done' : ''}" id="item-${esc(m.id)}" data-cat="${esc(m.category)}" data-id="${esc(m.id)}">
      <div class="card-thumb">
        <button class="thumb-btn" type="button" data-preview="${esc(m.id)}" aria-label="${esc(m.title)} 미리보기 크게 보기">
          <img src="${esc(cover)}" alt="${esc(m.title)} 커버" width="600" height="760" loading="lazy" decoding="async">
        </button>
        <span class="done-stamp" data-done-stamp${done ? '' : ' hidden'}>✅ 완료</span>
        <button class="done-toggle" type="button" data-done-toggle="${esc(m.id)}" aria-pressed="${done}" aria-label="${esc(m.title)} ${done ? '완료 해제' : '완료로 표시'}" title="${done ? '완료 해제' : '완료로 표시'}">
          <span class="done-toggle-box" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.6 4.6L19 7.4"/></svg></span>
          <span class="done-toggle-text">완료</span>
        </button>
      </div>
      <div class="card-body">
        <div class="card-tags">
          <span class="badge badge-cat">${esc(cat ? cat.label : m.category)}</span>
          <span class="badge badge-stage">${esc(m.stage)}</span>
        </div>
        <h3 class="card-title">${esc(m.title)}</h3>
        <p class="card-desc">${esc(m.subtitle)}</p>
        <div class="card-meta">
          <span class="meta-grade">${esc(m.grade)}</span>
          ${isNew ? '<span class="meta-new">NEW</span>' : ''}
          <time class="meta-date" datetime="${esc(m.date)}" title="${esc(formatDateLong(m.date))}">${esc(formatDateShort(m.date))}</time>
        </div>
        <div class="card-cta">
          ${m.play ? `<a class="btn btn-play" href="${esc(m.play)}" aria-label="${esc(m.title)} 바로 풀기 (앱 설치 없이 패드·태블릿에서 바로)">${ICON_PLAY}<span>바로 풀기</span></a>` : ''}
          <div class="card-actions">
            <a class="btn btn-pdf" href="${esc(m.pdf)}" target="_blank" rel="noopener" aria-label="${esc(m.title)} PDF 새 창에서 열기">PDF 열기</a>
            <a class="btn btn-dl" href="${esc(m.pdf)}" download aria-label="${esc(m.title)} PDF 다운로드" title="PDF 다운로드">${ICON_DOWNLOAD}</a>
          </div>
        </div>
        ${extras ? `<div class="card-extras"><span class="extras-label">함께 받기</span>${extras}</div>` : ''}
      </div>
    </article>`;
  }

  function emptyStateHtml({ icon, title, desc, actionLabel, action }) {
    return `
      <div class="empty-icon" aria-hidden="true">${icon}</div>
      <h3 class="empty-title">${esc(title)}</h3>
      <p class="empty-desc">${esc(desc)}</p>
      <button class="empty-btn" type="button" data-action="${esc(action)}">${esc(actionLabel)}</button>`;
  }

  function renderGrid() {
    updateFilterToggle();
    const tabTotal = countForTab(state.tab);
    const cat = catMap.get(state.tab);
    const narrowed = Boolean(state.query.trim()) || state.grade !== 'all' || state.subject !== 'all';

    // 아직 자료가 없는 분류 탭 → 준비 중 안내
    if (state.tab !== 'all' && tabTotal === 0) {
      els.grid.hidden = true;
      els.grid.innerHTML = '';
      els.empty.hidden = false;
      els.empty.innerHTML = emptyStateHtml({
        icon: ICON_BOOK,
        title: `${cat ? cat.label : ''} 자료는 준비 중이에요`,
        desc: '매일 아침 새로운 학습지를 한 편씩 차례로 올릴 예정이에요. 곧 만나요!',
        actionLabel: '전체 자료 보기',
        action: 'go-all',
      });
      els.resultCount.textContent = `${cat ? cat.label : ''} · 준비 중`;
      els.resetFilters.hidden = true;
      return;
    }

    const list = getVisible();

    if (list.length === 0) {
      els.grid.hidden = true;
      els.grid.innerHTML = '';
      els.empty.hidden = false;
      els.empty.innerHTML = emptyStateHtml({
        icon: ICON_SEARCH_EMPTY,
        title: '조건에 맞는 자료가 없어요',
        desc: '검색어를 짧게 바꾸거나 필터를 초기화해 보세요.',
        actionLabel: '필터 초기화',
        action: 'reset',
      });
      els.resultCount.textContent = `조건에 맞는 자료 0종 (전체 ${tabTotal}종)`;
      els.resetFilters.hidden = false;
      return;
    }

    els.empty.hidden = true;
    els.grid.hidden = false;
    const doneIds = doneSet();
    els.grid.innerHTML = list.map((m) => cardHtml(m, doneIds)).join('');

    // 광고 슬롯 2(목록 사이)가 주석 해제되어 있으면 6번째 카드 뒤에 넣는다
    if (adMid && list.length > 4) {
      const cards = $$('.card', els.grid);
      const anchor = cards[Math.min(5, cards.length - 1)];
      if (anchor) anchor.after(adMid);
    }

    const latest = list.reduce((acc, m) => (m.date > acc ? m.date : acc), '');
    const tabLabel = state.tab === 'all' ? '전체' : (cat ? cat.label : '');
    if (narrowed) {
      els.resultCount.textContent = `조건에 맞는 자료 ${list.length}종 (${tabLabel} ${tabTotal}종 중)`;
    } else {
      els.resultCount.textContent = `${tabLabel} ${list.length}종의 학습자료 · 최신 ${formatDate(latest)}`;
    }
    els.resetFilters.hidden = !narrowed;
  }

  function resetFilters(opts = {}) {
    state.query = '';
    state.grade = 'all';
    state.subject = 'all';
    els.search.value = '';
    els.searchClear.hidden = true;
    renderFilterChips();
    renderGrid();
    persistFilter();
    if (opts.focusSearch) els.search.focus();
  }

  /* ── 미리보기 대화상자 ────────────────────────────────────────────── */
  function openPreview(id, start = 0) {
    const m = data.materials.find((x) => x.id === id);
    if (!m) return;
    const cat = catMap.get(m.category);
    pv.material = m;
    pv.items = (m.previews && m.previews.length) ? m.previews : [m.thumb];
    pv.index = Math.max(0, Math.min(start, pv.items.length - 1));
    els.dialog.setAttribute('data-cat', m.category);

    els.pvBadges.innerHTML = `
      <span class="badge badge-cat badge-inline" data-cat="${esc(m.category)}">${esc(cat ? cat.label : m.category)}</span>
      <span class="badge badge-stage badge-inline">${esc(m.stage)}</span>`;
    els.pvTitle.textContent = m.title;
    els.pvDesc.textContent = m.subtitle;

    const meta = [
      `<li><span class="pv-meta-k">학년</span>${esc(m.grade)}</li>`,
      `<li><span class="pv-meta-k">발행</span>${esc(formatDateLong(m.date))}</li>`,
    ];
    if (m.tags && m.tags.length) {
      meta.push(`<li class="pv-tags">${m.tags.map((t) => `<span class="tag">#${esc(t)}</span>`).join('')}</li>`);
    }
    els.pvMeta.innerHTML = meta.join('');

    const actions = [
      ...(m.play ? [`<a class="btn btn-play btn-lg" href="${esc(m.play)}">${ICON_PLAY}바로 풀기 (앱 없이 패드에서)</a>`] : []),
      `<a class="btn btn-pdf btn-lg" href="${esc(m.pdf)}" target="_blank" rel="noopener">PDF 열기 (새 창)</a>`,
      ...(m.extras || []).map((x) => (
        `<a class="btn btn-ghost" href="${esc(x.pdf)}" target="_blank" rel="noopener">${esc(x.label)} PDF</a>`
      )),
      `<a class="btn btn-ghost" href="${esc(m.pdf)}" download>PDF 저장</a>`,
    ];
    els.pvActions.innerHTML = actions.join('');

    if (m.credit) {
      els.pvCredit.textContent = m.credit;
      els.pvCredit.hidden = false;
    } else {
      els.pvCredit.textContent = '';
      els.pvCredit.hidden = true;
    }

    els.pvThumbs.innerHTML = pv.items.map((src, i) => `
      <button class="pv-thumb${i === pv.index ? ' is-active' : ''}" type="button"
        data-pv-index="${i}" aria-label="${i + 1}쪽 미리보기" aria-current="${i === pv.index ? 'true' : 'false'}">
        <img src="${esc(src)}" alt="" loading="lazy" decoding="async">
      </button>`).join('');
    els.pvThumbs.hidden = pv.items.length <= 1;

    renderPreviewPage();

    if (!els.dialog.open) {
      if (typeof els.dialog.showModal === 'function') els.dialog.showModal();
      else els.dialog.setAttribute('open', '');
      document.documentElement.classList.add('modal-open');
    }
  }

  function renderPreviewPage() {
    const total = pv.items.length;
    if (!pv.material || !total) return;
    const current = pv.items[pv.index];
    els.pvImage.src = current;
    els.pvImage.alt = `${pv.material.title} ${pv.index + 1}쪽 미리보기`;
    els.pvCounter.textContent = `${pv.index + 1} / ${total}`;
    els.pvPrev.disabled = pv.index === 0;
    els.pvNext.disabled = pv.index === total - 1;
    $$('.pv-thumb', els.pvThumbs).forEach((btn, i) => {
      const active = i === pv.index;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-current', active ? 'true' : 'false');
    });
    // 옆 쪽 미리 불러오기
    [pv.index + 1, pv.index - 1].forEach((i) => {
      if (pv.items[i]) {
        const img = new Image();
        img.src = pv.items[i];
      }
    });
  }

  function stepPreview(delta) {
    if (!pv.material) return;
    const next = pv.index + delta;
    if (next < 0 || next >= pv.items.length) return;
    pv.index = next;
    renderPreviewPage();
  }

  function closePreview() {
    if (typeof els.dialog.close === 'function' && els.dialog.open) els.dialog.close();
    else els.dialog.removeAttribute('open');
    document.documentElement.classList.remove('modal-open');
  }

  function bindPreviewEvents() {
    els.pvClose.addEventListener('click', closePreview);
    els.pvPrev.addEventListener('click', () => stepPreview(-1));
    els.pvNext.addEventListener('click', () => stepPreview(1));

    els.pvThumbs.addEventListener('click', (e) => {
      const btn = e.target.closest('.pv-thumb');
      if (!btn) return;
      const idx = Number(btn.dataset.pvIndex);
      if (!Number.isNaN(idx)) {
        pv.index = idx;
        renderPreviewPage();
      }
    });

    // 바깥(백드롭) 클릭으로 닫기
    els.dialog.addEventListener('click', (e) => {
      if (e.target === els.dialog) closePreview();
    });
    els.dialog.addEventListener('close', () => {
      document.documentElement.classList.remove('modal-open');
    });
    els.dialog.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); stepPreview(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); stepPreview(1); }
    });

    // 모바일 좌우 스와이프
    els.pvStage.addEventListener('touchstart', (e) => {
      const t = e.changedTouches[0];
      pvTouchX = t.clientX;
      pvTouchY = t.clientY;
    }, { passive: true });
    els.pvStage.addEventListener('touchend', (e) => {
      if (pvTouchX === null) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - pvTouchX;
      const dy = t.clientY - pvTouchY;
      pvTouchX = null;
      pvTouchY = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) stepPreview(dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  /* ── 이벤트 바인딩 ────────────────────────────────────────────────── */
  function bindEvents() {
    els.tabs.addEventListener('click', (e) => {
      const btn = e.target.closest('.tab');
      if (btn) setTab(btn.dataset.tab);
    });

    els.tabs.addEventListener('keydown', (e) => {
      if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
      const tabs = $$('.tab', els.tabs);
      const idx = tabs.indexOf(document.activeElement);
      if (idx === -1) return;
      e.preventDefault();
      let next = idx;
      if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
      if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
      if (e.key === 'Home') next = 0;
      if (e.key === 'End') next = tabs.length - 1;
      setTab(tabs[next].dataset.tab, { focus: false });
      const focusEl = document.getElementById(`tab-${state.tab}`);
      if (focusEl) focusEl.focus({ preventScroll: true });
    });

    els.filters.addEventListener('click', (e) => {
      const btn = e.target.closest('.chip');
      if (!btn) return;
      const kind = btn.dataset.filter;
      const value = btn.dataset.value;
      if (kind !== 'grade') return;
      state[kind] = value;
      renderFilterChips();
      renderGrid();
      persistFilter();
      const escVal = window.CSS && CSS.escape ? CSS.escape(value) : value;
      const fresh = els.filters.querySelector(`.chip[data-filter="${kind}"][data-value="${escVal}"]`);
      if (fresh) fresh.focus({ preventScroll: true });
    });

    els.search.addEventListener('input', () => {
      window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(() => {
        state.query = els.search.value;
        els.searchClear.hidden = els.search.value.length === 0;
        renderGrid();
      }, 120);
    });
    els.search.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && els.search.value) {
        els.search.value = '';
        state.query = '';
        els.searchClear.hidden = true;
        renderGrid();
      }
    });
    els.searchClear.addEventListener('click', () => {
      els.search.value = '';
      state.query = '';
      els.searchClear.hidden = true;
      renderGrid();
      els.search.focus();
    });

    els.sort.addEventListener('change', () => {
      state.sort = els.sort.value;
      renderGrid();
      persistFilter();
    });

    els.resetFilters.addEventListener('click', () => resetFilters());

    // [필터 · 검색] 토글 — 기본 닫힘, 누르면 부드럽게 펼쳐진다
    if (els.filterToggle) {
      els.filterToggle.addEventListener('click', () => {
        const open = els.filterToggle.getAttribute('aria-expanded') !== 'true';
        setFilterPanel(open);
      });
    }
    if (els.filterPanel) {
      els.filterPanel.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && els.filterToggle.getAttribute('aria-expanded') === 'true') {
          setFilterPanel(false);
          els.filterToggle.focus({ preventScroll: true });
        }
      });
    }

    els.empty.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      if (btn.dataset.action === 'go-all') setTab('all', { scroll: false });
      if (btn.dataset.action === 'reset') resetFilters();
    });

    els.grid.addEventListener('click', (e) => {
      // 카드의 작은 체크 버튼 → 완료 표시 켜기/끄기 (종이 PDF로 푼 경우에도 직접 체크)
      const doneBtn = e.target.closest('[data-done-toggle]');
      if (doneBtn) {
        e.preventDefault();
        const id = doneBtn.dataset.doneToggle;
        if (progress()) progress().toggleDone(id);
        refreshProgressUI();
        const escId = window.CSS && CSS.escape ? CSS.escape(id) : id;
        const fresh = els.grid.querySelector(`[data-done-toggle="${escId}"]`);
        if (fresh) fresh.focus({ preventScroll: true });
        return;
      }
      const btn = e.target.closest('[data-preview]');
      if (btn) openPreview(btn.dataset.preview, 0);
    });

    // 기록 초기화 (확인 대화상자에서 '확인'을 눌렀을 때만 지운다)
    if (els.mpReset) {
      els.mpReset.addEventListener('click', () => {
        const count = doneSet().size;
        if (!count) return;
        const ok = window.confirm(`완료한 학습지 ${count}장의 기록과 모은 별을 모두 지울까요?\n지운 뒤에는 되돌릴 수 없어요.\n(미니게임 최고 점수는 그대로 남아요.)`);
        if (!ok) return;
        if (progress()) progress().clearDone();
        refreshProgressUI();
      });
    }

    els.retry.addEventListener('click', () => window.location.reload());

    // 바로 풀기 페이지에 다녀와 뒤로 가기(bfcache)·다른 탭에서 바뀐 기록도 다시 읽어 표시
    window.addEventListener('pageshow', (e) => { if (e.persisted && data) refreshProgressUI(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && data) refreshProgressUI(); });
    window.addEventListener('storage', (e) => {
      if (!data) return;
      if (!e.key || e.key === 'momstudy-done-v1' || e.key === 'arcade-star-best-v1') refreshProgressUI();
    });

    // 맨 위로 버튼
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        els.toTop.classList.toggle('is-visible', window.scrollY > 600);
        ticking = false;
      });
    }, { passive: true });
    els.toTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    });
  }

  /* ── SEO: ItemList 구조화 데이터 ──────────────────────────────────── */
  function injectItemList() {
    try {
      const base = (data.site && data.site.url) ? data.site.url : (location.origin + location.pathname);
      const root = document.createElement('script');
      root.type = 'application/ld+json';
      root.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: `${data.site.name} 무료 학습지 PDF`,
        numberOfItems: data.materials.length,
        itemListElement: data.materials.map((m, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: `${m.title} (${m.stage})`,
          url: `${base}#item-${m.id}`,
          image: new URL(m.cover || m.thumb, base).href,
        })),
      });
      document.head.appendChild(root);
    } catch (err) {
      console.warn('ItemList JSON-LD 생성 건너뜀', err);
    }
  }

  /* ── 초기화 ───────────────────────────────────────────────────────── */
  function applyHash() {
    const hash = decodeURIComponent(window.location.hash || '');
    if (!hash.startsWith('#item-')) return;
    const id = hash.slice('#item-'.length);
    const m = data.materials.find((x) => x.id === id);
    if (!m) return;
    state.tab = 'all';
    renderTabs();
    renderFilterChips();
    renderGrid();
    window.requestAnimationFrame(() => {
      const el = document.getElementById(`item-${id}`);
      if (el) {
        el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
        el.classList.add('flash');
        window.setTimeout(() => el.classList.remove('flash'), 1800);
      }
    });
  }

  async function init() {
    adMid = document.getElementById('ad-mid');
    bindPreviewEvents();

    try {
      const res = await fetch('data/materials.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      data = await res.json();

      catMap.clear();
      (data.categories || []).forEach((c) => catMap.set(c.id, c));
      subjMap.clear();
      (data.subjects || []).forEach((s) => subjMap.set(s.id, s));
      orderMap.clear();
      data.materials.forEach((m, i) => orderMap.set(m.id, i));
      newestDate = data.materials.reduce((acc, m) => (m.date > acc ? m.date : acc), '');

      restoreFilter();
      setFilterPanel(false);
      renderTabs();
      renderFilterChips();
      renderGrid();
      refreshProgressUI();
      injectItemList();
      bindEvents();
      applyHash();
    } catch (err) {
      console.error('자료 목록을 불러오지 못했습니다.', err);
      if (els.loading) els.loading.remove();
      els.grid.hidden = true;
      els.error.hidden = false;
      els.resultCount.textContent = '자료 목록을 불러오지 못했어요';
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
