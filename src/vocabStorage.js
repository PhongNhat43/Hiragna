// src/vocabStorage.js
// H002 — Lớp lưu trữ tiến độ Học từ vựng (localStorage v2 + reset dữ liệu legacy).
// - Key mới: hiragna_vocab_state_v2 với schemaVersion: 2 (SPEC-VOCAB-PILOT DATA-02/03).
// - Lần đầu (hoặc state hỏng/sai version): xóa sạch hiragna_vocab_srs, hiragna_vocab_settings
//   và bucket `vocab` trong hiragna_item_stats; giữ nguyên các key legacy khác
//   (hiragna_progress, hiragna_weak_items, hiragna_daily_lessons...).
// - Không migration/backup/tương thích ngược; mọi thao tác JSON đều bọc try/catch.
// - Chạy được ở trình duyệt (window.HiragnaVocabStorage) và Node (module.exports).

(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.HiragnaVocabStorage = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';

  const srs = (typeof module === 'object' && module.exports)
    ? require('./vocabSrs.js')
    : (root ? root.HiragnaVocabSrs : null);

  const STATE_KEY = 'hiragna_vocab_state_v2';
  const SCHEMA_VERSION = 2;
  const LEGACY_KEYS = ['hiragna_vocab_srs', 'hiragna_vocab_settings'];
  const ITEM_STATS_KEY = 'hiragna_item_stats';
  const LEGACY_VOCAB_BUCKET = 'vocab';
  const COMMITTED_SESSION_LIMIT = 50;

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

  function _srs() {
    if (!srs) throw new Error('vocabStorage: thiếu vocabSrs (sai thứ tự <script>)');
    return srs;
  }

  function createDefaultState() {
    return {
      schemaVersion: SCHEMA_VERSION,
      legacyResetDone: true,
      items: {},
      committedSessionIds: []
    };
  }

  // Xóa đúng 3 nguồn dữ liệu học từ vựng cũ, giữ mọi key legacy khác.
  function resetLegacyData(storage) {
    const store = resolveStorage(storage);
    LEGACY_KEYS.forEach(function (key) {
      try { store.removeItem(key); } catch (error) { /* bỏ qua để không chặn luồng chính */ }
    });
    try {
      const raw = store.getItem(ITEM_STATS_KEY);
      if (raw !== null && raw !== undefined) {
        let stats = null;
        try { stats = JSON.parse(raw); } catch (error) { stats = null; }
        if (stats && typeof stats === 'object' && !Array.isArray(stats)) {
          if (Object.prototype.hasOwnProperty.call(stats, LEGACY_VOCAB_BUCKET)) {
            delete stats[LEGACY_VOCAB_BUCKET];
            store.setItem(ITEM_STATS_KEY, JSON.stringify(stats));
          }
        }
        // JSON hỏng: không xóa cả key (giữ dữ liệu legacy khác), chỉ bỏ qua bucket vocab.
      }
    } catch (error) {
      // Không đọc/ghi được item stats → bỏ qua an toàn.
    }
  }

  function _normalizeLoaded(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    if (raw.schemaVersion !== SCHEMA_VERSION) return null;
    if (raw.legacyResetDone !== true) return null;
    if (!raw.items || typeof raw.items !== 'object' || Array.isArray(raw.items)) return null;
    const committed = Array.isArray(raw.committedSessionIds) ? raw.committedSessionIds.slice() : [];
    return {
      schemaVersion: SCHEMA_VERSION,
      legacyResetDone: true,
      items: raw.items,
      committedSessionIds: committed.length > COMMITTED_SESSION_LIMIT
        ? committed.slice(committed.length - COMMITTED_SESSION_LIMIT)
        : committed
    };
  }

  // Đọc state v2; nếu thiếu/hỏng/sai version → reset legacy + tạo state sạch + ghi lại.
  function loadState(storage) {
    const store = resolveStorage(storage);
    let raw = null;
    try { raw = store.getItem(STATE_KEY); } catch (error) { raw = null; }
    let parsed = null;
    if (raw !== null && raw !== undefined) {
      try { parsed = JSON.parse(raw); } catch (error) { parsed = null; }
    }
    const normalized = _normalizeLoaded(parsed);
    if (normalized) return normalized;
    resetLegacyData(store);
    const fresh = createDefaultState();
    saveState(fresh, store);
    return fresh;
  }

  // Ghi state v2; trả false (không ném lỗi) khi storage đầy/bị chặn.
  function saveState(state, storage) {
    const store = resolveStorage(storage);
    const source = state && typeof state === 'object' ? state : {};
    const committed = Array.isArray(source.committedSessionIds) ? source.committedSessionIds.slice() : [];
    const normalized = {
      schemaVersion: SCHEMA_VERSION,
      legacyResetDone: true,
      items: source.items && typeof source.items === 'object' && !Array.isArray(source.items)
        ? source.items
        : {},
      committedSessionIds: committed.length > COMMITTED_SESSION_LIMIT
        ? committed.slice(committed.length - COMMITTED_SESSION_LIMIT)
        : committed
    };
    try {
      store.setItem(STATE_KEY, JSON.stringify(normalized));
      return true;
    } catch (error) {
      return false;
    }
  }

  function getItemProgress(state, itemId) {
    const items = state && state.items && typeof state.items === 'object' ? state.items : {};
    const entry = items[itemId];
    return _srs().normalizeProgress(entry || _srs().createDefaultProgress());
  }

  // Ghi kết quả buổi học một lần; idempotent theo sessionId.
  function commitLearnSession(payload, storage) {
    const state = loadState(storage);
    const result = _srs().commitLearnSession(state, payload);
    if (result.committed) saveState(result.state, storage);
    return result;
  }

  // Ghi kết quả phiên ôn một lần ở câu cuối; idempotent theo sessionId.
  function commitReviewSession(payload, storage) {
    const state = loadState(storage);
    const result = _srs().commitReviewSession(state, payload);
    if (result.committed) saveState(result.state, storage);
    return result;
  }

  // FLOW-02: bật/tắt cờ "Cần ôn sớm" cho một từ đã học, lưu ngay.
  // Không đổi intervalDays, dueDateKey, status hay các trường SRS khác (STATE-01).
  function setEarlyReview(itemId, enabled, storage) {
    if (typeof itemId !== 'string' || !itemId) {
      return { changed: false, progress: null };
    }
    const state = loadState(storage);
    const existing = state.items[itemId];
    if (!existing || typeof existing !== 'object') {
      // Từ chưa có trong state v2 (Chưa học) → không bịa entry, không đổi gì.
      return { changed: false, progress: _srs().normalizeProgress(_srs().createDefaultProgress()) };
    }
    const current = _srs().normalizeProgress(existing);
    // FLOW-02: chỉ từ đã học mới bật/tắt Cần ôn sớm.
    if (current.status === 'unlearned') {
      return { changed: false, progress: current };
    }
    const next = Object.assign({}, current, { earlyReview: enabled === true });
    if (next.earlyReview === current.earlyReview) {
      return { changed: false, progress: next };
    }
    const items = Object.assign({}, state.items);
    items[itemId] = next;
    const saved = saveState(Object.assign({}, state, { items: items }), storage);
    return { changed: saved, progress: next };
  }

  // FLOW-01: mở app → đọc/khởi tạo state v2 và reset dữ liệu học từ vựng cũ đúng một lần.
  if (typeof document !== 'undefined' && document && typeof document.addEventListener === 'function') {
    document.addEventListener('DOMContentLoaded', function () { loadState(); });
  }

  return {
    STATE_KEY: STATE_KEY,
    SCHEMA_VERSION: SCHEMA_VERSION,
    LEGACY_KEYS: LEGACY_KEYS,
    ITEM_STATS_KEY: ITEM_STATS_KEY,
    LEGACY_VOCAB_BUCKET: LEGACY_VOCAB_BUCKET,

    resolveStorage: resolveStorage,
    createDefaultState: createDefaultState,
    resetLegacyData: resetLegacyData,
    loadState: loadState,
    saveState: saveState,
    getItemProgress: getItemProgress,
    setEarlyReview: setEarlyReview,
    commitLearnSession: commitLearnSession,
    commitReviewSession: commitReviewSession
  };
});
