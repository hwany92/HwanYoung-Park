/* ==========================================================================
   엄마표학습지 — pwa.js (0원 앱 설치: 서비스워커 등록 + [앱 추가] 버튼)
   - Android/Chrome: beforeinstallprompt 를 잡아 두었다가 클릭 시 네이티브 설치 팝업 호출
   - iPhone/Safari 등 prompt 미지원: 공유(↑) → 홈 화면에 추가 안내 모달
   - 이미 앱(standalone)으로 열려 있으면 [앱 추가] 버튼은 자동으로 숨긴다
   ========================================================================== */
(() => {
  'use strict';

  const $ = (sel) => document.querySelector(sel);

  /* ── 1) 서비스워커 등록 (오프라인 기본 열기 · 앱 쉘 캐시) ───────────── */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js', { scope: './' }).catch((err) => {
        console.warn('서비스워커 등록 실패', err);
      });
    });
  }

  /* ── 2) [앱 추가] 버튼 + 설치 안내 모달 ──────────────────────────── */
  const btn = $('#install-btn');
  const dialog = $('#install-dialog');
  const closeBtn = $('#install-close');
  if (!btn) return;

  let deferredPrompt = null;

  const isStandalone = () => (
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
    || window.navigator.standalone === true
  );

  const isIOS = () => (
    /iphone|ipad|ipod/i.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );

  function refreshButton() {
    if (isStandalone()) btn.hidden = true;
  }

  function fillModal() {
    const mode = isIOS() ? 'ios' : 'other';
    document.querySelectorAll('[data-install-steps]').forEach((el) => {
      el.hidden = el.getAttribute('data-install-steps') !== mode;
    });
    const note = $('#install-note');
    if (note) note.hidden = mode !== 'ios';
  }

  function openModal() {
    fillModal();
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    document.documentElement.classList.add('modal-open');
  }

  function closeModal() {
    if (!dialog) return;
    if (typeof dialog.close === 'function' && dialog.open) dialog.close();
    else dialog.removeAttribute('open');
    document.documentElement.classList.remove('modal-open');
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();          // 미니 인포바 대신 헤더의 [앱 추가] 버튼으로 직접 띄운다
    deferredPrompt = e;
    refreshButton();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    btn.hidden = true;
  });

  btn.addEventListener('click', async () => {
    if (deferredPrompt) {
      const promptEvent = deferredPrompt;
      deferredPrompt = null;
      try {
        promptEvent.prompt();
        await promptEvent.userChoice;
      } catch (_) {
        openModal();
      }
      refreshButton();
      return;
    }
    openModal();
  });

  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  if (dialog) {
    dialog.addEventListener('click', (e) => { if (e.target === dialog) closeModal(); });
    dialog.addEventListener('close', () => document.documentElement.classList.remove('modal-open'));
    dialog.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
  }

  refreshButton();
})();
