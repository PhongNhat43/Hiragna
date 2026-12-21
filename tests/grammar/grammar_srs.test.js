// tests/grammar/grammar_srs.test.js
// H007 — Unit test thuần Node (node:test + node:assert/strict, không dependency ngoài).
// Bao phủ: schema dữ liệu grammarData (4 mẫu Bài 8–9), SRS nâng/hạ bậc 1-3-7-14-30,
// ngày lịch địa phương, seeded shuffle/deterministic quiz, storage JSON hỏng/sai version,
// commit-once (idempotent theo sessionId) và abort-no-write (thoát giữa chừng không ghi).
//
// Chạy: node --test tests/grammar/grammar_srs.test.js

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const repoRoot = path.resolve(__dirname, '..', '..');
const data = require(path.join(repoRoot, 'src', 'grammarData.js'));
const srs = require(path.join(repoRoot, 'src', 'grammarSrs.js'));
const storage = require(path.join(repoRoot, 'src', 'grammarStorage.js'));

const PATTERNS = data.GRAMMAR_PATTERNS;
const byId = id => PATTERNS.find(p => p.id === id);

function makeMemoryStorage(seed) {
  const map = new Map(Object.entries(seed || {}));
  return {
    _map: map,
    getItem: key => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => { map.set(key, String(value)); },
    removeItem: key => { map.delete(key); }
  };
}

function stateWith(items) {
  return {
    schemaVersion: 1,
    scriptMode: 'kana',
    showRomaji: true,
    items: items,
    committedSessionIds: []
  };
}

// ===== DATA: schema 4 mẫu Bài 8–9 =====

test('DATA: có đúng 4 mẫu g8_1, g8_2, g9_1, g9_2 với đủ trường hiển thị', () => {
  assert.deepEqual(PATTERNS.map(p => p.id), ['g8_1', 'g8_2', 'g9_1', 'g9_2']);
  PATTERNS.forEach(pattern => {
    assert.equal(typeof pattern.lessonId, 'string');
    assert.ok(pattern.lessonId.length > 0);
    assert.equal(typeof pattern.lessonLabel, 'string');
    assert.ok(pattern.lessonLabel.length > 0);
    assert.ok(pattern.goal.length > 0);
    assert.ok(pattern.shortDesc.length > 0);
    assert.ok(pattern.badgeRomaji.length > 0);
    assert.ok(pattern.meaningExplain.length > 0);
    assert.ok(pattern.legoNote.length > 0);
    assert.ok(pattern.warn.length > 0);
    ['root', 'change', 'result'].forEach(step => {
      assert.ok(Array.isArray(pattern.lego[step]) && pattern.lego[step].length > 0,
        pattern.id + ' lego.' + step + ' phải có token');
    });
  });
});

test('DATA: mọi id mẫu/ví dụ/quiz duy nhất; mỗi mẫu đúng 2 ví dụ và tối thiểu 2 quiz', () => {
  const ids = new Set();
  const claim = id => {
    assert.equal(typeof id, 'string');
    assert.ok(id.length > 0);
    assert.ok(!ids.has(id), 'id trùng: ' + id);
    ids.add(id);
  };
  PATTERNS.forEach(pattern => {
    claim(pattern.id);
    assert.equal(pattern.examples.length, 2, pattern.id + ' phải có đúng 2 ví dụ');
    assert.ok(pattern.quizzes.length >= 2, pattern.id + ' phải có tối thiểu 2 quiz');
    pattern.examples.forEach(ex => claim(ex.id));
    pattern.quizzes.forEach(qz => claim(qz.id));
  });
});

test('DATA: token không lưu HTML nguyên khối; mọi token có kana, hl luôn có kana thuần', () => {
  const json = JSON.stringify(PATTERNS);
  assert.ok(json.indexOf('<ruby') < 0, 'dữ liệu không được chứa <ruby>');
  assert.ok(json.indexOf('<span') < 0, 'dữ liệu không được chứa <span>');
  assert.ok(json.indexOf('class=') < 0, 'dữ liệu không được chứa class HTML');

  const checkTokens = tokens => tokens.forEach(token => {
    assert.equal(typeof token.kana, 'string', 'token thiếu kana');
    assert.ok(token.kana.length > 0, 'kana rỗng');
    assert.ok(token.kana.indexOf('<') < 0 && token.kana.indexOf('>') < 0);
    if (token.kanji !== undefined) assert.equal(typeof token.kanji, 'string');
    if (token.furi !== undefined) assert.equal(typeof token.furi, 'string');
  });

  PATTERNS.forEach(pattern => {
    checkTokens(pattern.lego.root);
    checkTokens(pattern.lego.change);
    checkTokens(pattern.lego.result);
    pattern.examples.forEach(ex => {
      checkTokens(ex.segments);
      assert.ok(ex.plain.length > 0);
      assert.ok(ex.romaji.length > 0);
      assert.ok(ex.vi.length > 0);
      // plain (không dấu cách) phải khớp với việc ghép kana của các segment (bỏ dấu cách hiển thị).
      const joined = ex.segments.map(t => t.kana).join('').replace(/ /g, '');
      assert.equal(joined, ex.plain.replace(/ /g, ''), ex.id + ': segments kana ghép không khớp plain');
      assert.ok(ex.segments.some(t => t.hl), ex.id + ': phải có mảnh ngữ pháp hl');
    });
    pattern.quizzes.forEach(qz => {
      checkTokens(qz.before);
      checkTokens(qz.after);
    });
  });
});

test('DATA: badge luôn là Kana (kana = furi = kanji) ở cả 3 chế độ chữ', () => {
  PATTERNS.forEach(pattern => {
    assert.equal(pattern.badge.kana, pattern.badge.furi, pattern.id);
    assert.equal(pattern.badge.kana, pattern.badge.kanji, pattern.id);
    assert.ok(pattern.badge.kana.length > 0);
  });
});

test('DATA: quiz options đúng 3 phần tử không trùng, chứa đúng 1 answer; câu quiz khác câu ví dụ', () => {
  PATTERNS.forEach(pattern => {
    const examplePlains = new Set(pattern.examples.map(ex => ex.plain));
    pattern.quizzes.forEach(qz => {
      assert.equal(qz.options.length, 3, qz.id + ': phải có đúng 3 options');
      assert.equal(new Set(qz.options).size, 3, qz.id + ': options không được trùng nhau');
      assert.equal(qz.options.filter(o => o === qz.answer).length, 1,
        qz.id + ': options phải chứa đúng 1 answer');
      assert.ok(qz.romajiAnswer.length > 0);
      assert.ok(qz.why.length > 0);
      assert.ok(qz.vi.length > 0);
      const plain = data.quizPlainText(qz);
      assert.ok(!examplePlains.has(plain), qz.id + ': câu quiz trùng câu ví dụ: ' + plain);
    });
  });
});

test('DATA: ví dụ 2 của g9_2 dùng câu tự nhiên đã duyệt ở Cổng 1', () => {
  const ex2 = byId('g9_2').examples[1];
  assert.equal(ex2.plain, 'きょうはテストがありますから、うちでべんきょうします。');
  assert.equal(ex2.vi, 'Vì hôm nay có bài kiểm tra nên tôi học bài ở nhà.');
});

// ===== SRS: chuyển bậc 1-3-7-14-30 =====

test('SRS: đúng lên bậc 1→3→7→14→30 và 30 giữ 30; sai hạ 30→7, 14→3, 7→3, 3→1, 1→1', () => {
  assert.deepEqual(srs.INTERVALS, [1, 3, 7, 14, 30]);
  assert.equal(srs.nextIntervalOnCorrect(1), 3);
  assert.equal(srs.nextIntervalOnCorrect(3), 7);
  assert.equal(srs.nextIntervalOnCorrect(7), 14);
  assert.equal(srs.nextIntervalOnCorrect(14), 30);
  assert.equal(srs.nextIntervalOnCorrect(30), 30);
  assert.equal(srs.nextIntervalOnCorrect(0), 1);

  assert.equal(srs.nextIntervalOnWrong(30), 7);
  assert.equal(srs.nextIntervalOnWrong(14), 3);
  assert.equal(srs.nextIntervalOnWrong(7), 3);
  assert.equal(srs.nextIntervalOnWrong(3), 1);
  assert.equal(srs.nextIntervalOnWrong(1), 1);
  assert.equal(srs.nextIntervalOnWrong(0), 1);
});

test('SRS: trạng thái suy ra từ intervalDays (0 unlearned, 1/3/7 learning, 14/30 mastered)', () => {
  assert.equal(srs.statusForInterval(0), 'unlearned');
  assert.equal(srs.statusForInterval(1), 'learning');
  assert.equal(srs.statusForInterval(3), 'learning');
  assert.equal(srs.statusForInterval(7), 'learning');
  assert.equal(srs.statusForInterval(14), 'mastered');
  assert.equal(srs.statusForInterval(30), 'mastered');
  assert.deepEqual(srs.createDefaultProgress(), {
    status: 'unlearned', intervalDays: 0, dueDateKey: null,
    lastReviewedDate: null, lastResult: null
  });
  // intervalDays ngoài thang bị chuẩn hóa về 0/unlearned.
  const normalized = srs.normalizeProgress({ status: 'mastered', intervalDays: 99, dueDateKey: 'bad' });
  assert.equal(normalized.intervalDays, 0);
  assert.equal(normalized.status, 'unlearned');
  assert.equal(normalized.dueDateKey, null);
});

test('SRS: ngày lịch địa phương YYYY-MM-DD và cộng ngày qua tháng/năm', () => {
  assert.equal(srs.getLocalDateKey(new Date(2026, 0, 5)), '2026-01-05');
  assert.equal(srs.getLocalDateKey(new Date(2026, 11, 31)), '2026-12-31');
  assert.match(srs.getLocalDateKey(), /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(srs.addDaysToDateKey('2026-01-31', 1), '2026-02-01');
  assert.equal(srs.addDaysToDateKey('2026-12-31', 1), '2027-01-01');
  assert.equal(srs.addDaysToDateKey('2026-02-28', 7), '2026-03-07');
  assert.equal(srs.addDaysToDateKey('bad', 1), null);
});

test('SRS: applyReviewResult tính dueDateKey = today + interval mới, đúng/sai chuyển bậc', () => {
  const correct = srs.applyReviewResult({ status: 'learning', intervalDays: 3, dueDateKey: '2026-01-10' }, true, '2026-01-10');
  assert.deepEqual(correct, {
    status: 'learning', intervalDays: 7, dueDateKey: '2026-01-17',
    lastReviewedDate: '2026-01-10', lastResult: 'correct'
  });

  const wrong = srs.applyReviewResult({ status: 'mastered', intervalDays: 30, dueDateKey: '2026-01-10' }, false, '2026-01-10');
  assert.deepEqual(wrong, {
    status: 'learning', intervalDays: 7, dueDateKey: '2026-01-17',
    lastReviewedDate: '2026-01-10', lastResult: 'wrong'
  });

  const mastered = srs.applyReviewResult({ status: 'learning', intervalDays: 14, dueDateKey: '2026-01-10' }, true, '2026-01-10');
  assert.equal(mastered.status, 'mastered');
  assert.equal(mastered.intervalDays, 30);
  assert.equal(mastered.dueDateKey, '2026-02-09');
});

// ===== Hàng đợi ôn tập =====

test('SRS: pickReviewQueue chỉ lấy mẫu đã học đến hạn, quá hạn lâu nhất trước, tối đa 5', () => {
  const map = {
    g8_1: { status: 'learning', intervalDays: 3, dueDateKey: '2026-01-08' },
    g8_2: { status: 'unlearned', intervalDays: 0, dueDateKey: null }, // chưa học: loại
    g9_1: { status: 'learning', intervalDays: 7, dueDateKey: '2026-01-11' }, // chưa đến hạn: loại
    g9_2: { status: 'mastered', intervalDays: 14, dueDateKey: '2026-01-01' }
  };
  assert.deepEqual(srs.pickReviewQueue(map, '2026-01-10'), ['g9_2', 'g8_1']);
  assert.equal(srs.countDue(map, '2026-01-10'), 2);
  assert.equal(srs.isDue(map.g9_1, '2026-01-10'), false);
  assert.equal(srs.isDue(map.g8_2, '2026-01-10'), false);

  // Giới hạn 5: tạo 7 mẫu đến hạn → chỉ lấy 5 quá hạn nhất.
  const many = {};
  for (let i = 0; i < 7; i++) {
    many['p' + i] = { status: 'learning', intervalDays: 1, dueDateKey: '2026-01-0' + (i + 1) };
  }
  assert.deepEqual(srs.pickReviewQueue(many, '2026-01-10'), ['p0', 'p1', 'p2', 'p3', 'p4']);
  assert.deepEqual(srs.pickReviewQueue(many, '2026-01-10', 2), ['p0', 'p1']);
});

// ===== Seeded shuffle / chọn câu xác định =====

test('SEED: createSeededRng xác định theo seed; shuffle giữ nguyên tập phần tử', () => {
  const rngA = srs.createSeededRng(42);
  const rngB = srs.createSeededRng(42);
  const seqA = [rngA(), rngA(), rngA(), rngA(), rngA()];
  const seqB = [rngB(), rngB(), rngB(), rngB(), rngB()];
  assert.deepEqual(seqA, seqB);
  seqA.forEach(v => assert.ok(v >= 0 && v < 1));

  const input = ['a', 'b', 'c', 'd'];
  const shuffled1 = srs.shuffle(input, srs.createSeededRng(7));
  const shuffled2 = srs.shuffle(input, srs.createSeededRng(7));
  assert.deepEqual(shuffled1, shuffled2);
  assert.deepEqual(shuffled1.slice().sort(), input.slice().sort());
  assert.deepEqual(input, ['a', 'b', 'c', 'd'], 'shuffle không được sửa mảng gốc');
});

test('SEED: buildDetailQuiz với cùng seed cho shuffledOptions giống hệt; seed khác làm đổi thứ tự', () => {
  const pattern = byId('g8_1');
  const first = srs.buildDetailQuiz(pattern, 42);
  const second = srs.buildDetailQuiz(pattern, srs.createSeededRng(42));
  assert.deepEqual(first.map(q => q.shuffledOptions), second.map(q => q.shuffledOptions));
  assert.equal(first.length, pattern.quizzes.length);
  first.forEach((q, i) => {
    assert.equal(q.grammarId, 'g8_1');
    assert.equal(q.quizId, pattern.quizzes[i].id);
    assert.deepEqual(q.shuffledOptions.slice().sort(), q.options.slice().sort());
    assert.ok(q.shuffledOptions.indexOf(q.answer) >= 0);
  });

  // Ít nhất một seed khác trong 1..20 phải cho thứ tự options khác seed 42 ở câu đầu.
  const base = first[0].shuffledOptions.join('|');
  let differs = false;
  for (let seed = 1; seed <= 20; seed++) {
    const other = srs.buildDetailQuiz(pattern, seed)[0].shuffledOptions.join('|');
    if (seed !== 42 && other !== base) { differs = true; break; }
  }
  assert.ok(differs, 'đáp án không được cố định vị trí bất kể seed');
});

test('SEED: buildReviewQuiz chọn câu & trộn options xác định theo seed, chỉ gồm mẫu đến hạn', () => {
  const items = {
    g8_1: { status: 'learning', intervalDays: 1, dueDateKey: '2026-01-09' },
    g8_2: { status: 'unlearned', intervalDays: 0, dueDateKey: null },
    g9_1: { status: 'learning', intervalDays: 3, dueDateKey: '2026-01-20' },
    g9_2: { status: 'learning', intervalDays: 7, dueDateKey: '2026-01-10' }
  };
  const a = srs.buildReviewQuiz(PATTERNS, items, '2026-01-10', 99);
  const b = srs.buildReviewQuiz(PATTERNS, items, '2026-01-10', { seed: 99 });
  assert.deepEqual(a.map(q => q.grammarId), ['g8_1', 'g9_2']);
  assert.deepEqual(
    a.map(q => [q.quizId, q.shuffledOptions]),
    b.map(q => [q.quizId, q.shuffledOptions])
  );
  // Dựng quiz không được thay đổi tiến độ (abort-no-write ở tầng thuần).
  assert.deepEqual(items.g8_1, { status: 'learning', intervalDays: 1, dueDateKey: '2026-01-09' });
});

// ===== Commit-once & abort-no-write =====

test('COMMIT-DETAIL: mẫu mới chốt mốc 1 ngày (learning, due=today+1); gọi lại cùng sessionId không ghi trùng', () => {
  const before = stateWith({});
  const first = srs.commitDetailPractice(before, 'g8_1', '2026-01-10', 'sess-detail-1');
  assert.equal(first.committed, true);
  assert.deepEqual(first.state.items.g8_1, {
    status: 'learning', intervalDays: 1, dueDateKey: '2026-01-11',
    lastReviewedDate: '2026-01-10', lastResult: 'learned'
  });

  const second = srs.commitDetailPractice(first.state, 'g8_1', '2026-01-10', 'sess-detail-1');
  assert.equal(second.committed, false);
  assert.deepEqual(second.state.items.g8_1, first.state.items.g8_1);
});

test('COMMIT-DETAIL: mẫu đã học luyện từ chi tiết giữ nguyên interval/dueDate/status (không nâng khống)', () => {
  const entry = {
    status: 'mastered', intervalDays: 14, dueDateKey: '2026-01-25',
    lastReviewedDate: '2026-01-11', lastResult: 'correct'
  };
  const before = stateWith({ g8_1: entry });
  const result = srs.commitDetailPractice(before, 'g8_1', '2026-01-20', 'sess-detail-2');
  assert.equal(result.committed, true);
  assert.deepEqual(result.state.items.g8_1, entry);
});

test('COMMIT-REVIEW: đúng lên bậc, sai hạ bậc, chốt 1 lần; trùng sessionId không nhảy bậc hai lần', () => {
  const before = stateWith({
    g8_1: { status: 'learning', intervalDays: 1, dueDateKey: '2026-01-10', lastReviewedDate: null, lastResult: null },
    g9_2: { status: 'mastered', intervalDays: 30, dueDateKey: '2026-01-10', lastReviewedDate: null, lastResult: null }
  });
  const results = [
    { grammarId: 'g8_1', correct: true },
    { grammarId: 'g9_2', correct: false }
  ];
  const first = srs.commitReviewSession(before, results, '2026-01-10', 'sess-review-1');
  assert.equal(first.committed, true);
  assert.equal(first.state.items.g8_1.intervalDays, 3);
  assert.equal(first.state.items.g8_1.dueDateKey, '2026-01-13');
  assert.equal(first.state.items.g9_2.intervalDays, 7);
  assert.equal(first.state.items.g9_2.dueDateKey, '2026-01-17');
  assert.equal(first.state.items.g9_2.status, 'learning');

  const second = srs.commitReviewSession(first.state, results, '2026-01-10', 'sess-review-1');
  assert.equal(second.committed, false);
  assert.equal(second.state.items.g8_1.intervalDays, 3, 'không được nhảy bậc lần hai');
  assert.equal(second.state.items.g9_2.intervalDays, 7);
});

test('COMMIT-REVIEW: kết quả trùng grammarId được tổng hợp allOk và áp dụng đúng 1 lần', () => {
  const before = stateWith({
    g8_1: { status: 'learning', intervalDays: 7, dueDateKey: '2026-01-10', lastReviewedDate: null, lastResult: null }
  });
  // Một đúng + một sai cho cùng mẫu → coi là sai (allOk=false), hạ 7→3 đúng một lần.
  const result = srs.commitReviewSession(before, [
    { grammarId: 'g8_1', correct: true },
    { grammarId: 'g8_1', correct: false }
  ], '2026-01-10', 'sess-review-2');
  assert.equal(result.state.items.g8_1.intervalDays, 3);
  assert.equal(result.state.items.g8_1.lastResult, 'wrong');
});

test('ABORT: thoát giữa chừng không gọi commit → state giữ nguyên (kể cả đã chọn đáp án câu cuối)', () => {
  const before = stateWith({
    g8_1: { status: 'unlearned', intervalDays: 0, dueDateKey: null, lastReviewedDate: null, lastResult: null }
  });
  const snapshot = JSON.parse(JSON.stringify(before));

  // Mô phỏng phiên bị hủy: dựng quiz, "trả lời" trong bộ nhớ, rồi thoát mà không commit.
  const questions = srs.buildDetailQuiz(byId('g8_1'), 5);
  const picked = questions[questions.length - 1].answer; // đã chọn đáp án câu cuối
  assert.ok(picked.length > 0);
  // Không gọi commitDetailPractice → state phải nguyên vẹn từng trường.
  assert.deepEqual(before, snapshot);
  assert.equal(srs.hasCommittedSession(before, 'sess-aborted'), false);
});

test('COMMIT: committedSessionIds giữ tối đa 50 session gần nhất', () => {
  let state = stateWith({});
  for (let i = 0; i < 55; i++) {
    state = srs.commitDetailPractice(state, 'g8_1', '2026-01-10', 'sess-cap-' + i).state;
  }
  assert.equal(state.committedSessionIds.length, 50);
  assert.equal(state.committedSessionIds[0], 'sess-cap-5');
  assert.equal(state.committedSessionIds[49], 'sess-cap-54');
});

// ===== Storage: namespace riêng, JSON hỏng tự reset =====

test('STORAGE: key hiragna_grammar_state_v1, schemaVersion 1, state khởi tạo đủ 4 mẫu unlearned', () => {
  assert.equal(storage.STATE_KEY, 'hiragna_grammar_state_v1');
  assert.equal(storage.SCHEMA_VERSION, 1);
  const store = makeMemoryStorage();
  const state = storage.loadState(store);
  assert.equal(state.schemaVersion, 1);
  assert.equal(state.scriptMode, 'kana');
  assert.equal(state.showRomaji, true);
  PATTERNS.forEach(pattern => {
    assert.deepEqual(storage.getItemProgress(state, pattern.id), srs.createDefaultProgress());
  });
  // loadState ghi lại state sạch vào đúng key grammar.
  assert.ok(store.getItem('hiragna_grammar_state_v1') !== null);
});

test('STORAGE: JSON hỏng hoặc sai schemaVersion tự reset state grammar an toàn, không ném lỗi', () => {
  const corrupt = makeMemoryStorage({ hiragna_grammar_state_v1: '{không phải json' });
  const recovered = storage.loadState(corrupt);
  assert.equal(recovered.schemaVersion, 1);
  assert.equal(recovered.scriptMode, 'kana');
  assert.deepEqual(storage.getItemProgress(recovered, 'g9_2'), srs.createDefaultProgress());

  const wrongVersion = makeMemoryStorage({
    hiragna_grammar_state_v1: JSON.stringify({ schemaVersion: 99, items: { g8_1: { intervalDays: 30 } } })
  });
  const reset = storage.loadState(wrongVersion);
  assert.equal(reset.schemaVersion, 1);
  assert.equal(storage.getItemProgress(reset, 'g8_1').intervalDays, 0);

  // Giá trị không phải object cũng reset an toàn.
  const scalar = makeMemoryStorage({ hiragna_grammar_state_v1: '"hello"' });
  assert.equal(storage.loadState(scalar).schemaVersion, 1);
});

test('STORAGE: save/load roundtrip giữ scriptMode/showRomaji/item; storage ném lỗi không vỡ luồng', () => {
  const store = makeMemoryStorage();
  const state = storage.createDefaultState();
  state.scriptMode = 'furi';
  state.showRomaji = false;
  state.items.g8_1 = { status: 'learning', intervalDays: 3, dueDateKey: '2026-01-13', lastReviewedDate: '2026-01-10', lastResult: 'correct' };
  assert.equal(storage.saveState(state, store), true);

  const loaded = storage.loadState(store);
  assert.equal(loaded.scriptMode, 'furi');
  assert.equal(loaded.showRomaji, false);
  assert.equal(loaded.items.g8_1.intervalDays, 3);

  const throwing = {
    getItem: () => { throw new Error('blocked'); },
    setItem: () => { throw new Error('quota'); },
    removeItem: () => {}
  };
  assert.equal(storage.saveState(state, throwing), false);
  const fallback = storage.loadState(throwing);
  assert.equal(fallback.schemaVersion, 1);
  assert.equal(fallback.scriptMode, 'kana');
});

test('STORAGE: wrapper commitDetailPractice/commitReviewSession ghi 1 lần, gọi lặp cùng sessionId không đổi bậc', () => {
  const store = makeMemoryStorage();
  const detail = storage.commitDetailPractice('g8_1', '2026-01-10', 'wrap-detail', store);
  assert.equal(detail.committed, true);
  assert.equal(detail.state.items.g8_1.intervalDays, 1);

  const repeat = storage.commitDetailPractice('g8_1', '2026-01-10', 'wrap-detail', store);
  assert.equal(repeat.committed, false);
  assert.equal(storage.loadState(store).items.g8_1.intervalDays, 1);

  const review = storage.commitReviewSession(
    [{ grammarId: 'g8_1', correct: true }], '2026-01-11', 'wrap-review', store
  );
  assert.equal(review.committed, true);
  assert.equal(review.state.items.g8_1.intervalDays, 3);
  assert.equal(review.state.items.g8_1.dueDateKey, '2026-01-14');
});
