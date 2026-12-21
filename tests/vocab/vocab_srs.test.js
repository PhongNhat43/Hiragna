// tests/vocab/vocab_srs.test.js
// H002 — Unit test thuần Node (node:test + node:assert/strict, không dependency ngoài).
// Bao phủ: chuẩn hóa dữ liệu DATA-01, SRS STATE-01, storage v2 + reset legacy (DATA-02/03),
// và quiz/đáp án nhiễu JL-QIZ-01.
//
// Chạy: node --test tests/vocab/vocab_srs.test.js

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const repoRoot = path.resolve(__dirname, '..', '..');
const srs = require(path.join(repoRoot, 'src', 'vocabSrs.js'));
const storage = require(path.join(repoRoot, 'src', 'vocabStorage.js'));

// ===== Nạp dữ liệu thật qua vm (vocabData.js cần hiraganaData/katakanaData global) =====

function loadVocabData() {
  const hiragana = fs.readFileSync(path.join(repoRoot, 'src', 'hiraganaData.js'), 'utf8');
  const vocab = fs.readFileSync(path.join(repoRoot, 'src', 'vocabData.js'), 'utf8');
  const sandbox = {};
  vm.runInNewContext(
    hiragana + '\n' + vocab + '\n;__vocabExport = {'
      + ' VOCAB_DECKS: VOCAB_DECKS,'
      + ' VOCAB_MINNA_LESSONS: VOCAB_MINNA_LESSONS,'
      + ' VOCAB_KANJI_INFO: VOCAB_KANJI_INFO,'
      + ' _vocabNormalizeItem: _vocabNormalizeItem'
      + ' };',
    sandbox,
    { filename: 'vocab-data-bundle.js' }
  );
  return sandbox.__vocabExport;
}

const vocabData = loadVocabData();

function flatVocabItems() {
  const items = [];
  Object.keys(vocabData.VOCAB_DECKS).forEach(deckId => {
    vocabData.VOCAB_DECKS[deckId].lessons.forEach(lesson => {
      lesson.items.forEach(item => items.push(item));
    });
  });
  vocabData.VOCAB_MINNA_LESSONS.forEach(lesson => {
    lesson.units.forEach(unit => {
      unit.items.forEach(item => items.push(item));
    });
  });
  return items;
}

const allItems = flatVocabItems();
const itemById = new Map(allItems.map(item => [item.id, item]));

const JAPANESE_RE = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uff66-\uff9f]/;
const LATIN_RE = /[a-zA-Z]/;

// ===== DATA-01: chuẩn hóa dữ liệu =====

test('DATA-01: mọi mục có id duy nhất, đủ trường bắt buộc và giữ trường reading cũ', () => {
  assert.ok(allItems.length > 0, 'phải có dữ liệu từ vựng');
  const ids = new Set();
  allItems.forEach(item => {
    assert.equal(typeof item.id, 'string');
    assert.ok(item.id.length > 0);
    assert.ok(!ids.has(item.id), 'id trùng: ' + item.id);
    ids.add(item.id);

    assert.equal(typeof item.jp, 'string');
    assert.ok(item.jp.length > 0);
    assert.equal(typeof item.kana, 'string', 'thiếu kana: ' + item.id);
    assert.ok(item.kana.length > 0, 'kana rỗng: ' + item.id);
    assert.equal(typeof item.romaji, 'string', 'thiếu romaji: ' + item.id);
    assert.ok(item.romaji.trim().length > 0, 'romaji rỗng: ' + item.id);
    assert.ok(typeof item.reading === 'string' && item.reading.length > 0,
      'mất trường reading tương thích: ' + item.id);
    assert.equal(item.approvalStatus, 'approved', '361 mục đã audit phải approved: ' + item.id);
    assert.ok(Array.isArray(item.kanji));
    assert.ok(item.kanjiDetails === null || typeof item.kanjiDetails === 'object');
  });
  assert.equal(allItems.length, ids.size);
});

test('DATA-01: cả 361 mục đã audit đều approved và được vào quiz/buổi học', () => {
  assert.equal(allItems.length, 361);
  assert.equal(srs.filterApproved(allItems).length, 361);
});

test('DATA-01: kana không chứa Latin, romaji không chứa ký tự Nhật và không còn "-" trường âm cũ', () => {
  allItems.forEach(item => {
    assert.ok(!LATIN_RE.test(item.kana), 'kana còn Latin: ' + item.id + ' → ' + item.kana);
    assert.ok(!JAPANESE_RE.test(item.romaji), 'romaji còn ký tự Nhật: ' + item.id + ' → ' + item.romaji);
    assert.ok(item.romaji.indexOf('-') < 0, 'romaji còn "-" trường âm cũ: ' + item.id + ' → ' + item.romaji);
    assert.ok(item.romaji.indexOf('　') < 0, 'romaji còn khoảng trắng full-width: ' + item.id);
  });
});

test('DATA-01: romaji chuẩn hóa trường hợp đặc biệt ~ và trường âm Katakana lặp nguyên âm', () => {
  const expected = {
    m1_u1_1: ['わたし', 'watashi'],
    m1_u1_3: ['あのひと', 'ano hito'],
    m1_u1_4: ['～さん', '~san'],
    m1_u1_5: ['～ちゃん', '~chan'],
    m1_u2_2: ['～からきました', '~kara kimashita'],
    m1_u2_3: ['どうぞよろしく', 'douzo yoroshiku'],
    m1_u2_4: ['しつれいですが', 'shitsurei desu ga'],
    m1_u2_5: ['おなまえは', 'onamae wa?'],
    m1_u3_1: ['せんせい', 'sensei'],
    m2_u2_2: ['ノート', 'nooto'],
    m2_u2_6: ['ボールペン', 'boorupen'],
    m2_u4_1: ['コンピューター', 'konpyuutaa'],
    m2_u4_7: ['ほんのきもちです', 'hon no kimochi desu'],
    m3_u3_2: ['ロビー', 'robii'],
    m3_u3_5: ['デパート', 'depaato'],
    m5_u1_4: ['がっこう', 'gakkou'],
    m5_u1_5: ['スーパー', 'suupaa'],
    m5_u2_6: ['タクシー', 'takushii'],
    m5_u4_1: ['ひとりで', 'hitori de'],
    m6_u3_5: ['コーヒー', 'koohii'],
    m6_u3_6: ['ぎゅうにゅう', 'gyuunyuu'],
    m6_u4_1: ['ジュース', 'juusu'],
    m6_u4_2: ['ビール', 'biiru'],
    m6_u4_6: ['いっしょに', 'isshoni'],
    m7_u3_1: ['スプーン', 'supuun'],
    m7_u3_3: ['フォーク', 'fooku'],
    m7_u3_4: ['にほんごで', 'nihongo de'],
    m7_u3_5: ['えいごで', 'eigo de'],
    m7_u4_3: ['おかね', 'okane'],
    m7_u4_5: ['メールアドレス', 'meeru adoresu']
  };
  Object.keys(expected).forEach(id => {
    const item = itemById.get(id);
    assert.ok(item, 'thiếu mục ' + id);
    assert.equal(item.kana, expected[id][0], 'kana sai: ' + id);
    assert.equal(item.romaji, expected[id][1], 'romaji sai: ' + id);
  });
});

test('DATA-01: bảng chữ Hiragana/Katakana giữ kana = jp và romaji theo dữ liệu gốc', () => {
  const samples = [
    ['hira:あ', 'あ', 'a'],
    ['hira:を', 'を', 'wo'],
    ['hira:し', 'し', 'shi'],
    ['hira:ち', 'ち', 'chi'],
    ['hira:つ', 'つ', 'tsu'],
    ['hira:ふ', 'ふ', 'fu'],
    ['kata:ア', 'ア', 'a'],
    ['kata:ー', 'ー', 'ー'] // phòng khi dữ liệu bảng chữ có trường âm — bỏ qua nếu không tồn tại
  ];
  samples.forEach(([id, kana, romaji]) => {
    const item = itemById.get(id);
    if (!item) return;
    assert.equal(item.kana, kana, 'kana bảng chữ sai: ' + id);
    assert.equal(item.romaji, romaji, 'romaji bảng chữ sai: ' + id);
    assert.equal(item.kanjiDetails, null);
    assert.equal(item.approvalStatus, 'approved');
  });
});

test('DATA-01: kanjiDetails lấy số nét/bộ thủ có thật, trường thiếu để null (không bịa)', () => {
  const watashi = itemById.get('m1_u1_1');
  assert.deepEqual(JSON.parse(JSON.stringify(watashi.kanjiDetails)), {
    '私': { hanViet: null, on: null, kun: null, strokes: 7, radical: '禾', strokeOrder: null }
  });
  const kyou = itemById.get('m4_u4_3'); // 今日
  assert.ok(kyou.kanjiDetails['今']);
  assert.equal(kyou.kanjiDetails['今'].strokes, 4);
  assert.equal(kyou.kanjiDetails['今'].hanViet, null);
  assert.equal(kyou.kanjiDetails['今'].strokeOrder, null);

  allItems.forEach(item => {
    if (!item.kanji || item.kanji.length === 0) {
      assert.equal(item.kanjiDetails, null, 'mục không có Kanji phải để kanjiDetails = null: ' + item.id);
      return;
    }
    assert.equal(typeof item.kanjiDetails, 'object', 'thiếu kanjiDetails: ' + item.id);
    item.kanji.forEach(char => {
      const detail = item.kanjiDetails[char];
      assert.ok(detail, 'thiếu chi tiết Kanji ' + char + ' trong ' + item.id);
      assert.equal(detail.hanViet, null);
      assert.equal(detail.on, null);
      assert.equal(detail.kun, null);
      assert.equal(detail.strokeOrder, null);
      assert.ok(detail.strokes === null || typeof detail.strokes === 'number');
      assert.ok(detail.radical === null || typeof detail.radical === 'string');
    });
  });
});

test('DATA-01: gắn ngữ cảnh tier/lessonId/unitId để xếp tầng đáp án nhiễu', () => {
  assert.equal(itemById.get('hira:あ').tier, 'hiragana');
  assert.equal(itemById.get('kata:ア').tier, 'katakana');
  assert.equal(itemById.get('m1_u1_1').tier, 'minna');
  assert.equal(itemById.get('m1_u1_1').lessonId, 'm1');
  assert.equal(itemById.get('m1_u1_1').unitId, 'm1_u1');
});

// ===== STATE-01: mốc ngày & thang SRS =====

test('STATE-01: getLocalDateKey dùng ngày lịch địa phương và pad 2 chữ số', () => {
  assert.equal(srs.getLocalDateKey(new Date(2026, 11, 16, 23, 59, 59)), '2026-12-16');
  assert.equal(srs.getLocalDateKey(new Date(2026, 0, 5, 0, 0, 0)), '2026-01-05');
});

test('STATE-01: addDaysToDateKey vượt tháng/năm đúng lịch địa phương', () => {
  assert.equal(srs.addDaysToDateKey('2026-12-31', 1), '2027-01-01');
  assert.equal(srs.addDaysToDateKey('2026-12-16', 30), '2027-01-15');
  assert.equal(srs.addDaysToDateKey('2026-02-28', 1), '2026-03-01');
  assert.equal(srs.addDaysToDateKey('bad-key', 3), null);
});

test('STATE-01: thang đúng 1→3→7→14→30 (30 giữ 30) và ngưỡng Thuộc lòng >= 14 ngày', () => {
  assert.equal(srs.nextIntervalOnCorrect(1), 3);
  assert.equal(srs.nextIntervalOnCorrect(3), 7);
  assert.equal(srs.nextIntervalOnCorrect(7), 14);
  assert.equal(srs.nextIntervalOnCorrect(14), 30);
  assert.equal(srs.nextIntervalOnCorrect(30), 30);
  assert.equal(srs.statusForInterval(0), 'unlearned');
  assert.equal(srs.statusForInterval(1), 'learning');
  assert.equal(srs.statusForInterval(3), 'learning');
  assert.equal(srs.statusForInterval(7), 'learning');
  assert.equal(srs.statusForInterval(14), 'mastered');
  assert.equal(srs.statusForInterval(30), 'mastered');
});

test('STATE-01: lượt đến hạn đúng tăng bậc, mốc mới tính từ hôm nay (không cộng dồn quá hạn)', () => {
  const from7 = srs.applyReviewResult(
    { status: 'learning', intervalDays: 7, dueDateKey: '2026-12-16', earlyReview: false },
    true,
    '2026-12-16'
  );
  assert.deepEqual(from7, {
    status: 'mastered',
    intervalDays: 14,
    dueDateKey: '2026-12-30',
    earlyReview: false,
    lastReviewedDate: '2026-12-16',
    lastResult: 'correct'
  });

  const overdue = srs.applyReviewResult(
    { status: 'learning', intervalDays: 3, dueDateKey: '2026-12-10', earlyReview: false },
    true,
    '2026-12-16'
  );
  assert.equal(overdue.intervalDays, 7);
  assert.equal(overdue.dueDateKey, '2026-12-23');
  assert.equal(overdue.status, 'learning');

  const from30 = srs.applyReviewResult(
    { status: 'mastered', intervalDays: 30, dueDateKey: '2026-12-16', earlyReview: false },
    true,
    '2026-12-16'
  );
  assert.equal(from30.intervalDays, 30);
  assert.equal(from30.status, 'mastered');
  assert.equal(from30.dueDateKey, '2027-01-15');
});

test('STATE-01: lượt đến hạn sai hạ bậc 30→7, 14→3, 7→3, 3→1, 1→1 và về learning', () => {
  const cases = [[30, 7], [14, 3], [7, 3], [3, 1], [1, 1]];
  cases.forEach(([interval, expected]) => {
    const result = srs.applyReviewResult(
      { status: srs.statusForInterval(interval), intervalDays: interval, dueDateKey: '2026-12-16', earlyReview: false },
      false,
      '2026-12-16'
    );
    assert.equal(result.intervalDays, expected, 'hạ bậc sai từ ' + interval);
    assert.equal(result.status, 'learning');
    assert.equal(result.dueDateKey, srs.addDaysToDateKey('2026-12-16', expected));
    assert.equal(result.earlyReview, false);
    assert.equal(result.lastResult, 'wrong');
  });
});

test('STATE-01: Cần ôn sớm đúng giữ nguyên mốc/trạng thái, chỉ tắt cờ', () => {
  const result = srs.applyReviewResult(
    { status: 'mastered', intervalDays: 14, dueDateKey: '2026-12-25', earlyReview: true },
    true,
    '2026-12-16'
  );
  assert.deepEqual(result, {
    status: 'mastered',
    intervalDays: 14,
    dueDateKey: '2026-12-25',
    earlyReview: false,
    lastReviewedDate: '2026-12-16',
    lastResult: 'correct'
  });
});

test('STATE-01: Cần ôn sớm sai — Thuộc lòng hạ về 7 ngày, Đang học hạ theo bảng', () => {
  const mastered14 = srs.applyReviewResult(
    { status: 'mastered', intervalDays: 14, dueDateKey: '2026-12-25', earlyReview: true },
    false,
    '2026-12-16'
  );
  assert.equal(mastered14.status, 'learning');
  assert.equal(mastered14.intervalDays, 7);
  assert.equal(mastered14.dueDateKey, '2026-12-23');

  const mastered30 = srs.applyReviewResult(
    { status: 'mastered', intervalDays: 30, dueDateKey: '2027-01-10', earlyReview: true },
    false,
    '2026-12-16'
  );
  assert.equal(mastered30.intervalDays, 7);
  assert.equal(mastered30.status, 'learning');

  const learning7 = srs.applyReviewResult(
    { status: 'learning', intervalDays: 7, dueDateKey: '2026-12-25', earlyReview: true },
    false,
    '2026-12-16'
  );
  assert.equal(learning7.intervalDays, 3);
  assert.equal(learning7.dueDateKey, '2026-12-19');

  const learning1 = srs.applyReviewResult(
    { status: 'learning', intervalDays: 1, dueDateKey: '2026-12-25', earlyReview: true },
    false,
    '2026-12-16'
  );
  assert.equal(learning1.intervalDays, 1);
  assert.equal(learning1.dueDateKey, '2026-12-17');
});

// ===== STATE-01: hàng đợi Hôm nay & dueQueueCount =====

function queueFixture() {
  return {
    a: { status: 'mastered', intervalDays: 14, dueDateKey: '2026-12-10', earlyReview: false }, // quá hạn
    b: { status: 'learning', intervalDays: 3, dueDateKey: '2026-12-16', earlyReview: false },  // đúng hạn
    c: { status: 'learning', intervalDays: 1, dueDateKey: '2026-12-20', earlyReview: true },   // ôn sớm
    d: { status: 'unlearned', intervalDays: 0, dueDateKey: null, earlyReview: true },          // chưa học
    e: { status: 'learning', intervalDays: 7, dueDateKey: '2026-12-18', earlyReview: false },  // chưa tới hạn
    f: { status: 'mastered', intervalDays: 30, dueDateKey: '2026-12-16', earlyReview: true }   // đến hạn + ôn sớm
  };
}

test('STATE-01: dueQueueCount là union không đếm trùng, loại từ Chưa học và từ chưa tới hạn', () => {
  assert.equal(srs.countDueQueue(queueFixture(), '2026-12-16'), 4); // a, b, c, f
  assert.equal(srs.countDueQueue({}, '2026-12-16'), 0);
  const both = {
    x: { status: 'learning', intervalDays: 3, dueDateKey: '2026-12-16', earlyReview: true }
  };
  assert.equal(srs.countDueQueue(both, '2026-12-16'), 1);
});

test('STATE-01: pickReviewQueue ưu tiên ôn sớm → quá hạn lâu nhất → đúng hạn, giới hạn không bù', () => {
  assert.deepEqual(srs.pickReviewQueue(queueFixture(), '2026-12-16', 5), ['f', 'c', 'a', 'b']);
  assert.deepEqual(srs.pickReviewQueue(queueFixture(), '2026-12-16', 2), ['f', 'c']);
  assert.deepEqual(srs.pickReviewQueue({}, '2026-12-16', 5), []);
});

test('STATE-01: buổi học chỉ chuyển từ đã vượt qua, từ chưa đạt giữ unlearned', () => {
  const empty = srs.createDefaultProgress();
  const learned = srs.applyLearnResult(empty, '2026-12-16');
  assert.deepEqual(learned, {
    status: 'learning',
    intervalDays: 1,
    dueDateKey: '2026-12-17',
    earlyReview: false,
    lastReviewedDate: '2026-12-16',
    lastResult: 'learned'
  });
  assert.equal(empty.status, 'unlearned', 'không được mutate progress gốc');

  const state = { schemaVersion: 2, legacyResetDone: true, items: {}, committedSessionIds: [] };
  const result = srs.commitLearnSession(state, {
    sessionId: 'learn-1',
    passedItemIds: ['i1', 'i2'],
    todayDateKey: '2026-12-16'
  });
  assert.equal(result.committed, true);
  assert.equal(result.state.items.i1.status, 'learning');
  assert.equal(result.state.items.i1.dueDateKey, '2026-12-17');
  assert.equal(result.state.items.i2.intervalDays, 1);
  assert.equal(result.state.items.i3, undefined, 'từ không vượt qua không được tạo tiến độ');
});

test('STATE-01: commitLearnSession chống ghi trùng sessionId', () => {
  const state = { schemaVersion: 2, legacyResetDone: true, items: {}, committedSessionIds: [] };
  const first = srs.commitLearnSession(state, {
    sessionId: 'learn-dup', passedItemIds: ['i1'], todayDateKey: '2026-12-16'
  });
  assert.equal(first.committed, true);
  const second = srs.commitLearnSession(first.state, {
    sessionId: 'learn-dup', passedItemIds: ['i2'], todayDateKey: '2026-12-16'
  });
  assert.equal(second.committed, false);
  assert.equal(second.state.items.i2, undefined);
  assert.deepEqual(second.state.committedSessionIds, ['learn-dup']);
});

test('STATE-01: commitReviewSession cập nhật một lần cuối phiên và idempotent theo sessionId', () => {
  const state = {
    schemaVersion: 2,
    legacyResetDone: true,
    items: {
      i1: { status: 'learning', intervalDays: 7, dueDateKey: '2026-12-16', earlyReview: false },
      i2: { status: 'mastered', intervalDays: 14, dueDateKey: '2026-12-20', earlyReview: true }
    },
    committedSessionIds: []
  };
  const result = srs.commitReviewSession(state, {
    sessionId: 'review-1',
    outcomes: [{ itemId: 'i1', correct: true }, { itemId: 'i2', correct: false }],
    todayDateKey: '2026-12-16'
  });
  assert.equal(result.committed, true);
  assert.equal(result.state.items.i1.status, 'mastered');
  assert.equal(result.state.items.i1.intervalDays, 14);
  assert.equal(result.state.items.i1.dueDateKey, '2026-12-30');
  assert.equal(result.state.items.i2.status, 'learning');
  assert.equal(result.state.items.i2.intervalDays, 7);
  assert.equal(result.state.items.i2.dueDateKey, '2026-12-23');
  assert.equal(result.state.items.i2.earlyReview, false);

  const again = srs.commitReviewSession(result.state, {
    sessionId: 'review-1',
    outcomes: [{ itemId: 'i1', correct: true }],
    todayDateKey: '2026-12-17'
  });
  assert.equal(again.committed, false);
  assert.deepEqual(again.state.items, result.state.items);
});

test('STATE-01: committedSessionIds chỉ giữ tối đa 50 ID gần nhất', () => {
  let state = { schemaVersion: 2, legacyResetDone: true, items: {}, committedSessionIds: [] };
  for (let i = 1; i <= 60; i++) {
    state = srs.commitLearnSession(state, {
      sessionId: 's' + i, passedItemIds: [], todayDateKey: '2026-12-16'
    }).state;
  }
  assert.equal(state.committedSessionIds.length, 50);
  assert.equal(state.committedSessionIds[0], 's11');
  assert.equal(state.committedSessionIds[49], 's60');
});

// ===== DATA-02 / DATA-03: storage v2 + reset legacy =====

function createFakeStorage(initial) {
  const map = new Map(Object.entries(initial || {}));
  return {
    getItem(key) { return map.has(key) ? map.get(key) : null; },
    setItem(key, value) { map.set(key, String(value)); },
    removeItem(key) { map.delete(key); },
    dump() { return Object.fromEntries(map.entries()); }
  };
}

test('DATA-02: lần đầu khởi tạo state v2 sạch, reset 3 nguồn cũ và giữ key legacy khác', () => {
  const fake = createFakeStorage({
    hiragna_vocab_srs: '{"m1_u1_1":{"intervalDays":10}}',
    hiragna_vocab_settings: '{"sessionSize":9}',
    hiragna_progress: '{"quiz":1}',
    hiragna_weak_items: '["x"]',
    hiragna_daily_lessons: '{"m1":2}',
    hiragna_item_stats: JSON.stringify({ vocab: { a: 1 }, quiz: { b: 2 } })
  });
  const state = storage.loadState(fake);
  assert.deepEqual(state, {
    schemaVersion: 2,
    legacyResetDone: true,
    items: {},
    committedSessionIds: []
  });
  assert.equal(fake.getItem('hiragna_vocab_srs'), null);
  assert.equal(fake.getItem('hiragna_vocab_settings'), null);
  assert.deepEqual(JSON.parse(fake.getItem('hiragna_item_stats')), { quiz: { b: 2 } });
  assert.equal(fake.getItem('hiragna_progress'), '{"quiz":1}');
  assert.equal(fake.getItem('hiragna_weak_items'), '["x"]');
  assert.equal(fake.getItem('hiragna_daily_lessons'), '{"m1":2}');

  const saved = JSON.parse(fake.getItem('hiragna_vocab_state_v2'));
  assert.equal(saved.schemaVersion, 2);
  assert.equal(saved.legacyResetDone, true);
  assert.deepEqual(saved.items, {});
  assert.deepEqual(saved.committedSessionIds, []);
});

test('DATA-02: state hỏng JSON hoặc sai schemaVersion tự khôi phục mặc định an toàn', () => {
  const corrupt = createFakeStorage({
    hiragna_vocab_state_v2: '{not-json',
    hiragna_vocab_srs: 'legacy',
    hiragna_item_stats: 'not-json'
  });
  const recovered = storage.loadState(corrupt);
  assert.deepEqual(recovered.items, {});
  assert.equal(corrupt.getItem('hiragna_vocab_srs'), null);
  assert.equal(corrupt.getItem('hiragna_item_stats'), 'not-json', 'JSON hỏng thì không xóa cả key legacy khác');
  assert.equal(JSON.parse(corrupt.getItem('hiragna_vocab_state_v2')).schemaVersion, 2);

  const wrongVersion = createFakeStorage({
    hiragna_vocab_state_v2: JSON.stringify({ schemaVersion: 1, legacyResetDone: true, items: { i1: {} } }),
    hiragna_vocab_settings: 'legacy'
  });
  const reset = storage.loadState(wrongVersion);
  assert.deepEqual(reset.items, {});
  assert.equal(wrongVersion.getItem('hiragna_vocab_settings'), null);

  const noFlag = createFakeStorage({
    hiragna_vocab_state_v2: JSON.stringify({ schemaVersion: 2, legacyResetDone: false, items: { i1: {} } })
  });
  assert.deepEqual(storage.loadState(noFlag).items, {});
});

test('DATA-02/DATA-03: commit qua storage ghi state v2 và không ghi trùng phiên', () => {
  const fake = createFakeStorage({});
  const learned = storage.commitLearnSession({
    sessionId: 'learn-x', passedItemIds: ['i1'], todayDateKey: '2026-12-16'
  }, fake);
  assert.equal(learned.committed, true);
  assert.equal(learned.state.items.i1.status, 'learning');
  assert.equal(storage.getItemProgress(storage.loadState(fake), 'i2').status, 'unlearned');

  const reloaded = storage.loadState(fake);
  assert.equal(reloaded.items.i1.intervalDays, 1);
  assert.equal(reloaded.items.i1.dueDateKey, '2026-12-17');

  const duplicate = storage.commitLearnSession({
    sessionId: 'learn-x', passedItemIds: ['i1'], todayDateKey: '2026-12-17'
  }, fake);
  assert.equal(duplicate.committed, false);
  assert.equal(storage.loadState(fake).items.i1.dueDateKey, '2026-12-17');

  const reviewed = storage.commitReviewSession({
    sessionId: 'review-x',
    outcomes: [{ itemId: 'i1', correct: true }],
    todayDateKey: '2026-12-17'
  }, fake);
  assert.equal(reviewed.committed, true);
  assert.equal(storage.loadState(fake).items.i1.intervalDays, 3);
});

test('DATA-02: storage lỗi/đầy không ném uncaught error', () => {
  const broken = {
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('blocked'); },
    removeItem() { throw new Error('blocked'); }
  };
  assert.doesNotThrow(() => storage.loadState(broken));
  assert.equal(storage.saveState(storage.createDefaultState(), broken), false);
});

// ===== JL-QIZ-01: quiz & đáp án nhiễu =====

function makeItem(overrides) {
  return Object.assign({
    id: 'fixture-1',
    jp: '私',
    kana: 'わたし',
    romaji: 'watashi',
    meaning: 'Tôi',
    category: 'Đại từ',
    tier: 'minna',
    lessonId: 'm1',
    unitId: 'm1_u1',
    example: { jp: '私は学生です。', vi: 'Tôi là học sinh.' },
    kanji: ['私'],
    kanjiDetails: null,
    approvalStatus: 'approved',
    reading: 'わたし'
  }, overrides);
}

function quizPool() {
  return [
    makeItem({ id: 'a1' }),
    makeItem({ id: 'a2', jp: 'あなた', kana: 'あなた', romaji: 'anata', meaning: 'Bạn', kanji: [], example: null }),
    makeItem({ id: 'a3', jp: '学生', kana: 'がくせい', romaji: 'gakusei', meaning: 'Học sinh', kanji: ['学', '生'] }),
    makeItem({ id: 'a4', jp: '先生', kana: 'せんせい', romaji: 'sensei', meaning: 'Giáo viên', kanji: ['先', '生'] }),
    makeItem({ id: 'a5', jp: '本', kana: 'ほん', romaji: 'hon', meaning: 'Sách', category: 'Đồ vật', kanji: ['本'] })
  ];
}

test('JL-QIZ-01: chỉ mục approved được vào quiz và làm nguồn đáp án nhiễu', () => {
  const pool = quizPool();
  const draft = makeItem({ id: 'draft-1', meaning: 'Bản nháp', approvalStatus: 'draft' });
  const mixed = pool.concat([draft]);
  assert.equal(srs.filterApproved(mixed).length, pool.length);
  assert.equal(srs.buildQuestion(draft, mixed, { type: 'jp_to_meaning' }), null);

  const question = srs.buildQuestion(pool[0], mixed, { type: 'jp_to_meaning', random: () => 0 });
  assert.ok(!question.choices.some(choice => choice === 'Bản nháp'));
});

test('JL-QIZ-01: dạng Minna jp_to_meaning / meaning_to_jp ẩn romaji và có đúng 1 đáp án', () => {
  const pool = quizPool();
  const jpToMeaning = srs.buildQuestion(pool[0], pool, { type: 'jp_to_meaning', random: () => 0 });
  assert.equal(jpToMeaning.prompt, '私 (わたし)');
  assert.equal(jpToMeaning.answer, 'Tôi');
  assert.equal(jpToMeaning.choices.length, 4);
  assert.ok(!jpToMeaning.prompt.includes('watashi'), 'prompt không được lộ romaji');
  assert.equal(jpToMeaning.choices.filter(choice => choice === 'Tôi').length, 1);
  assert.ok(jpToMeaning.answerIndex >= 0);

  const meaningToJp = srs.buildQuestion(pool[0], pool, { type: 'meaning_to_jp', random: () => 0 });
  assert.equal(meaningToJp.prompt, 'Tôi');
  assert.equal(meaningToJp.answer, '私 (わたし)');
  assert.ok(meaningToJp.choices.includes('私 (わたし)'));
});

test('JL-QIZ-01: fill_blank chỉ khi ví dụ chứa đúng từ, listen_to_jp chỉ khi có TTS', () => {
  const pool = quizPool();
  const fill = srs.buildQuestion(pool[0], pool, { type: 'fill_blank', random: () => 0 });
  assert.ok(fill.prompt.startsWith('____は学生です。'));
  assert.equal(fill.answer, '私 (わたし)');

  const noExample = srs.buildQuestion(pool[1], pool, { type: 'fill_blank', random: () => 0 });
  assert.equal(noExample, null);

  assert.equal(srs.buildQuestion(pool[0], pool, { type: 'listen_to_jp', ttsAvailable: false }), null);
  const listen = srs.buildQuestion(pool[0], pool, { type: 'listen_to_jp', ttsAvailable: true, random: () => 0 });
  assert.equal(listen.prompt, '🔊');
  assert.equal(listen.audioText, '私');
  assert.equal(listen.answer, '私 (わたし)');
});

test('JL-QIZ-01: dạng bảng chữ Kana có 3 kiểu, listen_to_kana cần TTS', () => {
  const kanaPool = [
    makeItem({ id: 'hira:あ', jp: 'あ', kana: 'あ', romaji: 'a', meaning: null, category: 'Bảng chữ', tier: 'hiragana', lessonId: 'hira_l1', unitId: 'hira_l1', example: null, kanji: [] }),
    makeItem({ id: 'hira:い', jp: 'い', kana: 'い', romaji: 'i', meaning: null, category: 'Bảng chữ', tier: 'hiragana', lessonId: 'hira_l1', unitId: 'hira_l1', example: null, kanji: [] }),
    makeItem({ id: 'hira:う', jp: 'う', kana: 'う', romaji: 'u', meaning: null, category: 'Bảng chữ', tier: 'hiragana', lessonId: 'hira_l1', unitId: 'hira_l1', example: null, kanji: [] }),
    makeItem({ id: 'hira:え', jp: 'え', kana: 'え', romaji: 'e', meaning: null, category: 'Bảng chữ', tier: 'hiragana', lessonId: 'hira_l1', unitId: 'hira_l1', example: null, kanji: [] })
  ];
  assert.deepEqual(srs.questionTypesFor(kanaPool[0], { ttsAvailable: false }), ['kana_to_romaji', 'romaji_to_kana']);
  assert.deepEqual(srs.questionTypesFor(kanaPool[0], { ttsAvailable: true }), ['kana_to_romaji', 'romaji_to_kana', 'listen_to_kana']);

  const kanaToRomaji = srs.buildQuestion(kanaPool[0], kanaPool, { type: 'kana_to_romaji', random: () => 0 });
  assert.equal(kanaToRomaji.prompt, 'あ');
  assert.equal(kanaToRomaji.answer, 'a');

  const romajiToKana = srs.buildQuestion(kanaPool[0], kanaPool, { type: 'romaji_to_kana', random: () => 0 });
  assert.equal(romajiToKana.prompt, 'a');
  assert.equal(romajiToKana.answer, 'あ');

  assert.equal(srs.buildQuestion(kanaPool[0], kanaPool, { type: 'listen_to_kana' }), null);
  const listen = srs.buildQuestion(kanaPool[0], kanaPool, { type: 'listen_to_kana', ttsAvailable: true, random: () => 0 });
  assert.equal(listen.prompt, '🔊');
  assert.equal(listen.answer, 'あ');
});

test('JL-QIZ-01: 3 tầng đáp án nhiễu ưu tiên cùng bài/category trước', () => {
  const target = makeItem({ id: 'target', jp: '猫', kana: 'ねこ', romaji: 'neko', meaning: 'Mèo', category: 'Động vật', lessonId: 'm1' });
  const sameLesson = makeItem({ id: 'same-lesson', jp: '犬', kana: 'いぬ', romaji: 'inu', meaning: 'Chó', category: 'Động vật', lessonId: 'm1' });
  const sameCategoryOtherLesson = makeItem({ id: 'other-lesson', jp: '鳥', kana: 'とり', romaji: 'tori', meaning: 'Chim', category: 'Động vật', lessonId: 'm2' });
  const otherCategory = makeItem({ id: 'other-category', jp: '水', kana: 'みず', romaji: 'mizu', meaning: 'Nước', category: 'Đồ uống', lessonId: 'm1' });
  const pool = [target, sameLesson, sameCategoryOtherLesson, otherCategory];

  const strict = srs.buildQuestion(target, pool, { type: 'jp_to_meaning', maxChoices: 2, random: () => 0 });
  assert.equal(strict.choices.length, 2);
  assert.ok(strict.choices.includes('Chó'), 'ưu tiên nhiễu cùng bài/category');

  const full = srs.buildQuestion(target, pool, { type: 'jp_to_meaning', maxChoices: 4, random: () => 0 });
  assert.equal(full.choices.length, 4);
  assert.deepEqual(
    full.choices.slice().sort(),
    ['Chó', 'Chim', 'Mèo', 'Nước'].sort()
  );
});

test('JL-QIZ-01: loại ứng viên trùng meaning để meaning_to_jp không có hai đáp án đúng', () => {
  const target = makeItem({ id: 'm-target', jp: '私', kana: 'わたし', romaji: 'watashi', meaning: 'Tôi' });
  const synonym = makeItem({ id: 'm-syn', jp: '僕', kana: 'ぼく', romaji: 'boku', meaning: ' tôi ' });
  const other1 = makeItem({ id: 'm-o1', jp: 'あなた', kana: 'あなた', romaji: 'anata', meaning: 'Bạn', kanji: [] });
  const other2 = makeItem({ id: 'm-o2', jp: '学生', kana: 'がくせい', romaji: 'gakusei', meaning: 'Học sinh', kanji: ['学', '生'] });
  const pool = [target, synonym, other1, other2];

  const tiers = srs.buildDistractorTiers(target, pool);
  assert.ok(!tiers[0].some(candidate => candidate.id === 'm-syn'),
    'ứng viên cùng nghĩa phải bị loại khỏi tầng nhiễu');

  const question = srs.buildQuestion(target, pool, { type: 'meaning_to_jp', maxChoices: 4, random: () => 0 });
  assert.equal(question.prompt, 'Tôi');
  assert.equal(question.choices.length, 3);
  assert.ok(question.choices.includes('私 (わたし)'));
  assert.ok(!question.choices.includes('僕 (ぼく)'), 'không được có đáp án đồng nghĩa thứ hai');
});

test('JL-QIZ-01: loại đáp án trùng/đồng nghĩa, mỗi câu chỉ 1 đáp án đúng', () => {
  const target = makeItem({ id: 't', meaning: 'Tôi' });
  const duplicateMeaning = makeItem({ id: 'dup-1', jp: '僕', kana: 'ぼく', romaji: 'boku', meaning: 'tôi ' });
  const sameDisplay = makeItem({ id: 'dup-2', jp: '私', kana: 'わたし', romaji: 'watashi', meaning: 'Tớ' });
  const unique = makeItem({ id: 'u1', jp: 'あなた', kana: 'あなた', romaji: 'anata', meaning: 'Bạn', kanji: [] });
  const question = srs.buildQuestion(target, [target, duplicateMeaning, sameDisplay, unique], {
    type: 'jp_to_meaning', random: () => 0
  });
  assert.deepEqual(question.choices.slice().sort(), ['Bạn', 'Tôi'].sort());
  const normalized = question.choices.map(choice => srs.normalizeCompareText(choice));
  assert.equal(new Set(normalized).size, question.choices.length);
  assert.equal(question.choices.filter(choice => srs.normalizeCompareText(choice) === 'tôi').length, 1);
});

test('JL-QIZ-01: thiếu nhiễu thì hiển thị 2-3 lựa chọn, không bịa; thiếu hoàn toàn thì trả null', () => {
  const target = makeItem({ id: 'solo', meaning: 'Một' });
  const onlyOne = makeItem({ id: 'other', jp: '二', kana: 'に', romaji: 'ni', meaning: 'Hai', kanji: ['二'] });
  const pair = srs.buildQuestion(target, [target, onlyOne], { type: 'jp_to_meaning', random: () => 0 });
  assert.equal(pair.choices.length, 2);
  assert.deepEqual(pair.choices.slice().sort(), ['Hai', 'Một'].sort());

  assert.equal(srs.buildQuestion(target, [target], { type: 'jp_to_meaning', random: () => 0 }), null);
});

test('JL-QIZ-01: chọn ngẫu nhiên dạng câu hợp lệ khi không chỉ định type', () => {
  const pool = quizPool();
  const question = srs.buildQuestion(pool[0], pool, { random: () => 0 });
  assert.ok(question);
  assert.ok(srs.questionTypesFor(pool[0]).includes(question.type));
  assert.ok(Array.isArray(question.choices) && question.choices.length >= 2);
});

// ===== H003 — 3 ghi chú Reviewer H002 =====

test('FLOW-02: setEarlyReview bật/tắt cờ sớm, giữ nguyên intervalDays/dueDateKey/status', () => {
  const fake = createFakeStorage({});
  storage.saveState({
    schemaVersion: 2,
    legacyResetDone: true,
    items: {
      w_mastered: {
        status: 'mastered', intervalDays: 14, dueDateKey: '2026-12-25',
        earlyReview: false, lastReviewedDate: '2026-12-11', lastResult: 'correct'
      },
      w_new: {
        status: 'unlearned', intervalDays: 0, dueDateKey: null,
        earlyReview: false, lastReviewedDate: null, lastResult: null
      }
    },
    committedSessionIds: []
  }, fake);

  const on = storage.setEarlyReview('w_mastered', true, fake);
  assert.equal(on.changed, true);
  assert.equal(on.progress.earlyReview, true);
  const afterOn = storage.getItemProgress(storage.loadState(fake), 'w_mastered');
  assert.equal(afterOn.earlyReview, true);
  assert.equal(afterOn.intervalDays, 14, 'không đổi intervalDays gốc');
  assert.equal(afterOn.dueDateKey, '2026-12-25', 'không đổi dueDateKey gốc');
  assert.equal(afterOn.status, 'mastered', 'không đổi trạng thái');
  assert.equal(srs.isInTodayQueue(afterOn, '2026-12-16'), true, 'vào hàng đợi Hôm nay');

  const off = storage.setEarlyReview('w_mastered', false, fake);
  assert.equal(off.changed, true);
  const afterOff = storage.getItemProgress(storage.loadState(fake), 'w_mastered');
  assert.equal(afterOff.earlyReview, false);
  assert.equal(afterOff.intervalDays, 14);
  assert.equal(afterOff.dueDateKey, '2026-12-25');

  // Từ Chưa học và id chưa có trong state → không bịa entry, không đổi gì.
  assert.equal(storage.setEarlyReview('w_new', true, fake).changed, false);
  assert.equal(storage.setEarlyReview('ghost', true, fake).changed, false);
  assert.equal(storage.loadState(fake).items.ghost, undefined);
  assert.equal(storage.loadState(fake).items.w_new.earlyReview, false);
});

test('STATE-01: commitLearnSession/commitReviewSession khử trùng itemId, không nhảy bậc hai lần', () => {
  // commitLearnSession: passedItemIds trùng chỉ áp dụng một lần.
  const duplicated = storage.commitLearnSession({
    sessionId: 'sess-dup-learn', passedItemIds: ['i1', 'i1', 'i1'], todayDateKey: '2026-12-16'
  }, createFakeStorage({}));
  const single = storage.commitLearnSession({
    sessionId: 'sess-single-learn', passedItemIds: ['i1'], todayDateKey: '2026-12-16'
  }, createFakeStorage({}));
  assert.equal(duplicated.committed, true);
  assert.deepEqual(duplicated.state.items.i1, single.state.items.i1,
    'truyền trùng kết quả phải bằng truyền một lần');

  // commitReviewSession: outcomes trùng itemId chỉ tính lần đầu (1 → 3, không nhảy lên 7).
  const fake = createFakeStorage({});
  storage.saveState({
    schemaVersion: 2,
    legacyResetDone: true,
    items: {
      i1: {
        status: 'learning', intervalDays: 1, dueDateKey: '2026-12-16',
        earlyReview: false, lastReviewedDate: '2026-12-15', lastResult: 'correct'
      }
    },
    committedSessionIds: []
  }, fake);
  const reviewed = storage.commitReviewSession({
    sessionId: 'sess-dup-review',
    outcomes: [{ itemId: 'i1', correct: true }, { itemId: 'i1', correct: true }],
    todayDateKey: '2026-12-16'
  }, fake);
  assert.equal(reviewed.committed, true);
  const progress = storage.getItemProgress(storage.loadState(fake), 'i1');
  assert.equal(progress.intervalDays, 3, 'chỉ tăng một bậc cho một itemId');
  assert.equal(progress.dueDateKey, '2026-12-19');
  assert.equal(progress.status, 'learning');
});

test('DATA-01: approvalStatus chỉ gán approved khi item chưa khai báo sẵn', () => {
  const normalize = vocabData._vocabNormalizeItem;
  assert.equal(typeof normalize, 'function');

  const fresh = normalize(
    { id: 'guard_fresh', jp: 'あ', reading: 'a', kanji: [] },
    'hiragana', 'hira_1', 'hira_1'
  );
  assert.equal(fresh.approvalStatus, 'approved');

  const draft = normalize(
    { id: 'guard_draft', jp: 'い', reading: 'i', kanji: [], approvalStatus: 'draft' },
    'hiragana', 'hira_1', 'hira_1'
  );
  assert.equal(draft.approvalStatus, 'draft', 'không ghi đè item đã khai báo sẵn');

  const approved = normalize(
    { id: 'guard_approved', jp: 'う', reading: 'u', kanji: [], approvalStatus: 'approved' },
    'hiragana', 'hira_1', 'hira_1'
  );
  assert.equal(approved.approvalStatus, 'approved');
});

// ===== H004 — SCR-05 / SCR-06: hỗ trợ buổi học 5 từ & phiên ôn tối đa 5 câu =====

test('SCR-05: từ Minna luôn còn ≥1 dạng khác để hỏi lại bằng dạng khác sau câu sai', () => {
  const minnaItems = vocabData.VOCAB_MINNA_LESSONS
    .flatMap(lesson => lesson.units.flatMap(unit => unit.items));
  assert.ok(minnaItems.length >= 100);
  minnaItems.forEach(item => {
    const types = srs.questionTypesFor(item, { ttsAvailable: false });
    assert.ok(types.length >= 2,
      item.id + ' phải có ít nhất 2 dạng quiz (có ' + types.length + ')');
    const withTts = srs.questionTypesFor(item, { ttsAvailable: true });
    assert.ok(withTts.length > types.length, item.id + ' thêm dạng listen khi có TTS');
  });
});

test('SCR-05: buildQuestion với type chỉ định đổi được dạng ở lượt hỏi lại', () => {
  const pool = quizPool();
  const item = pool[0];
  const first = srs.buildQuestion(item, pool, { type: 'jp_to_meaning', random: () => 0 });
  assert.equal(first.type, 'jp_to_meaning');

  // Lượt hỏi lại: vocabStudy.js loại dạng trước đó rồi chỉ định dạng khác.
  const alternatives = srs.questionTypesFor(item, { ttsAvailable: false })
    .filter(type => type !== first.type);
  assert.ok(alternatives.length >= 1);
  const retry = srs.buildQuestion(item, pool, { type: alternatives[0], random: () => 0 });
  assert.ok(retry, 'dạng khác phải dựng được câu hỏi');
  assert.notEqual(retry.type, first.type);
  assert.equal(retry.itemId, item.id, 'vẫn là cùng từ trong buổi học');
  // Đề câu hỏi không được lộ romaji ở cả 2 lượt.
  assert.ok(!first.prompt.includes(item.romaji));
  assert.ok(!retry.prompt.includes(item.romaji));
});

test('SCR-06: phiên ôn lấy tối đa 5 từ đến hạn, không bù từ chưa đến hạn', () => {
  const today = '2026-12-16';
  const items = {};
  // 7 từ đến hạn (đủ 2 phiên) + 1 từ Chưa học + 1 từ chưa tới hạn.
  for (let i = 1; i <= 7; i++) {
    items['due' + i] = {
      status: 'learning', intervalDays: 3, dueDateKey: '2026-12-16',
      earlyReview: false, lastReviewedDate: null, lastResult: null
    };
  }
  items.unlearned = srs.createDefaultProgress();
  items.notYet = {
    status: 'learning', intervalDays: 7, dueDateKey: '2026-12-25',
    earlyReview: false, lastReviewedDate: null, lastResult: null
  };

  const queue = srs.pickReviewQueue(items, today, 5);
  assert.equal(queue.length, 5, 'giới hạn 5 câu cho phiên ôn');
  assert.ok(queue.every(id => id.startsWith('due')), 'không bù từ Chưa học/chưa đến hạn');
  assert.equal(srs.countDueQueue(items, today), 7, 'badge vẫn đếm đủ 7 từ đến hạn');
});
