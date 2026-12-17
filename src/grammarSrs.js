// src/grammarSrs.js
// H007 — SRS & quiz thuần (UMD-lite) cho module Học ngữ pháp Lego.
// Không chạm DOM, không đọc localStorage: mọi hàm nhận/trả object thuần để unit test Node.
// - Thang bậc: 1-3-7-14-30 ngày; đúng lên bậc (30 giữ 30), sai hạ 30→7, 14→3, 7→3, 3→1, 1→1.
// - Ngày lịch địa phương YYYY-MM-DD (getLocalDateKey / addDaysToDateKey).
// - Trộn đáp án & chọn câu hỗ trợ seed/rng xác định (createSeededRng — Mulberry32) cho test.
// - Chốt phiên 1 lần cuối phiên, idempotent theo sessionId:
//   commitDetailPractice (mẫu unlearned → mốc 1 ngày; đã học giữ nguyên lịch),
//   commitReviewSession (tối đa 5 mẫu đến hạn — qua pickReviewQueue).
//   Thoát giữa chừng thì không gọi commit → không ghi SRS.
//
// Chạy được ở cả hai môi trường:
// - Trình duyệt: window.HiragnaGrammarSrs
// - Node: module.exports (dùng cho node --test)

(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.HiragnaGrammarSrs = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const INTERVALS = [1, 3, 7, 14, 30];
  const MASTERED_MIN_INTERVAL_DAYS = 14;
  const SESSION_LIMIT = 5;
  const COMMITTED_SESSION_LIMIT = 50;
  const SCHEMA_VERSION = 1;

  const CORRECT_LADDER = { 0: 1, 1: 3, 3: 7, 7: 14, 14: 30, 30: 30 };
  const WRONG_LADDER = { 30: 7, 14: 3, 7: 3, 3: 1, 1: 1, 0: 1 };

  const STATUSES = ['unlearned', 'learning', 'mastered'];
  const SCRIPT_MODES = ['kana', 'furi', 'kanji'];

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
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    return { year: Number(match[1]), month: month, day: day };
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

  // ===== RNG xác định theo seed (Mulberry32) — phục vụ unit test =====

  function _hashSeed(seed) {
    if (typeof seed === 'number' && isFinite(seed)) return Math.floor(seed) >>> 0;
    const text = String(seed === null || seed === undefined ? '' : seed);
    let hash = 2166136261 >>> 0;
    for (let i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  function createSeededRng(seed) {
    let state = _hashSeed(seed === undefined ? 0 : seed) || 1;
    return function () {
      state = (state + 0x6D2B79F5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Chấp nhận: hàm rng | seed (số/chuỗi) | options { rng?, seed? } | undefined → Math.random.
  function resolveRng(option) {
    if (typeof option === 'function') return option;
    if (typeof option === 'number' || typeof option === 'string') return createSeededRng(option);
    if (option && typeof option === 'object') {
      if (typeof option.rng === 'function') return option.rng;
      if (option.seed !== undefined) return createSeededRng(option.seed);
    }
    return Math.random;
  }

  function shuffle(list, random) {
    const rng = resolveRng(random);
    const out = (Array.isArray(list) ? list : []).slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  // ===== Trạng thái học của một mẫu =====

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
      lastReviewedDate: null,
      lastResult: null
    };
  }

  // Chuẩn hóa: intervalDays ngoài thang → 0; status suy ra từ intervalDays
  // (unlearned=0, learning∈{1,3,7}, mastered∈{14,30}) để giữ bất biến của Spec.
  function normalizeProgress(progress) {
    const source = progress && typeof progress === 'object' ? progress : {};
    const intervalDays = INTERVALS.indexOf(source.intervalDays) >= 0 ? source.intervalDays : 0;
    const lastResult = ['correct', 'wrong', 'learned'].indexOf(source.lastResult) >= 0
      ? source.lastResult
      : null;
    return {
      status: statusForInterval(intervalDays),
      intervalDays: intervalDays,
      dueDateKey: typeof source.dueDateKey === 'string' && parseDateKey(source.dueDateKey)
        ? source.dueDateKey
        : null,
      lastReviewedDate: typeof source.lastReviewedDate === 'string' && parseDateKey(source.lastReviewedDate)
        ? source.lastReviewedDate
        : null,
      lastResult: lastResult
    };
  }

  function isDue(progress, todayDateKey) {
    const entry = normalizeProgress(progress);
    if (entry.status === 'unlearned' || !entry.dueDateKey) return false;
    return entry.dueDateKey <= resolveTodayKey(todayDateKey);
  }

  function countDue(progressMap, todayDateKey) {
    const today = resolveTodayKey(todayDateKey);
    const map = progressMap && typeof progressMap === 'object' ? progressMap : {};
    return Object.keys(map).filter(id => isDue(map[id], today)).length;
  }

  // Hàng đợi ôn: chỉ mẫu đã học (status != unlearned) có dueDateKey <= today,
  // quá hạn lâu nhất trước, tối đa `limit` (mặc định 5). Không bù mẫu chưa đến hạn.
  function pickReviewQueue(progressMap, todayDateKey, limit) {
    const today = resolveTodayKey(todayDateKey);
    const cap = typeof limit === 'number' && limit >= 0 ? limit : SESSION_LIMIT;
    const map = progressMap && typeof progressMap === 'object' ? progressMap : {};
    const ids = Object.keys(map).filter(id => isDue(map[id], today));
    ids.sort(function (idA, idB) {
      const keyA = normalizeProgress(map[idA]).dueDateKey || '9999-12-31';
      const keyB = normalizeProgress(map[idB]).dueDateKey || '9999-12-31';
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
      lastReviewedDate: todayDateKey,
      lastResult: lastResult
    };
  }

  // Một lượt ôn đến hạn: đúng lên bậc, sai hạ bậc; mốc mới tính từ hôm nay.
  function applyReviewResult(progress, correct, todayDateKey) {
    const entry = normalizeProgress(progress);
    const today = resolveTodayKey(todayDateKey);
    if (correct === true) {
      return _progressAt(nextIntervalOnCorrect(entry.intervalDays), today, 'correct');
    }
    return _progressAt(nextIntervalOnWrong(entry.intervalDays), today, 'wrong');
  }

  // Hoàn tất luyện từ chi tiết lần đầu: unlearned → learning mốc 1 ngày.
  // Mẫu đã học: giữ NGUYÊN toàn bộ entry (không nâng khống bậc, không đổi lịch).
  function applyLearnResult(progress, todayDateKey) {
    const entry = normalizeProgress(progress);
    if (entry.status !== 'unlearned') return entry;
    return _progressAt(1, resolveTodayKey(todayDateKey), 'learned');
  }

  // ===== Dựng câu quiz đục lỗ (hỗ trợ seed/rng xác định cho test) =====

  function _toQuestion(pattern, quiz, rng) {
    return {
      quizId: quiz.id,
      grammarId: pattern.id,
      before: quiz.before,
      after: quiz.after,
      vi: quiz.vi,
      options: quiz.options,
      shuffledOptions: shuffle(quiz.options, rng),
      answer: quiz.answer,
      romajiAnswer: quiz.romajiAnswer,
      why: quiz.why
    };
  }

  // Quiz luyện từ chi tiết: mọi câu của mẫu, chỉ trộn vị trí options.
  function buildDetailQuiz(pattern, rngOption) {
    if (!pattern || !Array.isArray(pattern.quizzes)) return [];
    const rng = resolveRng(rngOption);
    return pattern.quizzes.map(quiz => _toQuestion(pattern, quiz, rng));
  }

  // Quiz ôn tập: mỗi mẫu đến hạn (tối đa 5) chọn 1 câu theo rng, trộn options theo rng.
  // `patterns`: mảng mẫu ngữ pháp. Không đổi trạng thái SRS (chỉ chốt ở commitReviewSession).
  function buildReviewQuiz(patterns, progressMap, todayDateKey, rngOption, limit) {
    const list = Array.isArray(patterns) ? patterns : [];
    const byId = {};
    list.forEach(pattern => { if (pattern && pattern.id) byId[pattern.id] = pattern; });
    const rng = resolveRng(rngOption);
    return pickReviewQueue(progressMap, todayDateKey, limit)
      .map(id => byId[id])
      .filter(pattern => pattern && Array.isArray(pattern.quizzes) && pattern.quizzes.length > 0)
      .map(pattern => {
        const quiz = pattern.quizzes[Math.floor(rng() * pattern.quizzes.length)];
        return _toQuestion(pattern, quiz, rng);
      });
  }

  // ===== State & chốt phiên (idempotent theo sessionId) =====

  function _normalizeState(state) {
    const source = state && typeof state === 'object' ? state : {};
    const committed = Array.isArray(source.committedSessionIds)
      ? source.committedSessionIds.filter(id => typeof id === 'string')
      : [];
    return {
      schemaVersion: SCHEMA_VERSION,
      scriptMode: SCRIPT_MODES.indexOf(source.scriptMode) >= 0 ? source.scriptMode : 'kana',
      showRomaji: typeof source.showRomaji === 'boolean' ? source.showRomaji : true,
      items: source.items && typeof source.items === 'object' && !Array.isArray(source.items)
        ? source.items
        : {},
      committedSessionIds: committed.length > COMMITTED_SESSION_LIMIT
        ? committed.slice(committed.length - COMMITTED_SESSION_LIMIT)
        : committed
    };
  }

  function hasCommittedSession(state, sessionId) {
    return Boolean(sessionId) && _normalizeState(state).committedSessionIds.indexOf(sessionId) >= 0;
  }

  function _appendSessionId(ids, sessionId) {
    const next = (Array.isArray(ids) ? ids : []).concat([sessionId]);
    return next.length > COMMITTED_SESSION_LIMIT
      ? next.slice(next.length - COMMITTED_SESSION_LIMIT)
      : next;
  }

  function createSessionId(nowMs) {
    const stamp = typeof nowMs === 'number' ? nowMs : Date.now();
    return 'gsess-' + stamp + '-' + Math.random().toString(36).slice(2, 8);
  }

  // Chốt luyện tập từ chi tiết MỘT lần (chỉ gọi khi hoàn thành trọn phiên).
  // Mẫu unlearned → learning/1 ngày/due=today+1/lastResult='learned';
  // mẫu đã học giữ nguyên lịch SRS. Idempotent theo sessionId.
  function commitDetailPractice(state, patternId, todayDateKey, sessionId) {
    const current = _normalizeState(state);
    if (!patternId || !sessionId || current.committedSessionIds.indexOf(sessionId) >= 0) {
      return { state: current, committed: false };
    }
    const today = resolveTodayKey(todayDateKey);
    const items = Object.assign({}, current.items);
    items[patternId] = applyLearnResult(items[patternId], today);
    return {
      state: Object.assign({}, current, {
        items: items,
        committedSessionIds: _appendSessionId(current.committedSessionIds, sessionId)
      }),
      committed: true
    };
  }

  // Chốt phiên Ôn tập MỘT lần ở câu cuối. `results`: [{ grammarId|patternId|id, correct|ok }].
  // Nhiều kết quả cùng một mẫu được tổng hợp bằng AND (allOk) và áp dụng đúng 1 lần.
  // Idempotent theo sessionId.
  function commitReviewSession(state, results, todayDateKey, sessionId) {
    const current = _normalizeState(state);
    if (!sessionId || current.committedSessionIds.indexOf(sessionId) >= 0) {
      return { state: current, committed: false };
    }
    const today = resolveTodayKey(todayDateKey);
    const grouped = {};
    (Array.isArray(results) ? results : []).forEach(result => {
      if (!result || typeof result !== 'object') return;
      const id = result.grammarId || result.patternId || result.id;
      if (!id) return;
      const ok = result.correct === true || result.ok === true;
      grouped[id] = grouped[id] === undefined ? ok : (grouped[id] && ok);
    });
    const items = Object.assign({}, current.items);
    Object.keys(grouped).forEach(id => {
      items[id] = applyReviewResult(items[id], grouped[id], today);
    });
    return {
      state: Object.assign({}, current, {
        items: items,
        committedSessionIds: _appendSessionId(current.committedSessionIds, sessionId)
      }),
      committed: true
    };
  }

  return {
    INTERVALS: INTERVALS,
    MASTERED_MIN_INTERVAL_DAYS: MASTERED_MIN_INTERVAL_DAYS,
    SESSION_LIMIT: SESSION_LIMIT,
    COMMITTED_SESSION_LIMIT: COMMITTED_SESSION_LIMIT,
    SCHEMA_VERSION: SCHEMA_VERSION,
    STATUSES: STATUSES,
    SCRIPT_MODES: SCRIPT_MODES,

    getLocalDateKey: getLocalDateKey,
    parseDateKey: parseDateKey,
    addDaysToDateKey: addDaysToDateKey,
    resolveTodayKey: resolveTodayKey,

    createSeededRng: createSeededRng,
    resolveRng: resolveRng,
    shuffle: shuffle,

    statusForInterval: statusForInterval,
    createDefaultProgress: createDefaultProgress,
    normalizeProgress: normalizeProgress,

    isDue: isDue,
    countDue: countDue,
    pickReviewQueue: pickReviewQueue,

    nextIntervalOnCorrect: nextIntervalOnCorrect,
    nextIntervalOnWrong: nextIntervalOnWrong,
    applyReviewResult: applyReviewResult,
    applyLearnResult: applyLearnResult,

    buildDetailQuiz: buildDetailQuiz,
    buildReviewQuiz: buildReviewQuiz,

    hasCommittedSession: hasCommittedSession,
    createSessionId: createSessionId,
    commitDetailPractice: commitDetailPractice,
    commitReviewSession: commitReviewSession
  };
});
