// tests/h009/h009_stores.test.js
// H009 Giai đoạn 1 — Unit test thuần Node (node:test + node:assert/strict, không dependency ngoài).
// Bao phủ: contentStore (LESSONS, PRACTICE_SCENARIOS Bài 8/9/26, getKanaRows 2 bảng,
// map vocab/grammar) và progressStore (seed sạch, không đụng key Vocab/Grammar,
// getComputedMetrics đọc số thật, record/toggle, khôi phục JSON hỏng).
//
// Chạy: node --test tests/h009/h009_stores.test.js

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const repoRoot = path.resolve(__dirname, '..', '..');
const contentStore = require(path.join(repoRoot, 'src', 'data', 'contentStore.js'));
const progressStore = require(path.join(repoRoot, 'src', 'data', 'progressStore.js'));

// Dữ liệu kana nạp qua node:vm có prototype khác realm → chuẩn hóa JSON trước deepEqual.
const plain = value => JSON.parse(JSON.stringify(value));

const H009_KEY = 'hiragna_h009_state_v1';
const VOCAB_KEY = 'hiragna_vocab_state_v2';
const GRAMMAR_KEY = 'hiragna_grammar_state_v1';
const TODAY = '2026-12-16';

function createFakeStorage(initial) {
  const map = new Map(Object.entries(initial || {}));
  return {
    getItem(key) { return map.has(key) ? map.get(key) : null; },
    setItem(key, value) { map.set(key, String(value)); },
    removeItem(key) { map.delete(key); },
    keys() { return Array.from(map.keys()).sort(); },
    dump() { return Object.fromEntries(map.entries()); }
  };
}

// ===== contentStore: LESSONS & PRACTICE_SCENARIOS =====

test('CONTENT: LESSONS đủ 3 bài Bài 8 · Tính từ, Bài 9 · Sở thích, Bài 26 · Giải thích lý do', () => {
  assert.deepEqual(
    contentStore.LESSONS.map(lesson => lesson.label),
    ['Bài 8 · Tính từ', 'Bài 9 · Sở thích', 'Bài 26 · Giải thích lý do']
  );
  assert.deepEqual(contentStore.LESSONS.map(lesson => lesson.number), [8, 9, 26]);
  const ids = new Set(contentStore.LESSONS.map(lesson => lesson.id));
  assert.equal(ids.size, contentStore.LESSONS.length, 'id LESSONS phải duy nhất');
  contentStore.LESSONS.forEach(lesson => {
    assert.equal(typeof lesson.title, 'string');
    assert.ok(lesson.title.length > 0);
  });
});

test('CONTENT: PRACTICE_SCENARIOS đủ Bài 8/9/26, đúng schema và đáp án duy nhất trong options', () => {
  const scenarios = contentStore.PRACTICE_SCENARIOS;
  assert.ok(Array.isArray(scenarios) && scenarios.length > 0);
  ['Bài 8 · Tính từ', 'Bài 9 · Sở thích', 'Bài 26 · Giải thích lý do'].forEach(label => {
    assert.ok(
      scenarios.some(scenario => scenario.lesson === label),
      'thiếu tình huống cho ' + label
    );
  });

  const ids = new Set();
  scenarios.forEach(scenario => {
    assert.equal(typeof scenario.id, 'string');
    assert.ok(scenario.id.length > 0);
    assert.ok(!ids.has(scenario.id), 'id tình huống trùng: ' + scenario.id);
    ids.add(scenario.id);

    assert.ok(['vocab', 'grammar', 'assembly'].indexOf(scenario.skill) >= 0,
      scenario.id + ': skill không hợp lệ: ' + scenario.skill);
    assert.equal(typeof scenario.person, 'string');
    assert.ok(scenario.person.length > 0, scenario.id + ': thiếu person');
    assert.equal(typeof scenario.situation, 'string');
    assert.ok(scenario.situation.length > 0, scenario.id + ': thiếu situation');
    assert.equal(typeof scenario.goal, 'string');
    assert.ok(scenario.goal.length > 0, scenario.id + ': thiếu goal');

    assert.ok(scenario.prompt && typeof scenario.prompt === 'object', scenario.id + ': thiếu prompt');
    ['kanji', 'kana', 'furi'].forEach(form => {
      assert.equal(typeof scenario.prompt[form], 'string', scenario.id + ': prompt.' + form);
      assert.ok(scenario.prompt[form].length > 0, scenario.id + ': prompt.' + form + ' rỗng');
    });

    assert.ok(Array.isArray(scenario.options) && scenario.options.length >= 2,
      scenario.id + ': options phải có ít nhất 2 lựa chọn');
    assert.equal(new Set(scenario.options).size, scenario.options.length,
      scenario.id + ': options trùng nhau');
    assert.equal(
      scenario.options.filter(option => option === scenario.answer).length,
      1,
      scenario.id + ': options phải chứa đúng 1 answer'
    );

    assert.equal(typeof scenario.romaji, 'string');
    assert.ok(scenario.romaji.length > 0, scenario.id + ': thiếu romaji');
    assert.equal(typeof scenario.explain, 'string');
    assert.ok(scenario.explain.length > 0, scenario.id + ': thiếu explain');
    assert.ok('backGrammarId' in scenario && 'backVocabId' in scenario,
      scenario.id + ': thiếu backGrammarId/backVocabId');

    if (scenario.lesson === 'Bài 26 · Giải thích lý do') {
      assert.equal(scenario.backGrammarId, null, scenario.id + ': Bài 26 phải để backGrammarId null');
      assert.equal(scenario.backVocabId, null, scenario.id + ': Bài 26 phải để backVocabId null');
    }
  });
});

test('CONTENT: tình huống Bài 8/9 backlink tới mẫu ngữ pháp thật (g8_1/g8_2/g9_1/g9_2)', () => {
  const grammarIds = new Set(['g8_1', 'g8_2', 'g9_1', 'g9_2']);
  contentStore.PRACTICE_SCENARIOS
    .filter(scenario => scenario.lesson !== 'Bài 26 · Giải thích lý do')
    .forEach(scenario => {
      assert.ok(
        grammarIds.has(scenario.backGrammarId),
        scenario.id + ': backGrammarId không thuộc mẫu thật: ' + scenario.backGrammarId
      );
    });
  // Bài 8 câu g8_1 phải trỏ đúng mẫu phủ định tính từ ở grammarData.
  const p81 = contentStore.PRACTICE_SCENARIOS.find(scenario => scenario.id === 'p8_1');
  assert.equal(p81.backGrammarId, 'g8_1');
  assert.equal(p81.backVocabId, 'm2_u1_4'); // 本 trong vocabData thật
});

// ===== contentStore: getKanaRows =====

test('CONTENT: getKanaRows(hiragana) nhóm hàng 5 chữ bắt đầu từ Nguyên âm, tổng 98 ký tự', () => {
  const rows = contentStore.getKanaRows('hiragana');
  assert.ok(rows.length > 0);
  assert.equal(rows[0].label, 'Nguyên âm');
  assert.deepEqual(plain(rows[0].items.map(item => item.romaji)), ['a', 'i', 'u', 'e', 'o']);
  assert.deepEqual(plain(rows[0].items.map(item => item.kana)), ['あ', 'い', 'う', 'え', 'お']);
  // Hàng K đúng 5 chữ ka..ko.
  const kRow = rows.find(row => row.label === 'Hàng K');
  assert.ok(kRow, 'thiếu hàng K');
  assert.deepEqual(plain(kRow.items.map(item => item.romaji)), ['ka', 'ki', 'ku', 'ke', 'ko']);
  // Hàng cơ bản (trước dakuten) mỗi hàng tối đa 5 ký tự.
  rows.slice(0, 10).forEach(row => {
    assert.ok(row.items.length >= 1 && row.items.length <= 5,
      row.label + ': hàng cơ bản phải có 1-5 ký tự, có ' + row.items.length);
  });
  const total = rows.reduce((sum, row) => sum + row.items.length, 0);
  assert.equal(total, 98);
  // Ví dụ minh họa có mặt ở các hàng cơ bản.
  assert.ok(rows[0].items[0].example && rows[0].items[0].example.word.length > 0,
    'ký tự あ phải có ví dụ minh họa');
});

test('CONTENT: getKanaRows(katakana) đọc đúng bảng Katakana; tab lạ trả []', () => {
  const rows = contentStore.getKanaRows('katakana');
  assert.ok(rows.length > 0);
  assert.equal(rows[0].label, 'Nguyên âm');
  assert.deepEqual(plain(rows[0].items.map(item => item.kana)), ['ア', 'イ', 'ウ', 'エ', 'オ']);
  const total = rows.reduce((sum, row) => sum + row.items.length, 0);
  assert.equal(total, 98);
  assert.deepEqual(contentStore.getKanaRows('kanji'), []);
  assert.deepEqual(contentStore.getKanaRows('bogus-tab'), []);
});

// ===== contentStore: map sang khung bảng vocab/grammar =====

test('CONTENT: getVocabularyList map đủ 361 mục thật từ HiragnaVocabData', () => {
  const list = contentStore.getVocabularyList();
  assert.equal(list.length, 361);
  const byId = new Map(list.map(row => [row.id, row]));
  const watashi = byId.get('m1_u1_1');
  assert.ok(watashi, 'thiếu m1_u1_1');
  assert.equal(watashi.jp, '私');
  assert.equal(watashi.kana, 'わたし');
  assert.equal(watashi.romaji, 'watashi');
  assert.equal(watashi.meaning, 'Tôi');
  assert.equal(watashi.lessonId, 'm1');
  assert.deepEqual(watashi.kanji, ['私']);
  assert.ok(watashi.example && watashi.example.jp.indexOf('私') >= 0);
  // Mục bảng chữ cũng vào khung bảng.
  const hiraA = byId.get('hira:あ');
  assert.ok(hiraA, 'thiếu mục bảng chữ hira:あ');
  assert.equal(hiraA.kana, 'あ');
  assert.equal(hiraA.romaji, 'a');
  // id duy nhất toàn danh sách.
  assert.equal(new Set(list.map(row => row.id)).size, list.length);
});

test('CONTENT: getGrammarPatterns map đúng 4 mẫu thật sang khung grammar_patterns', () => {
  const patterns = contentStore.getGrammarPatterns();
  assert.deepEqual(patterns.map(pattern => pattern.id), ['g8_1', 'g8_2', 'g9_1', 'g9_2']);
  patterns.forEach(pattern => {
    assert.ok(pattern.lessonLabel.length > 0, pattern.id + ': thiếu lessonLabel');
    assert.ok(pattern.goal.length > 0, pattern.id + ': thiếu goal');
    assert.ok(Array.isArray(pattern.examples) && pattern.examples.length > 0);
    assert.ok(Array.isArray(pattern.quizzes) && pattern.quizzes.length > 0);
  });
  assert.equal(patterns[0].lessonLabel, 'Bài 8 · Tính từ');
});

test('CONTENT: UMD-lite nạp được ở môi trường không có module (window.HiragnaContentStore)', () => {
  const source = fs.readFileSync(path.join(repoRoot, 'src', 'data', 'contentStore.js'), 'utf8');
  const sandbox = {};
  vm.runInNewContext(source, sandbox, { filename: 'contentStore.js' });
  assert.ok(sandbox.HiragnaContentStore, 'thiếu window.HiragnaContentStore');
  assert.equal(sandbox.HiragnaContentStore.LESSONS.length, 3);
  assert.equal(typeof sandbox.HiragnaContentStore.getKanaRows, 'function');
});

// ===== progressStore: khởi tạo sạch & ranh giới key =====

test('PROGRESS: khởi tạo sạch chỉ seed Profile/Kana/Stats, ghi đúng 1 key H009', () => {
  assert.equal(progressStore.STATE_KEY, H009_KEY);
  assert.equal(progressStore.SCHEMA_VERSION, 1);
  const fake = createFakeStorage({});
  const state = progressStore.loadState(fake);

  assert.equal(state.schemaVersion, 1);
  assert.deepEqual(state.profiles, {
    level: 'N4',
    currentLesson: 26,
    completedLessons: 25,
    totalGoalLessons: 50,
    goalLabel: 'JLPT N4',
    daysThisWeek: 4
  });
  // Hiragana cơ bản 46 ký tự đã thuộc; Katakana một phần (30 ký tự đầu).
  assert.equal(Object.keys(state.kanaProgress.hiragana).length, 46);
  assert.equal(Object.keys(state.kanaProgress.katakana).length, 30);
  assert.equal(state.kanaProgress.hiragana['あ'], true);
  assert.equal(state.kanaProgress.katakana['ア'], true);

  assert.deepEqual(state.studySessions.kana, { attempts: 12, correct: 10 });
  assert.deepEqual(state.studySessions.assembly, { attempts: 8, correct: 4 });
  ['Bài 8 · Tính từ', 'Bài 9 · Sở thích', 'Bài 26 · Giải thích lý do'].forEach(label => {
    assert.ok(state.studySessions.byLesson[label], 'thiếu byLesson ' + label);
  });
  const byLessonAttempts = Object.values(state.studySessions.byLesson)
    .reduce((sum, stats) => sum + stats.attempts, 0);
  assert.equal(byLessonAttempts, state.studySessions.assembly.attempts,
    'seed byLesson phải khớp tổng assembly');

  // Chỉ key H009 được ghi; hai key Vocab/Grammar không xuất hiện.
  assert.deepEqual(fake.keys(), [H009_KEY]);
  assert.equal(fake.getItem(VOCAB_KEY), null);
  assert.equal(fake.getItem(GRAMMAR_KEY), null);
  const saved = JSON.parse(fake.getItem(H009_KEY));
  assert.equal(saved.schemaVersion, 1);
  assert.deepEqual(saved.profiles, state.profiles);
});

test('PROGRESS: không ghi/làm hỏng hiragna_vocab_state_v2 và hiragna_grammar_state_v1', () => {
  const vocabSentinel = '{"schemaVersion":2,"legacyResetDone":true,"items":{"m1_u1_1":{"status":"learning"}}}';
  const grammarSentinel = '{"schemaVersion":1,"scriptMode":"furi","items":{"g8_1":{"intervalDays":3}}}';
  const fake = createFakeStorage({
    [VOCAB_KEY]: vocabSentinel,
    [GRAMMAR_KEY]: grammarSentinel,
    hiragna_progress: '{"quiz":1}'
  });

  progressStore.loadState(fake);
  progressStore.toggleKanaLearned('あ', undefined, fake);
  progressStore.recordKanaAttempt({ kana: 'ヲ', correct: true }, fake);
  progressStore.recordPracticeAttempt({ lesson: 'Bài 8 · Tính từ', correct: true }, fake);
  progressStore.getComputedMetrics(fake, TODAY);

  assert.equal(fake.getItem(VOCAB_KEY), vocabSentinel, 'key Vocab bị thay đổi');
  assert.equal(fake.getItem(GRAMMAR_KEY), grammarSentinel, 'key Grammar bị thay đổi');
  assert.equal(fake.getItem('hiragna_progress'), '{"quiz":1}');
  assert.deepEqual(
    fake.keys(),
    [GRAMMAR_KEY, H009_KEY, VOCAB_KEY, 'hiragna_progress'].sort()
  );
});

// ===== progressStore: getComputedMetrics đọc Vocab/Grammar thật =====

function seededMetricsStorage() {
  const vocabState = {
    schemaVersion: 2,
    legacyResetDone: true,
    items: {
      a: { status: 'learning', intervalDays: 3, dueDateKey: '2026-12-16', earlyReview: false },
      b: { status: 'mastered', intervalDays: 14, dueDateKey: '2026-12-10', earlyReview: false },
      c: { status: 'unlearned', intervalDays: 0, dueDateKey: null, earlyReview: false },
      d: { status: 'learning', intervalDays: 7, dueDateKey: '2026-12-25', earlyReview: true }
    },
    committedSessionIds: []
  };
  const grammarState = {
    schemaVersion: 1,
    scriptMode: 'kana',
    showRomaji: true,
    items: {
      g8_1: { status: 'learning', intervalDays: 3, dueDateKey: '2026-12-15', lastResult: 'correct' },
      g9_1: { status: 'unlearned', intervalDays: 0, dueDateKey: null, lastResult: null }
    },
    committedSessionIds: []
  };
  return createFakeStorage({
    [VOCAB_KEY]: JSON.stringify(vocabState),
    [GRAMMAR_KEY]: JSON.stringify(grammarState)
  });
}

test('PROGRESS: getComputedMetrics tính đúng totalDue = vDue + gDue từ Vocab/Grammar thật', () => {
  const fake = seededMetricsStorage();
  const vocabBefore = fake.getItem(VOCAB_KEY);
  const grammarBefore = fake.getItem(GRAMMAR_KEY);
  const metrics = progressStore.getComputedMetrics(fake, TODAY);

  // Vocab: a đến hạn, b quá hạn, d ôn sớm → due 3; c chưa học bị loại.
  assert.equal(metrics.vLearned, 3);
  assert.equal(metrics.vMastered, 1);
  assert.equal(metrics.vDue, 3);
  // Grammar: g8_1 quá hạn → due 1; g9_1 chưa học bị loại.
  assert.equal(metrics.gLearned, 1);
  assert.equal(metrics.gMastered, 0);
  assert.equal(metrics.gDue, 1);
  assert.equal(metrics.totalDue, metrics.vDue + metrics.gDue);
  assert.equal(metrics.totalDue, 4);

  // Tổng mục từ dữ liệu thật (contentStore), không phải số mục trong state SRS.
  assert.equal(metrics.vTotal, contentStore.getVocabularyList().length);
  assert.equal(metrics.gTotal, contentStore.getGrammarPatterns().length);

  // Kana: seed 46 + 30 = 76/196.
  assert.equal(metrics.kanaTotal, 196);
  assert.equal(metrics.kanaDone, 76);
  assert.ok(metrics.kanaDone <= metrics.kanaTotal);

  // Radar 4 kỹ năng + byLesson + profile.
  assert.equal(metrics.skills.vocab.learned, 3);
  assert.equal(metrics.skills.vocab.total, metrics.vTotal);
  assert.equal(metrics.skills.vocab.percent, Math.round((3 / metrics.vTotal) * 100));
  assert.equal(metrics.skills.grammar.learned, 1);
  assert.equal(metrics.skills.grammar.total, 4);
  assert.equal(metrics.skills.kana.done, 76);
  assert.equal(metrics.skills.kana.percent, Math.round((76 / 196) * 100));
  assert.equal(metrics.skills.assembly.attempts, 8);
  assert.equal(metrics.skills.assembly.correct, 4);
  assert.equal(metrics.skills.assembly.percent, 50);
  assert.deepEqual(metrics.byLesson['Bài 8 · Tính từ'], { attempts: 4, correct: 2, percent: 50 });
  assert.equal(metrics.profiles.currentLesson, 26);
  assert.equal(metrics.todayDateKey, TODAY);

  // Đọc metrics không được ghi lại hai key thật.
  assert.equal(fake.getItem(VOCAB_KEY), vocabBefore);
  assert.equal(fake.getItem(GRAMMAR_KEY), grammarBefore);
});

test('PROGRESS: metrics cập nhật đúng sau toggleKanaLearned / recordKanaAttempt / recordPracticeAttempt', () => {
  const fake = seededMetricsStorage();
  const base = progressStore.getComputedMetrics(fake, TODAY);
  assert.equal(base.kanaDone, 76);
  assert.equal(base.byLesson['Bài 8 · Tính từ'].attempts, 4);

  // Toggle: あ đang thuộc → tắt; ヲ (katakana, chưa thuộc) → bật qua quiz đúng.
  const toggled = progressStore.toggleKanaLearned('あ', undefined, fake);
  assert.deepEqual(toggled, { script: 'hiragana', kana: 'あ', learned: false });
  assert.equal(progressStore.isKanaLearned('あ', undefined, fake), false);
  assert.equal(progressStore.isKanaLearned('い', undefined, fake), true);

  const kanaStats = progressStore.recordKanaAttempt({ kana: 'ヲ', correct: true }, fake);
  assert.deepEqual(kanaStats, { attempts: 13, correct: 11 });
  assert.equal(progressStore.isKanaLearned('ヲ', undefined, fake), true,
    'quiz Kana đúng phải đánh dấu ký tự đã thuộc');

  // Dạng boolean ngắn: sai → attempts tăng, correct đứng yên.
  assert.deepEqual(progressStore.recordKanaAttempt(false, fake), { attempts: 14, correct: 11 });

  // Luyện tập: nhãn đầy đủ, số bài và id bài đều chuẩn hóa về cùng nhãn.
  const p8 = progressStore.recordPracticeAttempt({ lesson: 'Bài 8 · Tính từ', correct: true }, fake);
  assert.deepEqual(p8, { attempts: 5, correct: 3 });
  const p26 = progressStore.recordPracticeAttempt({ lesson: 26, correct: false }, fake);
  assert.deepEqual(p26, { attempts: 2, correct: 0 });
  const p9 = progressStore.recordPracticeAttempt({ lesson: 'lesson_9', correct: true }, fake);
  assert.deepEqual(p9, { attempts: 4, correct: 3 });

  const after = progressStore.getComputedMetrics(fake, TODAY);
  // 76 - 1 (あ tắt) + 1 (ヲ bật) = 76.
  assert.equal(after.kanaDone, 76);
  assert.equal(after.skills.kana.done, 76);
  assert.deepEqual(after.byLesson['Bài 8 · Tính từ'], { attempts: 5, correct: 3, percent: 60 });
  assert.deepEqual(after.byLesson['Bài 26 · Giải thích lý do'], { attempts: 2, correct: 0, percent: 0 });
  assert.deepEqual(after.byLesson['Bài 9 · Sở thích'], { attempts: 4, correct: 3, percent: 75 });
  assert.equal(after.skills.assembly.attempts, 11); // 8 seed + 3 lượt mới
  assert.equal(after.skills.assembly.correct, 6); // 4 seed + 2 đúng

  // Vẫn không đụng hai key thật.
  assert.ok(fake.getItem(VOCAB_KEY).indexOf('"a"') >= 0);
});

// ===== progressStore: khôi phục an toàn =====

test('PROGRESS: JSON hỏng hoặc sai schemaVersion tự khôi phục seed, không ném lỗi', () => {
  const corrupt = createFakeStorage({
    [H009_KEY]: '{không phải json',
    [VOCAB_KEY]: '{"giữ-nguyên":true}'
  });
  const recovered = progressStore.loadState(corrupt);
  assert.equal(recovered.schemaVersion, 1);
  assert.equal(recovered.profiles.currentLesson, 26);
  assert.equal(Object.keys(recovered.kanaProgress.hiragana).length, 46);
  assert.deepEqual(recovered.studySessions.kana, { attempts: 12, correct: 10 });
  // Ghi lại JSON hợp lệ đúng key H009; key Vocab giữ nguyên từng byte.
  assert.equal(JSON.parse(corrupt.getItem(H009_KEY)).schemaVersion, 1);
  assert.equal(corrupt.getItem(VOCAB_KEY), '{"giữ-nguyên":true}');

  const wrongVersion = createFakeStorage({
    [H009_KEY]: JSON.stringify({ schemaVersion: 99, profiles: { currentLesson: 1 } })
  });
  const reset = progressStore.loadState(wrongVersion);
  assert.equal(reset.schemaVersion, 1);
  assert.equal(reset.profiles.currentLesson, 26);

  const scalar = createFakeStorage({ [H009_KEY]: '"hello"' });
  assert.equal(progressStore.loadState(scalar).schemaVersion, 1);
});

test('PROGRESS: storage ném lỗi không vỡ luồng; save/load roundtrip giữ trạng thái', () => {
  const broken = {
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('quota'); },
    removeItem() { throw new Error('blocked'); }
  };
  assert.doesNotThrow(() => progressStore.loadState(broken));
  assert.equal(progressStore.saveState(progressStore.createDefaultState(), broken), false);
  assert.doesNotThrow(() => progressStore.getComputedMetrics(broken, TODAY));

  const fake = createFakeStorage({});
  progressStore.toggleKanaLearned('ん', undefined, fake); // đang thuộc → tắt
  const reloaded = progressStore.loadState(fake);
  assert.equal(reloaded.kanaProgress.hiragana['ん'], undefined);
  assert.equal(progressStore.isKanaLearned('ん', undefined, fake), false);
  // Bật lại qua toggle lần hai.
  progressStore.toggleKanaLearned('ん', undefined, fake);
  assert.equal(progressStore.loadState(fake).kanaProgress.hiragana['ん'], true);
});

test('PROGRESS: UMD-lite nạp được ở môi trường không có module (window.HiragnaProgressStore)', () => {
  const source = fs.readFileSync(path.join(repoRoot, 'src', 'data', 'progressStore.js'), 'utf8');
  const sandbox = {};
  vm.runInNewContext(source, sandbox, { filename: 'progressStore.js' });
  assert.ok(sandbox.HiragnaProgressStore, 'thiếu window.HiragnaProgressStore');
  assert.equal(sandbox.HiragnaProgressStore.STATE_KEY, H009_KEY);
  assert.equal(typeof sandbox.HiragnaProgressStore.getComputedMetrics, 'function');
  assert.equal(typeof sandbox.HiragnaProgressStore.toggleKanaLearned, 'function');
});

// ===== H009 GĐ2/GĐ3: khung tĩnh trong index.html + thứ tự nạp script =====

test('GĐ2/GĐ3: index.html có đủ 3 shell mới, slot dùng chung và đúng 5 nút menu', () => {
  const html = fs.readFileSync(path.join(repoRoot, 'src', 'index.html'), 'utf8');
  ['kana-shell', 'practice-shell', 'progress-shell', 'h009-sheet-slot', 'h009-toast-slot']
    .forEach(id => {
      assert.ok(
        html.indexOf('id="' + id + '"') >= 0,
        'thiếu #' + id + ' trong index.html'
      );
    });
  const menus = Array.from(
    html.matchAll(/<button[^>]*class="main-menu-btn menu-card"[^>]*data-menu="([a-z]+)"/g)
  ).map(m => m[1]);
  assert.deepEqual(menus, ['kana', 'vocab', 'grammar', 'practice', 'progress']);
  // Mục Ôn tập / Tìm kiếm và nút legacy cũ phải đã bị gỡ khỏi Trang chủ.
  assert.ok(html.indexOf('data-menu="review"') < 0, 'còn data-menu review');
  assert.ok(html.indexOf('data-menu="search"') < 0, 'còn data-menu search');
  assert.ok(html.indexOf('id="mode-buttons"') < 0, 'còn cụm nút legacy #mode-buttons');
});

test('GĐ2/GĐ3: thứ tự script — content/progress trước grammarStudy/vocabStudy, h009App sau cùng', () => {
  const html = fs.readFileSync(path.join(repoRoot, 'src', 'index.html'), 'utf8');
  const idx = name => html.indexOf('<script src="' + name + '"></script>');
  assert.ok(idx('data/contentStore.js') > 0, 'thiếu contentStore.js');
  assert.ok(idx('data/progressStore.js') > 0, 'thiếu progressStore.js');
  assert.ok(idx('data/contentStore.js') < idx('grammarStudy.js'), 'contentStore phải trước grammarStudy');
  assert.ok(idx('data/progressStore.js') < idx('vocabStudy.js'), 'progressStore phải trước vocabStudy');
  assert.ok(idx('h009App.js') > idx('vocabStudy.js'), 'h009App phải sau vocabStudy');
  assert.ok(idx('h009App.js') > idx('grammarStudy.js'), 'h009App phải sau grammarStudy');
  // GĐ3 fix theo nghiệm thu Chrome thật: bỏ nạp 5 script legacy gây lỗi addEventListener.
  ['progress.js', 'numberData.js', 'quiz.js', 'numberTrainer.js', 'dailyLesson.js'].forEach(name => {
    assert.ok(html.indexOf('<script src="' + name + '"></script>') < 0,
      'script legacy ' + name + ' phải đã bị gỡ khỏi index.html');
  });
  assert.ok(idx('hiraganaData.js') > 0 && idx('hiraganaData.js') < idx('vocabData.js'),
    'hiraganaData.js phải nạp trước vocabData.js');
  assert.ok(idx('lessonsData.js') > 0, 'lessonsData.js được giữ lại');
  const appSource = fs.readFileSync(path.join(repoRoot, 'src', 'h009App.js'), 'utf8');
  assert.ok(appSource.indexOf('getComputedMetrics') >= 0, 'h009App phải đọc metrics thật');
  assert.ok(appSource.indexOf('Đang hoàn thiện ở Giai đoạn 3') < 0,
    'GĐ3 đã gỡ chặn toast tạm thời cho 3 mục');
});
