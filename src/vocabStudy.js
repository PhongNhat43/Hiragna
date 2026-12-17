// src/vocabStudy.js
// H003 + H004 — Giao diện module Từ vựng theo SPEC-VOCAB-PILOT v0.1.1:
// - SCR-01: vỏ Segmented Control "Bài học | Ôn tập" + nút quay menu 6 mục + badge dueQueueCount.
// - SCR-02: tab Bài học 3 tầng (Hiragana / Katakana / Minna 7 bài) → bài/nhóm → danh sách từ
//   với nhãn trạng thái thân thiện, nút "Học (X từ mới)" / "Đã học hết" và "Ôn bài này".
// - SCR-03: Bottom Sheet từ vựng (đóng bằng nút / nền mờ / Esc), cấm ví dụ và Hán Việt.
// - SCR-04 + FLOW-02: trang chi tiết giữ Segmented Control, ẩn gọn trường Kanji null,
//   nút "Cần ôn sớm" cố định đáy qua HiragnaVocabStorage.setEarlyReview.
// - SCR-05 + FLOW-03 (H004): Buổi học tối đa 5 từ, Focus Mode ẩn Segmented Control; câu sai
//   đưa từ về cuối hàng đợi hỏi lại bằng dạng khác đến khi đúng; kết thúc gọi
//   commitLearnSession MỘT lần, thoát giữa chừng không ghi mốc SRS.
// - SCR-06 + FLOW-04 (H004): Tab Ôn tập chọn Ôn trộn bài / Ôn theo bài (trạng thái rỗng
//   trung thực, không bù từ chưa đến hạn), phiên ôn tối đa 5 câu qua pickReviewQueue +
//   buildQuestion (ẩn romaji ở đề, feedback hiện romaji nhỏ/nhạt), commitReviewSession
//   MỘT lần ở câu cuối, idempotent theo sessionId.
// - Dữ liệu tiến độ đọc/ghi qua HiragnaVocabStorage (state v2) + HiragnaVocabSrs (STATE-01).
// Tuân thủ WF-SEC-01/02: không innerHTML với dữ liệu động, không inline onclick;
// mọi nút dùng <button type="button"> + addEventListener (WF-HTML-01).

const VOCAB_STATUS_LABELS = {
  unlearned: 'Chưa học',
  learning: 'Đang học',
  mastered: 'Thuộc lòng'
};

const vsState = {
  tab: 'lessons',       // 'lessons' | 'review'
  view: 'tiers',        // 'tiers' | 'lessons' | 'units' (trong tab Bài học)
  tierId: null,         // 'hiragana' | 'katakana' | 'minna'
  lessonId: null,       // bài đang mở ở view 'units'
  detailItemId: null,
  sheetItemId: null,
  sheetTrigger: null,   // element gốc mở Bottom Sheet (trả focus khi đóng)
  // H004 — phiên học/ôn đang mở (null khi không có phiên; thoát giữa chừng = không commit).
  learnSession: null,
  reviewSession: null,
  reviewScope: 'mixed', // 'mixed' | 'lesson' — phạm vi ôn đang chọn trên tab
  reviewScopeUnitId: null
};

// ===== Index toàn bộ item: id → { item, unitId, unitTitle, sourceLabel } =====

function _buildVocabIndex() {
  const idx = new Map();
  Object.values(VOCAB_DECKS).forEach(deck => {
    deck.lessons.forEach(lesson => {
      lesson.items.forEach(item => {
        idx.set(item.id, {
          item,
          unitId: lesson.id,
          unitTitle: lesson.title + ' · ' + lesson.range,
          sourceLabel: lesson.title + ' (' + lesson.range + ')'
        });
      });
    });
  });
  VOCAB_MINNA_LESSONS.forEach(lesson => {
    lesson.units.forEach(unit => {
      unit.items.forEach(item => {
        idx.set(item.id, {
          item,
          unitId: unit.id,
          unitTitle: lesson.title + ' · ' + unit.title,
          sourceLabel: lesson.title + ' — ' + unit.title
        });
      });
    });
  });
  return idx;
}

const VOCAB_INDEX = _buildVocabIndex();

// Pool toàn bộ từ (đã duyệt) làm nguồn đáp án nhiễu cho HiragnaVocabSrs.buildQuestion (SCR-05/06).
const VOCAB_POOL = Array.from(VOCAB_INDEX.values()).map(rec => rec.item);

function vsGetUnitById(unitId) {
  const parts = unitId.split('_');
  if (parts[0] === 'hira' || parts[0] === 'kata') {
    const deck = VOCAB_DECKS[parts[0] === 'hira' ? 'hiragana' : 'katakana'];
    const lesson = deck.lessons.find(l => l.id === unitId);
    if (!lesson) return null;
    return {
      id: lesson.id,
      title: lesson.title,
      items: lesson.items,
      deckId: deck.id,
      isKana: true
    };
  }
  for (const lesson of VOCAB_MINNA_LESSONS) {
    const unit = lesson.units.find(u => u.id === unitId);
    if (unit) {
      return {
        id: unit.id,
        title: lesson.title + ' — ' + unit.title,
        items: unit.items,
        minnaLessonId: lesson.id,
        isKana: false
      };
    }
  }
  return null;
}

// Nghe chậm — dùng cho trang chi tiết (SCR-04).
function speakJapaneseSlow(text) {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utt = new SpeechSynthesisUtterance(text);
  utt.lang = 'ja-JP';
  utt.rate = 0.5;
  window.speechSynthesis.speak(utt);
}

// ===== Truy cập state v2 (HiragnaVocabStorage) & SRS (HiragnaVocabSrs) =====

function vsStorage() {
  return window.HiragnaVocabStorage;
}

function vsSrs() {
  return window.HiragnaVocabSrs;
}

function vsToday() {
  return vsSrs().getLocalDateKey();
}

function vsProgressOf(itemId) {
  return vsStorage().getItemProgress(vsStorage().loadState(), itemId);
}

function vsIsInTodayQueue(progress) {
  return vsSrs().isInTodayQueue(progress, vsToday());
}

// Các id trong hàng đợi Hôm nay (union đến hạn lịch + Cần ôn sớm, không trùng — SCR-01).
function vsDueItemIds() {
  const state = vsStorage().loadState();
  const today = vsToday();
  const ids = Object.keys(state.items || {}).filter(
    id => vsSrs().isInTodayQueue(state.items[id], today)
  );
  // Thứ tự ưu tiên phiên ôn: Cần ôn sớm → quá hạn lâu nhất → đúng hạn.
  const ordered = vsSrs().pickReviewQueue(state.items || {}, today, ids.length);
  return ordered.length > 0 ? ordered : ids;
}

function vsStatusInfo(itemId) {
  const progress = vsProgressOf(itemId);
  return {
    progress,
    label: VOCAB_STATUS_LABELS[progress.status] || VOCAB_STATUS_LABELS.unlearned,
    inQueue: vsIsInTodayQueue(progress)
  };
}

document.addEventListener('DOMContentLoaded', () => {
  // ===== DOM refs =====
  const modeSelectionScreen = document.getElementById('mode-selection-screen');
  const mainMenuBtns = document.querySelectorAll('.main-menu-btn');
  const placeholderScreen = document.getElementById('placeholder-screen');
  const placeholderTitle = document.getElementById('placeholder-title');
  const backFromPlaceholderBtn = document.getElementById('back-from-placeholder-btn');

  const shell = document.getElementById('vocab-shell');
  const vocabBackBtn = document.getElementById('vocab-back-btn');
  const segLessonsBtn = document.getElementById('vocab-tab-lessons-btn');
  const segReviewBtn = document.getElementById('vocab-tab-review-btn');
  const dueBadge = document.getElementById('vocab-due-badge');

  const lessonsPanel = document.getElementById('vocab-tab-lessons');
  const navRow = document.getElementById('vocab-nav-row');
  const levelTitle = document.getElementById('vocab-level-title');
  const levelBody = document.getElementById('vocab-level-body');

  const reviewPanel = document.getElementById('vocab-tab-review');
  const reviewCount = document.getElementById('vocab-review-count');
  const reviewList = document.getElementById('vocab-review-list');
  const reviewNote = document.getElementById('vocab-review-note');
  const scopeMixedBtn = document.getElementById('vocab-scope-mixed-btn');
  const scopeLessonBtn = document.getElementById('vocab-scope-lesson-btn');
  const reviewLessons = document.getElementById('vocab-review-lessons');
  const reviewStartBtn = document.getElementById('vocab-review-start-btn');

  // SCR-05 — Buổi học 5 từ (H004)
  const learnPanel = document.getElementById('vocab-learn-session');
  const learnProgress = document.getElementById('vocab-learn-progress');
  const learnExitBtn = document.getElementById('vocab-learn-exit-btn');
  const learnCard = document.getElementById('vocab-learn-card');
  const learnQuiz = document.getElementById('vocab-learn-quiz');
  const learnFeedback = document.getElementById('vocab-learn-feedback');
  const learnNextBtn = document.getElementById('vocab-learn-next-btn');
  const learnSummary = document.getElementById('vocab-learn-summary');
  const learnSummaryText = document.getElementById('vocab-learn-summary-text');
  const learnSummaryList = document.getElementById('vocab-learn-summary-list');
  const learnDoneBtn = document.getElementById('vocab-learn-done-btn');

  // SCR-06 — Phiên ôn tối đa 5 câu (H004)
  const reviewSessionPanel = document.getElementById('vocab-review-session');
  const reviewSessionProgress = document.getElementById('vocab-review-progress');
  const reviewExitBtn = document.getElementById('vocab-review-exit-btn');
  const reviewQuiz = document.getElementById('vocab-review-quiz');
  const reviewFeedback = document.getElementById('vocab-review-feedback');
  const reviewNextBtn = document.getElementById('vocab-review-next-btn');
  const reviewSummary = document.getElementById('vocab-review-summary');
  const reviewSummaryText = document.getElementById('vocab-review-summary-text');
  const reviewSummaryList = document.getElementById('vocab-review-summary-list');
  const reviewDoneBtn = document.getElementById('vocab-review-done-btn');

  const detailPanel = document.getElementById('vocab-detail-panel');
  const detailBackBtn = document.getElementById('vocab-detail-back-btn');
  const vdJp = document.getElementById('vd-jp');
  const vdKana = document.getElementById('vd-kana');
  const vdRomaji = document.getElementById('vd-romaji');
  const vdSpeakBtn = document.getElementById('vd-speak-btn');
  const vdSpeakSlowBtn = document.getElementById('vd-speak-slow-btn');
  const vdMeaning = document.getElementById('vd-meaning');
  const vdCategory = document.getElementById('vd-category');
  const vdStatus = document.getElementById('vd-status');
  const vdQueue = document.getElementById('vd-queue');
  const vdExample = document.getElementById('vd-example');
  const vdExampleJp = document.getElementById('vd-example-jp');
  const vdExampleVi = document.getElementById('vd-example-vi');
  const vdUsage = document.getElementById('vd-usage');
  const vdUsageText = document.getElementById('vd-usage-text');
  const vdKanji = document.getElementById('vd-kanji');
  const vdKanjiCards = document.getElementById('vd-kanji-cards');
  const vdEarlyBtn = document.getElementById('vd-early-btn');
  const vdEarlyNote = document.getElementById('vd-early-note');

  const toast = document.getElementById('vocab-toast');

  const sheet = document.getElementById('vocab-sheet');
  const sheetBackdrop = document.getElementById('vocab-sheet-backdrop');
  const sheetClose = document.getElementById('vocab-sheet-close');
  const sheetJp = document.getElementById('vocab-sheet-jp');
  const sheetKana = document.getElementById('vocab-sheet-kana');
  const sheetRomaji = document.getElementById('vocab-sheet-romaji');
  const sheetSpeak = document.getElementById('vocab-sheet-speak');
  const sheetMeaning = document.getElementById('vocab-sheet-meaning');
  const sheetCategory = document.getElementById('vocab-sheet-category');
  const sheetStatus = document.getElementById('vocab-sheet-status');
  const sheetDetailBtn = document.getElementById('vocab-sheet-detail-btn');

  // ===== Helpers dựng DOM (textContent + createElement — WF-SEC-01) =====

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function statusChip(info) {
    return el('span', 'vocab-status-chip status-' + info.progress.status, info.label);
  }

  let toastTimer = null;
  function vsNotify(message) {
    toast.textContent = message;
    toast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 3000);
  }

  // ===== SCR-01: badge dueQueueCount =====

  function vsUpdateBadge() {
    const count = vsDueItemIds().length;
    if (count > 0) {
      dueBadge.hidden = false;
      dueBadge.textContent = String(count);
      segReviewBtn.setAttribute('aria-label', 'Ôn tập, ' + count + ' từ đến hạn hôm nay');
    } else {
      dueBadge.hidden = true;
      dueBadge.textContent = '';
      segReviewBtn.setAttribute('aria-label', 'Ôn tập, hôm nay không có từ đến hạn');
    }
  }

  // ===== Điều hướng: shell / tab / panel =====

  function vsSetTab(tab) {
    // Trong phiên học/ôn (Focus Mode) không cho chuyển tab bằng cách khác ngoài nút phiên.
    if (vsState.learnSession || vsState.reviewSession) return;
    vsState.tab = tab;
    const onLessons = tab === 'lessons';
    segLessonsBtn.classList.toggle('active', onLessons);
    segLessonsBtn.setAttribute('aria-selected', onLessons ? 'true' : 'false');
    segReviewBtn.classList.toggle('active', !onLessons);
    segReviewBtn.setAttribute('aria-selected', onLessons ? 'false' : 'true');
    detailPanel.hidden = true;
    // Đóng panel phiên (khi đã kết thúc) để không đè lên tab đích.
    learnPanel.hidden = true;
    reviewSessionPanel.hidden = true;
    lessonsPanel.hidden = !onLessons;
    reviewPanel.hidden = onLessons;
    if (onLessons) vsRenderLessons();
    else renderReviewTab();
    vsUpdateBadge();
  }

  function vsOpenShell() {
    shell.style.display = 'flex';
    vsState.view = 'tiers';
    vsState.tierId = null;
    vsState.lessonId = null;
    vsSetTab('lessons');
  }

  function vsCloseShell() {
    vsAbortSessions();
    closeSheet(false);
    shell.style.display = 'none';
    modeSelectionScreen.style.display = 'flex';
    placeholderScreen.style.display = 'none';
    vsState.view = 'tiers';
    vsState.tierId = null;
    vsState.lessonId = null;
    vsSetTab('lessons');
  }

  // ===== SCR-02: tab Bài học (3 tầng → bài/nhóm → danh sách từ) =====

  function vsRenderLessons() {
    navRow.textContent = '';
    levelBody.className = 'vocab-level-body';
    if (vsState.view === 'tiers') {
      levelTitle.textContent = 'Học từ vựng';
      renderTierLevel();
      return;
    }
    const back = el('button', 'vocab-nav-back', '← Quay lại');
    back.type = 'button';
    back.addEventListener('click', () => {
      if (vsState.view === 'units') {
        vsState.view = 'lessons';
        vsState.lessonId = null;
      } else {
        vsState.view = 'tiers';
        vsState.tierId = null;
        vsState.lessonId = null;
      }
      vsRenderLessons();
    });
    navRow.appendChild(back);
    if (vsState.view === 'lessons') {
      levelTitle.textContent = vsState.tierId === 'minna'
        ? 'Từ vựng Minna no Nihongo'
        : VOCAB_DECKS[vsState.tierId].title;
      renderLessonLevel();
    } else {
      levelTitle.textContent = vsState.lessonTitle || 'Bài học';
      renderUnitLevel();
    }
  }

  function renderTierLevel() {
    levelBody.textContent = '';
    const tiers = [
      { id: 'hiragana', name: 'Bảng chữ Hiragana', sub: 'あいうえお… · mỗi bài 5 ký tự' },
      { id: 'katakana', name: 'Bảng chữ Katakana', sub: 'アイウエオ… · mỗi bài 5 ký tự' },
      { id: 'minna', name: 'Từ vựng Minna no Nihongo', sub: '7 bài đầu · nhóm 5-7 từ' }
    ];
    tiers.forEach(tier => {
      const btn = el('button', 'vocab-tier-btn');
      btn.type = 'button';
      btn.setAttribute('data-tier', tier.id);
      btn.appendChild(el('span', null, tier.name));
      btn.appendChild(el('span', 'vocab-tier-sub', tier.sub));
      btn.addEventListener('click', () => {
        vsState.tierId = tier.id;
        vsState.view = 'lessons';
        vsRenderLessons();
      });
      levelBody.appendChild(btn);
    });
  }

  function countLearnedInItems(items) {
    return items.filter(it => vsProgressOf(it.id).status !== 'unlearned').length;
  }

  function renderLessonLevel() {
    levelBody.textContent = '';
    const list = el('div', null);
    list.id = 'vocab-lesson-buttons';
    if (vsState.tierId === 'minna') {
      VOCAB_MINNA_LESSONS.forEach(lesson => {
        const allItems = lesson.units.flatMap(u => u.items);
        const learned = countLearnedInItems(allItems);
        const btn = el('button', 'vocab-lesson-btn');
        btn.type = 'button';
        btn.appendChild(el('span', 'vocab-lesson-name', lesson.title));
        btn.appendChild(el('span', 'vocab-lesson-meta',
          learned + '/' + allItems.length + ' từ đã học · ' + lesson.units.length + ' nhóm'));
        btn.addEventListener('click', () => {
          vsState.lessonId = lesson.id;
          vsState.lessonTitle = lesson.title;
          vsState.view = 'units';
          vsRenderLessons();
        });
        list.appendChild(btn);
      });
    } else {
      const deck = VOCAB_DECKS[vsState.tierId];
      deck.lessons.forEach(lesson => {
        const learned = countLearnedInItems(lesson.items);
        const btn = el('button', 'vocab-lesson-btn');
        btn.type = 'button';
        btn.appendChild(el('span', 'vocab-lesson-name', lesson.title));
        btn.appendChild(el('span', 'vocab-lesson-range', lesson.range));
        btn.appendChild(el('span', 'vocab-lesson-meta',
          learned + '/' + lesson.items.length + ' từ đã học'));
        btn.addEventListener('click', () => {
          vsState.lessonId = lesson.id;
          vsState.lessonTitle = deck.title + ' — ' + lesson.title;
          vsState.view = 'units';
          vsRenderLessons();
        });
        list.appendChild(btn);
      });
    }
    levelBody.appendChild(list);
  }

  function renderUnitLevel() {
    levelBody.textContent = '';
    let units = [];
    if (vsState.tierId === 'minna') {
      const lesson = VOCAB_MINNA_LESSONS.find(l => l.id === vsState.lessonId);
      if (lesson) units = lesson.units.map(u => vsGetUnitById(u.id));
    } else {
      const unit = vsGetUnitById(vsState.lessonId);
      if (unit) units = [unit];
    }

    units.forEach(unit => {
      const block = el('section', 'vocab-unit-block');

      const header = el('div', 'vocab-unit-header');
      const headTop = el('div');
      headTop.appendChild(el('span', 'vocab-unit-title', unit.title));
      const learned = countLearnedInItems(unit.items);
      headTop.appendChild(el('span', 'vocab-unit-meta',
        learned + '/' + unit.items.length + ' từ đã học'));
      header.appendChild(headTop);

      const actions = el('div', 'vocab-unit-actions');

      // Nút Buổi học: "Học (X từ mới)" / "Đã học hết" (disabled) — SCR-02.
      const unlearned = unit.items.filter(it => vsProgressOf(it.id).status === 'unlearned').length;
      const learnBtn = el('button', 'vocab-unit-btn learn',
        unlearned > 0 ? 'Học (' + Math.min(5, unlearned) + ' từ mới)' : 'Đã học hết');
      learnBtn.type = 'button';
      learnBtn.disabled = unlearned === 0;
      learnBtn.title = unlearned === 0
        ? 'Bài này đã học hết từ mới'
        : 'Mở buổi học tối đa 5 từ mới';
      // SCR-05 (H004): mở Buổi học 5 từ, Focus Mode.
      learnBtn.addEventListener('click', () => {
        vsStartLearnSession(unit.id);
      });
      actions.appendChild(learnBtn);

      // Nút "Ôn bài này": chỉ bật khi bài có từ trong hàng đợi Hôm nay — SCR-02.
      const dueInUnit = unit.items.filter(it => vsIsInTodayQueue(vsProgressOf(it.id))).length;
      const reviewBtn = el('button', 'vocab-unit-btn review', 'Ôn bài này');
      reviewBtn.type = 'button';
      reviewBtn.disabled = dueInUnit === 0;
      reviewBtn.title = dueInUnit === 0
        ? 'Không có từ đến hạn hôm nay trong bài này'
        : 'Ôn ' + dueInUnit + ' từ đến hạn hôm nay trong bài này';
      // SCR-06 (H004): đi thẳng vào phiên ôn phạm vi bài này.
      reviewBtn.addEventListener('click', () => {
        vsStartReviewSession(unit.id);
      });
      actions.appendChild(reviewBtn);

      header.appendChild(actions);
      block.appendChild(header);

      const itemsWrap = el('div', 'vocab-unit-items');
      unit.items.forEach(item => itemsWrap.appendChild(buildWordRow(item)));
      block.appendChild(itemsWrap);

      levelBody.appendChild(block);
    });
  }

  // Một dòng từ: jp, kana (nếu khác jp), romaji, nghĩa (nếu có), nhãn trạng thái thân thiện.
  function buildWordRow(item) {
    const info = vsStatusInfo(item.id);
    const row = el('button', 'vocab-row');
    row.type = 'button';
    row.setAttribute('aria-label', item.jp + ' — ' + info.label);

    const main = el('span', 'vocab-row-main');
    main.appendChild(el('span', 'vocab-row-jp', item.jp));
    const readingParts = [];
    if (item.kana && item.kana !== item.jp) readingParts.push(item.kana);
    if (item.romaji) readingParts.push(item.romaji);
    if (readingParts.length > 0) {
      main.appendChild(el('span', 'vocab-row-reading', readingParts.join(' · ')));
    }
    if (item.meaning) main.appendChild(el('span', 'vocab-row-meaning', item.meaning));
    row.appendChild(main);

    const statusWrap = el('span', 'vocab-row-status');
    statusWrap.appendChild(statusChip(info));
    if (info.inQueue) statusWrap.appendChild(el('span', 'vocab-queue-tag', 'Ôn hôm nay'));
    row.appendChild(statusWrap);

    row.addEventListener('click', () => openSheet(item.id, row));
    return row;
  }

  // ===== SCR-03: Bottom Sheet =====

  function openSheet(itemId, trigger) {
    const rec = VOCAB_INDEX.get(itemId);
    if (!rec) return;
    const item = rec.item;
    const info = vsStatusInfo(itemId);
    vsState.sheetItemId = itemId;
    vsState.sheetTrigger = trigger || null;

    sheetJp.textContent = item.jp;
    if (item.kana && item.kana !== item.jp) {
      sheetKana.hidden = false;
      sheetKana.textContent = item.kana;
    } else {
      sheetKana.hidden = true;
      sheetKana.textContent = '';
    }
    sheetRomaji.textContent = item.romaji || '';
    // Bảng chữ không có nghĩa riêng → hiển thị "—" (SCR-03).
    sheetMeaning.textContent = item.meaning || '—';
    if (item.category) {
      sheetCategory.hidden = false;
      sheetCategory.textContent = item.category;
    } else {
      sheetCategory.hidden = true;
      sheetCategory.textContent = '';
    }
    sheetStatus.textContent = info.label;
    sheetStatus.className = 'vd-chip vocab-status-chip status-' + info.progress.status;

    sheet.hidden = false;
    sheetBackdrop.hidden = false;
    sheetClose.focus();
  }

  function closeSheet(restoreFocus) {
    if (sheet.hidden) return;
    sheet.hidden = true;
    sheetBackdrop.hidden = true;
    const trigger = vsState.sheetTrigger;
    vsState.sheetItemId = null;
    vsState.sheetTrigger = null;
    if (restoreFocus !== false && trigger && document.contains(trigger)) trigger.focus();
  }

  // ===== SCR-04: Trang chi tiết từ + FLOW-02 Cần ôn sớm =====

  function openDetail(itemId) {
    const rec = VOCAB_INDEX.get(itemId);
    if (!rec) return;
    closeSheet(false);
    vsState.detailItemId = itemId;
    renderDetail(itemId);
    lessonsPanel.hidden = true;
    reviewPanel.hidden = true;
    detailPanel.hidden = false;
    detailBackBtn.focus();
  }

  function closeDetail() {
    detailPanel.hidden = true;
    vsState.detailItemId = null;
    if (vsState.tab === 'review') {
      reviewPanel.hidden = false;
      renderReviewTab();
    } else {
      lessonsPanel.hidden = false;
      vsRenderLessons();
    }
    vsUpdateBadge();
  }

  function renderDetail(itemId) {
    const rec = VOCAB_INDEX.get(itemId);
    if (!rec) return;
    const item = rec.item;
    const info = vsStatusInfo(itemId);

    vdJp.textContent = item.jp;
    if (item.kana && item.kana !== item.jp) {
      vdKana.hidden = false;
      vdKana.textContent = item.kana;
    } else {
      vdKana.hidden = true;
      vdKana.textContent = '';
    }
    vdRomaji.textContent = item.romaji || '';
    vdMeaning.textContent = item.meaning || '—';
    vdCategory.textContent = item.category || '';
    vdStatus.textContent = info.label;
    vdStatus.className = 'vd-chip vocab-status-chip status-' + info.progress.status;
    vdQueue.hidden = !info.inQueue;

    vdExample.hidden = !item.example;
    if (item.example) {
      vdExampleJp.textContent = item.example.jp;
      vdExampleVi.textContent = item.example.vi;
    }

    vdUsage.hidden = !item.usage;
    if (item.usage) vdUsageText.textContent = item.usage;

    renderKanjiBlock(item);
    renderEarlyBar(info);
  }

  // Khối Kanji: trường null/incomplete ẩn gọn, không bịa (SCR-04 / AC-06).
  function renderKanjiBlock(item) {
    vdKanjiCards.textContent = '';
    let visibleCards = 0;
    const kanjiList = Array.isArray(item.kanji) ? item.kanji : [];
    kanjiList.forEach(char => {
      const details = item.kanjiDetails ? item.kanjiDetails[char] : null;
      const rows = [];
      if (details) {
        if (details.hanViet) rows.push(['Hán Việt', details.hanViet]);
        if (details.on) rows.push(['On', details.on]);
        if (details.kun) rows.push(['Kun', details.kun]);
        if (details.strokes !== null && details.strokes !== undefined) {
          rows.push(['Số nét', String(details.strokes)]);
        }
        if (details.radical) rows.push(['Bộ thủ', details.radical]);
        if (details.strokeOrder) rows.push(['Nét vẽ', details.strokeOrder]);
      }
      if (rows.length === 0) return; // ẩn gọn khi thiếu dữ liệu thật
      visibleCards += 1;
      const card = el('div', 'vd-kanji-card');
      card.appendChild(el('div', 'vd-kanji-char', char));
      const infoBox = el('div', 'vd-kanji-info');
      rows.forEach(pair => infoBox.appendChild(el('div', null, pair[0] + ': ' + pair[1])));
      card.appendChild(infoBox);
      vdKanjiCards.appendChild(card);
    });
    vdKanji.hidden = visibleCards === 0;
  }

  // Nút "Cần ôn sớm" cố định đáy: từ Chưa học → disabled kèm chú thích ngắn (SCR-04).
  function renderEarlyBar(info) {
    const progress = info.progress;
    if (progress.status === 'unlearned') {
      vdEarlyBtn.disabled = true;
      vdEarlyBtn.textContent = 'Cần ôn sớm';
      vdEarlyBtn.classList.remove('is-on');
      vdEarlyBtn.setAttribute('aria-pressed', 'false');
      vdEarlyNote.hidden = false;
      vdEarlyNote.textContent = 'Học từ này trước để bật ôn sớm';
    } else {
      vdEarlyBtn.disabled = false;
      vdEarlyBtn.textContent = progress.earlyReview ? 'Cần ôn sớm ✓' : 'Cần ôn sớm';
      vdEarlyBtn.classList.toggle('is-on', progress.earlyReview);
      vdEarlyBtn.setAttribute('aria-pressed', progress.earlyReview ? 'true' : 'false');
      vdEarlyNote.hidden = !progress.earlyReview;
      vdEarlyNote.textContent = progress.earlyReview ? 'Đang ở hàng đợi Hôm nay.' : '';
    }
  }

  // FLOW-02: bật/tắt cờ earlyReview, lưu ngay, không đổi intervalDays/dueDateKey gốc.
  function toggleEarlyReview() {
    const itemId = vsState.detailItemId;
    if (!itemId) return;
    const progress = vsProgressOf(itemId);
    if (progress.status === 'unlearned') return;
    vsStorage().setEarlyReview(itemId, !progress.earlyReview);
    renderDetail(itemId);
    vsUpdateBadge();
  }

  // ===== Tab Ôn tập (SCR-06): số đếm + chọn phạm vi + bắt đầu phiên ôn =====

  // Các id trong hàng đợi Hôm nay, giới hạn theo phạm vi (tối đa 5 — STATE-01.5).
  function vsScopeDueIds(unitId) {
    if (unitId) {
      const unit = vsGetUnitById(unitId);
      if (!unit) return [];
      const map = {};
      unit.items.forEach(item => { map[item.id] = vsProgressOf(item.id); });
      return vsSrs().pickReviewQueue(map, vsToday(), 5);
    }
    return vsDueItemIds().slice(0, 5);
  }

  // Nhóm từ đến hạn theo bài/nhóm (unit) để chọn "Ôn theo bài".
  function vsDueUnitGroups() {
    const groups = new Map();
    vsDueItemIds().forEach(id => {
      const rec = VOCAB_INDEX.get(id);
      if (!rec) return;
      const group = groups.get(rec.unitId) || { unitId: rec.unitId, title: rec.unitTitle, count: 0 };
      group.count += 1;
      groups.set(rec.unitId, group);
    });
    return groups;
  }

  function renderReviewTab() {
    const ids = vsDueItemIds();
    reviewCount.hidden = false;
    reviewCount.textContent = ids.length > 0
      ? 'Hôm nay có ' + ids.length + ' từ đến hạn ôn'
      : 'Hôm nay không có từ đến hạn';
    reviewCount.classList.toggle('is-empty', ids.length === 0);

    // Chọn phạm vi: Ôn trộn bài (mặc định) / Ôn theo bài (SCR-06).
    const lessonMode = vsState.reviewScope === 'lesson';
    scopeMixedBtn.classList.toggle('active', !lessonMode);
    scopeMixedBtn.setAttribute('aria-pressed', lessonMode ? 'false' : 'true');
    scopeLessonBtn.classList.toggle('active', lessonMode);
    scopeLessonBtn.setAttribute('aria-pressed', lessonMode ? 'true' : 'false');

    const groups = vsDueUnitGroups();
    if (lessonMode && vsState.reviewScopeUnitId && !groups.has(vsState.reviewScopeUnitId)) {
      vsState.reviewScopeUnitId = null; // bài đã hết từ đến hạn → bỏ chọn trung thực
    }
    reviewLessons.textContent = '';
    groups.forEach(group => {
      const btn = el('button', 'vocab-review-lesson-btn');
      btn.type = 'button';
      btn.setAttribute('data-unit-id', group.unitId);
      const selected = vsState.reviewScopeUnitId === group.unitId;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-pressed', selected ? 'true' : 'false');
      btn.appendChild(el('span', 'vocab-review-lesson-title', group.title));
      btn.appendChild(el('span', 'vocab-review-lesson-count', group.count + ' từ đến hạn'));
      btn.addEventListener('click', () => {
        vsState.reviewScopeUnitId = group.unitId;
        renderReviewTab();
      });
      reviewLessons.appendChild(btn);
    });
    reviewLessons.hidden = !lessonMode || groups.size === 0;

    // Nút bắt đầu ôn: disabled khi phạm vi không có từ đến hạn (không bù — SCR-06).
    const scopeCount = lessonMode
      ? (vsState.reviewScopeUnitId ? vsScopeDueIds(vsState.reviewScopeUnitId).length : 0)
      : ids.length;
    const cap = Math.min(5, scopeCount);
    reviewStartBtn.disabled = cap === 0;
    reviewStartBtn.textContent = cap > 0 ? 'Bắt đầu ôn (' + cap + ' từ)' : 'Bắt đầu ôn';

    reviewList.textContent = '';
    ids.forEach(id => {
      const rec = VOCAB_INDEX.get(id);
      if (rec) reviewList.appendChild(buildWordRow(rec.item));
    });

    // Thông báo phụ trung thực theo trạng thái phạm vi.
    let note = '';
    if (ids.length === 0) note = '';
    else if (lessonMode && groups.size === 0) note = 'Không bài nào có từ đến hạn hôm nay.';
    else if (lessonMode && !vsState.reviewScopeUnitId) note = 'Chọn một bài có từ đến hạn để bắt đầu ôn.';
    reviewNote.hidden = note === '';
    reviewNote.textContent = note;
  }

  // ===== Khung quiz dùng chung SCR-05 / SCR-06 (JL-QIZ-01) =====

  function vsTtsAvailable() {
    return typeof window.speechSynthesis !== 'undefined';
  }

  // Dựng câu hỏi cho phiên. Khi hỏi lại (buổi học) phải chọn dạng KHÁC dạng trước đó:
  // thử lần lượt các dạng khác theo thứ tự ngẫu nhiên đến khi dựng được câu (JL-QIZ-01).
  function vsBuildSessionQuestion(item, previousType) {
    const srs = vsSrs();
    const options = { ttsAvailable: vsTtsAvailable() };
    const types = srs.questionTypesFor(item, options);
    const ordered = previousType
      ? srs.shuffle(types.filter(type => type !== previousType))
      : srs.shuffle(types);
    for (let i = 0; i < ordered.length; i++) {
      const question = srs.buildQuestion(item, VOCAB_POOL,
        Object.assign({}, options, { type: ordered[i] }));
      if (question) return question;
    }
    // Fallback cuối: mọi dạng khác đều thiếu đáp án nhiễu → để engine tự chọn dạng hợp lệ.
    return srs.buildQuestion(item, VOCAB_POOL, options);
  }

  // Khối đề + 4 lựa chọn: khóa sau khi trả lời, đánh dấu đúng/sai (không innerHTML).
  function vsBuildQuizBlock(question, onAnswer) {
    const block = el('div', 'vocab-quiz');
    const prompt = el('div', 'vocab-quiz-prompt');
    if (question.audioText) {
      const audioBtn = el('button', 'vocab-quiz-audio', '🔊 Nghe câu hỏi');
      audioBtn.type = 'button';
      audioBtn.addEventListener('click', () => speakJapanese(question.audioText));
      prompt.appendChild(audioBtn);
    } else {
      prompt.appendChild(el('div', 'vocab-quiz-prompt-text', question.prompt));
    }
    block.appendChild(prompt);

    const choicesWrap = el('div', 'vocab-quiz-choices');
    let answered = false;
    question.choices.forEach((choice, index) => {
      const btn = el('button', 'vocab-choice-btn', choice);
      btn.type = 'button';
      btn.addEventListener('click', () => {
        if (answered) return;
        answered = true;
        Array.from(choicesWrap.children).forEach((node, i) => {
          node.disabled = true;
          if (i === question.answerIndex) node.classList.add('is-correct');
          else if (i === index) node.classList.add('is-wrong');
        });
        onAnswer(index === question.answerIndex);
      });
      choicesWrap.appendChild(btn);
    });
    block.appendChild(choicesWrap);
    return block;
  }

  // Phản hồi sau chọn: Đúng/Sai + romaji cỡ nhỏ, màu nhạt (AC-08).
  // Sai ở buổi học kèm "Sai — đáp án đúng: ..." + nút nghe lại (SCR-05).
  function vsFillFeedback(container, question, correct, item, withSpeak) {
    container.textContent = '';
    container.hidden = false;
    const verdict = correct
      ? 'Đúng ✓'
      : 'Sai — đáp án đúng: ' + question.answer;
    container.appendChild(el('div',
      'vocab-feedback-verdict ' + (correct ? 'is-correct' : 'is-wrong'), verdict));
    if (question.romajiHint) {
      container.appendChild(el('div', 'vocab-feedback-romaji', question.romajiHint));
    }
    if (!correct && withSpeak && item) {
      const speakBtn = el('button', 'vocab-feedback-speak', '🔊 Nghe lại');
      speakBtn.type = 'button';
      speakBtn.addEventListener('click', () => speakJapanese(item.jp));
      container.appendChild(speakBtn);
    }
  }

  // ===== SCR-05 — Buổi học tối đa 5 từ (FLOW-03) =====

  function vsShowSessionPanel(panel) {
    lessonsPanel.hidden = true;
    reviewPanel.hidden = true;
    detailPanel.hidden = true;
    panel.hidden = false;
    shell.classList.add('focus-mode'); // Focus Mode: ẩn Segmented Control (AC-09)
    // Nút thoát giữa chừng luôn sẵn sàng khi bắt đầu phiên mới.
    learnExitBtn.hidden = false;
    reviewExitBtn.hidden = false;
  }

  function vsCloseSessionPanels() {
    learnPanel.hidden = true;
    reviewSessionPanel.hidden = true;
    shell.classList.remove('focus-mode');
    learnSummary.hidden = true;
    reviewSummary.hidden = true;
    learnFeedback.hidden = true;
    reviewFeedback.hidden = true;
    learnNextBtn.hidden = true;
    reviewNextBtn.hidden = true;
    learnQuiz.textContent = '';
    reviewQuiz.textContent = '';
    learnCard.textContent = '';
  }

  // Thoát giữa chừng: bỏ phiên trên RAM, KHÔNG commit, không ghi mốc SRS (FLOW-03/04).
  function vsAbortSessions() {
    const hadSession = Boolean(vsState.learnSession || vsState.reviewSession);
    vsState.learnSession = null;
    vsState.reviewSession = null;
    vsCloseSessionPanels();
    return hadSession;
  }

  function vsStartLearnSession(unitId) {
    const unit = vsGetUnitById(unitId);
    if (!unit || vsState.reviewSession) return;
    const unlearnedIds = unit.items
      .filter(item => vsProgressOf(item.id).status === 'unlearned')
      .map(item => item.id);
    if (unlearnedIds.length === 0) {
      vsNotify('Bài này đã học hết từ mới.');
      return;
    }
    const total = Math.min(5, unlearnedIds.length);
    vsState.learnSession = {
      sessionId: vsSrs().createSessionId(),
      queue: unlearnedIds.slice(0, total), // tối đa 5 từ Chưa học (SCR-05)
      total: total,
      passed: {},
      lastTypes: {}
    };
    vsShowSessionPanel(learnPanel);
    vsRenderLearnStep();
  }

  function vsRenderLearnStep() {
    const session = vsState.learnSession;
    if (!session) return;
    if (session.queue.length === 0) {
      vsFinishLearnSession();
      return;
    }
    const itemId = session.queue[0];
    const rec = VOCAB_INDEX.get(itemId);
    if (!rec) {
      session.queue.shift();
      vsRenderLearnStep();
      return;
    }
    const item = rec.item;

    learnSummary.hidden = true;
    learnFeedback.hidden = true;
    learnNextBtn.hidden = true;
    learnQuiz.textContent = '';
    learnCard.textContent = '';

    const done = Object.keys(session.passed).length;
    learnProgress.textContent = 'Buổi học · đã qua ' + done + '/' + session.total + ' từ';

    // Mặt chữ, kana, romaji, nghĩa, nghe phát âm, ví dụ (nếu có) — SCR-05.
    learnCard.appendChild(el('div', 'vocab-session-jp', item.jp));
    if (item.kana && item.kana !== item.jp) {
      learnCard.appendChild(el('div', 'vocab-session-kana', item.kana));
    }
    if (item.romaji) learnCard.appendChild(el('div', 'vocab-session-romaji', item.romaji));
    if (item.meaning) learnCard.appendChild(el('div', 'vocab-session-meaning', item.meaning));
    const speakBtn = el('button', 'vocab-session-speak', '🔊 Nghe');
    speakBtn.type = 'button';
    speakBtn.addEventListener('click', () => speakJapanese(item.jp));
    learnCard.appendChild(speakBtn);
    if (item.example) {
      const example = el('div', 'vocab-session-example');
      example.appendChild(el('div', 'vocab-session-example-jp', item.example.jp));
      example.appendChild(el('div', 'vocab-session-example-vi', item.example.vi));
      learnCard.appendChild(example);
    }

    // 1 câu kiểm tra nhanh 4 lựa chọn — ẩn romaji ở đề (JL-QIZ-01).
    const question = vsBuildSessionQuestion(item, session.lastTypes[itemId]);
    if (!question) {
      learnQuiz.appendChild(el('p', 'vocab-note',
        'Không đủ dữ liệu câu hỏi cho từ này — bỏ qua, không ghi đạt.'));
      learnNextBtn.hidden = false;
      return;
    }
    const quizBlock = vsBuildQuizBlock(question, correct => {
      session.lastTypes[itemId] = question.type;
      if (correct) {
        session.passed[itemId] = true;
        vsFillFeedback(learnFeedback, question, true, item, true);
      } else {
        delete session.passed[itemId];
        // Từ sai vào CUỐI hàng đợi buổi, hỏi lại bằng dạng khác đến khi qua đúng (SCR-05).
        if (session.queue.indexOf(itemId, 1) === -1) session.queue.push(itemId);
        vsFillFeedback(learnFeedback, question, false, item, true);
      }
      learnNextBtn.hidden = false;
      learnNextBtn.focus();
    });
    learnQuiz.appendChild(quizBlock);
  }

  // Kết thúc buổi: commitLearnSession MỘT lần cho các từ đã vượt kiểm tra (FLOW-03).
  function vsFinishLearnSession() {
    const session = vsState.learnSession;
    if (!session) return;
    const passedItemIds = Object.keys(session.passed);
    vsStorage().commitLearnSession({
      sessionId: session.sessionId,
      passedItemIds: passedItemIds,
      todayDateKey: vsToday()
    });
    vsState.learnSession = null;
    vsCloseSessionPanels();
    learnPanel.hidden = false;      // vẫn ở lại panel để xem kết thúc buổi
    learnExitBtn.hidden = true;     // phiên đã commit — không còn "thoát giữa chừng"

    learnProgress.textContent = 'Buổi học hoàn tất';
    learnSummaryText.textContent = passedItemIds.length > 0
      ? 'Hoàn thành! ' + passedItemIds.length + ' từ chuyển sang Đang học (1 ngày).'
      : 'Buổi học kết thúc — chưa có từ nào vượt qua kiểm tra.';
    learnSummaryList.textContent = '';
    passedItemIds.forEach(id => {
      const rec = VOCAB_INDEX.get(id);
      if (!rec) return;
      const row = el('div', 'vocab-session-summary-row');
      row.appendChild(el('span', null, rec.item.jp));
      row.appendChild(el('span', 'vocab-session-summary-reading',
        (rec.item.meaning || rec.item.romaji || '')));
      learnSummaryList.appendChild(row);
    });
    learnSummary.hidden = false;
    vsUpdateBadge();
    learnDoneBtn.focus();
  }

  function vsExitLearnSession() {
    if (!vsState.learnSession) return;
    vsAbortSessions();
    vsNotify('Đã thoát buổi học — chưa ghi mốc SRS.');
    lessonsPanel.hidden = false;
    vsRenderLessons();
    vsUpdateBadge();
  }

  // ===== SCR-06 — Phiên ôn tối đa 5 câu (FLOW-04) =====

  // unitId: phiên phạm vi bài đó; null: phạm vi đang chọn trên tab.
  function vsStartReviewSession(unitId) {
    if (vsState.learnSession) return;
    const scopeUnitId = unitId || (vsState.reviewScope === 'lesson'
      ? vsState.reviewScopeUnitId : null);
    if (unitId) {
      // "Ôn bài này" từ SCR-02 đi thẳng vào phiên phạm vi bài đó.
      vsState.reviewScope = 'lesson';
      vsState.reviewScopeUnitId = unitId;
    }
    const queue = vsScopeDueIds(scopeUnitId); // tối đa 5 từ, không bù (STATE-01.5)
    if (queue.length === 0) {
      vsNotify('Hôm nay không có từ đến hạn trong phạm vi này.');
      renderReviewTab();
      return;
    }
    vsState.reviewSession = {
      sessionId: vsSrs().createSessionId(),
      queue: queue,
      total: queue.length,
      outcomes: [],
      lastTypes: {},
      originTab: vsState.tab // trả người dùng về đúng tab đã mở phiên
    };
    vsShowSessionPanel(reviewSessionPanel);
    vsRenderReviewStep();
  }

  function vsRenderReviewStep() {
    const session = vsState.reviewSession;
    if (!session) return;
    if (session.queue.length === 0) {
      vsFinishReviewSession();
      return;
    }
    const itemId = session.queue[0];
    const rec = VOCAB_INDEX.get(itemId);
    if (!rec) {
      session.queue.shift();
      vsRenderReviewStep();
      return;
    }
    const item = rec.item;

    reviewFeedback.hidden = true;
    reviewNextBtn.hidden = true;
    reviewQuiz.textContent = '';
    reviewSessionProgress.textContent = 'Câu ' + (session.outcomes.length + 1)
      + '/' + session.total;

    // Từ có Kanji hiện "Kanji (Kana)", ẩn romaji hoàn toàn ở đề — buildQuestion lo (AC-08).
    const question = vsBuildSessionQuestion(item, session.lastTypes[itemId]);
    if (!question) {
      reviewQuiz.appendChild(el('p', 'vocab-note',
        'Không đủ dữ liệu câu hỏi cho từ này — bỏ qua.'));
      reviewNextBtn.hidden = false;
      return;
    }
    const quizBlock = vsBuildQuizBlock(question, correct => {
      session.lastTypes[itemId] = question.type;
      session.outcomes.push({ itemId: itemId, correct: correct });
      vsFillFeedback(reviewFeedback, question, correct, item, false);
      reviewNextBtn.hidden = false;
      reviewNextBtn.focus();
    });
    reviewQuiz.appendChild(quizBlock);
  }

  // Câu cuối cùng: commitReviewSession MỘT lần, idempotent theo sessionId (FLOW-04).
  function vsFinishReviewSession() {
    const session = vsState.reviewSession;
    if (!session) return;
    vsStorage().commitReviewSession({
      sessionId: session.sessionId,
      outcomes: session.outcomes,
      todayDateKey: vsToday()
    });
    vsState.reviewSession = null;
    vsCloseSessionPanels();
    reviewSessionPanel.hidden = false; // vẫn ở lại panel để xem kết thúc phiên
    reviewExitBtn.hidden = true;       // phiên đã commit — không còn "thoát giữa chừng"

    const correctCount = session.outcomes.filter(o => o.correct).length;
    vsState.reviewOriginTab = session.originTab || 'review';
    reviewSessionProgress.textContent = 'Phiên ôn hoàn tất';
    reviewSummaryText.textContent = 'Hoàn thành ' + session.outcomes.length + ' câu: '
      + correctCount + ' đúng, ' + (session.outcomes.length - correctCount)
      + ' sai — SRS đã cập nhật ở cuối phiên.';
    reviewSummaryList.textContent = '';
    session.outcomes.forEach(outcome => {
      const rec = VOCAB_INDEX.get(outcome.itemId);
      if (!rec) return;
      const row = el('div', 'vocab-session-summary-row');
      row.appendChild(el('span', null, rec.item.jp));
      row.appendChild(el('span',
        outcome.correct ? 'vocab-summary-correct' : 'vocab-summary-wrong',
        outcome.correct ? 'Đúng ✓' : 'Sai ✗'));
      reviewSummaryList.appendChild(row);
    });
    reviewSummary.hidden = false;
    vsUpdateBadge();
    reviewDoneBtn.focus();
  }

  function vsExitReviewSession() {
    if (!vsState.reviewSession) return;
    const originTab = vsState.reviewSession.originTab || 'review';
    vsAbortSessions();
    vsNotify('Đã thoát phiên ôn — chưa ghi mốc SRS.');
    vsSetTab(originTab); // trả về đúng tab đã mở phiên (Bài học hoặc Ôn tập)
  }

  // ===== Sự kiện =====

  mainMenuBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const menu = btn.getAttribute('data-menu');
      modeSelectionScreen.style.display = 'none';
      placeholderScreen.style.display = 'none';
      shell.style.display = 'none';
      if (menu === 'vocab') {
        vsOpenShell();
      } else {
        placeholderTitle.textContent = btn.textContent.trim();
        placeholderScreen.style.display = 'flex';
      }
    });
  });

  backFromPlaceholderBtn.addEventListener('click', () => {
    placeholderScreen.style.display = 'none';
    modeSelectionScreen.style.display = 'flex';
  });

  vocabBackBtn.addEventListener('click', vsCloseShell);

  segLessonsBtn.addEventListener('click', () => vsSetTab('lessons'));
  segReviewBtn.addEventListener('click', () => vsSetTab('review'));

  // SCR-06 — chọn phạm vi ôn & bắt đầu phiên ôn.
  scopeMixedBtn.addEventListener('click', () => {
    vsState.reviewScope = 'mixed';
    vsState.reviewScopeUnitId = null;
    renderReviewTab();
  });
  scopeLessonBtn.addEventListener('click', () => {
    vsState.reviewScope = 'lesson';
    renderReviewTab();
  });
  reviewStartBtn.addEventListener('click', () => {
    if (reviewStartBtn.disabled) return;
    vsStartReviewSession(null);
  });

  // SCR-05/SCR-06 — nút điều khiển phiên (thoát = không commit; tiếp = câu kế).
  learnExitBtn.addEventListener('click', vsExitLearnSession);
  reviewExitBtn.addEventListener('click', vsExitReviewSession);
  learnNextBtn.addEventListener('click', () => {
    const session = vsState.learnSession;
    if (!session) return;
    session.queue.shift();
    vsRenderLearnStep();
  });
  reviewNextBtn.addEventListener('click', () => {
    const session = vsState.reviewSession;
    if (!session) return;
    session.queue.shift();
    vsRenderReviewStep();
  });
  learnDoneBtn.addEventListener('click', () => {
    // Đóng summary buổi học, quay lại tab Bài học đúng trạng thái trước đó.
    vsSetTab('lessons');
  });
  reviewDoneBtn.addEventListener('click', () => {
    vsSetTab(vsState.reviewOriginTab || 'review');
  });

  sheetClose.addEventListener('click', () => closeSheet(true));
  sheetBackdrop.addEventListener('click', () => closeSheet(true));
  sheetSpeak.addEventListener('click', () => {
    const rec = VOCAB_INDEX.get(vsState.sheetItemId);
    if (rec) speakJapanese(rec.item.jp);
  });
  sheetDetailBtn.addEventListener('click', () => {
    const itemId = vsState.sheetItemId;
    if (itemId) openDetail(itemId);
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !sheet.hidden) {
      event.preventDefault();
      closeSheet(true);
    }
  });

  vdSpeakBtn.addEventListener('click', () => {
    const rec = VOCAB_INDEX.get(vsState.detailItemId);
    if (rec) speakJapanese(rec.item.jp);
  });
  vdSpeakSlowBtn.addEventListener('click', () => {
    const rec = VOCAB_INDEX.get(vsState.detailItemId);
    if (rec) speakJapaneseSlow(rec.item.jp);
  });
  vdEarlyBtn.addEventListener('click', toggleEarlyReview);
  detailBackBtn.addEventListener('click', closeDetail);

  // ===== Khởi tạo =====
  shell.style.display = 'none';
  vsUpdateBadge();
});
