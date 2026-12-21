// src/vocabSrs.js
// H002 — SRS engine thuần (pure JS, UMD-lite) cho module Học từ vựng.
// Không chạm DOM, không đọc localStorage: mọi hàm nhận/trả object thuần để unit test Node.
// Hợp đồng nghiệp vụ: SPEC-VOCAB-PILOT v0.1.1 (STATE-01, SCR-05/SCR-06, JL-QIZ-01).
//
// Chạy được ở cả hai môi trường:
// - Trình duyệt: window.HiragnaVocabSrs
// - Node: module.exports (dùng cho node --test)

(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.HiragnaVocabSrs = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const INTERVALS = [1, 3, 7, 14, 30];
  const MASTERED_MIN_INTERVAL_DAYS = 14;
  const SESSION_LIMIT = 5;
  const COMMITTED_SESSION_LIMIT = 50;

  const CORRECT_LADDER = { 0: 1, 1: 3, 3: 7, 7: 14, 14: 30, 30: 30 };
  const WRONG_LADDER = { 30: 7, 14: 3, 7: 3, 3: 1, 1: 1, 0: 1 };

  const STATUSES = ['unlearned', 'learning', 'mastered'];

  // ===== Ngày lịch địa phương =====

  function _pad2(value) {
    return value < 10 ? '0' + value : String(value);
  }

  function getLocalDateKey(nowMs) {
    const date = nowMs instanceof Date
      ? nowMs
      : new Date(typeof nowMs === 'number' ? nowMs : Date.now());
    return date.getFullYear() + '-' + _pad2(date.getMonth() + 1) + '-' + _pad2(date.getDate());
  }

  function parseDateKey(dateKey) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateKey || ''));
    if (!match) return null;
    return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
  }

  function addDaysToDateKey(dateKey, days) {
    const parsed = parseDateKey(dateKey);
    if (!parsed) return null;
    const date = new Date(parsed.year, parsed.month - 1, parsed.day + Number(days || 0));
    return getLocalDateKey(date);
  }

  function resolveTodayKey(value) {
    if (typeof value === 'string' && parseDateKey(value)) return value;
    if (typeof value === 'number' || value instanceof Date) return getLocalDateKey(value);
    return getLocalDateKey();
  }

  // ===== Trạng thái học =====

  function statusForInterval(intervalDays) {
    const interval = INTERVALS.indexOf(intervalDays) >= 0 ? intervalDays : 0;
    if (interval === 0) return 'unlearned';
    return interval >= MASTERED_MIN_INTERVAL_DAYS ? 'mastered' : 'learning';
  }

  function createDefaultProgress() {
    return {
      status: 'unlearned',
      intervalDays: 0,
      dueDateKey: null,
      earlyReview: false,
      lastReviewedDate: null,
      lastResult: null
    };
  }

  function normalizeProgress(progress) {
    const source = progress && typeof progress === 'object' ? progress : {};
    const intervalDays = INTERVALS.indexOf(source.intervalDays) >= 0 ? source.intervalDays : 0;
    const status = STATUSES.indexOf(source.status) >= 0
      ? source.status
      : statusForInterval(intervalDays);
    const lastResult = ['correct', 'wrong', 'learned'].indexOf(source.lastResult) >= 0
      ? source.lastResult
      : null;
    return {
      status: status,
      intervalDays: intervalDays,
      dueDateKey: typeof source.dueDateKey === 'string' && source.dueDateKey ? source.dueDateKey : null,
      earlyReview: source.earlyReview === true,
      lastReviewedDate: typeof source.lastReviewedDate === 'string' ? source.lastReviewedDate : null,
      lastResult: lastResult
    };
  }

  function isDue(progress, todayDateKey) {
    const entry = normalizeProgress(progress);
    if (entry.status === 'unlearned' || !entry.dueDateKey) return false;
    return entry.dueDateKey <= todayDateKey;
  }

  // Hàng đợi Hôm nay = từ đã học đến hạn lịch HOẶC đang bật Cần ôn sớm (union, không trùng).
  function isInTodayQueue(progress, todayDateKey) {
    const entry = normalizeProgress(progress);
    if (entry.status === 'unlearned') return false;
    if (entry.earlyReview) return true;
    return isDue(entry, todayDateKey);
  }

  function countDueQueue(itemsProgress, todayDateKey) {
    const today = resolveTodayKey(todayDateKey);
    const map = itemsProgress && typeof itemsProgress === 'object' ? itemsProgress : {};
    return Object.keys(map).filter(itemId => isInTodayQueue(map[itemId], today)).length;
  }

  // Thứ tự ưu tiên phiên ôn: Cần ôn sớm trước → quá hạn lâu nhất → đến hạn hôm nay.
  function pickReviewQueue(itemsProgress, todayDateKey, limit) {
    const today = resolveTodayKey(todayDateKey);
    const cap = typeof limit === 'number' && limit >= 0 ? limit : SESSION_LIMIT;
    const map = itemsProgress && typeof itemsProgress === 'object' ? itemsProgress : {};
    const ids = Object.keys(map).filter(itemId => isInTodayQueue(map[itemId], today));
    ids.sort(function (idA, idB) {
      const a = normalizeProgress(map[idA]);
      const b = normalizeProgress(map[idB]);
      if (a.earlyReview !== b.earlyReview) return a.earlyReview ? -1 : 1;
      const keyA = a.dueDateKey || '9999-12-31';
      const keyB = b.dueDateKey || '9999-12-31';
      if (keyA !== keyB) return keyA < keyB ? -1 : 1;
      if (idA === idB) return 0;
      return idA < idB ? -1 : 1;
    });
    return ids.slice(0, cap);
  }

  // ===== Chuyển bậc =====

  function nextIntervalOnCorrect(intervalDays) {
    const interval = INTERVALS.indexOf(intervalDays) >= 0 ? intervalDays : 0;
    return CORRECT_LADDER[interval];
  }

  function nextIntervalOnWrong(intervalDays) {
    const interval = INTERVALS.indexOf(intervalDays) >= 0 ? intervalDays : 0;
    return WRONG_LADDER[interval];
  }

  function _progressAt(intervalDays, todayDateKey, lastResult) {
    return {
      status: statusForInterval(intervalDays),
      intervalDays: intervalDays,
      dueDateKey: addDaysToDateKey(todayDateKey, intervalDays),
      earlyReview: false,
      lastReviewedDate: todayDateKey,
      lastResult: lastResult
    };
  }

  // Áp dụng một lượt ôn theo STATE-01. `correct`: boolean; `todayDateKey`: 'YYYY-MM-DD' | ms | Date.
  function applyReviewResult(progress, correct, todayDateKey) {
    const entry = normalizeProgress(progress);
    const today = resolveTodayKey(todayDateKey);
    const isCorrect = correct === true;
    const isEarlyReview = entry.earlyReview === true
      && entry.dueDateKey !== null
      && entry.dueDateKey > today;

    if (isEarlyReview) {
      // Ôn sớm đúng: giữ nguyên mốc + trạng thái, chỉ tắt cờ.
      if (isCorrect) {
        entry.earlyReview = false;
        entry.lastReviewedDate = today;
        entry.lastResult = 'correct';
        return entry;
      }
      // Ôn sớm sai: Thuộc lòng hạ thẳng về 7 ngày; Đang học hạ theo bảng.
      const interval = entry.intervalDays >= MASTERED_MIN_INTERVAL_DAYS
        ? 7
        : nextIntervalOnWrong(entry.intervalDays);
      return _progressAt(interval, today, 'wrong');
    }

    if (isCorrect) {
      // Lượt đến hạn đúng: mốc mới tính từ hôm nay, không cộng dồn ngày quá hạn.
      return _progressAt(nextIntervalOnCorrect(entry.intervalDays), today, 'correct');
    }
    return _progressAt(nextIntervalOnWrong(entry.intervalDays), today, 'wrong');
  }

  // Kết thúc buổi học mới: chỉ từ vượt qua thì unlearned → learning (1 ngày).
  function applyLearnResult(progress, todayDateKey) {
    const entry = normalizeProgress(progress);
    if (entry.status !== 'unlearned') return entry;
    return _progressAt(1, resolveTodayKey(todayDateKey), 'learned');
  }

  // ===== Chống ghi trùng phiên =====

  function _appendSessionId(ids, sessionId) {
    const next = (Array.isArray(ids) ? ids : []).concat([sessionId]);
    return next.length > COMMITTED_SESSION_LIMIT
      ? next.slice(next.length - COMMITTED_SESSION_LIMIT)
      : next;
  }

  function _normalizeState(state) {
    const source = state && typeof state === 'object' ? state : {};
    return {
      schemaVersion: 2,
      legacyResetDone: true,
      items: source.items && typeof source.items === 'object' ? source.items : {},
      committedSessionIds: Array.isArray(source.committedSessionIds)
        ? source.committedSessionIds.slice()
        : []
    };
  }

  function hasCommittedSession(state, sessionId) {
    const ids = _normalizeState(state).committedSessionIds;
    return Boolean(sessionId) && ids.indexOf(sessionId) >= 0;
  }

  // Ghi kết quả buổi học MỘT lần cho các từ đã vượt qua (FLOW-03).
  // itemId bị truyền trùng chỉ được áp dụng một lần (không nhảy bậc lặp).
  function commitLearnSession(state, payload) {
    const current = _normalizeState(state);
    const input = payload && typeof payload === 'object' ? payload : {};
    const sessionId = typeof input.sessionId === 'string' ? input.sessionId : '';
    const passedItemIds = Array.isArray(input.passedItemIds) ? input.passedItemIds : [];
    if (!sessionId || current.committedSessionIds.indexOf(sessionId) >= 0) {
      return { state: current, committed: false };
    }
    const today = resolveTodayKey(input.todayDateKey);
    const items = Object.assign({}, current.items);
    const seenIds = {};
    passedItemIds.forEach(itemId => {
      if (!itemId || seenIds[itemId]) return;
      seenIds[itemId] = true;
      items[itemId] = applyLearnResult(items[itemId], today);
    });
    return {
      state: {
        schemaVersion: 2,
        legacyResetDone: true,
        items: items,
        committedSessionIds: _appendSessionId(current.committedSessionIds, sessionId)
      },
      committed: true
    };
  }

  // Ghi kết quả phiên ôn MỘT lần ở câu cuối (FLOW-04). outcomes: [{ itemId, correct }].
  // itemId bị truyền trùng (lỗi đầu vào) chỉ tính lần xuất hiện đầu tiên — tránh nhảy bậc hai lần.
  function commitReviewSession(state, payload) {
    const current = _normalizeState(state);
    const input = payload && typeof payload === 'object' ? payload : {};
    const sessionId = typeof input.sessionId === 'string' ? input.sessionId : '';
    const outcomes = Array.isArray(input.outcomes) ? input.outcomes : [];
    if (!sessionId || current.committedSessionIds.indexOf(sessionId) >= 0) {
      return { state: current, committed: false };
    }
    const today = resolveTodayKey(input.todayDateKey);
    const items = Object.assign({}, current.items);
    const seenIds = {};
    outcomes.forEach(outcome => {
      if (!outcome || !outcome.itemId || seenIds[outcome.itemId]) return;
      seenIds[outcome.itemId] = true;
      items[outcome.itemId] = applyReviewResult(items[outcome.itemId], outcome.correct === true, today);
    });
    return {
      state: {
        schemaVersion: 2,
        legacyResetDone: true,
        items: items,
        committedSessionIds: _appendSessionId(current.committedSessionIds, sessionId)
      },
      committed: true
    };
  }

  function createSessionId(nowMs) {
    const stamp = typeof nowMs === 'number' ? nowMs : Date.now();
    return 'sess-' + stamp + '-' + Math.random().toString(36).slice(2, 8);
  }

  // ===== Quiz & đáp án nhiễu (JL-QIZ-01) =====

  function filterApproved(items) {
    return (Array.isArray(items) ? items : []).filter(item => item && item.approvalStatus === 'approved');
  }

  function normalizeCompareText(text) {
    return String(text === null || text === undefined ? '' : text).trim().toLowerCase();
  }

  function _hasKanji(item) {
    return Array.isArray(item.kanji) && item.kanji.length > 0;
  }

  function _kotaeDisplay(item) {
    return _hasKanji(item) && item.kana ? item.jp + ' (' + item.kana + ')' : item.jp;
  }

  function _kanaOf(item) {
    return item.kana || item.jp;
  }

  function _exampleHasWord(item) {
    return Boolean(item && item.example && typeof item.example.jp === 'string'
      && item.jp && item.example.jp.indexOf(item.jp) >= 0);
  }

  function questionTypesFor(item, options) {
    const opts = options && typeof options === 'object' ? options : {};
    const tts = opts.ttsAvailable === true;
    if (!item) return [];
    if (item.meaning === null) {
      const types = ['kana_to_romaji', 'romaji_to_kana'];
      if (tts) types.push('listen_to_kana');
      return types;
    }
    const types = ['jp_to_meaning', 'meaning_to_jp'];
    if (tts) types.push('listen_to_jp');
    if (_exampleHasWord(item)) types.push('fill_blank');
    return types;
  }

  function _questionBlueprint(item, type) {
    switch (type) {
      case 'jp_to_meaning':
        return {
          prompt: _kotaeDisplay(item),
          answer: item.meaning,
          answerOf: candidate => candidate.meaning
        };
      case 'meaning_to_jp':
        return {
          prompt: item.meaning,
          answer: _kotaeDisplay(item),
          answerOf: candidate => _kotaeDisplay(candidate)
        };
      case 'listen_to_jp':
        return {
          prompt: '🔊',
          answer: _kotaeDisplay(item),
          answerOf: candidate => _kotaeDisplay(candidate),
          audioText: item.jp
        };
      case 'fill_blank':
        return {
          prompt: item.example.jp.split(item.jp).join('____') + ' — ' + item.example.vi,
          answer: _kotaeDisplay(item),
          answerOf: candidate => _kotaeDisplay(candidate),
          secondary: item.example.vi
        };
      case 'kana_to_romaji':
        return {
          prompt: _kanaOf(item),
          answer: item.romaji,
          answerOf: candidate => candidate.romaji
        };
      case 'romaji_to_kana':
        return {
          prompt: item.romaji,
          answer: _kanaOf(item),
          answerOf: candidate => _kanaOf(candidate)
        };
      case 'listen_to_kana':
        return {
          prompt: '🔊',
          answer: _kanaOf(item),
          answerOf: candidate => _kanaOf(candidate),
          audioText: item.jp
        };
      default:
        return null;
    }
  }

  function shuffle(list, random) {
    const rng = typeof random === 'function' ? random : Math.random;
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  // 3 tầng nguồn nhiễu: cùng bài/category → khác bài cùng category → cùng tầng khác category.
  function buildDistractorTiers(item, pool) {
    const tiers = [[], [], []];
    const itemJp = normalizeCompareText(item.jp);
    const itemKana = normalizeCompareText(item.kana || '');
    (Array.isArray(pool) ? pool : []).forEach(candidate => {
      if (!candidate || candidate.id === item.id) return;
      if (candidate.tier !== item.tier) return;
      // Cùng mặt chữ/cách đọc với đáp án đúng = đồng nghĩa gây nhiều đáp án đúng → loại.
      if (normalizeCompareText(candidate.jp) === itemJp) return;
      if (itemKana && normalizeCompareText(candidate.kana || '') === itemKana) return;
      // Cùng nghĩa với từ đúng sẽ thành đáp án đúng thứ hai ở dạng `meaning_to_jp` → loại.
      if (item.meaning && candidate.meaning
        && normalizeCompareText(candidate.meaning) === normalizeCompareText(item.meaning)) return;
      const sameCategory = candidate.category === item.category;
      if (sameCategory && candidate.lessonId === item.lessonId) tiers[0].push(candidate);
      else if (sameCategory) tiers[1].push(candidate);
      else tiers[2].push(candidate);
    });
    return tiers;
  }

  function buildChoices(correctAnswer, tiers, answerOf, maxChoices, random) {
    const limit = typeof maxChoices === 'number' && maxChoices > 1 ? maxChoices : 4;
    const seen = {};
    const correctKey = normalizeCompareText(correctAnswer);
    seen[correctKey] = true;
    const distractors = [];
    for (let tierIndex = 0; tierIndex < tiers.length && distractors.length < limit - 1; tierIndex++) {
      const tier = tiers[tierIndex];
      for (let i = 0; i < tier.length && distractors.length < limit - 1; i++) {
        const text = answerOf(tier[i]);
        const key = normalizeCompareText(text);
        if (!key || seen[key]) continue;
        seen[key] = true;
        distractors.push(String(text));
      }
    }
    return shuffle([String(correctAnswer)].concat(distractors), random);
  }

  function _buildQuestionOfType(item, approvedPool, type, options, random) {
    const blueprint = _questionBlueprint(item, type);
    if (!blueprint || !blueprint.answer) return null;
    const tiers = buildDistractorTiers(item, approvedPool);
    const choices = buildChoices(blueprint.answer, tiers, blueprint.answerOf, options.maxChoices || 4, random);
    if (choices.length < 2) return null;
    return {
      type: type,
      itemId: item.id,
      prompt: blueprint.prompt,
      answer: String(blueprint.answer),
      choices: choices,
      answerIndex: choices.indexOf(String(blueprint.answer)),
      audioText: blueprint.audioText || null,
      secondary: blueprint.secondary || null,
      romajiHint: item.romaji
    };
  }

  // Dựng một câu quiz. Trả `null` khi mục chưa duyệt hoặc không dạng nào đủ đáp án nhiễu.
  // Khi không chỉ định `type`, tự chọn dạng hợp lệ và fallback sang dạng khác nếu thiếu nhiễu.
  function buildQuestion(item, pool, options) {
    if (!item || item.approvalStatus !== 'approved') return null;
    const opts = options && typeof options === 'object' ? options : {};
    const random = typeof opts.random === 'function' ? opts.random : Math.random;
    const approvedPool = filterApproved(Array.isArray(pool) ? pool : []);
    const available = questionTypesFor(item, { ttsAvailable: opts.ttsAvailable === true });
    if (available.length === 0) return null;
    let types;
    if (opts.type) {
      if (available.indexOf(opts.type) < 0) return null;
      types = [opts.type];
    } else {
      types = shuffle(available, random);
    }
    for (let i = 0; i < types.length; i++) {
      const question = _buildQuestionOfType(item, approvedPool, types[i], opts, random);
      if (question) return question;
    }
    return null;
  }

  return {
    INTERVALS: INTERVALS,
    MASTERED_MIN_INTERVAL_DAYS: MASTERED_MIN_INTERVAL_DAYS,
    SESSION_LIMIT: SESSION_LIMIT,
    COMMITTED_SESSION_LIMIT: COMMITTED_SESSION_LIMIT,

    getLocalDateKey: getLocalDateKey,
    parseDateKey: parseDateKey,
    addDaysToDateKey: addDaysToDateKey,

    statusForInterval: statusForInterval,
    createDefaultProgress: createDefaultProgress,
    normalizeProgress: normalizeProgress,

    isDue: isDue,
    isInTodayQueue: isInTodayQueue,
    countDueQueue: countDueQueue,
    pickReviewQueue: pickReviewQueue,

    nextIntervalOnCorrect: nextIntervalOnCorrect,
    nextIntervalOnWrong: nextIntervalOnWrong,
    applyReviewResult: applyReviewResult,
    applyLearnResult: applyLearnResult,

    hasCommittedSession: hasCommittedSession,
    commitLearnSession: commitLearnSession,
    commitReviewSession: commitReviewSession,
    createSessionId: createSessionId,

    filterApproved: filterApproved,
    normalizeCompareText: normalizeCompareText,
    questionTypesFor: questionTypesFor,
    buildDistractorTiers: buildDistractorTiers,
    buildChoices: buildChoices,
    buildQuestion: buildQuestion,
    shuffle: shuffle
  };
});
