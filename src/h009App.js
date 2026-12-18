// src/h009App.js
// H009 — Điều hướng Trang chủ (GĐ2) + 3 luồng mới (GĐ3: Kana, Luyện tập, Tiến độ).
// - Trang chủ: cập nhật số liệu động từ HiragnaProgressStore.getComputedMetrics()
//   (chỉ sửa textContent của các node sẵn có, KHÔNG innerHTML thay nút .main-menu-btn
//   vì vocabStudy.js/grammarStudy.js đã gắn handler lên chúng lúc nạp script);
//   MutationObserver trên #mode-selection-screen (thuộc tính style) để refresh sau
//   khi quay lại bằng ← Menu; nút cấp độ mở Bottom Sheet chọn cấp độ; nút Mở ›
//   kích hoạt nút data-menu="vocab".
// - Ba mục kana/practice/progress được chặn ở capture trên #mode-selection-screen
//   (chạy trước handler placeholder của vocabStudy.js ở tầng nút) để mở 3 shell mới;
//   nút vocab/grammar không bị chặn — giữ nguyên hành vi module cũ.
// - Mọi ghi nhận học tập đi qua progressStore (recordKanaAttempt /
//   recordPracticeAttempt / toggleKanaLearned), KHÔNG ghi SRS Vocab/Grammar.

(function () {
  'use strict';

  const RING_RADIUS = 52;
  const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
  const LEVEL_ORDER = ['N5', 'N4', 'N3'];
  const SHELL_IDS = ['kana-shell', 'practice-shell', 'progress-shell'];
  const WEAK_THRESHOLD_PERCENT = 65;

  let toastTimer = null;
  let lastMetrics = null;

  const kanaState = {
    tab: 'hiragana',
    scriptMode: 'kana',
    rows: [],
    flat: [],
    loadedTab: null,
    sheetItem: null,
    quiz: null
  };

  const practiceState = {
    view: 'select',
    selected: new Set(['lesson_26']),
    config: { count: 5, feedback: 'instant', timed: false, scriptMode: 'kana' },
    questions: [],
    index: 0,
    startedAt: 0,
    timerId: null
  };

  const progressState = { filter: 'all' };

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

  function shuffleArr(list) {
    const out = (Array.isArray(list) ? list : []).slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function contentApi() {
    return window.HiragnaContentStore || null;
  }

  function progressApi() {
    return window.HiragnaProgressStore || null;
  }

  function readMetrics() {
    const store = progressApi();
    if (!store || typeof store.getComputedMetrics !== 'function') return lastMetrics;
    try {
      const metrics = store.getComputedMetrics();
      if (metrics && typeof metrics === 'object') lastMetrics = metrics;
    } catch (error) {
      // Giữ metrics cũ (nếu có) — Trang chủ/shell không vỡ vì lỗi đọc số liệu.
    }
    return lastMetrics;
  }

  function percentOf(correct, attempts) {
    if (!attempts || attempts <= 0) return 0;
    return Math.round((correct / attempts) * 100);
  }

  // ===== Số liệu Trang chủ =====

  function refreshHome() {
    const metrics = readMetrics();
    if (!metrics) return; // Metrics lỗi → giữ nguyên chữ tĩnh trong HTML.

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

  // ===== Bottom Sheet dùng chung (slot nằm ở body nên mở được ở mọi màn hình) =====

  function closeSheet() {
    const slot = byId('h009-sheet-slot');
    if (slot) slot.innerHTML = '';
  }

  function isSheetOpen() {
    const slot = byId('h009-sheet-slot');
    return Boolean(slot && slot.querySelector('.h009-sheet-bg'));
  }

  function focusSheetClose() {
    const slot = byId('h009-sheet-slot');
    if (!slot) return;
    const closeBtn = slot.querySelector('.h009-sheet-close');
    if (closeBtn && typeof closeBtn.focus === 'function') {
      try { closeBtn.focus({ preventScroll: true }); } catch (error) { /* bỏ qua */ }
    }
  }

  // ===== Bottom Sheet chọn cấp độ (Trang chủ) =====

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
        + '<span><span>' + escapeHtml(state === 'current' ? 'Cấp độ hiện tại' : levelNote(state)) + '</span>'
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
    focusSheetClose();
  }

  // ===== Điều hướng shell =====

  function showShell(shellId) {
    SHELL_IDS.forEach(function (id) {
      const el = byId(id);
      if (el) el.style.display = id === shellId ? 'flex' : 'none';
    });
    const modeScreen = byId('mode-selection-screen');
    if (modeScreen) modeScreen.style.display = shellId ? 'none' : 'flex';
    if (!shellId) refreshHome();
  }

  function goHome() {
    showShell(null);
  }

  // ===== Phát âm (Kana) =====

  function speakJa(text) {
    if (typeof text !== 'string' || !text) return;
    try {
      if (!('speechSynthesis' in window) || typeof window.SpeechSynthesisUtterance !== 'function') {
        showToast('Thiết bị chưa hỗ trợ đọc phát âm.');
        return;
      }
      const utterance = new window.SpeechSynthesisUtterance(text);
      utterance.lang = 'ja-JP';
      utterance.rate = 0.9;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    } catch (error) {
      showToast('Chưa phát được âm thanh ở thiết bị này.');
    }
  }

  // Dạng Kanji của từ ví dụ (contentStore chỉ lưu dạng kana) — thiếu thì giữ dạng kana.
  const EXAMPLE_KANJI = {
    'あめ': '雨', 'いぬ': '犬', 'うみ': '海', 'えき': '駅', 'おかね': 'お金',
    'かぜ': '風', 'き': '木', 'くも': '雲', 'さかな': '魚', 'しか': '鹿',
    'すし': '寿司', 'せんせい': '先生', 'そら': '空', 'たまご': '卵', 'ちず': '地図',
    'つき': '月', 'てがみ': '手紙', 'とり': '鳥', 'なまえ': '名前', 'にほん': '日本',
    'ぬの': '布', 'ねこ': '猫', 'はな': '花', 'ひる': '昼', 'ふね': '船',
    'へや': '部屋', 'ほん': '本', 'まち': '町', 'みず': '水', 'むし': '虫',
    'めがね': '眼鏡', 'もも': '桃', 'やま': '山', 'ゆき': '雪', 'よる': '夜',
    'ほんをよむ': '本を読む', 'えんぴつ': '鉛筆', 'がっこう': '学校', 'ぎんこう': '銀行',
    'ぐあい': '具合', 'げんき': '元気', 'ごはん': 'ご飯', 'ざっし': '雑誌', 'じかん': '時間',
    'ぜんぶ': '全部', 'ぞう': '象', 'だれ': '誰', 'でんしゃ': '電車', 'どうぶつ': '動物',
    'ばんごはん': '晩ご飯', 'びょういん': '病院', 'ぶんぼうぐ': '文房具', 'べんきょう': '勉強'
  };

  // scriptMode: 'kana' | 'furi' | 'kanji' — áp cho từ ví dụ.
  function formatExampleWord(example, scriptMode) {
    if (!example || typeof example.word !== 'string') return '';
    const kanjiForm = EXAMPLE_KANJI[example.word] || example.word;
    if (scriptMode === 'kanji') return kanjiForm;
    if (scriptMode === 'furi' && kanjiForm !== example.word) {
      return kanjiForm + '（' + example.word + '）';
    }
    return example.word;
  }

  function exampleLine(item, scriptMode) {
    if (!item || !item.example) return '';
    const word = formatExampleWord(item.example, scriptMode);
    let line = word;
    if (typeof item.example.romaji === 'string' && item.example.romaji) {
      line += ' · ' + item.example.romaji;
    }
    if (typeof item.example.meaning === 'string' && item.example.meaning) {
      line += ' — ' + item.example.meaning;
    }
    return line;
  }

  // ===== Kana shell =====

  function loadKanaTab(tab) {
    if (kanaState.loadedTab === tab && kanaState.rows.length > 0) return;
    const content = contentApi();
    let rows = [];
    if (content && typeof content.getKanaRows === 'function') {
      try { rows = content.getKanaRows(tab) || []; } catch (error) { rows = []; }
    }
    kanaState.rows = rows;
    kanaState.flat = [];
    rows.forEach(function (row) {
      (row.items || []).forEach(function (item) {
        kanaState.flat.push({
          kana: item.kana,
          romaji: item.romaji,
          example: item.example || null,
          rowLabel: row.label
        });
      });
    });
    kanaState.loadedTab = tab;
  }

  function kanaLearnedMap() {
    const store = progressApi();
    if (!store || typeof store.loadState !== 'function') return {};
    try {
      const state = store.loadState();
      const progress = state && state.kanaProgress ? state.kanaProgress : {};
      return progress[kanaState.tab] && typeof progress[kanaState.tab] === 'object'
        ? progress[kanaState.tab]
        : {};
    } catch (error) {
      return {};
    }
  }

  function isKanaLearnedNow(kana) {
    return kanaLearnedMap()[kana] === true;
  }

  function renderKanaGrid() {
    loadKanaTab(kanaState.tab);
    const learned = kanaLearnedMap();
    const total = kanaState.flat.length;
    const done = kanaState.flat.filter(function (item) { return learned[item.kana] === true; }).length;
    setText('kana-progress-count', done + '/' + total);
    const fill = byId('kana-progress-fill');
    if (fill) fill.style.width = (total > 0 ? Math.round((done / total) * 100) : 0) + '%';

    const container = byId('kana-rows');
    if (!container) return;
    if (kanaState.rows.length === 0) {
      container.innerHTML = '<p class="kana-progress-hint">Chưa tải được bảng chữ.</p>';
      return;
    }
    container.innerHTML = kanaState.rows.map(function (row) {
      const cells = (row.items || []).map(function (item) {
        const isLearned = learned[item.kana] === true;
        return '<button type="button" class="kana-cell' + (isLearned ? ' is-learned' : '') + '"'
          + ' data-kana-char="' + escapeHtml(item.kana) + '" data-romaji="' + escapeHtml(item.romaji) + '"'
          + ' aria-label="' + escapeHtml(item.kana + ' (' + item.romaji + ')') + '">'
          + '<span class="kana-cell-char jp">' + escapeHtml(item.kana) + '</span>'
          + '<span class="kana-cell-romaji">' + escapeHtml(item.romaji) + '</span>'
          + (isLearned ? '<span class="kana-cell-check" aria-hidden="true">✓</span>' : '')
          + '</button>';
      }).join('');
      return '<h3 class="kana-row-title">' + escapeHtml(row.label) + '</h3>'
        + '<div class="kana-grid">' + cells + '</div>';
    }).join('');
  }

  function syncKanaScriptButtons() {
    const shell = byId('kana-shell');
    if (!shell || typeof shell.querySelectorAll !== 'function') return;
    shell.querySelectorAll('[data-kana-script]').forEach(function (btn) {
      const active = btn.getAttribute('data-kana-script') === kanaState.scriptMode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function syncKanaTabs() {
    const shell = byId('kana-shell');
    if (!shell || typeof shell.querySelectorAll !== 'function') return;
    shell.querySelectorAll('[data-kana-tab]').forEach(function (btn) {
      const active = btn.getAttribute('data-kana-tab') === kanaState.tab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
  }

  function openKanaSheet(item) {
    const slot = byId('h009-sheet-slot');
    if (!slot || !item) return;
    kanaState.sheetItem = item;
    const learned = isKanaLearnedNow(item.kana);
    const exLine = exampleLine(item, kanaState.scriptMode);
    slot.innerHTML = '<div class="h009-sheet-bg">'
      + '<div class="h009-sheet-panel" role="dialog" aria-modal="true" aria-label="Chi tiết chữ kana">'
      + '<div class="h009-sheet-head">'
      + '<h2 class="h009-sheet-title">Chi tiết chữ</h2>'
      + '<button type="button" class="h009-sheet-close" data-h009-close aria-label="Đóng">×</button>'
      + '</div>'
      + '<div class="h009-sheet-char jp">' + escapeHtml(item.kana) + '</div>'
      + '<button type="button" class="h009-btn-ghost h009-sheet-speak" data-action="speak">🔊 Nghe</button>'
      + '<div class="h009-sheet-row"><span class="h009-sheet-row-label">Cách đọc</span>'
      + '<span class="h009-sheet-row-value">' + escapeHtml(item.romaji) + '</span></div>'
      + (exLine
        ? '<div class="h009-sheet-row"><span class="h009-sheet-row-label">Ví dụ</span>'
          + '<span class="h009-sheet-row-value jp">' + escapeHtml(exLine) + '</span></div>'
        : '')
      + '<button type="button" class="h009-btn-primary h009-sheet-toggle-btn" data-action="toggle-kana">'
      + (learned ? 'Bỏ đánh dấu đã thuộc' : 'Đánh dấu đã thuộc')
      + '</button>'
      + '</div></div>';
    focusSheetClose();
  }

  function toggleKanaFromSheet() {
    const item = kanaState.sheetItem;
    const store = progressApi();
    if (!item || !store || typeof store.toggleKanaLearned !== 'function') return;
    try { store.toggleKanaLearned(item.kana, kanaState.tab); } catch (error) { return; }
    renderKanaGrid();
    openKanaSheet(item);
  }

  function resetKanaViews() {
    kanaState.quiz = null;
    const gridView = byId('kana-view-grid');
    const quizView = byId('kana-view-quiz');
    const footer = byId('kana-footer');
    if (gridView) gridView.hidden = false;
    if (quizView) quizView.hidden = true;
    if (footer) footer.hidden = false;
  }

  function openKana() {
    showShell('kana-shell');
    resetKanaViews();
    syncKanaTabs();
    syncKanaScriptButtons();
    renderKanaGrid();
  }

  // Quiz nhận mặt chữ: hiện chữ lớn, 4 lựa chọn romaji cột dọc.
  function nextKanaQuestion() {
    const flat = kanaState.flat;
    if (flat.length === 0) return;
    let current = flat[Math.floor(Math.random() * flat.length)];
    const prevKana = kanaState.quiz && kanaState.quiz.current
      ? kanaState.quiz.current.kana
      : null;
    for (let attempt = 0; attempt < 10 && flat.length > 1; attempt++) {
      const candidate = flat[Math.floor(Math.random() * flat.length)];
      if (candidate.kana !== prevKana) { current = candidate; break; }
    }
    const seen = {};
    const romajiPool = [];
    flat.forEach(function (item) {
      if (item.romaji !== current.romaji && !seen[item.romaji]) {
        seen[item.romaji] = true;
        romajiPool.push(item.romaji);
      }
    });
    const options = shuffleArr([current.romaji].concat(shuffleArr(romajiPool).slice(0, 3)));
    kanaState.quiz = { current: current, answered: false };

    setText('kana-quiz-char', current.kana);
    const optionsEl = byId('kana-quiz-options');
    if (optionsEl) {
      optionsEl.innerHTML = options.map(function (romaji) {
        return '<button type="button" class="kana-quiz-option" data-quiz-romaji="'
          + escapeHtml(romaji) + '">' + escapeHtml(romaji) + '</button>';
      }).join('');
    }
    const feedbackEl = byId('kana-quiz-feedback');
    if (feedbackEl) feedbackEl.innerHTML = '';
    const nextBtn = byId('kana-quiz-next-btn');
    if (nextBtn) nextBtn.hidden = true;
  }

  function startKanaQuiz() {
    loadKanaTab(kanaState.tab);
    if (kanaState.flat.length === 0) {
      showToast('Chưa tải được bảng chữ để luyện.');
      return;
    }
    const gridView = byId('kana-view-grid');
    const quizView = byId('kana-view-quiz');
    const footer = byId('kana-footer');
    if (gridView) gridView.hidden = true;
    if (quizView) quizView.hidden = false;
    if (footer) footer.hidden = true;
    kanaState.quiz = { current: null, answered: false };
    nextKanaQuestion();
  }

  function answerKanaQuiz(romaji) {
    const quiz = kanaState.quiz;
    if (!quiz || !quiz.current || quiz.answered) return;
    quiz.answered = true;
    const current = quiz.current;
    const correct = romaji === current.romaji;
    const store = progressApi();
    if (store && typeof store.recordKanaAttempt === 'function') {
      try {
        store.recordKanaAttempt({ kana: current.kana, script: kanaState.tab, correct: correct });
      } catch (error) { /* ghi nhận lỗi không chặn phản hồi */ }
    }
    const optionsEl = byId('kana-quiz-options');
    if (optionsEl) {
      Array.prototype.slice.call(optionsEl.children).forEach(function (btn) {
        const value = btn.getAttribute('data-quiz-romaji');
        if (value === current.romaji) btn.classList.add('is-correct');
        else if (value === romaji) btn.classList.add('is-wrong');
        else btn.classList.add('is-dimmed');
      });
    }
    const feedbackEl = byId('kana-quiz-feedback');
    if (feedbackEl) {
      const exLine = exampleLine(current, kanaState.scriptMode);
      feedbackEl.innerHTML = '<p class="quiz-feedback-text ' + (correct ? 'is-correct' : 'is-wrong') + '">'
        + (correct ? 'Đúng rồi!' : 'Chưa đúng — đáp án đúng: ' + escapeHtml(current.romaji))
        + '</p>'
        + (exLine
          ? '<p class="kana-quiz-example jp">Ví dụ: ' + escapeHtml(exLine) + '</p>'
          : '');
    }
    const nextBtn = byId('kana-quiz-next-btn');
    if (nextBtn) nextBtn.hidden = false;
  }

  function exitKanaQuiz() {
    resetKanaViews();
    renderKanaGrid();
  }

  // ===== Practice shell (Xưởng lắp câu) =====

  function practiceScenariosForLesson(lessonId) {
    const content = contentApi();
    if (!content || !Array.isArray(content.PRACTICE_SCENARIOS)) return [];
    return content.PRACTICE_SCENARIOS.filter(function (s) { return s.lessonId === lessonId; });
  }

  function practicePool() {
    const content = contentApi();
    if (!content || !Array.isArray(content.PRACTICE_SCENARIOS)) return [];
    return content.PRACTICE_SCENARIOS.filter(function (s) {
      return practiceState.selected.has(s.lessonId);
    });
  }

  function startableCount() {
    return Math.min(practiceState.config.count, practicePool().length);
  }

  function updatePracticeFooter() {
    const config = practiceState.config;
    setText(
      'practice-config-text',
      config.count + ' câu · '
        + (config.feedback === 'instant' ? 'Đáp án ngay' : 'Đáp án cuối buổi') + ' · '
        + (config.timed ? 'Tính giờ' : 'Không tính giờ')
    );
    const startBtn = byId('practice-start-btn');
    if (startBtn) {
      startBtn.textContent = 'Bắt đầu luyện · ' + startableCount() + ' câu';
      startBtn.disabled = startableCount() === 0;
    }
  }

  function renderPracticeSelect() {
    const content = contentApi();
    const container = byId('practice-lessons');
    if (!container || !content || !Array.isArray(content.LESSONS)) return;
    const metrics = readMetrics();
    const byLesson = metrics && metrics.byLesson ? metrics.byLesson : {};
    container.innerHTML = content.LESSONS.map(function (lesson) {
      const stats = byLesson[lesson.label];
      const scenarioCount = practiceScenariosForLesson(lesson.id).length;
      const checked = practiceState.selected.has(lesson.id) ? ' checked' : '';
      let meta = scenarioCount + ' tình huống';
      if (stats && stats.attempts > 0) {
        meta += ' · Đã luyện ' + stats.attempts + ' · Đúng ' + stats.percent + '%';
      }
      return '<label class="practice-lesson-row">'
        + '<input type="checkbox" data-lesson-check="' + escapeHtml(lesson.id) + '"' + checked + '>'
        + '<span class="practice-lesson-main">'
        + '<span class="practice-lesson-name">' + escapeHtml(lesson.label) + '</span>'
        + '<span class="practice-lesson-meta">' + escapeHtml(meta) + '</span>'
        + '</span></label>';
    }).join('');
    updatePracticeFooter();
  }

  function segGroupHtml(key, label, options, currentValue) {
    const buttons = options.map(function (option) {
      const active = String(option.value) === String(currentValue) ? ' is-active' : '';
      return '<button type="button" class="h009-seg-btn' + active + '"'
        + ' data-config-key="' + escapeHtml(key) + '"'
        + ' data-config-value="' + escapeHtml(option.value) + '">'
        + escapeHtml(option.label) + '</button>';
    }).join('');
    return '<div class="h009-config-group">'
      + '<span class="h009-config-label">' + escapeHtml(label) + '</span>'
      + '<div class="h009-seg">' + buttons + '</div>'
      + '</div>';
  }

  function openPracticeConfig() {
    const slot = byId('h009-sheet-slot');
    if (!slot) return;
    const config = practiceState.config;
    slot.innerHTML = '<div class="h009-sheet-bg">'
      + '<div class="h009-sheet-panel" role="dialog" aria-modal="true" aria-label="Thiết lập buổi luyện tập">'
      + '<div class="h009-sheet-head">'
      + '<h2 class="h009-sheet-title">Thiết lập buổi</h2>'
      + '<button type="button" class="h009-sheet-close" data-h009-close aria-label="Đóng">×</button>'
      + '</div>'
      + segGroupHtml('count', 'Số câu', [
        { value: '5', label: '5 câu' },
        { value: '10', label: '10 câu' },
        { value: '20', label: '20 câu' }
      ], config.count)
      + segGroupHtml('feedback', 'Hiện đáp án', [
        { value: 'instant', label: 'Ngay' },
        { value: 'final', label: 'Cuối buổi' }
      ], config.feedback)
      + segGroupHtml('timed', 'Tính giờ', [
        { value: 'off', label: 'Không' },
        { value: 'on', label: 'Có' }
      ], config.timed ? 'on' : 'off')
      + segGroupHtml('scriptMode', 'Chế độ chữ', [
        { value: 'kana', label: 'あ' },
        { value: 'furi', label: '漢+あ' },
        { value: 'kanji', label: '漢' }
      ], config.scriptMode)
      + '<button type="button" class="h009-btn-primary h009-sheet-toggle-btn" data-h009-close>Xong</button>'
      + '</div></div>';
    focusSheetClose();
  }

  function applyPracticeConfig(key, value) {
    if (key === 'count') {
      const count = Number(value);
      if (count === 5 || count === 10 || count === 20) practiceState.config.count = count;
    } else if (key === 'feedback') {
      if (value === 'instant' || value === 'final') practiceState.config.feedback = value;
    } else if (key === 'timed') {
      practiceState.config.timed = value === 'on';
    } else if (key === 'scriptMode') {
      if (value === 'kana' || value === 'furi' || value === 'kanji') {
        practiceState.config.scriptMode = value;
      }
    }
    updatePracticeFooter();
    if (practiceState.view === 'select') openPracticeConfig();
  }

  function syncPracticeScriptButtons() {
    const shell = byId('practice-shell');
    if (!shell || typeof shell.querySelectorAll !== 'function') return;
    shell.querySelectorAll('[data-practice-script]').forEach(function (btn) {
      const active = btn.getAttribute('data-practice-script') === practiceState.config.scriptMode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function setPracticeView(view) {
    practiceState.view = view;
    ['select', 'run', 'result'].forEach(function (name) {
      const el = byId('practice-view-' + name);
      if (el) el.hidden = name !== view;
    });
    const scriptRow = byId('practice-script-row');
    if (scriptRow) scriptRow.hidden = view !== 'run';
    syncPracticeScriptButtons();
    const title = byId('practice-title');
    if (title) {
      const current = practiceState.questions[practiceState.index];
      title.textContent = view === 'run' && current ? current.scenario.lesson : 'Luyện tập';
    }
  }

  function stopPracticeTimer() {
    if (practiceState.timerId) {
      clearInterval(practiceState.timerId);
      practiceState.timerId = null;
    }
  }

  function practicePromptText(scenario) {
    const mode = practiceState.config.scriptMode;
    if (scenario && scenario.prompt) {
      if (mode === 'kanji' && scenario.prompt.kanji) return scenario.prompt.kanji;
      if (mode === 'furi' && scenario.prompt.furi) return scenario.prompt.furi;
      if (scenario.prompt.kana) return scenario.prompt.kana;
    }
    return '';
  }

  function renderPracticeQuestion() {
    const question = practiceState.questions[practiceState.index];
    if (!question) return;
    const scenario = question.scenario;
    const total = practiceState.questions.length;

    const fill = byId('practice-progress-fill');
    if (fill) fill.style.width = Math.round((practiceState.index / total) * 100) + '%';
    setText('practice-lesson-badge', scenario.lesson);
    setText('practice-counter', 'Câu ' + (practiceState.index + 1) + '/' + total);
    setText('practice-person', scenario.person);
    setText('practice-situation', scenario.situation);
    setText('practice-goal', scenario.goal);
    setText('practice-prompt', practicePromptText(scenario));

    const optionsEl = byId('practice-options');
    if (optionsEl) {
      optionsEl.innerHTML = question.options.map(function (option, i) {
        return '<button type="button" class="practice-option jp" data-option-index="' + i + '">'
          + escapeHtml(option) + '</button>';
      }).join('');
    }
    const feedbackEl = byId('practice-feedback');
    if (feedbackEl) feedbackEl.innerHTML = '';
    const nextBtn = byId('practice-next-btn');
    if (nextBtn) nextBtn.hidden = true;
  }

  function answerPractice(optionIndex) {
    const question = practiceState.questions[practiceState.index];
    if (!question || question.picked !== null) return;
    const scenario = question.scenario;
    const pickedOption = question.options[optionIndex];
    const correct = pickedOption === scenario.answer;
    question.picked = optionIndex;
    question.correct = correct;

    const store = progressApi();
    if (store && typeof store.recordPracticeAttempt === 'function') {
      try {
        store.recordPracticeAttempt({
          lesson: scenario.lesson,
          skill: scenario.skill,
          correct: correct
        });
      } catch (error) { /* ghi nhận lỗi không chặn buổi luyện */ }
    }

    const optionsEl = byId('practice-options');
    const instant = practiceState.config.feedback === 'instant';
    if (optionsEl) {
      Array.prototype.slice.call(optionsEl.children).forEach(function (btn, i) {
        if (!instant) {
          if (i === optionIndex) btn.classList.add('is-picked');
          return;
        }
        if (question.options[i] === scenario.answer) btn.classList.add('is-correct');
        else if (i === optionIndex) btn.classList.add('is-wrong');
        else btn.classList.add('is-dimmed');
      });
    }

    if (instant) {
      const feedbackEl = byId('practice-feedback');
      if (feedbackEl) {
        const showReviewBlock = !correct
          && Boolean(scenario.backGrammarId || scenario.backVocabId);
        feedbackEl.innerHTML = '<div class="practice-feedback-card '
          + (correct ? 'is-correct' : 'is-wrong') + '">'
          + '<p>' + (correct
            ? 'Đúng rồi!'
            : 'Chưa đúng — đáp án đúng: ' + escapeHtml(scenario.answer)) + '</p>'
          + '<p class="practice-explain">' + escapeHtml(scenario.explain) + '</p>'
          + '<p class="practice-romaji jp">' + escapeHtml(scenario.romaji) + '</p>'
          + (showReviewBlock
            ? '<button type="button" class="h009-btn-ghost practice-review-btn"'
              + ' data-action="review-block">Xem lại khối bài học →</button>'
            : '')
          + '</div>';
      }
    }

    const nextBtn = byId('practice-next-btn');
    if (nextBtn) {
      nextBtn.textContent = practiceState.index >= practiceState.questions.length - 1
        ? 'Xem kết quả'
        : 'Câu tiếp theo';
      nextBtn.hidden = false;
    }
  }

  function finishPractice() {
    stopPracticeTimer();
    const elapsed = Math.max(
      0,
      Math.round((Date.now() - practiceState.startedAt) / 1000)
    );
    setPracticeView('result');

    const total = practiceState.questions.length;
    const correctCount = practiceState.questions.filter(function (q) { return q.correct; }).length;
    const wrongCount = total - correctCount;

    const summaryEl = byId('practice-result-summary');
    if (summaryEl) {
      summaryEl.innerHTML = '<div class="practice-result-score">Đúng '
        + correctCount + '/' + total + '</div>'
        + '<p class="practice-result-time">Thời gian: ' + elapsed + ' giây</p>';
    }

    const listEl = byId('practice-result-list');
    if (listEl) {
      listEl.innerHTML = practiceState.questions.map(function (question) {
        const scenario = question.scenario;
        const isCorrect = question.correct === true;
        let html = '<div class="practice-result-item">'
          + '<span class="' + (isCorrect ? 'is-correct' : 'is-wrong') + '">'
          + (isCorrect ? '✓ Đúng' : '✗ Chưa đúng') + ' · ' + escapeHtml(scenario.lesson) + '</span>'
          + '<p class="practice-result-q jp">' + escapeHtml(practicePromptText(scenario)) + '</p>';
        if (!isCorrect && question.picked !== null) {
          html += '<p class="practice-result-note">Bạn chọn: <span class="jp">'
            + escapeHtml(question.options[question.picked]) + '</span></p>'
            + '<p class="practice-result-note">Đáp án đúng: <span class="jp">'
            + escapeHtml(scenario.answer) + '</span></p>';
        }
        html += '<p class="practice-result-explain">' + escapeHtml(scenario.explain) + '</p>'
          + '<p class="practice-result-explain jp">' + escapeHtml(scenario.romaji) + '</p>'
          + '</div>';
        return html;
      }).join('');
    }

    const retryBtn = byId('practice-retry-wrong-btn');
    if (retryBtn) {
      retryBtn.hidden = wrongCount === 0;
      retryBtn.textContent = 'Luyện lại câu vừa sai (' + wrongCount + ')';
    }
  }

  function startPractice(presetScenarios) {
    let pool = presetScenarios
      ? shuffleArr(presetScenarios.slice())
      : shuffleArr(practicePool());
    pool = pool.slice(0, practiceState.config.count);
    if (pool.length === 0) {
      showToast('Hãy chọn ít nhất một bài để luyện.');
      return;
    }
    stopPracticeTimer();
    practiceState.questions = pool.map(function (scenario) {
      return {
        scenario: scenario,
        options: shuffleArr(scenario.options.slice()),
        picked: null,
        correct: null
      };
    });
    practiceState.index = 0;
    practiceState.startedAt = Date.now();

    const timerEl = byId('practice-timer');
    if (practiceState.config.timed) {
      if (timerEl) timerEl.hidden = false;
      setText('practice-timer', '0s');
      practiceState.timerId = setInterval(function () {
        setText(
          'practice-timer',
          Math.max(0, Math.floor((Date.now() - practiceState.startedAt) / 1000)) + 's'
        );
      }, 500);
    } else if (timerEl) {
      timerEl.hidden = true;
    }

    setPracticeView('run');
    renderPracticeQuestion();
  }

  function openPractice(presetLessonLabel) {
    showShell('practice-shell');
    if (typeof presetLessonLabel === 'string' && presetLessonLabel) {
      const content = contentApi();
      const lessons = content && Array.isArray(content.LESSONS) ? content.LESSONS : [];
      const lesson = lessons.find(function (item) { return item.label === presetLessonLabel; });
      if (lesson) practiceState.selected = new Set([lesson.id]);
    }
    stopPracticeTimer();
    setPracticeView('select');
    renderPracticeSelect();
  }

  function backFromPractice() {
    if (practiceState.view === 'select') {
      goHome();
      return;
    }
    stopPracticeTimer();
    setPracticeView('select');
    renderPracticeSelect();
  }

  // Chốt Cổng 1: chỉ câu có backlink (Bài 8/9) mới có nút Xem lại khối bài học;
  // mở an toàn bằng cách đóng practice shell rồi click nút menu tương ứng.
  function openReviewBlock(scenario) {
    if (!scenario || !(scenario.backGrammarId || scenario.backVocabId)) return;
    stopPracticeTimer();
    const shell = byId('practice-shell');
    if (shell) shell.style.display = 'none';
    const modeScreen = byId('mode-selection-screen');
    if (modeScreen) modeScreen.style.display = 'flex';
    const selector = scenario.backGrammarId
      ? 'button[data-menu="grammar"]'
      : 'button[data-menu="vocab"]';
    const btn = document.querySelector(selector);
    if (btn) btn.click();
  }

  // ===== Progress shell (3 lớp) =====

  function radarPoint(cx, cy, radius, index, fraction) {
    const angle = ((-90 + index * 90) * Math.PI) / 180;
    return {
      x: cx + radius * fraction * Math.cos(angle),
      y: cy + radius * fraction * Math.sin(angle)
    };
  }

  function renderRadar(metrics) {
    const skills = metrics && metrics.skills ? metrics.skills : {};
    const axes = [
      { key: 'vocab', label: 'Từ vựng', percent: (skills.vocab || {}).percent || 0 },
      { key: 'grammar', label: 'Ngữ pháp', percent: (skills.grammar || {}).percent || 0 },
      { key: 'assembly', label: 'Lắp câu', percent: (skills.assembly || {}).percent || 0 },
      { key: 'kana', label: 'Kana', percent: (skills.kana || {}).percent || 0 }
    ];
    const cx = 130;
    const cy = 110;
    const radius = 72;
    const grid = [0.25, 0.5, 0.75, 1].map(function (fraction) {
      const points = axes.map(function (_axis, i) {
        const p = radarPoint(cx, cy, radius, i, fraction);
        return p.x.toFixed(1) + ',' + p.y.toFixed(1);
      }).join(' ');
      return '<polygon points="' + points + '" fill="none" stroke="#26334D" stroke-width="1"/>';
    }).join('');
    const axisLines = axes.map(function (_axis, i) {
      const p = radarPoint(cx, cy, radius, i, 1);
      return '<line x1="' + cx + '" y1="' + cy + '" x2="' + p.x.toFixed(1) + '" y2="'
        + p.y.toFixed(1) + '" stroke="#26334D" stroke-width="1"/>';
    }).join('');
    // Trục 0% vẫn giữ bán kính tối thiểu 3% để radar luôn đọc được hình.
    const valuePoints = axes.map(function (axis, i) {
      const fraction = Math.max(0.03, Math.min(1, (axis.percent || 0) / 100));
      const p = radarPoint(cx, cy, radius, i, fraction);
      return p.x.toFixed(1) + ',' + p.y.toFixed(1);
    }).join(' ');
    const labels = axes.map(function (axis, i) {
      const p = radarPoint(cx, cy, radius, i, 1.22);
      const anchor = i === 1 ? 'start' : (i === 3 ? 'end' : 'middle');
      return '<text class="progress-radar-label" x="' + p.x.toFixed(1) + '" y="'
        + p.y.toFixed(1) + '" text-anchor="' + anchor + '">'
        + escapeHtml(axis.label + ' ' + (axis.percent || 0) + '%') + '</text>';
    }).join('');
    const dots = axes.map(function (axis, i) {
      const fraction = Math.max(0.03, Math.min(1, (axis.percent || 0) / 100));
      const p = radarPoint(cx, cy, radius, i, fraction);
      return '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1)
        + '" r="3.5" fill="#22C55E"/>';
    }).join('');
    return '<svg viewBox="0 0 260 220" width="100%" role="img" aria-label="Radar 4 kỹ năng">'
      + grid + axisLines
      + '<polygon points="' + valuePoints + '" fill="rgba(34,197,94,0.25)" stroke="#22C55E" stroke-width="2"/>'
      + dots + labels
      + '</svg>';
  }

  function orderedByLessonEntries(metrics) {
    const content = contentApi();
    const byLesson = metrics && metrics.byLesson ? metrics.byLesson : {};
    const labels = content && Array.isArray(content.LESSONS)
      ? content.LESSONS.map(function (lesson) { return lesson.label; })
      : Object.keys(byLesson);
    const entries = labels
      .filter(function (label) { return byLesson[label]; })
      .map(function (label) {
        const stats = byLesson[label];
        return {
          label: label,
          attempts: stats.attempts || 0,
          correct: stats.correct || 0,
          percent: stats.percent || 0
        };
      });
    Object.keys(byLesson).forEach(function (label) {
      if (!entries.some(function (entry) { return entry.label === label; })) {
        const stats = byLesson[label];
        entries.push({
          label: label,
          attempts: stats.attempts || 0,
          correct: stats.correct || 0,
          percent: stats.percent || 0
        });
      }
    });
    return entries;
  }

  function renderProgress() {
    const body = byId('progress-body');
    if (!body) return;
    const metrics = readMetrics();
    if (!metrics) {
      body.innerHTML = '<p class="progress-empty-card">Chưa tải được số liệu tiến độ.</p>';
      return;
    }
    const profiles = metrics.profiles && typeof metrics.profiles === 'object'
      ? metrics.profiles
      : {};
    const entries = orderedByLessonEntries(metrics);
    const attempted = entries.filter(function (entry) { return entry.attempts > 0; });
    const strongest = attempted.slice().sort(function (a, b) {
      if (b.percent !== a.percent) return b.percent - a.percent;
      return b.attempts - a.attempts;
    })[0] || null;
    const weak = attempted
      .filter(function (entry) { return entry.percent < WEAK_THRESHOLD_PERCENT; })
      .sort(function (a, b) { return a.percent - b.percent; });
    const daysThisWeek = typeof profiles.daysThisWeek === 'number' ? profiles.daysThisWeek : 0;

    const stat = function (label, value, sub) {
      return '<div class="progress-stat">'
        + '<span class="progress-stat-label">' + escapeHtml(label) + '</span>'
        + '<span class="progress-stat-value">' + escapeHtml(value) + '</span>'
        + (sub ? '<span class="progress-stat-sub">' + escapeHtml(sub) + '</span>' : '')
        + '</div>';
    };

    const layer1 = '<h3 class="progress-layer-title">Đã học được những gì</h3>'
      + '<div class="progress-stat-grid">'
      + stat(
        'Bài đã học xong',
        (profiles.completedLessons || 0) + '/' + (profiles.totalGoalLessons || 50),
        profiles.goalLabel ? 'Mục tiêu ' + profiles.goalLabel : ''
      )
      + stat(
        'Chữ Kana đã thuộc',
        (metrics.kanaDone || 0) + '/' + (metrics.kanaTotal || 0),
        'Đang ở Bài ' + (profiles.currentLesson || 26)
      )
      + stat(
        'Từ vựng đã học',
        (metrics.vLearned || 0) + '/' + (metrics.vTotal || 0),
        (metrics.vMastered || 0) + ' đã thuộc lòng'
      )
      + stat(
        'Mẫu ngữ pháp đã học',
        (metrics.gLearned || 0) + '/' + (metrics.gTotal || 0),
        (metrics.gMastered || 0) + ' đã thuộc lòng'
      )
      + '</div>'
      + '<div class="progress-due-line">Tổng mục chờ ôn hôm nay: <strong>'
      + (metrics.totalDue || 0) + '</strong> mục ('
      + (metrics.vDue || 0) + ' từ vựng + ' + (metrics.gDue || 0) + ' ngữ pháp)</div>';

    let layer2 = '<h3 class="progress-layer-title">Mạnh ở đâu, yếu ở đâu</h3>';
    if (strongest) {
      layer2 += '<div class="progress-strong-card">Bài mạnh nhất: <strong>'
        + escapeHtml(strongest.label) + '</strong> — đúng ' + strongest.percent + '% ('
        + strongest.correct + '/' + strongest.attempts + ' câu)</div>';
    } else {
      layer2 += '<div class="progress-empty-card">Chưa có dữ liệu luyện tập — '
        + 'hãy thử một buổi Luyện tập nhé.</div>';
    }
    if (weak.length > 0) {
      layer2 += weak.map(function (entry) {
        return '<button type="button" class="h009-btn-ghost progress-weak-btn"'
          + ' data-practice-lesson="' + escapeHtml(entry.label) + '">'
          + 'Vá điểm yếu · Luyện ' + escapeHtml(entry.label) + '</button>';
      }).join('');
    } else if (attempted.length > 0) {
      layer2 += '<div class="progress-empty-card">Chưa có bài yếu dưới '
        + WEAK_THRESHOLD_PERCENT + '% — giữ vững phong độ!</div>';
    }

    const weekLabels = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
    const weekDots = weekLabels.map(function (label, i) {
      return '<span class="progress-week-dot' + (i < daysThisWeek ? ' is-filled' : '') + '">'
        + label + '</span>';
    }).join('');

    const filteredEntries = progressState.filter === 'weak' ? weak : entries;
    const breakdown = filteredEntries.length > 0
      ? filteredEntries.map(function (entry) {
          const isWeak = entry.attempts > 0 && entry.percent < WEAK_THRESHOLD_PERCENT;
          return '<button type="button" class="progress-lesson-row" data-practice-lesson="'
            + escapeHtml(entry.label) + '">'
            + '<span class="progress-lesson-head"><span class="progress-lesson-name">'
            + escapeHtml(entry.label) + '</span><span class="progress-lesson-rate">'
            + entry.percent + '%</span></span>'
            + '<span class="progress-mini-bar"><span class="progress-mini-fill'
            + (isWeak ? ' is-weak' : '') + '" style="display:block;width:' + entry.percent
            + '%"></span></span>'
            + '<span class="progress-lesson-meta">Đúng ' + entry.correct + '/'
            + entry.attempts + ' câu · Chạm để luyện bài này</span>'
            + '</button>';
        }).join('')
      : '<div class="progress-empty-card">Không có bài nào ở bộ lọc này.</div>';

    const layer3 = '<h3 class="progress-layer-title">Biểu đồ kỹ năng & nhịp tuần</h3>'
      + '<div class="progress-radar-wrap">' + renderRadar(metrics) + '</div>'
      + '<div class="progress-week">' + weekDots + '</div>'
      + '<p class="progress-week-note">Tuần này học ' + daysThisWeek + ' ngày</p>'
      + '<h3 class="progress-layer-title">Phân rã theo bài</h3>'
      + '<div class="h009-seg progress-filter-row" role="group" aria-label="Lọc bài theo phân rã">'
      + '<button type="button" class="h009-seg-btn' + (progressState.filter === 'all' ? ' is-active' : '') + '" data-progress-filter="all">Tất cả bài</button>'
      + '<button type="button" class="h009-seg-btn' + (progressState.filter === 'weak' ? ' is-active' : '') + '" data-progress-filter="weak">Điểm yếu</button>'
      + '</div>'
      + breakdown;

    body.innerHTML = layer1 + layer2 + layer3;
  }

  function openProgress() {
    showShell('progress-shell');
    renderProgress();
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
    if (levelBtn) levelBtn.addEventListener('click', openLevelSheet);

    const sheetSlot = byId('h009-sheet-slot');
    if (sheetSlot) {
      sheetSlot.addEventListener('click', function (event) {
        const target = event.target;
        if (!target || typeof target.closest !== 'function') return;

        const actionBtn = target.closest('[data-action]');
        if (actionBtn) {
          const action = actionBtn.getAttribute('data-action');
          if (action === 'speak' && kanaState.sheetItem) {
            speakJa(kanaState.sheetItem.kana);
          } else if (action === 'toggle-kana') {
            toggleKanaFromSheet();
          }
          return;
        }

        const configBtn = target.closest('[data-config-value]');
        if (configBtn) {
          applyPracticeConfig(
            configBtn.getAttribute('data-config-key'),
            configBtn.getAttribute('data-config-value')
          );
          return;
        }

        if (target.closest('[data-h009-close]')) {
          closeSheet();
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
            closeSheet();
          } else {
            closeSheet();
          }
          return;
        }

        if (target.classList && target.classList.contains('h009-sheet-bg')) {
          closeSheet();
        }
      });
    }

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && isSheetOpen()) closeSheet();
    });

    const nextOpenBtn = byId('h009-next-open');
    if (nextOpenBtn) {
      nextOpenBtn.addEventListener('click', function () {
        const vocabBtn = document.querySelector('button[data-menu="vocab"]');
        if (vocabBtn) vocabBtn.click();
      });
    }

    // Ba mục GĐ3: chặn ở capture trên #mode-selection-screen để handler placeholder
    // của vocabStudy.js (gắn trên từng nút) không chạy; nút vocab/grammar giữ nguyên.
    modeScreen.addEventListener('click', function (event) {
      const target = event.target;
      if (!target || typeof target.closest !== 'function') return;
      const menuBtn = target.closest('button[data-menu]');
      if (!menuBtn) return;
      const menu = menuBtn.getAttribute('data-menu');
      if (menu === 'kana') {
        event.preventDefault();
        event.stopPropagation();
        openKana();
      } else if (menu === 'practice') {
        event.preventDefault();
        event.stopPropagation();
        openPractice();
      } else if (menu === 'progress') {
        event.preventDefault();
        event.stopPropagation();
        openProgress();
      }
    }, true);

    // --- Kana shell ---
    const kanaBackBtn = byId('kana-back-btn');
    if (kanaBackBtn) kanaBackBtn.addEventListener('click', goHome);

    const kanaShell = byId('kana-shell');
    if (kanaShell && typeof kanaShell.querySelectorAll === 'function') {
      kanaShell.querySelectorAll('[data-kana-tab]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          kanaState.tab = btn.getAttribute('data-kana-tab');
          syncKanaTabs();
          renderKanaGrid();
        });
      });
      kanaShell.querySelectorAll('[data-kana-script]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          kanaState.scriptMode = btn.getAttribute('data-kana-script');
          syncKanaScriptButtons();
        });
      });
    }

    const kanaRows = byId('kana-rows');
    if (kanaRows) {
      kanaRows.addEventListener('click', function (event) {
        const target = event.target;
        if (!target || typeof target.closest !== 'function') return;
        const cell = target.closest('[data-kana-char]');
        if (!cell) return;
        const kana = cell.getAttribute('data-kana-char');
        const item = kanaState.flat.find(function (entry) { return entry.kana === kana; });
        if (item) openKanaSheet(item);
      });
    }

    const kanaStartQuizBtn = byId('kana-start-quiz-btn');
    if (kanaStartQuizBtn) kanaStartQuizBtn.addEventListener('click', startKanaQuiz);

    const kanaQuizOptions = byId('kana-quiz-options');
    if (kanaQuizOptions) {
      kanaQuizOptions.addEventListener('click', function (event) {
        const target = event.target;
        if (!target || typeof target.closest !== 'function') return;
        const btn = target.closest('[data-quiz-romaji]');
        if (btn) answerKanaQuiz(btn.getAttribute('data-quiz-romaji'));
      });
    }

    const kanaQuizNextBtn = byId('kana-quiz-next-btn');
    if (kanaQuizNextBtn) kanaQuizNextBtn.addEventListener('click', nextKanaQuestion);

    const kanaQuizExitBtn = byId('kana-quiz-exit-btn');
    if (kanaQuizExitBtn) kanaQuizExitBtn.addEventListener('click', exitKanaQuiz);

    // --- Practice shell ---
    const practiceBackBtn = byId('practice-back-btn');
    if (practiceBackBtn) practiceBackBtn.addEventListener('click', backFromPractice);

    const practiceShell = byId('practice-shell');
    if (practiceShell && typeof practiceShell.querySelectorAll === 'function') {
      practiceShell.querySelectorAll('[data-practice-script]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          practiceState.config.scriptMode = btn.getAttribute('data-practice-script');
          syncPracticeScriptButtons();
          if (practiceState.view === 'run') {
            const question = practiceState.questions[practiceState.index];
            if (question) setText('practice-prompt', practicePromptText(question.scenario));
          }
        });
      });
    }

    const practiceLessons = byId('practice-lessons');
    if (practiceLessons) {
      practiceLessons.addEventListener('click', function (event) {
        const target = event.target;
        if (!target || typeof target.closest !== 'function') return;
        const input = target.closest('[data-lesson-check]');
        if (!input) return;
        const lessonId = input.getAttribute('data-lesson-check');
        if (input.checked) practiceState.selected.add(lessonId);
        else practiceState.selected.delete(lessonId);
        updatePracticeFooter();
      });
    }

    const practiceConfigBtn = byId('practice-config-btn');
    if (practiceConfigBtn) practiceConfigBtn.addEventListener('click', openPracticeConfig);

    const practiceStartBtn = byId('practice-start-btn');
    if (practiceStartBtn) {
      practiceStartBtn.addEventListener('click', function () { startPractice(null); });
    }

    const practiceOptions = byId('practice-options');
    if (practiceOptions) {
      practiceOptions.addEventListener('click', function (event) {
        const target = event.target;
        if (!target || typeof target.closest !== 'function') return;
        const btn = target.closest('[data-option-index]');
        if (btn) answerPractice(Number(btn.getAttribute('data-option-index')));
      });
    }

    const practiceFeedback = byId('practice-feedback');
    if (practiceFeedback) {
      practiceFeedback.addEventListener('click', function (event) {
        const target = event.target;
        if (!target || typeof target.closest !== 'function') return;
        const btn = target.closest('[data-action="review-block"]');
        if (!btn) return;
        const question = practiceState.questions[practiceState.index];
        if (question) openReviewBlock(question.scenario);
      });
    }

    const practiceNextBtn = byId('practice-next-btn');
    if (practiceNextBtn) {
      practiceNextBtn.addEventListener('click', function () {
        if (practiceState.index >= practiceState.questions.length - 1) {
          finishPractice();
        } else {
          practiceState.index++;
          renderPracticeQuestion();
        }
      });
    }

    const practiceRetryBtn = byId('practice-retry-wrong-btn');
    if (practiceRetryBtn) {
      practiceRetryBtn.addEventListener('click', function () {
        const wrong = practiceState.questions
          .filter(function (q) { return q.correct !== true; })
          .map(function (q) { return q.scenario; });
        startPractice(wrong);
      });
    }

    const practiceOtherBtn = byId('practice-other-btn');
    if (practiceOtherBtn) {
      practiceOtherBtn.addEventListener('click', function () {
        setPracticeView('select');
        renderPracticeSelect();
      });
    }

    // --- Progress shell ---
    const progressBackBtn = byId('progress-back-btn');
    if (progressBackBtn) progressBackBtn.addEventListener('click', goHome);

    const progressBody = byId('progress-body');
    if (progressBody) {
      progressBody.addEventListener('click', function (event) {
        const target = event.target;
        if (!target || typeof target.closest !== 'function') return;
        const filterBtn = target.closest('[data-progress-filter]');
        if (filterBtn) {
          progressState.filter = filterBtn.getAttribute('data-progress-filter');
          renderProgress();
          return;
        }
        const lessonBtn = target.closest('[data-practice-lesson]');
        if (lessonBtn) openPractice(lessonBtn.getAttribute('data-practice-lesson'));
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
