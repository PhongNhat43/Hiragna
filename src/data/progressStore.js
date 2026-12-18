// src/data/progressStore.js
// H009 — Giai đoạn 1: lớp Progress (Tiến độ/Kana/Luyện tập) tách khỏi Content.
// - Key riêng: hiragna_h009_state_v1, schemaVersion: 1.
//   TUYỆT ĐỐI không ghi/đụng hiragna_vocab_state_v2 và hiragna_grammar_state_v1:
//   Vocab/Grammar được ĐỌC THẬT (read-only, parse JSON trực tiếp) để tính metrics.
// - Seed mặc định theo chốt Cổng 1: chỉ seed Profile/Kana/Stats (người học đang ở Bài 26 N4),
//   Vocab/Grammar giữ trống ở đây và lấy số thật từ hai storage kia khi tính metrics.
// - studySessions chỉ ghi nhận Kana quiz & Practice workshop (Luyện tập);
//   KHÔNG ghi vào SRS của Vocab/Grammar.
// - Mọi thao tác JSON/localStorage bọc try/catch; JSON hỏng → tự khôi phục mặc định.
// Chạy được cả Browser (window.HiragnaProgressStore) và Node (module.exports).

(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.HiragnaProgressStore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';

  const STATE_KEY = 'hiragna_h009_state_v1';
  const VOCAB_STATE_KEY = 'hiragna_vocab_state_v2';
  const GRAMMAR_STATE_KEY = 'hiragna_grammar_state_v1';
  const SCHEMA_VERSION = 1;

  // Nhãn bài chuẩn cho Luyện tập (khớp contentStore.LESSONS) để chuẩn hóa key byLesson.
  const LESSON_LABEL_BY_NUMBER = {
    8: 'Bài 8 · Tính từ',
    9: 'Bài 9 · Sở thích',
    26: 'Bài 26 · Giải thích lý do'
  };

  // Tổng số ký tự mỗi bảng khi contentStore không nạp được (hiraganaData có 98 mục/bảng).
  const KANA_TOTAL_PER_SCRIPT_FALLBACK = 98;

  const memoryStorage = (function () {
    const map = new Map();
    return {
      getItem: function (key) { return map.has(key) ? map.get(key) : null; },
      setItem: function (key, value) { map.set(key, String(value)); },
      removeItem: function (key) { map.delete(key); },
      key: function (index) { return Array.from(map.keys())[index] || null; },
      get length() { return map.size; }
    };
  })();

  function resolveStorage(storage) {
    if (storage && typeof storage.getItem === 'function' && typeof storage.setItem === 'function') {
      return storage;
    }
    try {
      if (typeof localStorage !== 'undefined' && localStorage
        && typeof localStorage.getItem === 'function') {
        return localStorage;
      }
    } catch (error) {
      // localStorage bị chặn (private mode/security) → dùng bộ nhớ tạm.
    }
    return memoryStorage;
  }

  // ===== Ngày lịch địa phương YYYY-MM-DD =====

  function _pad2(value) {
    return value < 10 ? '0' + value : String(value);
  }

  function getLocalDateKey(nowMs) {
    const date = nowMs instanceof Date
      ? nowMs
      : new Date(typeof nowMs === 'number' ? nowMs : Date.now());
    return date.getFullYear() + '-' + _pad2(date.getMonth() + 1) + '-' + _pad2(date.getDate());
  }

  function resolveTodayKey(value) {
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
    return getLocalDateKey(value);
  }

  // ===== Seed mặc định (chốt Cổng 1: chỉ Profile/Kana/Stats) =====

  function _seedKanaProgress() {
    // Hiragana: thuộc toàn bộ hàng cơ bản (46 ký tự đầu của hiraganaData).
    const hiraganaBasic = (
      'あいうえおかきくけこさしすせそたちつてと'
      + 'なにぬねのはひふへほまみむめもやゆよらりるれろわをん'
    ).split('');
    // Katakana: thuộc các hàng cơ bản đầu (Nguyên âm, K, S, T, N, H — 30 ký tự).
    const katakanaBasic = (
      'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホ'
    ).split('');
    const hiragana = {};
    hiraganaBasic.forEach(char => { hiragana[char] = true; });
    const katakana = {};
    katakanaBasic.forEach(char => { katakana[char] = true; });
    return { hiragana: hiragana, katakana: katakana };
  }

  function createDefaultState() {
    return {
      schemaVersion: SCHEMA_VERSION,
      profiles: {
        level: 'N4',
        currentLesson: 26,
        completedLessons: 25,
        totalGoalLessons: 50,
        goalLabel: 'JLPT N4',
        daysThisWeek: 4
      },
      kanaProgress: _seedKanaProgress(),
      studySessions: {
        kana: { attempts: 12, correct: 10 },
        assembly: { attempts: 8, correct: 4 },
        byLesson: {
          'Bài 8 · Tính từ': { attempts: 4, correct: 2 },
          'Bài 9 · Sở thích': { attempts: 3, correct: 2 },
          'Bài 26 · Giải thích lý do': { attempts: 1, correct: 0 }
        }
      }
    };
  }

  // ===== Chuẩn hóa khi đọc/ghi: thiếu trường → bổ sung mặc định, sai kiểu → về mặc định =====

  function _isPlainObject(value) {
    return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
  }

  function _nonNegativeInt(value, fallback) {
    return typeof value === 'number' && isFinite(value) && value >= 0
      ? Math.floor(value)
      : fallback;
  }

  function _normalizeStats(value, fallback) {
    const source = _isPlainObject(value) ? value : {};
    const attempts = _nonNegativeInt(source.attempts, fallback.attempts);
    const correct = Math.min(
      _nonNegativeInt(source.correct, fallback.correct),
      attempts
    );
    return { attempts: attempts, correct: correct };
  }

  function _normalizeKanaMap(value) {
    const out = {};
    if (!_isPlainObject(value)) return out;
    Object.keys(value).forEach(char => {
      if (value[char] === true && typeof char === 'string' && char.length > 0) {
        out[char] = true;
      }
    });
    return out;
  }

  function _normalizeProfiles(value) {
    const defaults = createDefaultState().profiles;
    const source = _isPlainObject(value) ? value : {};
    return {
      level: typeof source.level === 'string' && source.level ? source.level : defaults.level,
      currentLesson: _nonNegativeInt(source.currentLesson, defaults.currentLesson),
      completedLessons: _nonNegativeInt(source.completedLessons, defaults.completedLessons),
      totalGoalLessons: _nonNegativeInt(source.totalGoalLessons, defaults.totalGoalLessons),
      goalLabel: typeof source.goalLabel === 'string' && source.goalLabel
        ? source.goalLabel
        : defaults.goalLabel,
      daysThisWeek: _nonNegativeInt(source.daysThisWeek, defaults.daysThisWeek)
    };
  }

  function _normalizeByLesson(value) {
    const defaults = createDefaultState().studySessions.byLesson;
    const out = {};
    Object.keys(defaults).forEach(label => {
      out[label] = _normalizeStats(
        _isPlainObject(value) ? value[label] : null,
        defaults[label]
      );
    });
    if (_isPlainObject(value)) {
      Object.keys(value).forEach(label => {
        if (!Object.prototype.hasOwnProperty.call(out, label)) {
          out[label] = _normalizeStats(value[label], { attempts: 0, correct: 0 });
        }
      });
    }
    return out;
  }

  function _normalizeState(raw) {
    if (!_isPlainObject(raw)) return null;
    if (raw.schemaVersion !== SCHEMA_VERSION) return null;
    const defaults = createDefaultState();
    const kanaSource = _isPlainObject(raw.kanaProgress) ? raw.kanaProgress : {};
    const sessionsSource = _isPlainObject(raw.studySessions) ? raw.studySessions : {};
    return {
      schemaVersion: SCHEMA_VERSION,
      profiles: _normalizeProfiles(raw.profiles),
      kanaProgress: {
        hiragana: _normalizeKanaMap(kanaSource.hiragana),
        katakana: _normalizeKanaMap(kanaSource.katakana)
      },
      studySessions: {
        kana: _normalizeStats(sessionsSource.kana, defaults.studySessions.kana),
        assembly: _normalizeStats(sessionsSource.assembly, defaults.studySessions.assembly),
        byLesson: _normalizeByLesson(sessionsSource.byLesson)
      }
    };
  }

  // Đọc state H009; thiếu/hỏng/sai version → state seed mặc định + ghi lại đúng key H009.
  // Chỉ ghi key hiragna_h009_state_v1 — không bao giờ chạm hai key Vocab/Grammar.
  function loadState(storage) {
    const store = resolveStorage(storage);
    let raw = null;
    try { raw = store.getItem(STATE_KEY); } catch (error) { raw = null; }
    let parsed = null;
    if (raw !== null && raw !== undefined) {
      try { parsed = JSON.parse(raw); } catch (error) { parsed = null; }
    }
    const normalized = _normalizeState(parsed);
    if (normalized) return normalized;
    const fresh = createDefaultState();
    saveState(fresh, store);
    return fresh;
  }

  // Ghi state H009; trả false (không ném lỗi) khi storage đầy/bị chặn.
  function saveState(state, storage) {
    const store = resolveStorage(storage);
    const normalized = _normalizeState(
      _isPlainObject(state) ? Object.assign({}, state, { schemaVersion: SCHEMA_VERSION }) : null
    ) || createDefaultState();
    try {
      store.setItem(STATE_KEY, JSON.stringify(normalized));
      return true;
    } catch (error) {
      return false;
    }
  }

  // ===== Kana: nhận diện bảng chữ theo ký tự & toggle "đã thuộc" =====

  function scriptOfKana(kana) {
    if (typeof kana !== 'string' || kana.length === 0) return null;
    const code = kana.charCodeAt(0);
    // Hiragana: ぁ-ん (U+3041–U+3093) + Ưu tiên theo ký tự đầu; âm ghép bắt đầu bằng ký tự gốc.
    if (code >= 0x3040 && code <= 0x309f) return 'hiragana';
    // Katakana: ァ-ヶ (U+30A1–U+30F6) + ー (U+30FC).
    if ((code >= 0x30a0 && code <= 0x30ff) || code === 0x30fc) return 'katakana';
    return null;
  }

  function isKanaLearned(kana, script, storage) {
    const resolvedScript = (script === 'hiragana' || script === 'katakana')
      ? script
      : scriptOfKana(kana);
    if (!resolvedScript || typeof kana !== 'string' || !kana) return false;
    const state = loadState(storage);
    return state.kanaProgress[resolvedScript][kana] === true;
  }

  // Bật/tắt cờ "đã thuộc" cho một ký tự; lưu ngay. script tự suy ra từ ký tự khi không truyền.
  function toggleKanaLearned(kana, script, storage) {
    const resolvedScript = (script === 'hiragana' || script === 'katakana')
      ? script
      : scriptOfKana(kana);
    const state = loadState(storage);
    if (!resolvedScript || typeof kana !== 'string' || !kana) {
      return { script: resolvedScript, kana: kana, learned: false };
    }
    const bucket = Object.assign({}, state.kanaProgress[resolvedScript]);
    const learned = bucket[kana] !== true;
    if (learned) bucket[kana] = true;
    else delete bucket[kana];
    const next = Object.assign({}, state, {
      kanaProgress: Object.assign({}, state.kanaProgress, { [resolvedScript]: bucket })
    });
    saveState(next, storage);
    return { script: resolvedScript, kana: kana, learned: learned };
  }

  // ===== Ghi nhận phiên học Kana / Luyện tập (KHÔNG ghi SRS Vocab/Grammar) =====

  function _splitLastStorageArg(args) {
    const last = args[args.length - 1];
    if (last && typeof last === 'object'
      && typeof last.getItem === 'function' && typeof last.setItem === 'function') {
      return last;
    }
    return undefined;
  }

  // recordKanaAttempt({ kana?, script?, correct }, storage?)
  // recordKanaAttempt(correctBoolean, storage?) — dạng ngắn khi quiz không kèm ký tự.
  // Trả stats kana sau khi ghi: { attempts, correct }. Đúng + có kana → đánh dấu đã thuộc.
  function recordKanaAttempt() {
    const args = Array.prototype.slice.call(arguments);
    const storage = _splitLastStorageArg(args);
    const payload = args[0];
    let kana = null;
    let script = null;
    let correct = false;
    if (typeof payload === 'boolean') {
      correct = payload;
    } else if (_isPlainObject(payload)) {
      correct = payload.correct === true;
      if (typeof payload.kana === 'string' && payload.kana) kana = payload.kana;
      if (payload.script === 'hiragana' || payload.script === 'katakana') {
        script = payload.script;
      }
    }
    const state = loadState(storage);
    const kanaStats = {
      attempts: state.studySessions.kana.attempts + 1,
      correct: state.studySessions.kana.correct + (correct ? 1 : 0)
    };
    let kanaProgress = state.kanaProgress;
    if (correct && kana) {
      const resolvedScript = script || scriptOfKana(kana);
      if (resolvedScript) {
        const bucket = Object.assign({}, kanaProgress[resolvedScript]);
        bucket[kana] = true;
        kanaProgress = Object.assign({}, kanaProgress, { [resolvedScript]: bucket });
      }
    }
    const next = Object.assign({}, state, {
      kanaProgress: kanaProgress,
      studySessions: Object.assign({}, state.studySessions, { kana: kanaStats })
    });
    saveState(next, storage);
    return { attempts: kanaStats.attempts, correct: kanaStats.correct };
  }

  // Chuẩn hóa bài Luyện tập về nhãn chuẩn: nhận số (8), id ('lesson_8') hoặc nhãn ('Bài 8 · ...').
  function normalizeLessonLabel(lesson) {
    if (typeof lesson === 'number' && LESSON_LABEL_BY_NUMBER[lesson]) {
      return LESSON_LABEL_BY_NUMBER[lesson];
    }
    if (typeof lesson === 'string' && lesson) {
      const match = /(\d+)/.exec(lesson);
      if (match && LESSON_LABEL_BY_NUMBER[Number(match[1])]) {
        return LESSON_LABEL_BY_NUMBER[Number(match[1])];
      }
      return lesson;
    }
    return null;
  }

  // recordPracticeAttempt({ lesson, skill?, correct }, storage?)
  // Cộng attempts/correct vào bucket skill ('assembly' mặc định; 'kana' nếu skill === 'kana')
  // và vào byLesson[lesson]. Trả thống kê của bài sau khi ghi.
  function recordPracticeAttempt() {
    const args = Array.prototype.slice.call(arguments);
    const storage = _splitLastStorageArg(args);
    const payload = _isPlainObject(args[0]) ? args[0] : {};
    const label = normalizeLessonLabel(payload.lesson);
    const correct = payload.correct === true;
    const bucketName = payload.skill === 'kana' ? 'kana' : 'assembly';
    const state = loadState(storage);
    const bucket = state.studySessions[bucketName];
    const nextBucket = {
      attempts: bucket.attempts + 1,
      correct: bucket.correct + (correct ? 1 : 0)
    };
    let byLesson = state.studySessions.byLesson;
    let lessonStats = null;
    if (label) {
      const current = byLesson[label] || { attempts: 0, correct: 0 };
      lessonStats = {
        attempts: current.attempts + 1,
        correct: current.correct + (correct ? 1 : 0)
      };
      byLesson = Object.assign({}, byLesson, { [label]: lessonStats });
    }
    const next = Object.assign({}, state, {
      studySessions: Object.assign({}, state.studySessions, {
        [bucketName]: nextBucket,
        byLesson: byLesson
      })
    });
    saveState(next, storage);
    return lessonStats || { attempts: 0, correct: 0 };
  }

  // ===== Đọc THẬT tiến độ Vocab/Grammar (read-only, không qua loadState của chúng) =====

  function _readRawStateItems(store, key) {
    let raw = null;
    try { raw = store.getItem(key); } catch (error) { return {}; }
    if (raw === null || raw === undefined) return {};
    let parsed = null;
    try { parsed = JSON.parse(raw); } catch (error) { return {}; }
    if (!_isPlainObject(parsed) || !_isPlainObject(parsed.items)) return {};
    return parsed.items;
  }

  // SRS thuần để chuẩn hóa trạng thái/đến hạn; thiếu thì dùng logic dự phòng tối thiểu.
  function _loadVocabSrs() {
    if (root && root.HiragnaVocabSrs) return root.HiragnaVocabSrs;
    if (typeof module === 'object' && module.exports && typeof require === 'function') {
      try { return require('../vocabSrs.js'); } catch (error) { return null; }
    }
    return null;
  }

  function _loadGrammarSrs() {
    if (root && root.HiragnaGrammarSrs) return root.HiragnaGrammarSrs;
    if (typeof module === 'object' && module.exports && typeof require === 'function') {
      try { return require('../grammarSrs.js'); } catch (error) { return null; }
    }
    return null;
  }

  function _loadContentStore() {
    if (root && root.HiragnaContentStore) return root.HiragnaContentStore;
    if (typeof module === 'object' && module.exports && typeof require === 'function') {
      try { return require('./contentStore.js'); } catch (error) { return null; }
    }
    return null;
  }

  const SRS_INTERVALS = [1, 3, 7, 14, 30];

  function _fallbackStatus(entry) {
    const source = _isPlainObject(entry) ? entry : {};
    if (storedStatusValid(source.status)) return source.status;
    const interval = SRS_INTERVALS.indexOf(source.intervalDays) >= 0 ? source.intervalDays : 0;
    if (interval === 0) return 'unlearned';
    return interval >= 14 ? 'mastered' : 'learning';
  }

  function storedStatusValid(status) {
    return status === 'unlearned' || status === 'learning' || status === 'mastered';
  }

  function _fallbackVocabDue(entry, today) {
    const status = _fallbackStatus(entry);
    if (status === 'unlearned') return false;
    if (_isPlainObject(entry) && entry.earlyReview === true) return true;
    return _isPlainObject(entry) && typeof entry.dueDateKey === 'string'
      && entry.dueDateKey <= today;
  }

  function _fallbackGrammarDue(entry, today) {
    if (_fallbackStatus(entry) === 'unlearned') return false;
    return _isPlainObject(entry) && typeof entry.dueDateKey === 'string'
      && entry.dueDateKey <= today;
  }

  function _countSrsMetrics(items, today, srs, countDueFn, kind) {
    const map = _isPlainObject(items) ? items : {};
    const ids = Object.keys(map);
    let learned = 0;
    let mastered = 0;
    let due = 0;
    ids.forEach(id => {
      const status = srs && typeof srs.normalizeProgress === 'function'
        ? srs.normalizeProgress(map[id]).status
        : _fallbackStatus(map[id]);
      if (status !== 'unlearned') learned++;
      if (status === 'mastered') mastered++;
    });
    if (srs && typeof countDueFn === 'function') {
      due = countDueFn(map, today);
    } else if (kind === 'grammar') {
      due = ids.filter(id => _fallbackGrammarDue(map[id], today)).length;
    } else {
      // Vocab: quy tắc union gồm cờ Cần ôn sớm (grammar không có cờ này nên không ảnh hưởng).
      due = ids.filter(id => _fallbackVocabDue(map[id], today)).length;
    }
    return { stateCount: ids.length, learned: learned, mastered: mastered, due: due };
  }

  function _percent(part, total) {
    if (!total || total <= 0) return 0;
    return Math.round((part / total) * 100);
  }

  function _kanaTotals() {
    const content = _loadContentStore();
    if (content && typeof content.getKanaRows === 'function') {
      try {
        const count = tab => content.getKanaRows(tab)
          .reduce((sum, row) => sum + (row.items ? row.items.length : 0), 0);
        const hiragana = count('hiragana');
        const katakana = count('katakana');
        if (hiragana > 0 && katakana > 0) {
          return { hiragana: hiragana, katakana: katakana, total: hiragana + katakana };
        }
      } catch (error) { /* rơi xuống fallback */ }
    }
    return {
      hiragana: KANA_TOTAL_PER_SCRIPT_FALLBACK,
      katakana: KANA_TOTAL_PER_SCRIPT_FALLBACK,
      total: KANA_TOTAL_PER_SCRIPT_FALLBACK * 2
    };
  }

  function _contentTotals(fallbackVocab, fallbackGrammar) {
    const content = _loadContentStore();
    if (!content) return { vocab: fallbackVocab, grammar: fallbackGrammar };
    let vocab = fallbackVocab;
    let grammar = fallbackGrammar;
    try {
      if (typeof content.getVocabularyList === 'function') {
        const list = content.getVocabularyList();
        if (Array.isArray(list) && list.length > 0) vocab = list.length;
      }
    } catch (error) { /* giữ fallback */ }
    try {
      if (typeof content.getGrammarPatterns === 'function') {
        const patterns = content.getGrammarPatterns();
        if (Array.isArray(patterns) && patterns.length > 0) grammar = patterns.length;
      }
    } catch (error) { /* giữ fallback */ }
    return { vocab: vocab, grammar: grammar };
  }

  // getComputedMetrics(storage?, todayDateKey?)
  // getComputedMetrics({ storage?, todayDateKey? })
  // Đọc trực tiếp state Vocab/Grammar thật từ cùng storage (read-only) + state H009:
  // trả vTotal/vLearned/vMastered/vDue, gTotal/gLearned/gMastered/gDue,
  // totalDue = vDue + gDue, kanaDone/kanaTotal, radar 4 kỹ năng (skills) và byLesson.
  function getComputedMetrics(storageOrOptions, todayDateKeyArg) {
    let storage = storageOrOptions;
    let today = todayDateKeyArg;
    if (_isPlainObject(storageOrOptions)
      && !(typeof storageOrOptions.getItem === 'function'
        && typeof storageOrOptions.setItem === 'function')) {
      storage = storageOrOptions.storage;
      if (today === undefined) today = storageOrOptions.todayDateKey;
    }
    const store = resolveStorage(storage);
    const todayKey = resolveTodayKey(today);

    const state = loadState(store);
    const vocabItems = _readRawStateItems(store, VOCAB_STATE_KEY);
    const grammarItems = _readRawStateItems(store, GRAMMAR_STATE_KEY);

    const vocabSrs = _loadVocabSrs();
    const grammarSrs = _loadGrammarSrs();
    const vocabCount = _countSrsMetrics(
      vocabItems,
      todayKey,
      vocabSrs,
      vocabSrs && typeof vocabSrs.countDueQueue === 'function'
        ? (items, t) => vocabSrs.countDueQueue(items, t)
        : null,
      'vocab'
    );
    const grammarCount = _countSrsMetrics(
      grammarItems,
      todayKey,
      grammarSrs,
      grammarSrs && typeof grammarSrs.countDue === 'function'
        ? (items, t) => grammarSrs.countDue(items, t)
        : null,
      'grammar'
    );

    const totals = _contentTotals(vocabCount.stateCount, grammarCount.stateCount);
    const kana = _kanaTotals();
    const kanaDoneRaw = Object.keys(state.kanaProgress.hiragana).length
      + Object.keys(state.kanaProgress.katakana).length;
    const kanaDone = Math.min(kanaDoneRaw, kana.total);

    const assembly = state.studySessions.assembly;
    const byLesson = {};
    Object.keys(state.studySessions.byLesson).forEach(label => {
      const stats = state.studySessions.byLesson[label];
      byLesson[label] = {
        attempts: stats.attempts,
        correct: stats.correct,
        percent: _percent(stats.correct, stats.attempts)
      };
    });

    return {
      todayDateKey: todayKey,
      profiles: Object.assign({}, state.profiles),
      vTotal: totals.vocab,
      vLearned: vocabCount.learned,
      vMastered: vocabCount.mastered,
      vDue: vocabCount.due,
      gTotal: totals.grammar,
      gLearned: grammarCount.learned,
      gMastered: grammarCount.mastered,
      gDue: grammarCount.due,
      totalDue: vocabCount.due + grammarCount.due,
      kanaDone: kanaDone,
      kanaTotal: kana.total,
      skills: {
        vocab: {
          learned: vocabCount.learned,
          mastered: vocabCount.mastered,
          total: totals.vocab,
          percent: _percent(vocabCount.learned, totals.vocab)
        },
        grammar: {
          learned: grammarCount.learned,
          mastered: grammarCount.mastered,
          total: totals.grammar,
          percent: _percent(grammarCount.learned, totals.grammar)
        },
        assembly: {
          attempts: assembly.attempts,
          correct: assembly.correct,
          percent: _percent(assembly.correct, assembly.attempts)
        },
        kana: {
          done: kanaDone,
          total: kana.total,
          percent: _percent(kanaDone, kana.total)
        }
      },
      byLesson: byLesson
    };
  }

  return {
    STATE_KEY: STATE_KEY,
    VOCAB_STATE_KEY: VOCAB_STATE_KEY,
    GRAMMAR_STATE_KEY: GRAMMAR_STATE_KEY,
    SCHEMA_VERSION: SCHEMA_VERSION,
    memoryStorage: memoryStorage,

    resolveStorage: resolveStorage,
    createDefaultState: createDefaultState,
    loadState: loadState,
    saveState: saveState,

    scriptOfKana: scriptOfKana,
    isKanaLearned: isKanaLearned,
    toggleKanaLearned: toggleKanaLearned,

    recordKanaAttempt: recordKanaAttempt,
    recordPracticeAttempt: recordPracticeAttempt,
    normalizeLessonLabel: normalizeLessonLabel,

    getComputedMetrics: getComputedMetrics,
    getLocalDateKey: getLocalDateKey
  };
});
