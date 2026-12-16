// src/vocabStudy.js
// H003 — Giao diện module Từ vựng theo SPEC-VOCAB-PILOT v0.1.1:
// - SCR-01: vỏ Segmented Control "Bài học | Ôn tập" + nút quay menu 6 mục + badge dueQueueCount.
// - SCR-02: tab Bài học 3 tầng (Hiragana / Katakana / Minna 7 bài) → bài/nhóm → danh sách từ
//   với nhãn trạng thái thân thiện, nút "Học (X từ mới)" / "Đã học hết" và "Ôn bài này".
// - SCR-03: Bottom Sheet từ vựng (đóng bằng nút / nền mờ / Esc), cấm ví dụ và Hán Việt.
// - SCR-04 + FLOW-02: trang chi tiết giữ Segmented Control, ẩn gọn trường Kanji null,
//   nút "Cần ôn sớm" cố định đáy qua HiragnaVocabStorage.setEarlyReview.
// - Dữ liệu tiến độ đọc/ghi qua HiragnaVocabStorage (state v2) + HiragnaVocabSrs (STATE-01).
// - SCR-05 (Buổi học 5 từ) và SCR-06 (Phiên ôn tối đa 5 câu) thuộc H004: nút Học/Ôn ở đây
//   chỉ là trigger placeholder gọn, không crash.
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
  sheetTrigger: null    // element gốc mở Bottom Sheet (trả focus khi đóng)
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
    vsState.tab = tab;
    const onLessons = tab === 'lessons';
    segLessonsBtn.classList.toggle('active', onLessons);
    segLessonsBtn.setAttribute('aria-selected', onLessons ? 'true' : 'false');
    segReviewBtn.classList.toggle('active', !onLessons);
    segReviewBtn.setAttribute('aria-selected', onLessons ? 'false' : 'true');
    detailPanel.hidden = true;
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
      // SCR-05 thuộc H004 — trigger placeholder gọn, không crash.
      learnBtn.addEventListener('click', () => {
        vsNotify('Buổi học 5 từ sẽ mở ở bản cập nhật tiếp theo.');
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
      // SCR-06 thuộc H004 — trigger placeholder gọn, không crash.
      reviewBtn.addEventListener('click', () => {
        vsNotify('Phiên ôn theo bài sẽ mở ở bản cập nhật tiếp theo.');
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

  // ===== Tab Ôn tập (H003 hiển thị trung thực; SCR-06 thuộc H004) =====

  function renderReviewTab() {
    const ids = vsDueItemIds();
    reviewCount.hidden = false;
    reviewCount.textContent = ids.length > 0
      ? 'Hôm nay có ' + ids.length + ' từ đến hạn ôn'
      : 'Hôm nay không có từ đến hạn';
    reviewCount.classList.toggle('is-empty', ids.length === 0);

    reviewList.textContent = '';
    ids.forEach(id => {
      const rec = VOCAB_INDEX.get(id);
      if (rec) reviewList.appendChild(buildWordRow(rec.item));
    });

    reviewNote.hidden = ids.length === 0;
    reviewNote.textContent = ids.length > 0
      ? 'Phiên ôn tối đa 5 câu sẽ mở ở bản cập nhật tiếp theo.'
      : '';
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
