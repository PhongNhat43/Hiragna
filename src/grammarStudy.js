// src/grammarStudy.js
// H007 — Luồng Học ngữ pháp Lego (Phase 1): điều hướng, danh sách mẫu,
// chi tiết 3 phần, quiz đục lỗ và ôn tập SRS tối đa 5 câu.
// - File này nạp TRƯỚC vocabStudy.js và chặn nút button[data-menu="grammar"]
//   bằng stopImmediatePropagation() để mở #grammar-shell mà KHÔNG sửa vocabStudy.js.
// - Render bằng DOM API + textContent (không gán HTML thô từ dữ liệu);
//   chỉ tạo <ruby>/<rt> và span gl-strike/gl-hl/gl-word-tap từ token đã kiểm soát.
// - TTS bọc try/catch: lỗi/không hỗ trợ thì bỏ qua im lặng, không vỡ luồng học.
// - Thoát giữa phiên (kể cả câu cuối sau khi chọn đáp án) hủy session, KHÔNG ghi SRS.

(function () {
  'use strict';

  const grammarData = window.HiragnaGrammarData;
  const srs = window.HiragnaGrammarSrs;
  const storage = window.HiragnaGrammarStorage;
  if (!grammarData || !srs || !storage) return;

  const PATTERNS = grammarData.GRAMMAR_PATTERNS;

  // ===== Phần tử DOM =====
  const shell = document.getElementById('grammar-shell');
  const backBtn = document.getElementById('grammar-back-btn');
  const segmented = document.getElementById('grammar-segmented');
  const tabLearnBtn = document.getElementById('grammar-tab-learn-btn');
  const tabReviewBtn = document.getElementById('grammar-tab-review-btn');
  const dueBadge = document.getElementById('grammar-due-badge');
  const scriptBtns = Array.prototype.slice.call(
    document.querySelectorAll('#grammar-script-toggle .grammar-script-btn'));
  const listView = document.getElementById('grammar-view-list');
  const detailView = document.getElementById('grammar-view-detail');
  const quizView = document.getElementById('grammar-view-quiz');
  const emptyView = document.getElementById('grammar-view-empty');
  const summaryView = document.getElementById('grammar-view-summary');
  const emptyBackBtn = document.getElementById('grammar-empty-back-btn');
  const popover = document.getElementById('grammar-word-popover');
  const popWord = document.getElementById('grammar-pop-word');
  const popTip = document.getElementById('grammar-pop-tip');
  const popCloseBtn = document.getElementById('grammar-pop-close');
  const toast = document.getElementById('grammar-toast');

  const modeSelectionScreen = document.getElementById('mode-selection-screen');
  const placeholderScreen = document.getElementById('placeholder-screen');
  const vocabShell = document.getElementById('vocab-shell');

  // ===== Trạng thái UI =====
  let gState = storage.loadState();
  let gView = 'list'; // list | detail | quiz | empty | summary
  let gTab = 'learn'; // learn | review
  let gSelectedId = null;
  let gSession = null; // { source, sessionId, targetId, wasUnlearned, questions, idx, answered, picked, results }
  let toastTimer = null;

  const VIEWS = {
    list: listView,
    detail: detailView,
    quiz: quizView,
    empty: emptyView,
    summary: summaryView
  };

  // ===== Helper DOM =====
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toast.hidden = true; }, 2200);
  }

  function showPopover(word, tip) {
    if (!tip) return;
    popWord.textContent = word || '';
    popTip.textContent = tip;
    popover.hidden = false;
  }

  function hidePopover() {
    if (popover) popover.hidden = true;
  }

  function speakJp(text) {
    try {
      if (!('speechSynthesis' in window) || !window.SpeechSynthesisUtterance) return;
      window.speechSynthesis.cancel();
      const utterance = new window.SpeechSynthesisUtterance(text);
      utterance.lang = 'ja-JP';
      window.speechSynthesis.speak(utterance);
    } catch (error) {
      // Thiếu hỗ trợ/lỗi TTS: bỏ qua, không chặn thao tác khác.
    }
  }

  // ===== Render token theo chế độ chữ =====
  // Quy ước: token hl (mảnh ghép ngữ pháp) LUÔN là Kana; token thường:
  // kana → kana; kanji → kanji||kana; furi → ruby với phần đọc ở `furi`.
  function rubyNode(base, reading) {
    const ruby = document.createElement('ruby');
    ruby.appendChild(document.createTextNode(base));
    const rt = document.createElement('rt');
    rt.textContent = reading;
    ruby.appendChild(rt);
    return ruby;
  }

  function furiNode(token) {
    const kana = token.kana || '';
    const kanji = token.kanji || '';
    const furi = token.furi || '';
    const span = el('span');
    if (!kanji || !furi) {
      span.textContent = kana;
      return span;
    }
    if (furi === kana) {
      span.appendChild(rubyNode(kanji, furi));
      return span;
    }
    if (kana.indexOf(furi) === 0) {
      const suffix = kana.slice(furi.length);
      if (suffix && kanji.slice(kanji.length - suffix.length) === suffix) {
        span.appendChild(rubyNode(kanji.slice(0, kanji.length - suffix.length), furi));
        span.appendChild(document.createTextNode(suffix));
        return span;
      }
    }
    span.textContent = kanji;
    return span;
  }

  function tokenNode(token, mode) {
    let node;
    if (token.hl) {
      node = el('span', 'gl-hl', token.kana);
    } else if (mode === 'furi' && token.kanji && token.furi) {
      node = furiNode(token);
      if (token.strike) {
        const strikeSpan = el('span', 'gl-strike');
        strikeSpan.appendChild(node);
        node = strikeSpan;
      }
    } else {
      const text = mode === 'kanji' ? (token.kanji || token.kana) : token.kana;
      node = token.strike ? el('span', 'gl-strike', text) : document.createTextNode(text);
    }
    if (token.tip) {
      const tap = el('button', 'gl-word-tap');
      tap.type = 'button';
      tap.appendChild(node);
      tap.addEventListener('click', function () { showPopover(token.kana, token.tip); });
      return tap;
    }
    return node;
  }

  function tokensNode(container, tokens, mode) {
    (Array.isArray(tokens) ? tokens : []).forEach(function (token) {
      container.appendChild(tokenNode(token, mode));
    });
    return container;
  }

  // ===== Chrome: tab, badge đến hạn, chế độ chữ =====
  function todayKey() {
    return srs.getLocalDateKey();
  }

  function dueCount() {
    return srs.countDue(gState.items || {}, todayKey());
  }

  function progressOf(patternId) {
    return storage.getItemProgress(gState, patternId);
  }

  function refreshChrome() {
    const focusMode = gView === 'detail' || gView === 'quiz' || gView === 'summary';
    segmented.hidden = focusMode;
    tabLearnBtn.classList.toggle('is-active', gTab === 'learn' && !focusMode);
    tabReviewBtn.classList.toggle('is-active', gTab === 'review' && !focusMode);
    tabLearnBtn.setAttribute('aria-selected', String(gTab === 'learn'));
    tabReviewBtn.setAttribute('aria-selected', String(gTab === 'review'));
    const due = dueCount();
    dueBadge.textContent = String(due);
    dueBadge.hidden = due === 0;
    scriptBtns.forEach(function (btn) {
      const active = btn.getAttribute('data-script-mode') === gState.scriptMode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  function showView(view) {
    gView = view;
    hidePopover();
    Object.keys(VIEWS).forEach(function (name) {
      VIEWS[name].hidden = name !== view;
    });
    refreshChrome();
    window.scrollTo(0, 0);
  }

  // ===== Danh sách mẫu =====
  function statusLabel(progress, due) {
    if (due) return 'Đến hạn ôn';
    if (progress.status === 'mastered') return 'Đã thuộc';
    if (progress.status === 'learning') return 'Đang học';
    return 'Chưa học';
  }

  function renderList() {
    listView.textContent = '';
    const seenLessons = [];
    PATTERNS.forEach(function (pattern) {
      if (seenLessons.indexOf(pattern.lessonLabel) < 0) seenLessons.push(pattern.lessonLabel);
    });
    seenLessons.forEach(function (lessonLabel) {
      listView.appendChild(el('div', 'grammar-lesson-header', lessonLabel));
      PATTERNS.filter(function (p) { return p.lessonLabel === lessonLabel; })
        .forEach(function (pattern) {
          const progress = progressOf(pattern.id);
          const due = srs.isDue(progress, todayKey());
          const card = el('button', 'grammar-goal-card');
          card.type = 'button';

          const body = el('div', 'grammar-goal-body');
          body.appendChild(el('div', 'grammar-goal-title', pattern.goal));
          body.appendChild(el('div', 'grammar-goal-desc', pattern.shortDesc));
          const patternRow = el('div', 'grammar-goal-pattern-row');
          // Badge mẫu câu luôn là Kana ở cả 3 chế độ chữ.
          patternRow.appendChild(el('span', 'grammar-badge jp', pattern.badge.kana));
          patternRow.appendChild(el('span', 'grammar-badge-romaji', pattern.badgeRomaji));
          body.appendChild(patternRow);
          body.appendChild(el('div', 'grammar-status-label', statusLabel(progress, due)));
          card.appendChild(body);

          const dotClass = due ? 'st-due'
            : progress.status === 'mastered' ? 'st-mastered'
            : progress.status === 'learning' ? 'st-learning' : 'st-new';
          const dotText = due ? '!' : progress.status === 'mastered' ? '★'
            : progress.status === 'learning' ? '✓' : '';
          card.appendChild(el('span', 'grammar-status-dot ' + dotClass, dotText));

          card.addEventListener('click', function () { openDetail(pattern.id); });
          listView.appendChild(card);
        });
    });
  }

  // ===== Chi tiết mẫu (3 phần) =====
  function legoPiece(tag, tokens, mode) {
    const piece = el('div', 'grammar-lego-piece');
    piece.appendChild(el('div', 'grammar-lego-piece-tag', tag));
    const val = el('div', 'grammar-lego-piece-val jp');
    tokensNode(val, tokens, mode);
    piece.appendChild(val);
    return piece;
  }

  function renderDetail() {
    const pattern = grammarData.getPatternById(gSelectedId) || PATTERNS[0];
    const mode = gState.scriptMode;
    detailView.textContent = '';

    const navRow = el('div', 'grammar-nav-row');
    const backListBtn = el('button', 'grammar-btn-ghost', '← Danh sách');
    backListBtn.type = 'button';
    backListBtn.addEventListener('click', function () {
      gSession = null;
      gTab = 'learn';
      renderList();
      showView('list');
    });
    navRow.appendChild(backListBtn);
    const romajiBtn = el('button',
      'grammar-btn-romaji' + (gState.showRomaji ? ' is-active' : ''),
      'Romaji: ' + (gState.showRomaji ? 'BẬT' : 'TẮT'));
    romajiBtn.type = 'button';
    romajiBtn.addEventListener('click', function () {
      gState.showRomaji = !gState.showRomaji;
      storage.saveState(gState);
      renderDetail();
      refreshChrome();
    });
    navRow.appendChild(romajiBtn);
    detailView.appendChild(navRow);

    detailView.appendChild(el('div', 'grammar-detail-title', pattern.goal));

    // Phần 1: ý nghĩa + Lego 3 khối
    const block1 = el('div', 'grammar-card');
    const head1 = el('div', 'grammar-card-head');
    head1.appendChild(el('div', 'grammar-card-label', '1. Ý nghĩa & 3 khối lắp ghép'));
    head1.appendChild(el('span', 'grammar-badge-romaji', pattern.badgeRomaji));
    block1.appendChild(head1);
    block1.appendChild(el('div', 'grammar-meaning-box', pattern.meaningExplain));
    const steps = el('div', 'grammar-lego-steps');
    steps.appendChild(legoPiece('Gốc', pattern.lego.root, mode));
    steps.appendChild(el('div', 'grammar-lego-arrow', '→'));
    steps.appendChild(legoPiece('Bỏ/Ghép', pattern.lego.change, mode));
    steps.appendChild(el('div', 'grammar-lego-arrow', '→'));
    steps.appendChild(legoPiece('Hoàn chỉnh', pattern.lego.result, mode));
    block1.appendChild(steps);
    block1.appendChild(el('div', 'grammar-note-tiny', pattern.legoNote));
    detailView.appendChild(block1);

    // Phần 2: ví dụ (Romaji bật/tắt, nghe TTS, chạm từ xem nghĩa)
    const block2 = el('div', 'grammar-card');
    const head2 = el('div', 'grammar-card-head');
    head2.appendChild(el('div', 'grammar-card-label',
      '2. Ví dụ thực tế (' + pattern.examples.length + ' câu)'));
    head2.appendChild(el('span', 'grammar-hint', 'Chạm từ gạch chân'));
    block2.appendChild(head2);
    pattern.examples.forEach(function (example) {
      const item = el('div', 'grammar-ex-item');
      const row = el('div', 'grammar-ex-row-top');
      const jp = el('div', 'grammar-ex-jp jp');
      tokensNode(jp, example.segments, mode);
      row.appendChild(jp);
      const speakBtn = el('button', 'grammar-audio-pill', '🔊 Nghe');
      speakBtn.type = 'button';
      speakBtn.addEventListener('click', function () { speakJp(example.plain); });
      row.appendChild(speakBtn);
      item.appendChild(row);
      if (gState.showRomaji) {
        item.appendChild(el('div', 'grammar-ex-romaji', example.romaji));
      }
      item.appendChild(el('div', 'grammar-ex-vi', example.vi));
      block2.appendChild(item);
    });
    detailView.appendChild(block2);

    // Phần 3: lưu ý tránh sai
    const block3 = el('div', 'grammar-card');
    block3.appendChild(el('div', 'grammar-card-label', '3. Lưu ý tránh sai'));
    block3.appendChild(el('div', 'grammar-warn-box', pattern.warn));
    detailView.appendChild(block3);

    const practiceBtn = el('button', 'grammar-btn-primary',
      'Luyện lắp câu (' + pattern.quizzes.length + ' câu) →');
    practiceBtn.type = 'button';
    practiceBtn.addEventListener('click', function () { startDetailQuiz(pattern); });
    detailView.appendChild(practiceBtn);
  }

  function openDetail(patternId) {
    gSelectedId = patternId;
    gTab = 'learn';
    renderDetail();
    showView('detail');
  }

  // ===== Quiz đục lỗ: luyện từ chi tiết & ôn tập =====
  function startDetailQuiz(pattern) {
    const progress = progressOf(pattern.id);
    gSession = {
      source: 'detail',
      sessionId: srs.createSessionId(),
      targetId: pattern.id,
      wasUnlearned: progress.status === 'unlearned',
      questions: srs.buildDetailQuiz(pattern),
      idx: 0,
      answered: false,
      picked: null,
      results: []
    };
    gSelectedId = pattern.id;
    renderQuiz();
    showView('quiz');
  }

  function startReviewSession() {
    const questions = srs.buildReviewQuiz(PATTERNS, gState.items || {}, todayKey());
    if (questions.length === 0) {
      gSession = null;
      showView('empty');
      return;
    }
    gSession = {
      source: 'review',
      sessionId: srs.createSessionId(),
      targetId: null,
      wasUnlearned: false,
      questions: questions,
      idx: 0,
      answered: false,
      picked: null,
      results: []
    };
    renderQuiz();
    showView('quiz');
  }

  function renderQuiz() {
    const session = gSession;
    quizView.textContent = '';
    if (!session || session.questions.length === 0) {
      showView('empty');
      return;
    }
    const mode = gState.scriptMode;
    const cur = session.questions[session.idx];
    const pct = Math.round(((session.idx + (session.answered ? 1 : 0)) / session.questions.length) * 100);

    const navRow = el('div', 'grammar-nav-row');
    const exitBtn = el('button', 'grammar-btn-ghost', '× Thoát (không lưu)');
    exitBtn.type = 'button';
    exitBtn.addEventListener('click', exitQuiz);
    navRow.appendChild(exitBtn);
    navRow.appendChild(el('span', 'grammar-progress-label',
      (session.source === 'review' ? 'Ôn tập' : 'Luyện tập') + ' '
      + (session.idx + 1) + '/' + session.questions.length));
    quizView.appendChild(navRow);

    const track = el('div', 'grammar-progress-track');
    const fill = el('div', 'grammar-progress-fill');
    fill.style.width = pct + '%';
    track.appendChild(fill);
    quizView.appendChild(track);

    const card = el('div', 'grammar-cloze-card');
    card.appendChild(el('div', 'grammar-cloze-hint', 'Chạm mảnh ghép đúng vào chỗ trống'));
    const sentence = el('div', 'grammar-cloze-sentence jp');
    tokensNode(sentence, cur.before, mode);
    const slotClass = 'grammar-blank-slot'
      + (session.answered ? (session.picked === cur.answer ? ' is-ok' : ' is-err') : '');
    sentence.appendChild(el('span', slotClass, session.answered ? session.picked : '___'));
    tokensNode(sentence, cur.after, mode);
    card.appendChild(sentence);
    // Romaji chỉ hiện ở feedback sau khi trả lời (ẩn khi hỏi).
    card.appendChild(el('div', 'grammar-cloze-vi', cur.vi));
    quizView.appendChild(card);

    const options = el('div', 'grammar-options-grid');
    cur.shuffledOptions.forEach(function (option) {
      let cls = 'grammar-opt-btn';
      if (session.answered) {
        if (option === cur.answer) cls += ' is-correct';
        else if (option === session.picked) cls += ' is-wrong';
      }
      const optBtn = el('button', cls, option);
      optBtn.type = 'button';
      optBtn.disabled = session.answered;
      optBtn.addEventListener('click', function () { answerOption(option); });
      options.appendChild(optBtn);
    });
    quizView.appendChild(options);

    if (session.answered) {
      const correct = session.picked === cur.answer;
      const feedback = el('div', 'grammar-feedback ' + (correct ? 'is-ok' : 'is-err'));
      feedback.appendChild(el('strong', null,
        correct ? '✓ Chính xác!' : '✕ Đáp án đúng là: ' + cur.answer));
      feedback.appendChild(el('div', 'grammar-feedback-romaji', 'Romaji: ' + cur.romajiAnswer));
      feedback.appendChild(el('div', null, cur.why));
      quizView.appendChild(feedback);

      const isLast = session.idx + 1 >= session.questions.length;
      const nextBtn = el('button', 'grammar-btn-primary',
        isLast ? 'Hoàn thành & Lưu kết quả' : 'Câu tiếp theo →');
      nextBtn.type = 'button';
      nextBtn.addEventListener('click', nextQuestion);
      quizView.appendChild(nextBtn);
    }
  }

  function answerOption(option) {
    if (!gSession || gSession.answered) return;
    const cur = gSession.questions[gSession.idx];
    gSession.answered = true;
    gSession.picked = option;
    gSession.results.push({ grammarId: cur.grammarId, correct: option === cur.answer });
    renderQuiz();
    refreshChrome();
  }

  function nextQuestion() {
    if (!gSession) return;
    if (gSession.idx + 1 < gSession.questions.length) {
      gSession.idx += 1;
      gSession.answered = false;
      gSession.picked = null;
      renderQuiz();
      refreshChrome();
      return;
    }
    completeSession();
  }

  // Chốt SRS đúng MỘT lần ở câu cuối cùng (bấm "Hoàn thành & Lưu kết quả").
  function completeSession() {
    const session = gSession;
    if (!session) return;
    const today = todayKey();
    if (session.source === 'detail') {
      const result = srs.commitDetailPractice(gState, session.targetId, today, session.sessionId);
      gState = result.state;
    } else {
      const result = srs.commitReviewSession(gState, session.results, today, session.sessionId);
      gState = result.state;
    }
    storage.saveState(gState);
    renderSummary(session);
    showView('summary');
  }

  // Thoát giữa chừng — kể cả ở câu cuối sau khi chọn đáp án — hủy phiên, không ghi SRS.
  function exitQuiz() {
    const source = gSession ? gSession.source : 'review';
    gSession = null;
    if (source === 'detail' && gSelectedId) {
      renderDetail();
      showView('detail');
    } else {
      gTab = 'learn';
      renderList();
      showView('list');
    }
  }

  function renderSummary(session) {
    summaryView.textContent = '';
    const okCount = session.results.filter(function (r) { return r.correct; }).length;
    const card = el('div', 'grammar-summary-card');
    card.appendChild(el('div', 'grammar-summary-check', '✓'));
    card.appendChild(el('div', 'grammar-summary-title',
      'Hoàn thành ' + okCount + '/' + session.results.length + ' câu!'));
    let note;
    if (session.source === 'detail') {
      note = session.wasUnlearned
        ? 'Đã lưu mốc khởi đầu 1 ngày.'
        : 'Luyện thêm mẫu đã học — giữ nguyên lịch SRS hiện tại.';
    } else {
      note = 'Đã cập nhật bậc SRS 1 lần.';
    }
    card.appendChild(el('div', 'grammar-summary-note', note));
    const backBtnSummary = el('button', 'grammar-btn-primary', 'Quay về danh sách');
    backBtnSummary.type = 'button';
    backBtnSummary.addEventListener('click', function () {
      gSession = null;
      gTab = 'learn';
      renderList();
      showView('list');
    });
    card.appendChild(backBtnSummary);
    summaryView.appendChild(card);
  }

  // ===== Mở/đóng shell & điều hướng =====
  function openGrammar() {
    gState = storage.loadState();
    gSession = null;
    gTab = 'learn';
    if (modeSelectionScreen) modeSelectionScreen.style.display = 'none';
    if (placeholderScreen) placeholderScreen.style.display = 'none';
    if (vocabShell) vocabShell.style.display = 'none';
    shell.style.display = 'flex';
    renderList();
    showView('list');
  }

  function closeGrammar() {
    // Đóng giữa phiên: hủy session nháp, không ghi kết quả.
    gSession = null;
    hidePopover();
    shell.style.display = 'none';
    if (placeholderScreen) placeholderScreen.style.display = 'none';
    if (vocabShell) vocabShell.style.display = 'none';
    if (modeSelectionScreen) modeSelectionScreen.style.display = 'flex';
  }

  // Chặn điều hướng Menu: listener này đăng ký TRƯỚC vocabStudy.js (thứ tự <script>
  // trong index.html) nên stopImmediatePropagation ngăn handler placeholder của
  // vocabStudy.js chạy — giữ nguyên 100% hành vi vocabStudy.js cho các mục khác.
  const grammarMenuBtn = document.querySelector('button[data-menu="grammar"]');
  if (grammarMenuBtn) {
    grammarMenuBtn.addEventListener('click', function (event) {
      event.stopImmediatePropagation();
      event.preventDefault();
      openGrammar();
    });
  }

  backBtn.addEventListener('click', closeGrammar);

  tabLearnBtn.addEventListener('click', function () {
    if (gView === 'quiz') return;
    gSession = null;
    gTab = 'learn';
    renderList();
    showView('list');
  });

  tabReviewBtn.addEventListener('click', function () {
    if (gView === 'quiz') return;
    gTab = 'review';
    startReviewSession();
  });

  scriptBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      const mode = btn.getAttribute('data-script-mode');
      if (['kana', 'furi', 'kanji'].indexOf(mode) < 0) return;
      gState.scriptMode = mode;
      storage.saveState(gState);
      if (gView === 'list') renderList();
      else if (gView === 'detail') renderDetail();
      else if (gView === 'quiz') renderQuiz();
      refreshChrome();
    });
  });

  emptyBackBtn.addEventListener('click', function () {
    gTab = 'learn';
    renderList();
    showView('list');
  });

  popCloseBtn.addEventListener('click', hidePopover);
})();
