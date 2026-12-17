// src/grammarStorage.js
// H007 — Lớp lưu trữ tiến độ Học ngữ pháp (namespace riêng, không chạm Từ vựng).
// - Key: hiragna_grammar_state_v1 với schemaVersion: 1.
// - Mọi thao tác JSON/localStorage bọc try/catch; localStorage bị chặn → fallback memoryStorage.
// - JSON hỏng / thiếu object / sai schemaVersion → tự reset state grammar sạch an toàn.
// - Web thật không có nút giả lập ngày/dữ liệu demo (kiểm thử SRS qua hàm thuần + seed).
// - Chạy được ở trình duyệt (window.HiragnaGrammarStorage) và Node (module.exports).

(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.HiragnaGrammarStorage = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';

  const srs = (typeof module === 'object' && module.exports)
    ? require('./grammarSrs.js')
    : (root ? root.HiragnaGrammarSrs : null);

  const STATE_KEY = 'hiragna_grammar_state_v1';
  const SCHEMA_VERSION = 1;
  const COMMITTED_SESSION_LIMIT = 50;
  const SCRIPT_MODES = ['kana', 'furi', 'kanji'];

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
    if (!srs) throw new Error('grammarStorage: thiếu grammarSrs (sai thứ tự <script>)');
    return srs;
  }

  // Danh sách id mẫu lấy từ grammarData khi có sẵn (để state khởi tạo đủ 4 mẫu unlearned).
  function _defaultPatternIds() {
    const data = (typeof module === 'object' && module.exports)
      ? (function () {
          try { return require('./grammarData.js'); } catch (error) { return null; }
        })()
      : (root ? root.HiragnaGrammarData : null);
    if (data && Array.isArray(data.GRAMMAR_PATTERNS)) {
      return data.GRAMMAR_PATTERNS.map(pattern => pattern.id);
    }
    return [];
  }

  function createDefaultState(patternIds) {
    const ids = Array.isArray(patternIds) && patternIds.length > 0
      ? patternIds
      : _defaultPatternIds();
    const items = {};
    ids.forEach(id => { items[id] = _srs().createDefaultProgress(); });
    return {
      schemaVersion: SCHEMA_VERSION,
      scriptMode: 'kana',
      showRomaji: true,
      items: items,
      committedSessionIds: []
    };
  }

  function _normalizeLoaded(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    if (raw.schemaVersion !== SCHEMA_VERSION) return null;
    if (!raw.items || typeof raw.items !== 'object' || Array.isArray(raw.items)) return null;
    const committed = Array.isArray(raw.committedSessionIds)
      ? raw.committedSessionIds.filter(id => typeof id === 'string')
      : [];
    return {
      schemaVersion: SCHEMA_VERSION,
      scriptMode: SCRIPT_MODES.indexOf(raw.scriptMode) >= 0 ? raw.scriptMode : 'kana',
      showRomaji: typeof raw.showRomaji === 'boolean' ? raw.showRomaji : true,
      items: raw.items,
      committedSessionIds: committed.length > COMMITTED_SESSION_LIMIT
        ? committed.slice(committed.length - COMMITTED_SESSION_LIMIT)
        : committed
    };
  }

  // Đọc state; thiếu/hỏng/sai version → state mặc định sạch + ghi lại an toàn.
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
    const fresh = createDefaultState();
    saveState(fresh, store);
    return fresh;
  }

  // Ghi state; trả false (không ném lỗi) khi storage đầy/bị chặn.
  function saveState(state, storage) {
    const store = resolveStorage(storage);
    const source = state && typeof state === 'object' ? state : {};
    const committed = Array.isArray(source.committedSessionIds)
      ? source.committedSessionIds.filter(id => typeof id === 'string')
      : [];
    const normalized = {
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
    try {
      store.setItem(STATE_KEY, JSON.stringify(normalized));
      return true;
    } catch (error) {
      return false;
    }
  }

  function getItemProgress(state, patternId) {
    const items = state && state.items && typeof state.items === 'object' ? state.items : {};
    return _srs().normalizeProgress(items[patternId] || _srs().createDefaultProgress());
  }

  // Đổi chế độ chữ / Romaji: ghi ngay, không chạm tiến độ SRS.
  function setScriptMode(scriptMode, storage) {
    if (SCRIPT_MODES.indexOf(scriptMode) < 0) return loadState(storage);
    const state = loadState(storage);
    const next = Object.assign({}, state, { scriptMode: scriptMode });
    saveState(next, storage);
    return next;
  }

  function setShowRomaji(showRomaji, storage) {
    const state = loadState(storage);
    const next = Object.assign({}, state, { showRomaji: showRomaji === true });
    saveState(next, storage);
    return next;
  }

  // Bọc SRS commit-once: đọc state → áp dụng (idempotent) → ghi lại nếu có chốt mới.
  function commitDetailPractice(patternId, todayDateKey, sessionId, storage) {
    const state = loadState(storage);
    const result = _srs().commitDetailPractice(state, patternId, todayDateKey, sessionId);
    if (result.committed) saveState(result.state, storage);
    return result;
  }

  function commitReviewSession(results, todayDateKey, sessionId, storage) {
    const state = loadState(storage);
    const result = _srs().commitReviewSession(state, results, todayDateKey, sessionId);
    if (result.committed) saveState(result.state, storage);
    return result;
  }

  return {
    STATE_KEY: STATE_KEY,
    SCHEMA_VERSION: SCHEMA_VERSION,
    COMMITTED_SESSION_LIMIT: COMMITTED_SESSION_LIMIT,
    SCRIPT_MODES: SCRIPT_MODES,
    memoryStorage: memoryStorage,

    resolveStorage: resolveStorage,
    createDefaultState: createDefaultState,
    loadState: loadState,
    saveState: saveState,
    getItemProgress: getItemProgress,
    setScriptMode: setScriptMode,
    setShowRomaji: setShowRomaji,
    commitDetailPractice: commitDetailPractice,
    commitReviewSession: commitReviewSession
  };
});
