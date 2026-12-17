// src/vocabStudy.js
// H004R — Luồng Học từ vựng bám demo v4 (references/hiragna_vocab_phase1_v4.html):
// - SCR-01: vỏ Segmented Control "Bài học | Ôn tập" + nút ← Menu + badge dueQueueCount;
//   không tabbar dưới đáy, không Luyện tập/Luyện tự do trong luồng Học từ vựng.
// - SCR-02: tab Bài học 3 tầng thật (Hiragana / Katakana / Minna 7 bài × 4 unit) theo
//   phong cách demo v4: thẻ "Tiếp tục", card bài học có thanh tiến độ, chi tiết bài với
//   nút "Học tiếp X từ mới" / "Ôn tập bài này", toggle 👁 Nghĩa, chip lọc trạng thái
//   (ẩn chip số lượng 0) và dòng từ mặt chữ + kana + romaji + biểu tượng trạng thái.
// - SCR-03: Bottom Sheet xem nhanh (mặt chữ, kana, romaji, nghĩa, loại từ, trạng thái,
//   Nghe, Xem chi tiết) — mở từ dòng từ.
// - SCR-04: trang chi tiết từ quay lại đúng vị trí trước đó; ví dụ, cách dùng, khối Kanji
//   (số nét/bộ thủ/nghĩa/từ ghép thật, nút "Thông tin nét" ghi rõ chưa có SVG nét vẽ),
//   footer cố định đáy "Xem lại Flashcard" (modal 1 thẻ) + "Cần ôn sớm" (setEarlyReview).
// - SCR-05 + FLOW-03: Buổi học tối đa 5 từ Chưa học, Focus Mode ẩn Segmented Control:
//   Pha 1 flashcard lật thẻ (mặt trước chỉ mặt chữ + Nghe, có Hoàn tác) → Pha 2 kiểm tra
//   ngay 2 vòng (jp2vi/listen2jp rồi vi2jp, câu sai lặp cuối buổi đổi dạng/vị trí) →
//   Pha 3 tổng kết; commitLearnSession MỘT lần khi hoàn thành, thoát giữa buổi hủy draft.
// - SCR-06 + FLOW-04: Tab Ôn tập (banner đến hạn, ôn trộn/ôn theo bài, tối đa 5 từ đến
//   hạn/Cần ôn sớm, KHÔNG bù từ chưa đến hạn) + phiên ôn feedback đúng/sai, tổng kết
//   commitReviewSession idempotent; thoát giữa phiên không ghi gì.
// - Dữ liệu: vocabData.js (361 mục), SRS: vocabSrs.js, lưu trữ: vocabStorage.js (state v2),
//   phát âm: speakJapanese (quiz.js) + speakJapaneseSlow.
// Tuân thủ WF-SEC-01/02/03: không innerHTML dữ liệu động, không inline onclick; mọi nút
// dùng <button type="button"> + addEventListener (WF-HTML-01).

const VOCAB_STATUS_LABELS = {
  unlearned: 'Chưa học',
  learning: 'Đang học',
  mastered: 'Thuộc lòng'
};

// Dạng câu hỏi ưu tiên theo 3 vòng kiểm tra của demo v4 (JL-QIZ-01).
const VS_MODE_TYPES = {
  jp2vi: ['jp_to_meaning', 'kana_to_romaji'],
  listen2jp: ['listen_to_jp', 'listen_to_kana'],
  vi2jp: ['meaning_to_jp', 'romaji_to_kana']
};
const VS_MODES = ['jp2vi', 'listen2jp', 'vi2jp'];

const VS_TYPE_LABELS = {
  jp_to_meaning: 'Nhận diện: Nhật → Việt',
  kana_to_romaji: 'Nhận diện: Kana → Romaji',
  listen_to_jp: 'Nghe → Chọn từ đúng',
  listen_to_kana: 'Nghe → Chọn ký tự Kana',
  meaning_to_jp: 'Gợi nhớ chủ động: Việt → Nhật',
  romaji_to_kana: 'Gợi nhớ: Romaji → Kana',
  fill_blank: 'Điền từ vào câu'
};

const vsState = {
  tab: 'lessons',       // 'lessons' | 'review'
  view: 'tiers',        // 'tiers' | 'lessons' | 'units' (trong tab Bài học)
  tierId: null,         // 'hiragana' | 'katakana' | 'minna'
  lessonId: null,       // bài đang mở ở view 'units'
  lessonTitle: null,
  unitFilters: {},      // unitId -> 'all' | 'unlearned' | 'learning' | 'mastered'
  showMeanings: false,  // toggle 👁 Nghĩa trên chi tiết bài
  detailItemId: null,
  detailOrigin: null,   // { tab, view, tierId, lessonId, lessonTitle, scrollY }
  sheetItemId: null,
  sheetTrigger: null,   // element gốc mở Bottom Sheet (trả focus khi đóng)
  learnSession: null,   // draft buổi học 5 từ (RAM; thoát giữa buổi = không commit)
  reviewSession: null,  // phiên ôn (RAM; thoát giữa phiên = không commit)
  reviewScope: 'mixed', // 'mixed' | 'lesson'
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

// Pool toàn bộ từ (đã duyệt) làm nguồn đáp án nhiễu cho HiragnaVocabSrs.buildQuestion.
const VOCAB_POOL = Array.from(VOCAB_INDEX.values()).map(rec => rec.item);

// Danh sách bài phẳng cho thẻ "Tiếp tục" & card bài học (3 tầng thật).
function vsLessonEntries() {
  const out = [];
  ['hiragana', 'katakana'].forEach(deckId => {
    const deck = VOCAB_DECKS[deckId];
    deck.lessons.forEach(lesson => {
      out.push({
        tierId: deckId,
        lessonId: lesson.id,
        title: deck.title + ' — ' + lesson.title,
        short: lesson.title,
        desc: lesson.range,
        items: lesson.items,
        units: [lesson.id]
      });
    });
  });
  VOCAB_MINNA_LESSONS.forEach(lesson => {
    const items = lesson.units.reduce((acc, unit) => acc.concat(unit.items), []);
    out.push({
      tierId: 'minna',
      lessonId: lesson.id,
      title: lesson.title,
      short: lesson.title.split(':')[0] || lesson.title,
      desc: lesson.units.length + ' nhóm · ' + items.length + ' từ',
      items,
      units: lesson.units.map(u => u.id)
    });
  });
  return out;
}

const VS_LESSON_ENTRIES = vsLessonEntries();

function vsGetUnitById(unitId) {
  const parts = String(unitId).split('_');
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

function vsTtsAvailable() {
  return typeof window.speechSynthesis !== 'undefined';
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
  const levelSub = document.getElementById('vocab-level-sub');
  const levelBody = document.getElementById('vocab-level-body');

  const reviewPanel = document.getElementById('vocab-tab-review');
  const reviewBanner = document.getElementById('vocab-review-banner');
  const reviewCount = document.getElementById('vocab-review-count');
  const reviewList = document.getElementById('vocab-review-list');
  const reviewNote = document.getElementById('vocab-review-note');
  const scopeMixedBtn = document.getElementById('vocab-scope-mixed-btn');
  const scopeLessonBtn = document.getElementById('vocab-scope-lesson-btn');
  const reviewLessons = document.getElementById('vocab-review-lessons');
  const reviewStartBtn = document.getElementById('vocab-review-start-btn');
  const reviewDueCount = document.getElementById('vocab-review-due-count');

  // SCR-05 — Buổi học 5 từ (Focus Mode)
  const learnPanel = document.getElementById('vocab-learn-session');
  const learnProgress = document.getElementById('vocab-learn-progress');
  const learnProgressFill = document.getElementById('vocab-learn-progress-fill');
  const learnExitBtn = document.getElementById('vocab-learn-exit-btn');
  const learnBody = document.getElementById('vocab-learn-body');

  // SCR-06 — Phiên ôn tối đa 5 từ (Focus Mode)
  const reviewSessionPanel = document.getElementById('vocab-review-session');
  const reviewSessionProgress = document.getElementById('vocab-review-progress');
  const reviewSessionProgressFill = document.getElementById('vocab-review-progress-fill');
  const reviewExitBtn = document.getElementById('vocab-review-exit-btn');
  const reviewBody = document.getElementById('vocab-review-body');

  // SCR-04 — Trang chi tiết từ
  const detailPanel = document.getElementById('vocab-detail-panel');
  const detailBackBtn = document.getElementById('vocab-detail-back-btn');
  const statusPill = document.getElementById('vd-status-pill');
  const vdJp = document.getElementById('vd-jp');
  const vdKana = document.getElementById('vd-kana');
  const vdRomaji = document.getElementById('vd-romaji');
  const vdSpeakBtn = document.getElementById('vd-speak-btn');
  const vdSpeakSlowBtn = document.getElementById('vd-speak-slow-btn');
  const vdMeaning = document.getElementById('vd-meaning');
  const vdCategory = document.getElementById('vd-category');
  const vdQueue = document.getElementById('vd-queue');
  const vdExample = document.getElementById('vd-example');
  const vdExampleJp = document.getElementById('vd-example-jp');
  const vdExampleVi = document.getElementById('vd-example-vi');
  const vdExampleSpeakBtn = document.getElementById('vd-example-speak-btn');
  const vdUsage = document.getElementById('vd-usage');
  const vdUsageText = document.getElementById('vd-usage-text');
  const vdKanji = document.getElementById('vd-kanji');
  const vdKanjiCards = document.getElementById('vd-kanji-cards');
  const vdFlashcardBtn = document.getElementById('vd-flashcard-btn');
  const vdEarlyBtn = document.getElementById('vd-early-btn');
  const vdEarlyNote = document.getElementById('vd-early-note');

  const toast = document.getElementById('vocab-toast');
  const modalBackdrop = document.getElementById('vocab-modal-backdrop');
  const modalPanel = document.getElementById('vocab-modal-panel');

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

  function svgEl(tag, attrs) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.keys(attrs || {}).forEach(key => node.setAttribute(key, attrs[key]));
    return node;
  }

  function makeBtn(className, text, onClick) {
    const node = el('button', className, text);
    node.type = 'button';
    if (onClick) node.addEventListener('click', onClick);
    return node;
  }

  // Biểu tượng trạng thái theo demo v4 (tròn xám / nửa xanh / sao vàng / chấm cam đến hạn).
  function statusIcon(status, inQueue, small) {
    const span = el('span', 'vocab-status-icon' + (small ? ' sm' : ''));
    const svg = svgEl('svg', { viewBox: '0 0 20 20', 'aria-hidden': 'true', focusable: 'false' });
    if (inQueue) {
      svg.appendChild(svgEl('circle', { cx: 10, cy: 10, r: 7, fill: '#F97316' }));
      span.title = 'Hôm nay';
      span.setAttribute('aria-label', 'Hôm nay');
    } else if (status === 'learning') {
      svg.appendChild(svgEl('circle', { cx: 10, cy: 10, r: 7, fill: 'none', stroke: '#3B82F6', 'stroke-width': 2 }));
      svg.appendChild(svgEl('path', { d: 'M10,3 A7,7 0 0,0 10,17 Z', fill: '#3B82F6' }));
      span.title = 'Đang học';
      span.setAttribute('aria-label', 'Đang học');
    } else if (status === 'mastered') {
      svg.appendChild(svgEl('circle', { cx: 10, cy: 10, r: 8, fill: '#FEF9C3', stroke: '#EAB308', 'stroke-width': 1.3 }));
      svg.appendChild(svgEl('path', {
        d: 'M10,4.5 L11.6,7.9 L15.3,8.4 L12.6,11 L13.3,14.7 L10,12.9 L6.7,14.7 L7.4,11 L4.7,8.4 L8.4,7.9 Z',
        fill: '#EAB308'
      }));
      span.title = 'Thuộc lòng';
      span.setAttribute('aria-label', 'Thuộc lòng');
    } else {
      svg.appendChild(svgEl('circle', { cx: 10, cy: 10, r: 7, fill: 'none', stroke: '#94A3B8', 'stroke-width': 2 }));
      span.title = 'Chưa học';
      span.setAttribute('aria-label', 'Chưa học');
    }
    span.appendChild(svg);
    return span;
  }

  function statusChip(info) {
    return el('span', 'vocab-status-chip status-' + info.progress.status, info.label);
  }

  // Nút Nghe kiểu demo (thanh sóng + nhãn), tự tắt trạng thái playing.
  function audioBtn(text, label) {
    const btn = el('button', 'audio-btn');
    btn.type = 'button';
    const bars = el('span', 'wave-bars');
    bars.appendChild(el('i'));
    bars.appendChild(el('i'));
    bars.appendChild(el('i'));
    btn.appendChild(bars);
    btn.appendChild(el('span', null, label || 'Nghe'));
    btn.addEventListener('click', event => {
      event.stopPropagation();
      document.querySelectorAll('.audio-btn.playing').forEach(b => b.classList.remove('playing'));
      btn.classList.add('playing');
      const stop = () => btn.classList.remove('playing');
      try {
        speakJapanese(text);
        setTimeout(stop, 1800);
      } catch (error) {
        setTimeout(stop, 950);
      }
    });
    return btn;
  }

  let toastTimer = null;
  function vsNotify(message) {
    toast.textContent = message;
    toast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 3000);
  }

  // ===== Modal dùng chung (Thông tin nét / Xem lại Flashcard) =====

  function openModal(titleText, buildBody) {
    modalPanel.textContent = '';
    const head = el('div', 'vocab-modal-head');
    head.appendChild(el('span', 'vocab-modal-title', titleText));
    head.appendChild(makeBtn('btn-x', '×', closeModal));
    modalPanel.appendChild(head);
    buildBody(modalPanel);
    modalBackdrop.hidden = false;
    const first = modalPanel.querySelector('button');
    if (first) first.focus();
  }

  function closeModal() {
    if (modalBackdrop.hidden) return;
    modalBackdrop.hidden = true;
    modalPanel.textContent = '';
  }

  modalBackdrop.addEventListener('click', event => {
    if (event.target === modalBackdrop) closeModal();
  });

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
    vsState.detailItemId = null;
    vsState.detailOrigin = null;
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
    vsState.lessonTitle = null;
    vsSetTab('lessons');
    window.scrollTo(0, 0);
  }

  function vsCloseShell() {
    vsAbortSessions();
    closeSheet(false);
    closeModal();
    shell.style.display = 'none';
    modeSelectionScreen.style.display = 'flex';
    placeholderScreen.style.display = 'none';
    vsState.view = 'tiers';
    vsState.tierId = null;
    vsState.lessonId = null;
    vsState.lessonTitle = null;
    vsSetTab('lessons');
  }

  // ===== SCR-02: tab Bài học =====

  function vsRenderLessons() {
    navRow.textContent = '';
    levelSub.hidden = true;
    levelBody.className = 'vocab-level-body';

    if (vsState.view === 'tiers') {
      levelTitle.textContent = 'Học từ vựng';
      renderTierLevel();
      return;
    }

    const back = makeBtn('vocab-nav-back', vsState.view === 'units' ? '← Bài học' : '← Học từ vựng', () => {
      if (vsState.view === 'units') {
        vsState.view = 'lessons';
        vsState.lessonId = null;
        vsState.lessonTitle = null;
      } else {
        vsState.view = 'tiers';
        vsState.tierId = null;
        vsState.lessonId = null;
        vsState.lessonTitle = null;
      }
      vsRenderLessons();
      window.scrollTo(0, 0);
    });
    navRow.appendChild(back);

    if (vsState.view === 'lessons') {
      levelTitle.textContent = vsState.tierId === 'minna'
        ? 'Từ vựng Minna no Nihongo'
        : VOCAB_DECKS[vsState.tierId].title;
      renderLessonCards();
    } else {
      // Toggle 👁 Nghĩa áp dụng cho toàn bộ dòng từ trong chi tiết bài (demo v4).
      const meaningsBtn = makeBtn('vocab-nav-toggle',
        vsState.showMeanings ? '🙈 Ẩn nghĩa' : '👁 Nghĩa',
        () => {
          vsState.showMeanings = !vsState.showMeanings;
          vsRenderLessons();
        });
      meaningsBtn.setAttribute('aria-pressed', vsState.showMeanings ? 'true' : 'false');
      navRow.appendChild(meaningsBtn);
      levelTitle.textContent = vsState.lessonTitle || 'Bài học';
      renderLessonDetail();
    }
  }

  function learnedCount(items) {
    return items.filter(it => vsProgressOf(it.id).status !== 'unlearned').length;
  }

  function progressRow(done, total) {
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    const bar = el('div', 'vocab-lesson-bar');
    const fill = el('div', 'vocab-lesson-bar-fill');
    fill.style.width = pct + '%';
    bar.appendChild(fill);
    return bar;
  }

  // Thẻ "Tiếp tục" theo phong cách demo v4: bài đang dở → bài chưa bắt đầu → bài đầu tiên.
  function vsContinueEntry() {
    const inProgress = VS_LESSON_ENTRIES.find(entry => {
      const done = learnedCount(entry.items);
      return done > 0 && done < entry.items.length;
    });
    if (inProgress) return inProgress;
    const notStarted = VS_LESSON_ENTRIES.find(entry => learnedCount(entry.items) === 0);
    return notStarted || VS_LESSON_ENTRIES[0];
  }

  function openLessonEntry(entry) {
    vsState.tierId = entry.tierId;
    vsState.lessonId = entry.lessonId;
    vsState.lessonTitle = entry.title;
    vsState.view = 'units';
    vsRenderLessons();
    window.scrollTo(0, 0);
  }

  function renderTierLevel() {
    levelBody.textContent = '';

    const current = vsContinueEntry();
    const done = learnedCount(current.items);
    const total = current.items.length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;

    const hero = el('div', 'vocab-hero');
    hero.appendChild(el('div', 'vocab-hero-title', current.title));
    hero.appendChild(el('div', 'vocab-hero-sub', 'Đã học ' + done + '/' + total + ' từ (' + pct + '%)'));
    const track = el('div', 'vocab-hero-track');
    const fill = el('div', 'vocab-hero-fill');
    fill.style.width = pct + '%';
    track.appendChild(fill);
    hero.appendChild(track);
    hero.appendChild(makeBtn('vocab-hero-btn', 'Tiếp tục ' + current.short + ' →', () => openLessonEntry(current)));
    levelBody.appendChild(hero);

    levelBody.appendChild(el('div', 'vocab-section-title', 'Chọn nội dung học'));

    const tiers = [
      { id: 'hiragana', name: 'Bảng chữ Hiragana', sub: 'あいうえお… · mỗi bài 5 ký tự' },
      { id: 'katakana', name: 'Bảng chữ Katakana', sub: 'アイウエオ… · mỗi bài 5 ký tự' },
      { id: 'minna', name: 'Từ vựng Minna no Nihongo', sub: '7 bài đầu · 4 nhóm mỗi bài' }
    ];
    tiers.forEach(tier => {
      const items = VS_LESSON_ENTRIES
        .filter(entry => entry.tierId === tier.id)
        .reduce((acc, entry) => acc.concat(entry.items), []);
      const tierDone = learnedCount(items);
      const card = makeBtn('vocab-lesson-card', null, () => {
        vsState.tierId = tier.id;
        vsState.view = 'lessons';
        vsRenderLessons();
        window.scrollTo(0, 0);
      });
      const top = el('div', 'vocab-lesson-top');
      top.appendChild(el('span', 'vocab-lesson-name', tier.name));
      top.appendChild(el('span', 'vocab-lesson-count', tierDone + '/' + items.length + ' từ'));
      card.appendChild(top);
      card.appendChild(el('div', 'vocab-lesson-desc', tier.sub));
      card.appendChild(progressRow(tierDone, items.length));
      levelBody.appendChild(card);
    });
  }

  function renderLessonCards() {
    levelBody.textContent = '';
    levelBody.appendChild(el('div', 'vocab-section-title', 'Danh sách bài học'));
    const current = vsContinueEntry();
    VS_LESSON_ENTRIES
      .filter(entry => entry.tierId === vsState.tierId)
      .forEach(entry => {
        const done = learnedCount(entry.items);
        const isCurrent = current.tierId === entry.tierId && current.lessonId === entry.lessonId;
        const card = makeBtn('vocab-lesson-card' + (isCurrent ? ' current' : ''),
          null, () => openLessonEntry(entry));
        const top = el('div', 'vocab-lesson-top');
        top.appendChild(el('span', 'vocab-lesson-name', entry.short));
        top.appendChild(el('span', 'vocab-lesson-count', done + '/' + entry.items.length + ' từ'));
        card.appendChild(top);
        card.appendChild(el('div', 'vocab-lesson-desc', entry.desc));
        card.appendChild(progressRow(done, entry.items.length));
        levelBody.appendChild(card);
      });
  }

  // Chip lọc trạng thái: ẩn chip số lượng 0, luôn có "Tất cả" + "Bỏ lọc ×" khi đang lọc.
  function buildFilterStrip(unit) {
    const items = unit.items;
    const counts = { all: items.length, unlearned: 0, learning: 0, mastered: 0 };
    items.forEach(it => {
      const status = vsProgressOf(it.id).status;
      if (counts[status] !== undefined) counts[status] += 1;
    });
    let filter = vsState.unitFilters[unit.id] || 'all';
    if (filter !== 'all' && counts[filter] === 0) {
      filter = 'all';
      vsState.unitFilters[unit.id] = 'all';
    }

    const strip = el('div', 'vocab-filter-strip');
    strip.setAttribute('role', 'group');
    strip.setAttribute('aria-label', 'Lọc theo trạng thái');
    strip.appendChild(makeBtn('vocab-filter-chip' + (filter === 'all' ? ' active' : ''),
      'Tất cả (' + counts.all + ')', () => {
        vsState.unitFilters[unit.id] = 'all';
        vsRenderLessons();
      }));
    ['unlearned', 'learning', 'mastered'].forEach(key => {
      if (counts[key] === 0) return;
      const chip = makeBtn('vocab-filter-chip' + (filter === key ? ' active' : ''), null, () => {
        vsState.unitFilters[unit.id] = key;
        vsRenderLessons();
      });
      chip.appendChild(statusIcon(key, false, true));
      chip.appendChild(el('span', null, VOCAB_STATUS_LABELS[key] + ' (' + counts[key] + ')'));
      strip.appendChild(chip);
    });
    if (filter !== 'all') {
      strip.appendChild(makeBtn('vocab-filter-clear', 'Bỏ lọc ×', () => {
        vsState.unitFilters[unit.id] = 'all';
        vsRenderLessons();
      }));
    }
    return { strip, filter };
  }

  // Một dòng từ: mặt chữ + kana + romaji + nghĩa (toggle) + biểu tượng & nhãn trạng thái.
  function buildWordRow(item) {
    const info = vsStatusInfo(item.id);
    const row = el('button', 'vocab-row');
    row.type = 'button';
    row.setAttribute('aria-label', item.jp + ' — ' + info.label);

    const main = el('span', 'vocab-row-main');
    const topLine = el('span', 'vocab-row-topline');
    topLine.appendChild(el('span', 'vocab-row-jp', item.jp));
    if (item.kana && item.kana !== item.jp) {
      topLine.appendChild(el('span', 'vocab-row-kana', item.kana));
    }
    if (item.romaji) topLine.appendChild(el('span', 'romaji-inline', item.romaji));
    main.appendChild(topLine);

    if (item.meaning) {
      main.appendChild(el('span',
        'vocab-row-meaning' + (vsState.showMeanings ? '' : ' masked'),
        vsState.showMeanings ? item.meaning : 'Chạm để xem nghĩa'));
    }
    row.appendChild(main);

    const statusWrap = el('span', 'vocab-row-status');
    const statusLine = el('span', 'vocab-status-line');
    statusLine.appendChild(statusIcon(info.progress.status, info.inQueue, false));
    statusLine.appendChild(statusChip(info));
    statusWrap.appendChild(statusLine);
    if (info.inQueue) statusWrap.appendChild(el('span', 'vocab-queue-tag', 'Ôn hôm nay'));
    row.appendChild(statusWrap);

    row.addEventListener('click', () => openSheet(item.id, row));
    return row;
  }

  // Chi tiết bài/nhóm: nút học tiếp tối đa 5 từ mới, ôn tập bài này, lọc, danh sách từ.
  function renderLessonDetail() {
    levelBody.textContent = '';
    let units = [];
    if (vsState.tierId === 'minna') {
      const lesson = VOCAB_MINNA_LESSONS.find(l => l.id === vsState.lessonId);
      if (lesson) units = lesson.units.map(u => vsGetUnitById(u.id));
    } else {
      const unit = vsGetUnitById(vsState.lessonId);
      if (unit) units = [unit];
    }

    const allItems = units.reduce((acc, unit) => acc.concat(unit.items), []);
    const totalLearned = learnedCount(allItems);
    levelSub.hidden = false;
    levelSub.textContent = totalLearned + '/' + allItems.length
      + ' từ đã học · Chạm vào từ để xem nhanh';

    units.forEach(unit => {
      const block = el('section', 'vocab-unit-block');
      const unitLearned = learnedCount(unit.items);

      if (units.length > 1) {
        const header = el('div', 'vocab-unit-header');
        const headTop = el('div');
        headTop.appendChild(el('span', 'vocab-unit-title', unit.title.split(' — ').pop()));
        headTop.appendChild(el('span', 'vocab-unit-meta', unitLearned + '/' + unit.items.length + ' từ đã học'));
        header.appendChild(headTop);
        block.appendChild(header);
      }

      // Hành động theo demo v4: "Học tiếp X từ mới" + "Ôn tập bài này".
      const unlearnedCount = unit.items.filter(it => vsProgressOf(it.id).status === 'unlearned').length;
      const dueCount = unit.items.filter(it => vsIsInTodayQueue(vsProgressOf(it.id))).length;
      const actions = el('div', 'vocab-action-col');
      const nextBatch = Math.min(5, unlearnedCount);
      if (nextBatch > 0) {
        actions.appendChild(makeBtn('btn-vocab btn-primary block',
          'Học tiếp ' + nextBatch + ' từ mới',
          () => vsStartLearnSession(unit.id)));
      } else {
        const disabled = makeBtn('btn-vocab btn-soft block', 'Đã học hết từ mới của bài');
        disabled.disabled = true;
        actions.appendChild(disabled);
      }
      if (unitLearned > 0) {
        const reviewBtn = makeBtn('btn-vocab btn-outline block', 'Ôn tập bài này',
          () => vsStartReviewSession(unit.id));
        reviewBtn.disabled = dueCount === 0;
        reviewBtn.title = dueCount === 0
          ? 'Không có từ đến hạn hôm nay trong bài này'
          : 'Ôn ' + Math.min(5, dueCount) + ' từ đến hạn hôm nay trong bài này';
        actions.appendChild(reviewBtn);
      }
      block.appendChild(actions);

      const filtered = buildFilterStrip(unit);
      block.appendChild(filtered.strip);

      const itemsWrap = el('div', 'vocab-unit-items');
      unit.items
        .filter(it => filtered.filter === 'all' || vsProgressOf(it.id).status === filtered.filter)
        .forEach(it => itemsWrap.appendChild(buildWordRow(it)));
      block.appendChild(itemsWrap);

      levelBody.appendChild(block);
    });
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
    // Ghi nhớ vị trí trước đó để quay lại đúng chỗ (demo v4).
    vsState.detailOrigin = {
      tab: vsState.tab,
      view: vsState.view,
      tierId: vsState.tierId,
      lessonId: vsState.lessonId,
      lessonTitle: vsState.lessonTitle,
      scrollY: window.scrollY || 0
    };
    closeSheet(false);
    vsState.detailItemId = itemId;
    renderDetail(itemId);
    lessonsPanel.hidden = true;
    reviewPanel.hidden = true;
    learnPanel.hidden = true;
    reviewSessionPanel.hidden = true;
    detailPanel.hidden = false;
    window.scrollTo(0, 0);
    detailBackBtn.focus();
  }

  function closeDetail() {
    const origin = vsState.detailOrigin || {};
    detailPanel.hidden = true;
    vsState.detailItemId = null;
    vsState.detailOrigin = null;
    if (origin.view) {
      vsState.view = origin.view;
      vsState.tierId = origin.tierId;
      vsState.lessonId = origin.lessonId;
      vsState.lessonTitle = origin.lessonTitle;
    }
    vsState.tab = origin.tab || 'lessons';
    vsSetTab(vsState.tab);
    const y = origin.scrollY || 0;
    requestAnimationFrame(() => window.scrollTo(0, y));
  }

  function renderDetail(itemId) {
    const rec = VOCAB_INDEX.get(itemId);
    if (!rec) return;
    const item = rec.item;
    const info = vsStatusInfo(itemId);

    statusPill.textContent = '';
    statusPill.appendChild(statusChip(info));
    if (info.inQueue) statusPill.appendChild(el('span', 'vocab-queue-tag', 'Ôn hôm nay'));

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

  // Khối Kanji: số nét, bộ thủ, nghĩa và từ ghép cùng Kanji từ dữ liệu thật; không bịa SVG.
  function renderKanjiBlock(item) {
    vdKanjiCards.textContent = '';
    const kanjiInfo = (window.HiragnaVocabData && window.HiragnaVocabData.VOCAB_KANJI_INFO) || {};
    const kanjiList = Array.isArray(item.kanji) ? item.kanji : [];
    let visible = 0;

    kanjiList.forEach(char => {
      const details = item.kanjiDetails ? item.kanjiDetails[char] : null;
      const info = kanjiInfo[char] || null;
      const hasDetails = (details && (details.strokes || details.radical)) || info;
      if (!hasDetails) return;
      visible += 1;

      const card = el('div', 'vocab-kanji-card');
      const top = el('div', 'vocab-kanji-top');
      const left = el('div', 'vocab-kanji-left');
      left.appendChild(el('div', 'vocab-kanji-glyph', char));
      const lines = el('div', 'vocab-kanji-lines');
      const strokes = details && details.strokes !== null && details.strokes !== undefined
        ? details.strokes : (info ? info.strokes : null);
      const radical = details && details.radical ? details.radical : (info ? info.radical : null);
      const meaning = info ? info.meaning : null;
      if (strokes !== null && strokes !== undefined) lines.appendChild(el('div', null, strokes + ' nét'));
      if (radical) lines.appendChild(el('div', null, 'Bộ thủ: ' + radical));
      if (meaning) lines.appendChild(el('div', null, 'Nghĩa: ' + meaning));
      left.appendChild(lines);
      top.appendChild(left);
      top.appendChild(makeBtn('vocab-stroke-trigger', 'Thông tin nét ▸',
        () => openKanjiInfoModal(char)));
      card.appendChild(top);

      const compounds = VOCAB_POOL.filter(other =>
        other.id !== item.id
        && Array.isArray(other.kanji)
        && other.kanji.indexOf(char) >= 0
        && other.meaning
      ).slice(0, 2);
      if (compounds.length > 0) {
        card.appendChild(el('div', 'vocab-kanji-compound-label', 'Từ ghép tiêu biểu:'));
        compounds.forEach(c => {
          const line = el('div', 'vocab-kanji-compound');
          line.appendChild(el('strong', 'jp', c.jp));
          if (c.romaji) line.appendChild(el('span', 'romaji-inline', c.romaji));
          line.appendChild(el('span', null, ': ' + c.meaning));
          card.appendChild(line);
        });
      }
      vdKanjiCards.appendChild(card);
    });

    vdKanji.hidden = visible === 0;
  }

  // Modal "Thông tin nét": số nét/bộ thủ/nghĩa thật + ghi rõ chưa có dữ liệu SVG nét vẽ.
  function openKanjiInfoModal(char) {
    const kanjiInfo = (window.HiragnaVocabData && window.HiragnaVocabData.VOCAB_KANJI_INFO) || {};
    const info = kanjiInfo[char] || null;
    openModal('Thông tin nét 「' + char + '」', panel => {
      const box = el('div', 'vocab-kanji-info-modal');
      box.appendChild(el('div', 'vocab-kanji-glyph big', char));
      const rows = el('div', 'vocab-kanji-info-rows');
      if (info && info.strokes !== null && info.strokes !== undefined) {
        rows.appendChild(el('div', null, 'Số nét: ' + info.strokes));
      }
      if (info && info.radical) rows.appendChild(el('div', null, 'Bộ thủ: ' + info.radical));
      if (info && info.meaning) rows.appendChild(el('div', null, 'Nghĩa: ' + info.meaning));
      box.appendChild(rows);
      box.appendChild(el('p', 'vocab-note',
        'Chưa có dữ liệu SVG nét vẽ cho chữ này nên chưa hiển thị video/animation thứ tự nét.'));
      panel.appendChild(box);
      panel.appendChild(makeBtn('btn-vocab btn-outline block', 'Đóng', closeModal));
    });
  }

  // Dựng thẻ flashcard 2 mặt (lật 3D bằng .is-flipped): mặt trước chỉ có
  // mặt chữ + Nghe (+ gợi ý), mặt sau có cách đọc, nghĩa, ví dụ + Nghe.
  function setFlipFaces(card, flipped) {
    card.classList.toggle('is-flipped', flipped);
    const front = card.querySelector('.vocab-fc-face.front');
    const back = card.querySelector('.vocab-fc-face.back');
    if (front) front.setAttribute('aria-hidden', flipped ? 'true' : 'false');
    if (back) back.setAttribute('aria-hidden', flipped ? 'false' : 'true');
  }

  function buildFlipCard(item, options) {
    const opts = options || {};
    const card = el('div', 'vocab-fc' + (opts.compact ? ' compact' : ''));
    const inner = el('div', 'vocab-fc-inner');

    const front = el('div', 'vocab-fc-face front');
    front.appendChild(el('div', 'vocab-fc-word', item.jp));
    front.appendChild(audioBtn(item.jp, opts.frontAudioLabel || 'Nghe từ'));
    if (opts.hint) front.appendChild(el('div', 'vocab-fc-hint', opts.hint));

    const back = el('div', 'vocab-fc-face back');
    const backBox = el('div', 'vocab-fc-back');
    const reading = el('div', 'vocab-fc-reading');
    if (item.kana && item.kana !== item.jp) reading.appendChild(el('span', 'jp', item.kana));
    if (item.romaji) reading.appendChild(el('span', null, item.romaji));
    backBox.appendChild(reading);
    backBox.appendChild(el('div', 'vocab-fc-meaning', item.meaning || '—'));
    if (item.example) {
      const ex = el('div', 'vocab-fc-ex');
      ex.appendChild(el('div', 'jp', item.example.jp));
      ex.appendChild(el('div', 'vocab-fc-ex-vi', item.example.vi));
      backBox.appendChild(ex);
    }
    back.appendChild(backBox);
    back.appendChild(audioBtn(item.jp, opts.backAudioLabel || 'Nghe từ'));
    if (opts.backHint) back.appendChild(el('div', 'vocab-fc-hint', opts.backHint));

    inner.appendChild(front);
    inner.appendChild(back);
    card.appendChild(inner);
    setFlipFaces(card, false);
    return card;
  }

  // Modal "Xem lại Flashcard": 1 thẻ lật 3D mặt trước/sau tại chỗ như demo v4.
  function openSingleCardModal(itemId) {
    const rec = VOCAB_INDEX.get(itemId);
    if (!rec) return;
    const item = rec.item;
    let flipped = false;

    openModal('Xem lại Flashcard', panel => {
      const card = buildFlipCard(item, {
        compact: true,
        hint: 'Chạm vào thẻ để lật mặt sau',
        backHint: 'Chạm để lật lại mặt trước',
        frontAudioLabel: 'Nghe từ',
        backAudioLabel: 'Nghe từ'
      });
      card.addEventListener('click', event => {
        if (event.target.closest('button')) return;
        flipped = !flipped;
        setFlipFaces(card, flipped);
      });
      panel.appendChild(card);
      panel.appendChild(makeBtn('btn-vocab btn-outline block', 'Đóng', closeModal));
    });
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
    if (progress.earlyReview) vsNotify('Đã bỏ khỏi hàng đợi Hôm nay.');
    else vsNotify('Đã đưa từ vào hàng đợi Hôm nay — giữ nguyên mốc ôn gốc.');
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

  // ===== Khung quiz dùng chung SCR-05 / SCR-06 (JL-QIZ-01) =====

  function vsTryBuildQuestion(item, type, avoidIndex) {
    const srs = vsSrs();
    const opts = { ttsAvailable: vsTtsAvailable(), type };
    let last = null;
    for (let i = 0; i < 6; i++) {
      const question = srs.buildQuestion(item, VOCAB_POOL, opts);
      if (!question) return last;
      last = question;
      if (avoidIndex === null || avoidIndex === undefined || question.answerIndex !== avoidIndex) {
        return question;
      }
    }
    return last;
  }

  // Dựng câu hỏi cho một dạng (mode) cụ thể; đổi dạng khi hỏi lại (câu sai cuối buổi)
  // và xáo lại để đổi vị trí đáp án khi có thể.
  function vsBuildQuestion(item, mode, previousType, avoidIndex) {
    const srs = vsSrs();
    const opts = { ttsAvailable: vsTtsAvailable() };
    const available = srs.questionTypesFor(item, opts);
    let types = (VS_MODE_TYPES[mode] || []).filter(t => available.indexOf(t) >= 0);
    if (previousType) {
      const withoutPrev = types.filter(t => t !== previousType);
      if (withoutPrev.length > 0) types = withoutPrev;
    }
    for (let i = 0; i < types.length; i++) {
      const question = vsTryBuildQuestion(item, types[i], avoidIndex);
      if (question) return question;
    }
    // Fallback: dạng khác hợp lệ của mục từ (vẫn loại previousType khi có thể).
    let fallback = srs.shuffle(available.filter(t => t !== previousType));
    if (fallback.length === 0) fallback = available.slice();
    for (let i = 0; i < fallback.length; i++) {
      const question = vsTryBuildQuestion(item, fallback[i], avoidIndex);
      if (question) return question;
    }
    return null;
  }

  // Đề bài theo loại câu hỏi thực tế (không lộ romaji ở đề — AC-08).
  function buildPromptArea(question, item) {
    const area = el('div', 'vocab-quiz-prompt');
    if (question.audioText) {
      area.appendChild(el('div', 'vocab-quiz-hint', 'Bấm nghe và chọn từ tương ứng:'));
      area.appendChild(audioBtn(question.audioText, 'Nghe âm thanh'));
      return area;
    }
    if (question.type === 'meaning_to_jp' || question.type === 'romaji_to_kana') {
      area.appendChild(el('div', 'vocab-quiz-hint', 'Chọn từ tiếng Nhật đúng:'));
      area.appendChild(el('div', 'vocab-quiz-prompt-text', question.prompt));
      return area;
    }
    if (question.type === 'fill_blank') {
      area.appendChild(el('div', 'vocab-quiz-hint', 'Điền từ còn thiếu vào câu:'));
      area.appendChild(el('div', 'vocab-quiz-prompt-text small', question.prompt));
      return area;
    }
    area.appendChild(el('div', 'vocab-quiz-hint', 'Chọn nghĩa tiếng Việt đúng:'));
    area.appendChild(el('div', 'vocab-quiz-prompt-text jp', item.jp));
    if (item.kana && item.kana !== item.jp) {
      area.appendChild(el('div', 'vocab-quiz-sub jp', item.kana));
    }
    return area;
  }

  function fullAnswerText(item) {
    const reading = (item.kana && item.kana !== item.jp)
      ? item.kana + ' / ' + item.romaji
      : item.romaji;
    return item.jp + '（' + (reading || '') + '）' + (item.meaning ? ' — ' + item.meaning : '');
  }

  // Lựa chọn 4 (hoặc ít hơn) đáp án, khóa sau khi trả lời, đánh dấu đúng/sai.
  function buildChoices(question, answered, chosenIdx, onPick) {
    const wrap = el('div', 'vocab-quiz-choices');
    question.choices.forEach((choice, index) => {
      const btn = el('button', 'vocab-choice-btn', choice);
      btn.type = 'button';
      if (answered) {
        btn.disabled = true;
        if (index === question.answerIndex) btn.classList.add('is-correct');
        else if (index === chosenIdx) btn.classList.add('is-wrong');
      } else {
        btn.addEventListener('click', () => onPick(index));
      }
      wrap.appendChild(btn);
    });
    return wrap;
  }

  // Phản hồi sau chọn: Đúng/Sai + đáp án đầy đủ + romaji cỡ nhỏ/nhạt (AC-08).
  function fillFeedback(container, question, correct, item, opts) {
    const options = opts || {};
    container.textContent = '';
    container.hidden = false;
    container.appendChild(el('div',
      'vocab-feedback-verdict ' + (correct ? 'is-correct' : 'is-wrong'),
      correct ? 'Đúng ✓' : 'Sai — đáp án đúng: ' + question.answer));
    container.appendChild(el('div', 'vocab-feedback-answer', fullAnswerText(item)));
    if (item.romaji) container.appendChild(el('div', 'vocab-feedback-romaji', item.romaji));
    if (options.transition) {
      container.appendChild(el('div', 'vocab-feedback-srs', options.transition));
    }
    if (!correct && options.speakAgain) {
      const speakAgain = makeBtn('vocab-feedback-speak', '🔊 Nghe lại', () => speakJapanese(item.jp));
      container.appendChild(speakAgain);
    }
  }

  // ===== SCR-05 — Buổi học 5 từ (FLOW-03) =====

  function vsShowSessionPanel(panel) {
    lessonsPanel.hidden = true;
    reviewPanel.hidden = true;
    detailPanel.hidden = true;
    panel.hidden = false;
    shell.classList.add('focus-mode'); // Focus Mode: ẩn Segmented Control (AC-09)
    learnExitBtn.hidden = false;
    reviewExitBtn.hidden = false;
    window.scrollTo(0, 0);
  }

  function vsCloseSessionPanels() {
    learnPanel.hidden = true;
    reviewSessionPanel.hidden = true;
    shell.classList.remove('focus-mode');
    learnBody.textContent = '';
    reviewBody.textContent = '';
    learnProgress.textContent = '';
    reviewSessionProgress.textContent = '';
    learnProgressFill.style.width = '0%';
    reviewSessionProgressFill.style.width = '0%';
    learnExitBtn.hidden = false;
    reviewExitBtn.hidden = false;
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
      unitId: unitId,
      unitTitle: unit.title,
      phase: 'flashcard',   // 'flashcard' | 'quiz' | 'summary'
      wordIds: unlearnedIds.slice(0, total), // tối đa 5 từ Chưa học
      fcIndex: 0,
      flipped: false,
      history: [],
      draftRatings: {},     // wordId -> 'remembered' | 'unremembered'
      quizQueue: [],
      quizIndex: 0,
      answered: false,
      chosenIdx: null,
      retriedIds: {},       // wordId -> true (mỗi từ chỉ lặp lại 1 lần cuối buổi)
      quizOutcomes: {},     // wordId -> 'remembered' | 'learning'
      lastTypes: {},
      committed: false
    };
    vsShowSessionPanel(learnPanel);
    vsRenderLearnStep();
  }

  function vsRenderLearnStep() {
    const session = vsState.learnSession;
    if (!session) return;
    if (session.phase === 'flashcard') vsRenderLearnFlashcard();
    else if (session.phase === 'quiz') vsRenderLearnQuiz();
    else vsRenderLearnSummary();
  }

  // Pha 1 — Flashcard lật 3D: mặt trước chỉ mặt chữ + Nghe (không lộ nghĩa/romaji);
  // chạm mặt trước lật sang mặt sau tại chỗ, lật xong mới hiện nút Chưa nhớ/Đã nhớ.
  function vsRenderLearnFlashcard() {
    const session = vsState.learnSession;
    const rec = VOCAB_INDEX.get(session.wordIds[session.fcIndex]);
    if (!rec) {
      session.wordIds.splice(session.fcIndex, 1);
      if (session.wordIds.length === 0) {
        vsFinishLearnSession();
        return;
      }
      if (session.fcIndex >= session.wordIds.length) session.fcIndex = session.wordIds.length - 1;
      vsRenderLearnFlashcard();
      return;
    }
    const item = rec.item;

    learnBody.textContent = '';
    learnExitBtn.hidden = false;
    learnProgress.textContent = 'Thẻ ' + (session.fcIndex + 1) + '/' + session.wordIds.length;
    learnProgressFill.style.width =
      Math.round((session.fcIndex / session.wordIds.length) * 100) + '%';

    const alreadyFlipped = !!session.flipped;
    const card = buildFlipCard(item, {
      hint: 'Chạm vào thẻ để xem nghĩa và cách đọc',
      frontAudioLabel: 'Nghe phát âm',
      backAudioLabel: 'Nghe từ'
    });
    if (alreadyFlipped) setFlipFaces(card, true);

    const grid = el('div', 'vocab-fc-grid');
    grid.hidden = !alreadyFlipped;
    grid.appendChild(makeBtn('btn-vocab btn-danger-soft', 'Chưa nhớ', () => vsRateStudyCard(false)));
    grid.appendChild(makeBtn('btn-vocab btn-success-soft', 'Đã nhớ', () => vsRateStudyCard(true)));

    if (!alreadyFlipped) {
      card.addEventListener('click', event => {
        if (event.target.closest('button')) return;
        if (!vsFlipStudyCard()) return;
        setFlipFaces(card, true);
        if (grid.hidden) {
          let revealed = false;
          const reveal = () => {
            if (revealed) return;
            revealed = true;
            if (!learnBody.contains(card) || !learnBody.contains(grid)) return;
            if (vsState.learnSession !== session || session.phase !== 'flashcard' || !session.flipped) return;
            grid.hidden = false;
          };
          const inner = card.querySelector('.vocab-fc-inner');
          if (inner) inner.addEventListener('transitionend', reveal, { once: true });
          setTimeout(reveal, 520);
        }
      });
    }
    learnBody.appendChild(card);
    learnBody.appendChild(grid);

    if (session.history.length > 0) {
      learnBody.appendChild(makeBtn('btn-vocab btn-outline block small',
        '↩ Hoàn tác thẻ trước', vsUndoStudyFlashcard));
    }
  }

  function vsFlipStudyCard() {
    const session = vsState.learnSession;
    if (!session || session.phase !== 'flashcard' || session.flipped) return false;
    session.flipped = true;
    return true;
  }

  function vsRateStudyCard(isRemembered) {
    const session = vsState.learnSession;
    if (!session || session.phase !== 'flashcard' || !session.flipped) return;
    const wid = session.wordIds[session.fcIndex];
    const prevRating = session.draftRatings[wid] || null;

    session.history.push({ index: session.fcIndex, wordId: wid, prevRating });
    session.draftRatings[wid] = isRemembered ? 'remembered' : 'unremembered';

    if (session.fcIndex + 1 < session.wordIds.length) {
      session.fcIndex++;
      session.flipped = false;
    } else {
      vsBuildLearnQuiz();
      return;
    }
    vsRenderLearnStep();
  }

  function vsUndoStudyFlashcard() {
    const session = vsState.learnSession;
    if (!session || session.phase !== 'flashcard' || session.history.length === 0) return;
    const last = session.history.pop();
    if (last.prevRating) session.draftRatings[last.wordId] = last.prevRating;
    else delete session.draftRatings[last.wordId];
    session.fcIndex = last.index;
    session.flipped = true;
    vsNotify('Đã hoàn tác thẻ trước');
    vsRenderLearnFlashcard();
  }

  // Pha 2 — Dựng 2 vòng kiểm tra: Vòng 1 (jp2vi / listen2jp, từ chưa nhớ hỏi trước),
  // Vòng 2 (vi2jp) — câu sai đưa về cuối hàng đợi với dạng khác.
  function vsBuildLearnQuiz() {
    const session = vsState.learnSession;
    const ordered = session.wordIds
      .filter(id => session.draftRatings[id] === 'unremembered')
      .concat(session.wordIds.filter(id => session.draftRatings[id] !== 'unremembered'));

    const round1 = [];
    ordered.forEach((id, idx) => {
      const rec = VOCAB_INDEX.get(id);
      if (!rec) return;
      const mode = idx % 2 === 0 ? 'jp2vi' : 'listen2jp';
      const question = vsBuildQuestion(rec.item, mode, session.lastTypes[id] || null, null);
      if (question) {
        round1.push({ itemId: id, mode, question, isRetry: false });
        session.lastTypes[id] = question.type;
      }
    });

    const shuffled = vsSrs().shuffle(ordered);
    const round2 = [];
    shuffled.forEach(id => {
      const rec = VOCAB_INDEX.get(id);
      if (!rec) return;
      const question = vsBuildQuestion(rec.item, 'vi2jp', session.lastTypes[id] || null, null);
      if (question) {
        round2.push({ itemId: id, mode: 'vi2jp', question, isRetry: false });
        session.lastTypes[id] = question.type;
      }
    });

    session.quizQueue = round1.concat(round2);
    session.quizIndex = 0;
    session.answered = false;
    session.chosenIdx = null;
    session.phase = 'quiz';

    if (session.quizQueue.length === 0) {
      // Không dựng được câu hỏi nào → không kiểm tra, không ghi đạt.
      vsFinishLearnSession();
      return;
    }
    vsRenderLearnStep();
  }

  function vsRenderLearnQuiz() {
    const session = vsState.learnSession;
    const entry = session.quizQueue[session.quizIndex];
    if (!entry) {
      vsFinishLearnSession();
      return;
    }
    const rec = VOCAB_INDEX.get(entry.itemId);
    if (!rec) {
      session.quizIndex++;
      vsRenderLearnQuiz();
      return;
    }
    const item = rec.item;
    const question = entry.question;

    learnBody.textContent = '';
    learnExitBtn.hidden = false;
    learnProgress.textContent = 'Kiểm tra ' + (session.quizIndex + 1) + '/' + session.quizQueue.length;
    learnProgressFill.style.width =
      Math.round((session.quizIndex / session.quizQueue.length) * 100) + '%';

    const card = el('div', 'vocab-quiz-card');
    const pill = el('span', 'vocab-quiz-pill',
      (VS_TYPE_LABELS[question.type] || 'Kiểm tra') + (entry.isRetry ? ' • Lặp cuối buổi' : ''));
    card.appendChild(pill);
    card.appendChild(buildPromptArea(question, item));
    learnBody.appendChild(card);

    learnBody.appendChild(buildChoices(question, session.answered, session.chosenIdx, index => {
      vsSubmitLearnAnswer(index);
    }));

    if (session.answered) {
      const correct = session.chosenIdx === question.answerIndex;
      const feedback = el('div', 'vocab-session-feedback');
      fillFeedback(feedback, question, correct, item, { speakAgain: true });
      learnBody.appendChild(feedback);
      learnBody.appendChild(makeBtn('btn-vocab btn-primary block', 'Tiếp tục →', vsNextLearnQuestion));
    }
  }

  function vsSubmitLearnAnswer(optIdx) {
    const session = vsState.learnSession;
    if (!session || session.phase !== 'quiz' || session.answered) return;
    const entry = session.quizQueue[session.quizIndex];
    const rec = VOCAB_INDEX.get(entry.itemId);
    if (!rec) return;
    const item = rec.item;

    session.answered = true;
    session.chosenIdx = optIdx;

    if (optIdx === entry.question.answerIndex) {
      if (!session.quizOutcomes[entry.itemId]) {
        session.quizOutcomes[entry.itemId] = 'remembered';
      }
    } else if (session.retriedIds[entry.itemId]) {
      session.quizOutcomes[entry.itemId] = 'learning';
    } else {
      // Câu sai lặp lại ở cuối buổi, đổi dạng câu hỏi và vị trí đáp án khi có thể.
      session.retriedIds[entry.itemId] = true;
      const altModes = VS_MODES.filter(m => m !== entry.mode);
      const nextMode = altModes[Math.floor(Math.random() * altModes.length)];
      const retry = vsBuildQuestion(item, nextMode, entry.question.type, entry.question.answerIndex);
      if (retry) {
        session.quizQueue.push({
          itemId: entry.itemId,
          mode: nextMode,
          question: retry,
          isRetry: true
        });
        session.lastTypes[entry.itemId] = retry.type;
      } else {
        session.quizOutcomes[entry.itemId] = 'learning';
      }
    }
    vsRenderLearnStep();
  }

  function vsNextLearnQuestion() {
    const session = vsState.learnSession;
    if (!session || session.phase !== 'quiz') return;
    if (session.quizIndex + 1 < session.quizQueue.length) {
      session.quizIndex++;
      session.answered = false;
      session.chosenIdx = null;
      vsRenderLearnStep();
    } else {
      vsFinishLearnSession();
    }
  }

  // Pha 3 — Tổng kết & Lưu: commitLearnSession MỘT lần khi hoàn thành hết buổi.
  function vsFinishLearnSession() {
    const session = vsState.learnSession;
    if (!session || session.committed) return;
    const passed = session.wordIds.filter(id => session.quizOutcomes[id] === 'remembered');
    vsStorage().commitLearnSession({
      sessionId: session.sessionId,
      passedItemIds: passed,
      todayDateKey: vsToday()
    });
    session.committed = true;
    session.phase = 'summary';
    vsUpdateBadge();
    vsRenderLearnSummary();
  }

  function vsRenderLearnSummary() {
    const session = vsState.learnSession;
    if (!session) return;
    const passed = session.wordIds.filter(id => session.quizOutcomes[id] === 'remembered');
    const failed = session.wordIds.length - passed.length;

    learnBody.textContent = '';
    learnExitBtn.hidden = true; // phiên đã commit — không còn "thoát giữa chừng"
    learnProgress.textContent = 'Buổi học hoàn tất';
    learnProgressFill.style.width = '100%';

    const head = el('div', 'vocab-summary-head', 'Hoàn thành buổi học');
    learnBody.appendChild(head);

    const hero = el('div', 'vocab-summary-card');
    hero.appendChild(el('div', 'vocab-summary-emoji', '🎉'));
    hero.appendChild(el('div', 'vocab-summary-title',
      'Đã hoàn thành ' + session.wordIds.length + ' từ mới!'));
    const sub = el('div', 'vocab-summary-sub');
    sub.appendChild(el('div', null,
      passed.length + ' từ vượt qua kiểm tra → Đang học, hẹn ôn lại Ngày mai (mốc khởi đầu 1 ngày).'));
    if (failed > 0) {
      sub.appendChild(el('div', null,
        failed + ' từ chưa vượt qua — giữ nguyên Chưa học, học lại ở buổi sau.'));
    }
    hero.appendChild(sub);
    learnBody.appendChild(hero);

    learnBody.appendChild(el('div', 'vocab-section-title', 'Kết quả từng từ'));
    session.wordIds.forEach(id => {
      const rec = VOCAB_INDEX.get(id);
      if (!rec) return;
      const isPassed = session.quizOutcomes[id] === 'remembered';
      const info = vsStatusInfo(id);
      const row = el('div', 'vocab-row static');
      const main = el('span', 'vocab-row-main');
      const topLine = el('span', 'vocab-row-topline');
      topLine.appendChild(el('span', 'vocab-row-jp', rec.item.jp));
      if (rec.item.kana && rec.item.kana !== rec.item.jp) {
        topLine.appendChild(el('span', 'vocab-row-kana', rec.item.kana));
      }
      if (rec.item.romaji) topLine.appendChild(el('span', 'romaji-inline', rec.item.romaji));
      main.appendChild(topLine);
      main.appendChild(el('span', 'vocab-row-meaning', rec.item.meaning || '—'));
      row.appendChild(main);
      const right = el('span', 'vocab-row-status');
      right.appendChild(el('span',
        isPassed ? 'vocab-summary-due' : 'vocab-summary-none',
        isPassed ? 'Ngày mai' : 'Giữ nguyên Chưa học'));
      right.appendChild(statusIcon(info.progress.status, info.inQueue, false));
      row.appendChild(right);
      learnBody.appendChild(row);
    });

    const shortLabel = (session.unitTitle || 'bài học').split(':')[0];
    learnBody.appendChild(makeBtn('btn-vocab btn-primary block',
      'Quay về ' + shortLabel, () => vsCloseLearnSummary()));
  }

  function vsCloseLearnSummary() {
    vsState.learnSession = null;
    vsCloseSessionPanels();
    vsSetTab('lessons');
  }

  function vsExitLearnSession() {
    const session = vsState.learnSession;
    if (!session) return;
    if (session.committed) {
      vsCloseLearnSummary();
      return;
    }
    // Thoát giữa buổi: hủy draft, không ghi tiến độ/SRS.
    vsAbortSessions();
    vsNotify('Đã thoát buổi học — tiến độ buổi này chưa được ghi.');
    vsSetTab('lessons');
  }

  // ===== SCR-06 — Tab Ôn tập & Phiên ôn tối đa 5 câu (FLOW-04) =====

  // Các id trong hàng đợi Hôm nay, giới hạn theo phạm vi (tối đa 5 — STATE-01.5, không bù).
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

  // Nhóm từ đến hạn theo unit để chọn "Ôn theo bài".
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
    const earlyCount = ids.filter(id => vsProgressOf(id).earlyReview).length;

    // Banner đến hạn (phong cách demo v4) — luôn trung thực với số thật.
    if (ids.length > 0) {
      reviewBanner.hidden = false;
      reviewBanner.textContent = '';
      reviewBanner.appendChild(el('div', 'vocab-banner-title',
        'Có ' + ids.length + ' từ đến hạn ôn tập hôm nay'));
      reviewBanner.appendChild(el('div', 'vocab-banner-sub',
        earlyCount > 0
          ? 'Gồm ' + earlyCount + ' từ Cần ôn sớm. Nên làm một lượt ôn tập để giữ trí nhớ.'
          : 'Nên làm một lượt ôn tập để giữ trí nhớ (các bài học mới vẫn mở bình thường).'));
    } else {
      reviewBanner.hidden = true;
      reviewBanner.textContent = '';
    }

    reviewCount.hidden = false;
    reviewCount.textContent = ids.length > 0
      ? 'Hôm nay có ' + ids.length + ' từ đến hạn ôn'
        + (earlyCount > 0 ? ' (gồm ' + earlyCount + ' từ Cần ôn sớm)' : '')
      : 'Hôm nay không có từ đến hạn';
    reviewCount.classList.toggle('is-empty', ids.length === 0);

    // Chọn phạm vi: Ôn trộn (mặc định) / Ôn theo bài.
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

    // Số từ đến hạn trong phạm vi + nút bắt đầu (tối đa 5, không bù từ chưa đến hạn).
    const scopeIds = lessonMode
      ? (vsState.reviewScopeUnitId ? vsScopeDueIds(vsState.reviewScopeUnitId) : [])
      : vsScopeDueIds(null);
    const cap = scopeIds.length;
    reviewDueCount.textContent = cap + ' từ';
    reviewStartBtn.disabled = cap === 0;
    reviewStartBtn.textContent = cap > 0
      ? 'Bắt đầu làm bài tập (' + cap + ' câu)'
      : 'Bắt đầu làm bài tập';

    // Danh sách từ đến hạn trong phạm vi đang chọn.
    reviewList.textContent = '';
    scopeIds.forEach(id => {
      const rec = VOCAB_INDEX.get(id);
      if (rec) reviewList.appendChild(buildWordRow(rec.item));
    });

    let note = '';
    if (ids.length === 0) {
      note = 'Hôm nay không có từ đến hạn — quay lại tab Bài học để học từ mới.';
    } else if (lessonMode && !vsState.reviewScopeUnitId) {
      note = 'Chọn một bài có từ đến hạn để bắt đầu ôn.';
    }
    reviewNote.hidden = note === '';
    reviewNote.textContent = note;
  }

  function vsStartReviewSession(unitId) {
    if (vsState.learnSession) return;
    const scopeUnitId = unitId || (vsState.reviewScope === 'lesson'
      ? vsState.reviewScopeUnitId : null);
    if (unitId) {
      // "Ôn tập bài này" đi thẳng vào phiên phạm vi bài/unit đó.
      vsState.reviewScope = 'lesson';
      vsState.reviewScopeUnitId = unitId;
    }
    const queue = vsScopeDueIds(scopeUnitId); // tối đa 5 từ đến hạn, KHÔNG bù (STATE-01.5)
    if (queue.length === 0) {
      vsNotify('Hôm nay không có từ đến hạn trong phạm vi này.');
      renderReviewTab();
      return;
    }
    const scopeLabel = scopeUnitId
      ? (vsGetUnitById(scopeUnitId) || {}).title || 'Ôn theo bài'
      : 'Ôn trộn các bài đã học';
    vsState.reviewSession = {
      sessionId: vsSrs().createSessionId(),
      scopeUnitId: scopeUnitId || null,
      scopeLabel,
      queue,
      total: queue.length,
      index: 0,
      outcomes: [],   // { itemId, correct, oldDays, newDays, newStatus, transition }
      answered: false,
      chosenIdx: null,
      currentQuestion: null, // câu hỏi của câu hiện tại — không dựng lại khi re-render
      lastTypes: {},
      committed: false,
      originTab: vsState.tab
    };
    vsShowSessionPanel(reviewSessionPanel);
    vsRenderReviewStep();
  }

  function vsRenderReviewStep() {
    const session = vsState.reviewSession;
    if (!session) return;
    if (session.index >= session.total) {
      vsFinishReviewSession();
      return;
    }
    const itemId = session.queue[session.index];
    const rec = VOCAB_INDEX.get(itemId);
    if (!rec) {
      // Bỏ từ không còn trong dữ liệu — không tính câu, không ghi gì.
      session.queue.splice(session.index, 1);
      session.total = session.queue.length;
      vsRenderReviewStep();
      return;
    }
    const item = rec.item;

    reviewBody.textContent = '';
    reviewExitBtn.hidden = false;
    reviewSessionProgress.textContent = 'Câu ' + (session.index + 1) + '/' + session.total;
    reviewSessionProgressFill.style.width =
      Math.round((session.index / session.total) * 100) + '%';

    if (!session.currentQuestion) {
      // 3 dạng luân phiên như demo: jp2vi → listen2jp → vi2jp (JL-QIZ-01).
      const mode = VS_MODES[session.index % VS_MODES.length];
      const question = vsBuildQuestion(item, mode, session.lastTypes[itemId] || null, null);
      if (!question) {
        reviewBody.appendChild(el('p', 'vocab-note',
          'Không đủ dữ liệu câu hỏi cho từ này — bỏ qua, không ghi gì.'));
        reviewBody.appendChild(makeBtn('btn-vocab btn-primary block', 'Tiếp →', () => {
          session.outcomes.push({ itemId, correct: false, skipped: true });
          session.index += 1;
          session.currentQuestion = null;
          vsRenderReviewStep();
        }));
        return;
      }
      session.lastTypes[itemId] = question.type;
      session.currentQuestion = question;
    }
    const question = session.currentQuestion;

    const card = el('div', 'vocab-quiz-card');
    card.appendChild(el('span', 'vocab-quiz-pill',
      (VS_TYPE_LABELS[question.type] || 'Ôn tập') + ' · ' + session.scopeLabel));
    card.appendChild(buildPromptArea(question, item));
    reviewBody.appendChild(card);

    reviewBody.appendChild(buildChoices(question, session.answered, session.chosenIdx, index => {
      vsSubmitReviewAnswer(index, question, item, itemId);
    }));

    if (session.answered) {
      const outcome = session.outcomes[session.outcomes.length - 1];
      const feedback = el('div', 'vocab-session-feedback');
      fillFeedback(feedback, question, outcome.correct, item, {
        transition: outcome.skipped ? null : outcome.transition
      });
      reviewBody.appendChild(feedback);
      reviewBody.appendChild(makeBtn('btn-vocab btn-primary block', 'Tiếp theo →', vsNextReviewQuestion));
    }
  }

  // Chọn đáp án: feedback đúng/sai + preview mốc SRS (chỉ commit ở câu cuối).
  function vsSubmitReviewAnswer(optIdx, question, item, itemId) {
    const session = vsState.reviewSession;
    if (!session || session.answered) return;
    const correct = optIdx === question.answerIndex;
    const progress = vsProgressOf(itemId);
    const srs = vsSrs();
    const oldDays = progress.intervalDays;
    const preview = srs.applyReviewResult(progress, correct, vsToday());

    let transition;
    if (correct) {
      transition = preview.intervalDays !== oldDays
        ? 'Mốc ôn: ' + oldDays + ' ngày → ' + preview.intervalDays + ' ngày'
        : 'Giữ nguyên mốc ' + oldDays + ' ngày (ôn sớm đúng — không đổi lịch).';
    } else {
      transition = preview.intervalDays !== oldDays
        ? 'Hạ bậc có kiểm soát: ' + oldDays + ' ngày → ' + preview.intervalDays + ' ngày'
        : 'Hạ bậc: giữ mốc ' + preview.intervalDays + ' ngày, đưa về Hôm nay.';
    }

    session.answered = true;
    session.chosenIdx = optIdx;
    session.outcomes.push({
      itemId,
      correct,
      oldDays,
      newDays: preview.intervalDays,
      newStatus: preview.status,
      transition
    });
    vsRenderReviewStep();
  }

  function vsNextReviewQuestion() {
    const session = vsState.reviewSession;
    if (!session) return;
    session.index += 1;
    session.answered = false;
    session.chosenIdx = null;
    session.currentQuestion = null;
    vsRenderReviewStep();
  }

  // Câu cuối: commitReviewSession MỘT lần, idempotent theo sessionId (FLOW-04).
  function vsFinishReviewSession() {
    const session = vsState.reviewSession;
    if (!session || session.committed) return;
    vsStorage().commitReviewSession({
      sessionId: session.sessionId,
      outcomes: session.outcomes
        .filter(o => !o.skipped)
        .map(o => ({ itemId: o.itemId, correct: o.correct })),
      todayDateKey: vsToday()
    });
    session.committed = true;
    vsUpdateBadge();
    vsRenderReviewSummary();
  }

  function vsRenderReviewSummary() {
    const session = vsState.reviewSession;
    if (!session) return;
    const scored = session.outcomes.filter(o => !o.skipped);
    const correctCount = scored.filter(o => o.correct).length;

    reviewBody.textContent = '';
    reviewExitBtn.hidden = true; // phiên đã commit — không còn "thoát giữa chừng"
    reviewSessionProgress.textContent = 'Phiên ôn hoàn tất';
    reviewSessionProgressFill.style.width = '100%';

    reviewBody.appendChild(el('div', 'vocab-summary-head', 'Kết quả ôn tập'));

    const hero = el('div', 'vocab-summary-card');
    hero.appendChild(el('div', 'vocab-summary-emoji', '🎯'));
    hero.appendChild(el('div', 'vocab-summary-title',
      'Đúng ' + correctCount + '/' + scored.length + ' câu'));
    hero.appendChild(el('div', 'vocab-summary-sub',
      'SRS đã cập nhật một lần ở câu cuối của phiên.'));
    reviewBody.appendChild(hero);

    reviewBody.appendChild(el('div', 'vocab-section-title', 'Chi tiết từng từ'));
    session.outcomes.forEach(outcome => {
      const rec = VOCAB_INDEX.get(outcome.itemId);
      if (!rec) return;
      const row = el('div', 'vocab-row static');
      const main = el('span', 'vocab-row-main');
      const topLine = el('span', 'vocab-row-topline');
      topLine.appendChild(el('span', 'vocab-row-jp', rec.item.jp));
      if (rec.item.kana && rec.item.kana !== rec.item.jp) {
        topLine.appendChild(el('span', 'vocab-row-kana', rec.item.kana));
      }
      if (rec.item.romaji) topLine.appendChild(el('span', 'romaji-inline', rec.item.romaji));
      main.appendChild(topLine);
      main.appendChild(el('span', 'vocab-row-meaning', rec.item.meaning || '—'));
      row.appendChild(main);

      const right = el('span', 'vocab-row-status');
      if (outcome.skipped) {
        right.appendChild(el('span', 'vocab-summary-none', 'Bỏ qua'));
      } else {
        right.appendChild(el('span',
          outcome.correct ? 'vocab-summary-correct' : 'vocab-summary-wrong',
          outcome.correct ? 'Đúng ✓' : 'Sai ✗'));
        right.appendChild(el('span', 'vocab-summary-srs',
          outcome.oldDays + 'd → ' + outcome.newDays + 'd'));
      }
      const info = vsStatusInfo(outcome.itemId);
      right.appendChild(statusIcon(info.progress.status, info.inQueue, false));
      row.appendChild(right);
      reviewBody.appendChild(row);
    });

    reviewBody.appendChild(makeBtn('btn-vocab btn-primary block', 'Hoàn tất',
      () => vsCloseReviewSummary()));
  }

  function vsCloseReviewSummary() {
    const originTab = (vsState.reviewSession && vsState.reviewSession.originTab) || 'review';
    vsState.reviewSession = null;
    vsCloseSessionPanels();
    vsSetTab(originTab);
  }

  function vsExitReviewSession() {
    const session = vsState.reviewSession;
    if (!session) return;
    if (session.committed) {
      vsCloseReviewSummary();
      return;
    }
    // Thoát giữa phiên: không commit, không ghi trùng/hỏng tiến độ.
    const originTab = session.originTab || 'review';
    vsAbortSessions();
    vsNotify('Đã thoát phiên ôn — chưa ghi kết quả.');
    vsSetTab(originTab);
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

  // SCR-05/SCR-06 — nút điều khiển phiên (thoát = không commit).
  learnExitBtn.addEventListener('click', vsExitLearnSession);
  reviewExitBtn.addEventListener('click', vsExitReviewSession);

  // SCR-04 — footer: Xem lại Flashcard (modal) + Cần ôn sớm (FLOW-02).
  vdFlashcardBtn.addEventListener('click', () => {
    if (vsState.detailItemId) openSingleCardModal(vsState.detailItemId);
  });
  vdEarlyBtn.addEventListener('click', toggleEarlyReview);
  detailBackBtn.addEventListener('click', closeDetail);

  vdSpeakBtn.addEventListener('click', () => {
    const rec = VOCAB_INDEX.get(vsState.detailItemId);
    if (rec) speakJapanese(rec.item.jp);
  });
  vdSpeakSlowBtn.addEventListener('click', () => {
    const rec = VOCAB_INDEX.get(vsState.detailItemId);
    if (rec) speakJapaneseSlow(rec.item.jp);
  });
  vdExampleSpeakBtn.addEventListener('click', () => {
    const rec = VOCAB_INDEX.get(vsState.detailItemId);
    if (rec && rec.item.example) speakJapanese(rec.item.example.jp);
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
    if (event.key !== 'Escape') return;
    if (!modalBackdrop.hidden) {
      event.preventDefault();
      closeModal();
      return;
    }
    if (!sheet.hidden) {
      event.preventDefault();
      closeSheet(true);
    }
  });

  // ===== Khởi tạo =====
  shell.style.display = 'none';
  vsUpdateBadge();
});
