// src/h009App.js
// H009 Giai đoạn 2 — Trang chủ mới & nối điều hướng 5 mục.
// - Cập nhật số liệu động trên Trang chủ từ HiragnaProgressStore.getComputedMetrics()
//   (chỉ sửa textContent của các node sẵn có, KHÔNG innerHTML thay nút .main-menu-btn
//   vì vocabStudy.js/grammarStudy.js đã gắn handler lên chúng lúc nạp script).
// - MutationObserver trên #mode-selection-screen (thuộc tính style): quay lại từ
//   Vocab/Grammar bằng nút ← Menu thì tự refresh badge & số liệu.
// - Nút cấp độ mở Bottom Sheet chọn cấp độ; nút Mở › kích hoạt nút data-menu="vocab".
// - Ba mục kana/practice/progress tạm hiện toast chờ Giai đoạn 3: chặn bằng capture
//   listener trên #mode-selection-screen (chạy trước handler placeholder của
//   vocabStudy.js ở tầng nút) mà không chạm hành vi nút vocab/grammar.

(function () {
  'use strict';

  const RING_RADIUS = 52;
  const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
  const LEVEL_ORDER = ['N5', 'N4', 'N3'];
  const STAGE3_MENUS = ['kana', 'practice', 'progress'];
  const STAGE3_MESSAGE = 'Đang hoàn thiện ở Giai đoạn 3';

  let toastTimer = null;
  let lastMetrics = null;

  function byId(id) {
    return document.getElementById(id);
  }

  function setText(id, text) {
    const node = byId(id);
    if (node) node.textContent = text;
  }

  function escapeHtml(text) {
    return String(text === null || text === undefined ? '' : text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ===== Số liệu Trang chủ =====

  function refreshHome() {
    const store = window.HiragnaProgressStore;
    if (!store || typeof store.getComputedMetrics !== 'function') return;
    let metrics = null;
    try {
      metrics = store.getComputedMetrics();
    } catch (error) {
      return; // Metrics lỗi → giữ nguyên chữ tĩnh trong HTML, không vỡ Trang chủ.
    }
    if (!metrics || typeof metrics !== 'object') return;
    lastMetrics = metrics;

    const profiles = metrics.profiles && typeof metrics.profiles === 'object'
      ? metrics.profiles
      : {};
    const level = typeof profiles.level === 'string' && profiles.level ? profiles.level : 'N4';
    const currentLesson = typeof profiles.currentLesson === 'number'
      ? profiles.currentLesson
      : 26;
    const totalGoalLessons = typeof profiles.totalGoalLessons === 'number'
      && profiles.totalGoalLessons > 0
      ? profiles.totalGoalLessons
      : 50;
    const daysThisWeek = typeof profiles.daysThisWeek === 'number'
      ? profiles.daysThisWeek
      : 4;

    const levelBtn = byId('h009-level-btn');
    if (levelBtn) levelBtn.textContent = level + ' ▾';
    setText('h009-sub-level', level);
    setText('h009-sub-lesson', String(currentLesson));

    setText('h009-ring-current', 'Bài ' + currentLesson);
    setText('h009-ring-total', String(totalGoalLessons));
    setText('h009-ring-level', level);
    const ringFill = byId('h009-ring-fill');
    if (ringFill) {
      const progress = Math.max(
        0,
        Math.min(1, totalGoalLessons > 0 ? currentLesson / totalGoalLessons : 0)
      );
      ringFill.style.strokeDasharray = RING_CIRCUMFERENCE.toFixed(2);
      ringFill.style.strokeDashoffset = (
        RING_CIRCUMFERENCE * (1 - progress)
      ).toFixed(2);
    }

    setText('h009-next-lesson', String(currentLesson));
    setText('h009-due-count', String(metrics.totalDue || 0));

    setText(
      'h009-badge-kana',
      'Đã thuộc ' + (metrics.kanaDone || 0) + '/' + (metrics.kanaTotal || 0) + ' chữ'
    );
    setText(
      'h009-badge-vocab',
      metrics.vDue > 0 ? 'Còn ' + metrics.vDue + ' từ tới lượt ôn' : 'Đã ôn xong'
    );
    setText(
      'h009-badge-grammar',
      metrics.gDue > 0 ? 'Còn ' + metrics.gDue + ' mẫu tới lượt ôn' : 'Đã ôn xong'
    );
    setText('h009-badge-practice', 'Bài ' + currentLesson + ' sẵn sàng');
    setText('h009-badge-progress', 'Tuần này học ' + daysThisWeek + ' ngày');
  }

  // ===== Toast =====

  function showToast(message) {
    const slot = byId('h009-toast-slot');
    if (!slot) return;
    slot.innerHTML = '<div class="h009-toast" role="status">' + escapeHtml(message) + '</div>';
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      slot.innerHTML = '';
      toastTimer = null;
    }, 2600);
  }

  // ===== Bottom Sheet chọn cấp độ =====

  function currentLevel() {
    if (lastMetrics && lastMetrics.profiles
      && typeof lastMetrics.profiles.level === 'string' && lastMetrics.profiles.level) {
      return lastMetrics.profiles.level;
    }
    return 'N4';
  }

  function levelState(code) {
    const currentIndex = LEVEL_ORDER.indexOf(currentLevel());
    const codeIndex = LEVEL_ORDER.indexOf(code);
    if (currentIndex < 0 || codeIndex < 0) {
      return code === 'N4' ? 'current' : (code === 'N5' ? 'done' : 'locked');
    }
    if (codeIndex < currentIndex) return 'done';
    if (codeIndex === currentIndex) return 'current';
    return 'locked';
  }

  function levelNote(state) {
    if (state === 'done') return 'Đã học xong';
    if (state === 'current') return 'Đang học';
    return 'Sắp có';
  }

  function levelStateLabel(state) {
    if (state === 'done') return '✓ Xong';
    if (state === 'current') return 'Đang học';
    return 'Chưa mở';
  }

  function openLevelSheet() {
    const slot = byId('h009-sheet-slot');
    if (!slot) return;
    const options = LEVEL_ORDER.map(function (code) {
      const state = levelState(code);
      const lockedAttr = state === 'locked' ? ' aria-disabled="true"' : '';
      return '<button type="button" class="h009-level-option is-' + state + '"'
        + ' data-level="' + escapeHtml(code) + '" data-state="' + state + '"' + lockedAttr + '>'
        + '<span class="h009-level-badge">' + escapeHtml(code) + '</span>'
        + '<span><span>' + escapeHtml(levelNote(state) === 'Đang học'
          ? 'Cấp độ hiện tại'
          : levelNote(state)) + '</span>'
        + '<span class="h009-level-note">'
        + (state === 'locked' ? 'Hoàn thành cấp độ trước để mở' : levelNote(state))
        + '</span></span>'
        + '<span class="h009-level-state">' + escapeHtml(levelStateLabel(state)) + '</span>'
        + '</button>';
    }).join('');
    slot.innerHTML = '<div class="h009-sheet-bg">'
      + '<div class="h009-sheet-panel" role="dialog" aria-modal="true" aria-label="Chọn cấp độ">'
      + '<div class="h009-sheet-head">'
      + '<h2 class="h009-sheet-title">Chọn cấp độ</h2>'
      + '<button type="button" class="h009-sheet-close" data-h009-close aria-label="Đóng">×</button>'
      + '</div>'
      + options
      + '</div></div>';
    const closeBtn = slot.querySelector('.h009-sheet-close');
    if (closeBtn && typeof closeBtn.focus === 'function') {
      try { closeBtn.focus({ preventScroll: true }); } catch (error) { /* bỏ qua */ }
    }
  }

  function closeLevelSheet() {
    const slot = byId('h009-sheet-slot');
    if (slot) slot.innerHTML = '';
  }

  function isSheetOpen() {
    const slot = byId('h009-sheet-slot');
    return Boolean(slot && slot.querySelector('.h009-sheet-bg'));
  }

  // ===== Gắn sự kiện =====

  function init() {
    const modeScreen = byId('mode-selection-screen');
    if (!modeScreen) return;

    refreshHome();

    // Quay lại Trang chủ (← Menu từ Vocab/Grammar đặt display:flex) → refresh số liệu.
    if (typeof MutationObserver === 'function') {
      const observer = new MutationObserver(function () {
        if (modeScreen.style.display !== 'none') refreshHome();
      });
      observer.observe(modeScreen, { attributes: true, attributeFilter: ['style'] });
    }

    const levelBtn = byId('h009-level-btn');
    if (levelBtn) {
      levelBtn.addEventListener('click', openLevelSheet);
    }

    const sheetSlot = byId('h009-sheet-slot');
    if (sheetSlot) {
      sheetSlot.addEventListener('click', function (event) {
        const target = event.target;
        if (!target || typeof target.closest !== 'function') return;
        if (target.closest('[data-h009-close]')) {
          closeLevelSheet();
          return;
        }
        const option = target.closest('[data-level]');
        if (option) {
          const code = option.getAttribute('data-level');
          const state = option.getAttribute('data-state');
          if (state === 'locked') {
            showToast('Cấp độ ' + code + ' sắp ra mắt — hãy hoàn thành ' + currentLevel() + ' trước nhé.');
          } else if (state === 'done') {
            showToast('Bạn đã hoàn thành cấp độ ' + code + '.');
            closeLevelSheet();
          } else {
            closeLevelSheet();
          }
          return;
        }
        if (target.classList && target.classList.contains('h009-sheet-bg')) {
          closeLevelSheet();
        }
      });
    }

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && isSheetOpen()) closeLevelSheet();
    });

    const nextOpenBtn = byId('h009-next-open');
    if (nextOpenBtn) {
      nextOpenBtn.addEventListener('click', function () {
        const vocabBtn = document.querySelector('button[data-menu="vocab"]');
        if (vocabBtn) vocabBtn.click();
      });
    }

    // Ba mục của Giai đoạn 3: chặn ở capture trên #mode-selection-screen để handler
    // placeholder của vocabStudy.js (gắn trên từng nút) không chạy. Nút vocab/grammar
    // không bị chặn — giữ nguyên hành vi các module cũ.
    modeScreen.addEventListener('click', function (event) {
      const target = event.target;
      if (!target || typeof target.closest !== 'function') return;
      const menuBtn = target.closest('button[data-menu]');
      if (!menuBtn) return;
      const menu = menuBtn.getAttribute('data-menu');
      if (STAGE3_MENUS.indexOf(menu) >= 0) {
        event.preventDefault();
        event.stopPropagation();
        showToast(STAGE3_MESSAGE);
      }
    }, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
