// src/data/contentStore.js
// H009 — Giai đoạn 1: lớp Content (chỉ đọc) tách khỏi Progress, chuẩn bị cho Supabase (H010).
// - LESSONS: 3 bài phục vụ Luyện tập & Tiến độ (Bài 8, Bài 9, Bài 26).
// - getKanaRows(tab): đọc hiraganaData/katakanaData (src/hiraganaData.js), nhóm theo hàng.
// - getVocabularyList(): map window.HiragnaVocabData sang khung bảng `vocabulary` (an toàn khi thiếu).
// - getGrammarPatterns(): map window.HiragnaGrammarData sang khung bảng `grammar_patterns` (an toàn khi thiếu).
// - PRACTICE_SCENARIOS: câu hỏi tình huống cho Xưởng lắp câu (Bài 8/9/26), mỗi câu có backlink
//   về mẫu ngữ pháp / mục từ vựng thật khi có (câu Bài 26 để backGrammarId/backVocabId = null).
// Chạy được cả Browser (window.HiragnaContentStore) và Node (module.exports).
// Ở Node, dữ liệu kana được đọc từ ../hiraganaData.js bằng fs+vm khi global chưa có sẵn
// (file đó khai báo const toàn cục, không export qua module.exports).

(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.HiragnaContentStore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';

  const LESSONS = [
    {
      id: 'lesson_8',
      number: 8,
      label: 'Bài 8 · Tính từ',
      title: 'Tính từ',
      focus: 'Phủ định tính từ đuôi い (〜くないです) và danh từ/tính từ な (〜じゃありません).'
    },
    {
      id: 'lesson_9',
      number: 9,
      label: 'Bài 9 · Sở thích',
      title: 'Sở thích',
      focus: 'Nói thích/giỏi/hiểu (N が すき / じょうず / わかります) và nêu lý do bằng 〜から.'
    },
    {
      id: 'lesson_26',
      number: 26,
      label: 'Bài 26 · Giải thích lý do',
      title: 'Giải thích lý do',
      focus: 'Giải thích nguyên nhân trước rồi nêu hành động bằng 〜ないので / 〜ますから.'
    }
  ];

  function getLessonById(lessonId) {
    return LESSONS.find(lesson => lesson.id === lessonId) || null;
  }

  // ===== Bảng chữ: nhóm theo hàng theo GROUP_CONFIG của hiraganaData.js =====

  const ROW_LABELS = {
    basic_vowels: 'Nguyên âm',
    k_group: 'Hàng K',
    s_group: 'Hàng S',
    ta_group: 'Hàng T',
    na_group: 'Hàng N',
    ha_group: 'Hàng H',
    ma_group: 'Hàng M',
    ya_group: 'Hàng Y',
    ra_group: 'Hàng R',
    wa_group: 'Hàng W',
    ga_group: 'Hàng G',
    za_group: 'Hàng Z',
    da_group: 'Hàng D',
    ba_group: 'Hàng B',
    pa_group: 'Hàng P',
    yoon_basic: 'Âm ghép (yoon)',
    yoon_dakuten: 'Âm ghép có dấu (yoon dakuten)'
  };

  // Ví dụ minh họa gọn theo romaji: [từ, cách đọc romaji, nghĩa tiếng Việt].
  const KANA_EXAMPLES = {
    a: ['あめ', 'ame', 'kẹo'], i: ['いぬ', 'inu', 'chó'], u: ['うみ', 'umi', 'biển'],
    e: ['えき', 'eki', 'nhà ga'], o: ['おかね', 'okane', 'tiền'],
    ka: ['かぜ', 'kaze', 'gió'], ki: ['き', 'ki', 'cây'], ku: ['くも', 'kumo', 'mây'],
    ke: ['けーき', 'keeki', 'bánh'], ko: ['ここ', 'koko', 'ở đây'],
    sa: ['さかな', 'sakana', 'cá'], shi: ['しか', 'shika', 'hươu'], su: ['すし', 'sushi', 'sushi'],
    se: ['せんせい', 'sensei', 'giáo viên'], so: ['そら', 'sora', 'bầu trời'],
    ta: ['たまご', 'tamago', 'trứng'], chi: ['ちず', 'chizu', 'bản đồ'],
    tsu: ['つき', 'tsuki', 'mặt trăng'], te: ['てがみ', 'tegami', 'bức thư'],
    to: ['とり', 'tori', 'chim'],
    na: ['なまえ', 'namae', 'tên'], ni: ['にほん', 'nihon', 'Nhật Bản'],
    nu: ['ぬの', 'nuno', 'vải'], ne: ['ねこ', 'neko', 'mèo'], no: ['ノート', 'nooto', 'vở'],
    ha: ['はな', 'hana', 'hoa'], hi: ['ひる', 'hiru', 'buổi trưa'], fu: ['ふね', 'fune', 'tàu'],
    he: ['へや', 'heya', 'phòng'], ho: ['ほん', 'hon', 'sách'],
    ma: ['まち', 'machi', 'phố'], mi: ['みず', 'mizu', 'nước'], mu: ['むし', 'mushi', 'côn trùng'],
    me: ['めがね', 'megane', 'kính'], mo: ['もも', 'momo', 'quả đào'],
    ya: ['やま', 'yama', 'núi'], yu: ['ゆき', 'yuki', 'tuyết'], yo: ['よる', 'yoru', 'buổi đêm'],
    ra: ['ラーメン', 'raamen', 'mì ramen'], ri: ['りんご', 'ringo', 'táo'],
    ru: ['ルール', 'ruuru', 'quy tắc'], re: ['レモン', 'remon', 'quả chanh'],
    ro: ['ロボット', 'robotto', 'người máy'],
    wa: ['わに', 'wani', 'cá sấu'], wo: ['ほんをよむ', 'hon o yomu', 'đọc sách'],
    n: ['えんぴつ', 'enpitsu', 'bút chì'],
    ga: ['がっこう', 'gakkou', 'trường học'], gi: ['ぎんこう', 'ginkou', 'ngân hàng'],
    gu: ['ぐあい', 'guai', 'tình trạng'], ge: ['げんき', 'genki', 'khỏe mạnh'],
    go: ['ごはん', 'gohan', 'cơm'],
    za: ['ざっし', 'zasshi', 'tạp chí'], ji: ['じかん', 'jikan', 'thời gian'],
    zu: ['ずぼん', 'zubon', 'quần'], ze: ['ぜんぶ', 'zenbu', 'toàn bộ'],
    zo: ['ぞう', 'zou', 'con voi'],
    da: ['だれ', 'dare', 'ai đó'], di: ['ぢ', 'ji', 'âm ぢ (hiếm gặp)'],
    du: ['づ', 'zu', 'âm づ (hiếm gặp)'], de: ['でんしゃ', 'densha', 'tàu điện'],
    do: ['どうぶつ', 'doubutsu', 'động vật'],
    ba: ['ばんごはん', 'bangohan', 'bữa tối'], bi: ['びょういん', 'byouin', 'bệnh viện'],
    bu: ['ぶんぼうぐ', 'bunbougu', 'dụng cụ học tập'], be: ['べんきょう', 'benkyou', 'học tập'],
    bo: ['ボールペン', 'boorupen', 'bút bi'],
    pa: ['パン', 'pan', 'bánh mì'], pi: ['ピカピカ', 'pikapika', 'sáng bóng'],
    pu: ['プール', 'puuru', 'bể bơi'], pe: ['ペン', 'pen', 'bút'],
    po: ['ポスト', 'posuto', 'hộp thư']
  };

  function _kanaExample(romaji) {
    const entry = KANA_EXAMPLES[romaji];
    if (!entry) return null;
    return { word: entry[0], romaji: entry[1], meaning: entry[2] };
  }

  let kanaCache = null;

  // Đọc hiraganaData/katakanaData/GROUP_CONFIG: ưu tiên global sẵn có (browser <script>
  // hoặc test nạp trước), thiếu thì ở Node tự đọc ../hiraganaData.js qua fs+vm.
  // Không bao giờ ném lỗi: thiếu dữ liệu thì trả null và getKanaRows trả [].
  function _loadKanaData() {
    if (kanaCache) return kanaCache;
    let hiragana = null;
    let katakana = null;
    let groupConfig = null;
    try {
      if (typeof hiraganaData !== 'undefined') hiragana = hiraganaData;
    } catch (error) { /* bỏ qua */ }
    try {
      if (typeof katakanaData !== 'undefined') katakana = katakanaData;
    } catch (error) { /* bỏ qua */ }
    try {
      if (typeof GROUP_CONFIG !== 'undefined') groupConfig = GROUP_CONFIG;
    } catch (error) { /* bỏ qua */ }
    if (!hiragana && root && Array.isArray(root.hiraganaData)) hiragana = root.hiraganaData;
    if (!katakana && root && Array.isArray(root.katakanaData)) katakana = root.katakanaData;

    if ((!hiragana || !katakana) && typeof module === 'object' && module.exports
      && typeof require === 'function') {
      try {
        const fs = require('fs');
        const path = require('path');
        const vm = require('vm');
        const source = fs.readFileSync(path.join(__dirname, '..', 'hiraganaData.js'), 'utf8');
        const sandbox = {};
        vm.runInNewContext(
          source + '\n;__h009Kana = {'
            + ' hiraganaData: hiraganaData,'
            + ' katakanaData: katakanaData,'
            + ' GROUP_CONFIG: GROUP_CONFIG'
            + ' };',
          sandbox,
          { filename: 'hiraganaData.js' }
        );
        if (!hiragana && Array.isArray(sandbox.__h009Kana.hiraganaData)) {
          hiragana = sandbox.__h009Kana.hiraganaData;
        }
        if (!katakana && Array.isArray(sandbox.__h009Kana.katakanaData)) {
          katakana = sandbox.__h009Kana.katakanaData;
        }
        if (!groupConfig && sandbox.__h009Kana.GROUP_CONFIG) {
          groupConfig = sandbox.__h009Kana.GROUP_CONFIG;
        }
        // Đặt lên globalThis để vocabData.js (cần global bảng chữ) nạp được ở Node.
        if (root) {
          if (Array.isArray(hiragana)) root.hiraganaData = hiragana;
          if (Array.isArray(katakana)) root.katakanaData = katakana;
        }
      } catch (error) {
        // Không đọc được file (môi trường lạ) → giữ null, getKanaRows trả [].
      }
    }
    kanaCache = { hiragana: hiragana, katakana: katakana, groupConfig: groupConfig };
    return kanaCache;
  }

  function _toKanaItem(entry) {
    if (!entry || typeof entry.kana !== 'string') return null;
    return {
      kana: entry.kana,
      romaji: typeof entry.romaji === 'string' ? entry.romaji : '',
      example: _kanaExample(entry.romaji)
    };
  }

  // tab: 'hiragana' | 'katakana' (thiếu tab → hiragana; tab lạ → []).
  // Trả: [{ id, label, items: [{ kana, romaji, example }] }] theo hàng của GROUP_CONFIG;
  // thiếu GROUP_CONFIG thì chia cụm 5 ký tự liên tiếp theo thứ tự dữ liệu.
  function getKanaRows(tab) {
    let normalized = tab;
    if (normalized === undefined || normalized === null) normalized = 'hiragana';
    if (normalized !== 'hiragana' && normalized !== 'katakana') return [];
    const loaded = _loadKanaData();
    const data = normalized === 'katakana' ? loaded.katakana : loaded.hiragana;
    if (!Array.isArray(data) || data.length === 0) return [];

    const scriptConfig = loaded.groupConfig && typeof loaded.groupConfig === 'object'
      ? loaded.groupConfig[normalized]
      : null;
    if (scriptConfig && typeof scriptConfig === 'object') {
      const rows = [];
      Object.keys(scriptConfig).forEach(groupKey => {
        if (groupKey === 'all') return;
        const group = scriptConfig[groupKey];
        if (!group || !Array.isArray(group.filter)) return;
        const wanted = {};
        group.filter.forEach(romaji => { wanted[romaji] = true; });
        const items = data
          .filter(entry => entry && wanted[entry.romaji])
          .map(_toKanaItem)
          .filter(Boolean);
        if (items.length === 0) return;
        rows.push({
          id: normalized + ':' + groupKey,
          label: ROW_LABELS[groupKey] || group.label || groupKey,
          items: items
        });
      });
      if (rows.length > 0) return rows;
    }

    const fallbackLabels = [
      'Nguyên âm', 'Hàng K', 'Hàng S', 'Hàng T', 'Hàng N',
      'Hàng H', 'Hàng M', 'Hàng Y', 'Hàng R', 'Hàng W'
    ];
    const rows = [];
    for (let i = 0, rowIndex = 0; i < data.length; i += 5, rowIndex++) {
      const items = data.slice(i, i + 5).map(_toKanaItem).filter(Boolean);
      if (items.length === 0) continue;
      rows.push({
        id: normalized + ':row_' + (rowIndex + 1),
        label: fallbackLabels[rowIndex] || ('Hàng ' + (rowIndex + 1)),
        items: items
      });
    }
    return rows;
  }

  // ===== Từ vựng → khung bảng `vocabulary` =====

  function _resolveVocabData() {
    if (root && root.HiragnaVocabData && typeof root.HiragnaVocabData === 'object') {
      return root.HiragnaVocabData;
    }
    if (typeof module === 'object' && module.exports && typeof require === 'function') {
      try {
        _loadKanaData(); // vocabData.js cần global hiraganaData/katakanaData khi nạp ở Node
        return require('../vocabData.js');
      } catch (error) {
        return null;
      }
    }
    return null;
  }

  function _toVocabularyRow(item) {
    if (!item || typeof item.id !== 'string' || !item.id) return null;
    return {
      id: item.id,
      jp: typeof item.jp === 'string' ? item.jp : '',
      kana: typeof item.kana === 'string' ? item.kana : '',
      romaji: typeof item.romaji === 'string' ? item.romaji : '',
      meaning: typeof item.meaning === 'string' ? item.meaning : null,
      category: typeof item.category === 'string' ? item.category : '',
      tier: typeof item.tier === 'string' ? item.tier : '',
      lessonId: typeof item.lessonId === 'string' ? item.lessonId : '',
      unitId: typeof item.unitId === 'string' ? item.unitId : '',
      kanji: Array.isArray(item.kanji) ? item.kanji.slice() : [],
      kanjiDetails: item.kanjiDetails && typeof item.kanjiDetails === 'object'
        ? item.kanjiDetails
        : null,
      example: item.example && typeof item.example === 'object'
        ? {
            jp: typeof item.example.jp === 'string' ? item.example.jp : '',
            vi: typeof item.example.vi === 'string' ? item.example.vi : ''
          }
        : null,
      approvalStatus: typeof item.approvalStatus === 'string' ? item.approvalStatus : ''
    };
  }

  // Đọc an toàn: thiếu HiragnaVocabData hoặc dữ liệu hỏng từng phần → bỏ qua mục đó, không ném lỗi.
  function getVocabularyList() {
    const data = _resolveVocabData();
    if (!data || typeof data !== 'object') return [];
    const rows = [];
    const pushAll = items => {
      (Array.isArray(items) ? items : []).forEach(item => {
        const row = _toVocabularyRow(item);
        if (row) rows.push(row);
      });
    };
    if (data.VOCAB_DECKS && typeof data.VOCAB_DECKS === 'object') {
      Object.keys(data.VOCAB_DECKS).forEach(deckId => {
        const deck = data.VOCAB_DECKS[deckId];
        if (!deck || !Array.isArray(deck.lessons)) return;
        deck.lessons.forEach(lesson => pushAll(lesson && lesson.items));
      });
    }
    if (Array.isArray(data.VOCAB_MINNA_LESSONS)) {
      data.VOCAB_MINNA_LESSONS.forEach(lesson => {
        ((lesson && Array.isArray(lesson.units)) ? lesson.units : []).forEach(unit => {
          pushAll(unit && unit.items);
        });
      });
    }
    return rows;
  }

  // ===== Mẫu ngữ pháp → khung bảng `grammar_patterns` =====

  function _resolveGrammarData() {
    if (root && root.HiragnaGrammarData && typeof root.HiragnaGrammarData === 'object') {
      return root.HiragnaGrammarData;
    }
    if (typeof module === 'object' && module.exports && typeof require === 'function') {
      try {
        return require('../grammarData.js');
      } catch (error) {
        return null;
      }
    }
    return null;
  }

  function _toGrammarPatternRow(pattern) {
    if (!pattern || typeof pattern.id !== 'string' || !pattern.id) return null;
    return {
      id: pattern.id,
      lessonId: typeof pattern.lessonId === 'string' ? pattern.lessonId : '',
      lessonLabel: typeof pattern.lessonLabel === 'string' ? pattern.lessonLabel : '',
      goal: typeof pattern.goal === 'string' ? pattern.goal : '',
      shortDesc: typeof pattern.shortDesc === 'string' ? pattern.shortDesc : '',
      badge: pattern.badge && typeof pattern.badge === 'object' ? pattern.badge : null,
      badgeRomaji: typeof pattern.badgeRomaji === 'string' ? pattern.badgeRomaji : '',
      meaningExplain: typeof pattern.meaningExplain === 'string' ? pattern.meaningExplain : '',
      lego: pattern.lego && typeof pattern.lego === 'object' ? pattern.lego : null,
      legoNote: typeof pattern.legoNote === 'string' ? pattern.legoNote : '',
      examples: Array.isArray(pattern.examples) ? pattern.examples : [],
      warn: typeof pattern.warn === 'string' ? pattern.warn : '',
      quizzes: Array.isArray(pattern.quizzes) ? pattern.quizzes : []
    };
  }

  // Đọc an toàn: thiếu HiragnaGrammarData → [].
  function getGrammarPatterns() {
    const data = _resolveGrammarData();
    if (!data || !Array.isArray(data.GRAMMAR_PATTERNS)) return [];
    return data.GRAMMAR_PATTERNS.map(_toGrammarPatternRow).filter(Boolean);
  }

  // ===== Câu hỏi tình huống Xưởng lắp câu (Luyện tập) =====
  // prompt: { kanji, kana, furi } — ba dạng chữ của đề câu;
  // furi ghi thêm furigana trong ngoặc sau phần Kanji (vd: この本（ほん）は…).
  // backGrammarId/backVocabId: id thật trong grammarData/vocabData khi có;
  // câu Bài 26 chưa có mẫu đi kèm ở H009 nên để null như chốt ở Cổng 1.

  const PRACTICE_SCENARIOS = [
    {
      id: 'p8_1',
      lessonId: 'lesson_8',
      lesson: 'Bài 8 · Tính từ',
      skill: 'grammar',
      person: '田中さん',
      situation: 'Bạn đi mua sách cùng田中さん và muốn nói quyển sách này không đắt.',
      goal: 'Phủ định tính từ đuôi い: đắt → không đắt.',
      prompt: {
        kanji: 'この本は＿＿です。',
        kana: 'このほんは＿＿です。',
        furi: 'この本（ほん）は＿＿です。'
      },
      options: ['高くない', '高じゃありません', '高くありません'],
      answer: '高くない',
      romaji: 'Kono hon wa takakunai desu.',
      explain: 'Tính từ đuôi い: bỏ đuôi い rồi gắn くないです (高くないです = không đắt). Không dùng じゃありません với tính từ đuôi い.',
      backGrammarId: 'g8_1',
      backVocabId: 'm2_u1_4'
    },
    {
      id: 'p8_2',
      lessonId: 'lesson_8',
      lesson: 'Bài 8 · Tính từ',
      skill: 'vocab',
      person: '私',
      situation: 'Sáng nay trời không nóng lắm, bạn muốn chọn từ chỉ “nóng” để nói hôm nay không nóng.',
      goal: 'Nhận diện tính từ 暑い (nóng — thời tiết).',
      prompt: {
        kanji: '暑い',
        kana: 'あつい',
        furi: '暑（あつ）い'
      },
      options: ['暑い', '寒い', '新しい', '大きい'],
      answer: '暑い',
      romaji: 'atsui',
      explain: '暑い (あつい) nghĩa là nóng (thời tiết nắng nóng). 寒い là lạnh, 新しい là mới, 大きい là to.',
      backGrammarId: 'g8_1',
      backVocabId: null
    },
    {
      id: 'p8_3',
      lessonId: 'lesson_8',
      lesson: 'Bài 8 · Tính từ',
      skill: 'assembly',
      person: 'ゆきさん',
      situation: 'Hai bạn vừa xem một bộ phim không hay và bạn nhận xét vớiゆきさん.',
      goal: 'Lắp câu phủ định tính từ đuôi い “không thú vị”.',
      prompt: {
        kanji: 'この映画は面白くないです。',
        kana: 'このえいがはおもしろくないです。',
        furi: 'この映画（えいが）は面白（おもしろ）くないです。'
      },
      options: [
        'この映画は面白くないです。',
        'この映画は面白いじゃありません。',
        'この映画は面白くありません。'
      ],
      answer: 'この映画は面白くないです。',
      romaji: 'Kono eiga wa omoshirokunai desu.',
      explain: '面白い là tính từ đuôi い: bỏ い, gắn くないです. じゃありません chỉ dùng với danh từ/tính từ な.',
      backGrammarId: 'g8_1',
      backVocabId: null
    },
    {
      id: 'p9_1',
      lessonId: 'lesson_9',
      lesson: 'Bài 9 · Sở thích',
      skill: 'grammar',
      person: 'ナムさん',
      situation: 'Bạn giới thiệu với mọi người rằng anh Nam đá bóng giỏi.',
      goal: 'Chọn trợ từ đúng trước じょうず (giỏi).',
      prompt: {
        kanji: 'ナムさんはサッカー＿＿上手です。',
        kana: 'ナムさんはサッカー＿＿じょうずです。',
        furi: 'ナムさんはサッカー＿＿上手（じょうず）です。'
      },
      options: ['が', 'を', 'に'],
      answer: 'が',
      romaji: 'Namu-san wa sakkaa ga jouzu desu.',
      explain: 'Đối tượng của sở thích/năng lực (すき・じょうず・わかります) luôn đi với trợ từ が, không dùng を.',
      backGrammarId: 'g9_1',
      backVocabId: null
    },
    {
      id: 'p9_2',
      lessonId: 'lesson_9',
      lesson: 'Bài 9 · Sở thích',
      skill: 'vocab',
      person: '私',
      situation: 'Bạn muốn nói mình thích âm nhạc và cần chọn từ nghĩa “thích”.',
      goal: 'Nhận diện từ 好き (thích).',
      prompt: {
        kanji: '好き',
        kana: 'すき',
        furi: '好（す）き'
      },
      options: ['好き', '上手', '暇', '静か'],
      answer: '好き',
      romaji: 'suki',
      explain: '好き (すき) = thích. 上手 là giỏi, 暇 là rảnh rỗi, 静か là yên tĩnh. Câu đầy đủ: 音楽が好きです.',
      backGrammarId: 'g9_1',
      backVocabId: null
    },
    {
      id: 'p9_3',
      lessonId: 'lesson_9',
      lesson: 'Bài 9 · Sở thích',
      skill: 'assembly',
      person: '田中さん',
      situation: '田中さん mời bạn đi ăn và bạn muốn nói mình thích món ăn Nhật.',
      goal: 'Lắp câu “Tôi thích món ăn Nhật” đúng trợ từ が.',
      prompt: {
        kanji: '私は日本料理が好きです。',
        kana: 'わたしはにほんりょうりがすきです。',
        furi: '私（わたし）は日本料理（にほんりょうり）が好（す）きです。'
      },
      options: [
        '私は日本料理が好きです。',
        '私は日本料理を好きです。',
        '私は日本料理が好きじゃありません。'
      ],
      answer: '私は日本料理が好きです。',
      romaji: 'Watashi wa nihon ryouri ga suki desu.',
      explain: '好き đi với が ở đối tượng (日本料理が好きです). Dùng を là sai; じゃありません là phủ định, không khớp tình huống.',
      backGrammarId: 'g9_1',
      backVocabId: null
    },
    {
      id: 'p26_1',
      lessonId: 'lesson_26',
      lesson: 'Bài 26 · Giải thích lý do',
      skill: 'assembly',
      person: '私',
      situation: 'Ngày mai có bài kiểm tra nên tối nay bạn phải học bài ở nhà thay vì đi chơi.',
      goal: 'Nêu lý do trước bằng 〜から rồi mới nói hành động.',
      prompt: {
        kanji: '明日はテストがある＿＿、今日勉強します。',
        kana: 'あしたはテストがある＿＿、きょうべんきょうします。',
        furi: '明日（あした）はテストがある＿＿、今日（きょう）勉強（べんきょう）します。'
      },
      options: ['から', 'が', 'を'],
      answer: 'から',
      romaji: 'Ashita wa tesuto ga aru kara, kyou benkyou shimasu.',
      explain: 'Lý do “vì có bài kiểm tra” đứng trước, nối bằng から; vế sau mới là kết quả. が/を không nối được hai vế nguyên nhân — kết quả.',
      backGrammarId: null,
      backVocabId: null
    },
    {
      id: 'p26_2',
      lessonId: 'lesson_26',
      lesson: 'Bài 26 · Giải thích lý do',
      skill: 'assembly',
      person: '私',
      situation: 'Bạn không có thời gian nên quyết định đi taxi đến công ty cho nhanh.',
      goal: 'Dùng 〜ないので để nêu lý do phủ định lịch sự, mềm mại hơn から.',
      prompt: {
        kanji: '時間がない＿＿、タクシーで行きます。',
        kana: 'じかんがない＿＿、タクシーでいきます。',
        furi: '時間（じかん）がない＿＿、タクシーで行（い）きます。'
      },
      options: ['ので', 'が', 'に'],
      answer: 'ので',
      romaji: 'Jikan ga nai node, takushii de ikimasu.',
      explain: 'ので nối lý do phủ định (không có thời gian) với kết quả, sắc thái mềm mại — hợp khi giải thích với người khác.',
      backGrammarId: null,
      backVocabId: null
    },
    {
      id: 'p26_3',
      lessonId: 'lesson_26',
      lesson: 'Bài 26 · Giải thích lý do',
      skill: 'assembly',
      person: '私',
      situation: 'Đầu bạn đau nên bạn quyết định đi bệnh viện khám.',
      goal: 'Lắp câu giải thích lý do bằng ので với triệu chứng cụ thể.',
      prompt: {
        kanji: '頭が痛いので、病院へ行きます。',
        kana: 'あたまがいたいので、びょういんへいきます。',
        furi: '頭（あたま）が痛（いた）いので、病院（びょういん）へ行（い）きます。'
      },
      options: [
        '頭が痛いので、病院へ行きます。',
        '頭を痛いので、病院へ行きます。',
        '頭が痛いので病院へ行きますが。'
      ],
      answer: '頭が痛いので、病院へ行きます。',
      romaji: 'Atama ga itai node, byouin e ikimasu.',
      explain: 'Triệu chứng đi với が (頭が痛い), lý do nối bằng ので, kết quả là hành động đi bệnh viện. を sau 頭 và が thừa ở cuối đều sai.',
      backGrammarId: null,
      backVocabId: null
    }
  ];

  function getScenariosByLesson(lesson) {
    const label = typeof lesson === 'string' ? lesson : '';
    const byLabel = LESSONS.find(item => item.label === label);
    const byId = LESSONS.find(item => item.id === label);
    const match = byLabel || byId;
    const target = match ? match.label : label;
    return PRACTICE_SCENARIOS.filter(scenario => scenario.lesson === target);
  }

  return {
    LESSONS: LESSONS,
    PRACTICE_SCENARIOS: PRACTICE_SCENARIOS,
    getLessonById: getLessonById,
    getKanaRows: getKanaRows,
    getVocabularyList: getVocabularyList,
    getGrammarPatterns: getGrammarPatterns,
    getScenariosByLesson: getScenariosByLesson
  };
});
