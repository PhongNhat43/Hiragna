// src/grammarData.js
// H007 — Dữ liệu Học ngữ pháp Lego (Phase 1): 4 mẫu Bài 8–9.
// Dữ liệu thuần KHÔNG chứa HTML: mỗi mảnh chữ là token có cấu trúc
// { kana, kanji?, furi?, strike?, hl?, tip? } để UI render theo 3 chế độ chữ.
// - kana: dạng đọc đầy đủ bằng Kana (bắt buộc).
// - kanji: dạng Kanji đầy đủ (tùy chọn; thiếu thì dùng kana).
// - furi: cách đọc của phần Kanji đầu token (vd kana "たかい", kanji "高い", furi "たか").
// - hl: mảnh ghép ngữ pháp — LUÔN hiển thị Kana ở cả 3 chế độ chữ.
// - strike: phần bị bỏ/gạch ngang khi lắp Lego.
// - tip: nghĩa tiếng Việt hiện ở Word Popover khi chạm vào từ.
//
// Chạy được cả Browser (window.HiragnaGrammarData) và Node (module.exports).

(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.HiragnaGrammarData = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const GRAMMAR_PATTERNS = [
    {
      id: 'g8_1',
      lessonId: 'lesson_8',
      lessonLabel: 'Bài 8 · Tính từ',
      goal: 'Nói "không ..." với tính từ đuôi い',
      shortDesc: 'Phủ định tính chất như đắt, nóng, lạnh, thú vị.',
      badge: { kana: '〜くないです', furi: '〜くないです', kanji: '〜くないです' },
      badgeRomaji: '~kunai desu',
      meaningExplain: 'Dùng khi muốn phủ định một tính chất với tính từ kết thúc bằng い.',
      lego: {
        root: [{ kana: 'たかい', kanji: '高い', furi: 'たか' }],
        change: [
          { kana: 'たか', kanji: '高', furi: 'たか' },
          { kana: 'い', strike: true },
          { kana: ' + ' },
          { kana: 'くない', hl: true }
        ],
        result: [
          { kana: 'たか', kanji: '高', furi: 'たか' },
          { kana: 'くないです', hl: true }
        ]
      },
      legoNote: 'Bỏ い, gắn くないです (quá khứ: くなかったです)',
      examples: [
        {
          id: 'g8_1_ex1',
          segments: [
            { kana: 'この ' },
            { kana: 'ほん', kanji: '本', furi: 'ほん', tip: 'ほん (hon) · Sách' },
            { kana: ' は ' },
            { kana: 'たか', kanji: '高', furi: 'たか', tip: 'たかい (takai) · Đắt' },
            { kana: 'くないです', hl: true },
            { kana: '。' }
          ],
          plain: 'このほんはたかくないです。',
          romaji: 'Kono hon wa takakunai desu.',
          vi: 'Quyển sách này không đắt.'
        },
        {
          id: 'g8_1_ex2',
          segments: [
            { kana: 'きょう', kanji: '今日', furi: 'きょう', tip: 'きょう (kyou) · Hôm nay' },
            { kana: ' は ' },
            { kana: 'あつ', kanji: '暑', furi: 'あつ', tip: 'あつい (atsui) · Nóng' },
            { kana: 'くないです', hl: true },
            { kana: '。' }
          ],
          plain: 'きょうはあつくないです。',
          romaji: 'Kyou wa atsukunai desu.',
          vi: 'Hôm nay trời không nóng.'
        }
      ],
      warn: 'Ngoại lệ hay sai: ❌ いくないです → ✅ よくないです (riêng いい - tốt/hay).',
      quizzes: [
        {
          id: 'g8_1_q1',
          before: [
            { kana: 'この ' },
            { kana: 'へや', kanji: '部屋', furi: 'へや' },
            { kana: ' は ' },
            { kana: 'おおき', kanji: '大き', furi: 'おお' }
          ],
          after: [{ kana: '。' }],
          vi: 'Căn phòng này không rộng lớn.',
          options: ['くないです', 'じゃありません', 'です'],
          answer: 'くないです',
          romajiAnswer: 'Kono heya wa ookikunai desu.',
          why: 'おおきい là tính từ đuôi い: bỏ い rồi gắn くないです.'
        },
        {
          id: 'g8_1_q2',
          before: [
            { kana: 'この ' },
            { kana: 'えいが', kanji: '映画', furi: 'えいが' },
            { kana: ' は ' }
          ],
          after: [{ kana: '。' }],
          vi: 'Bộ phim này không hay (dùng いい).',
          options: ['よくないです', 'いくないです', 'いいじゃありません'],
          answer: 'よくないです',
          romajiAnswer: 'Kono eiga wa yokunai desu.',
          why: 'Ngoại lệ: いい luôn đổi thành よくないです.'
        }
      ]
    },
    {
      id: 'g8_2',
      lessonId: 'lesson_8',
      lessonLabel: 'Bài 8 · Tính từ',
      goal: 'Nói "không phải ..." với danh từ & tính từ な',
      shortDesc: 'Phủ định nghề nghiệp, đồ vật hoặc tính từ nhóm な.',
      badge: { kana: '〜じゃありません', furi: '〜じゃありません', kanji: '〜じゃありません' },
      badgeRomaji: '~ja arimasen',
      meaningExplain: 'Dùng khi phủ định danh từ hoặc tính từ đuôi な trong giao tiếp lịch sự.',
      lego: {
        root: [
          { kana: 'しずか', kanji: '静か', furi: 'しず' },
          { kana: 'です' }
        ],
        change: [
          { kana: 'しずか', kanji: '静か', furi: 'しず' },
          { kana: 'です', strike: true },
          { kana: ' + ' },
          { kana: 'じゃありません', hl: true }
        ],
        result: [
          { kana: 'しずか', kanji: '静か', furi: 'しず' },
          { kana: 'じゃありません', hl: true }
        ]
      },
      legoNote: 'Bỏ です / だ, gắn じゃありません',
      examples: [
        {
          id: 'g8_2_ex1',
          segments: [
            { kana: 'ここ は ' },
            { kana: 'しずか', kanji: '静か', furi: 'しず', tip: 'しずか (shizuka) · Yên tĩnh' },
            { kana: 'じゃありません', hl: true },
            { kana: '。' }
          ],
          plain: 'ここはしずかじゃありません。',
          romaji: 'Koko wa shizuka ja arimasen.',
          vi: 'Chỗ này không yên tĩnh.'
        },
        {
          id: 'g8_2_ex2',
          segments: [
            { kana: 'わたし', kanji: '私', furi: 'わたし' },
            { kana: ' は ' },
            { kana: 'せんせい', kanji: '先生', furi: 'せんせい', tip: 'せんせい (sensei) · Giáo viên' },
            { kana: 'じゃありません', hl: true },
            { kana: '。' }
          ],
          plain: 'わたしはせんせいじゃありません。',
          romaji: 'Watashi wa sensei ja arimasen.',
          vi: 'Tôi không phải là giáo viên.'
        }
      ],
      warn: 'Đừng nhầm với tính từ い: không nói ❌ しずかくないです.',
      quizzes: [
        {
          id: 'g8_2_q1',
          before: [
            { kana: 'あそこ は ' },
            { kana: 'えき', kanji: '駅', furi: 'えき' },
            { kana: ' ' }
          ],
          after: [{ kana: '。' }],
          vi: 'Đằng kia không phải nhà ga.',
          options: ['じゃありません', 'くないです', 'くなかったです'],
          answer: 'じゃありません',
          romajiAnswer: 'Asoko wa eki ja arimasen.',
          why: 'えき (nhà ga) là danh từ nên dùng じゃありません.'
        },
        {
          id: 'g8_2_q2',
          before: [
            { kana: 'きょう', kanji: '今日', furi: 'きょう' },
            { kana: ' は ' },
            { kana: 'ひま', kanji: '暇', furi: 'ひま' },
            { kana: ' ' }
          ],
          after: [{ kana: '。' }],
          vi: 'Hôm nay tôi không rảnh.',
          options: ['じゃありません', 'くないです', 'です'],
          answer: 'じゃありません',
          romajiAnswer: 'Kyou wa hima ja arimasen.',
          why: 'ひま là tính từ な nên phủ định bằng じゃありません.'
        }
      ]
    },
    {
      id: 'g9_1',
      lessonId: 'lesson_9',
      lessonLabel: 'Bài 9 · Sở thích & Năng lực',
      goal: 'Nói "thích / giỏi / hiểu cái gì"',
      shortDesc: 'Chọn đúng trợ từ が cho đối tượng yêu thích hoặc năng lực.',
      badge: { kana: 'N が すき / じょうず', furi: 'N が すき / じょうず', kanji: 'N が すき / じょうず' },
      badgeRomaji: 'N ga suki / jouzu',
      meaningExplain: 'Diễn đạt sở thích (すき), khả năng giỏi (じょうず) hoặc sự hiểu biết (わかります).',
      lego: {
        root: [{ kana: 'りょうり', kanji: '料理', furi: 'りょうり' }],
        change: [
          { kana: 'りょうり', kanji: '料理', furi: 'りょうり' },
          { kana: ' + ' },
          { kana: 'が', hl: true }
        ],
        result: [
          { kana: 'が', hl: true },
          { kana: ' ' },
          { kana: 'じょうず', kanji: '上手', furi: 'じょうず' },
          { kana: 'です' }
        ]
      },
      legoNote: 'Đối tượng trước すき / じょうず / わかります luôn đi với が',
      examples: [
        {
          id: 'g9_1_ex1',
          segments: [
            { kana: 'わたし', kanji: '私', furi: 'わたし' },
            { kana: ' は ' },
            { kana: 'にほんりょうり', kanji: '日本料理', furi: 'にほんりょうり', tip: 'にほんりょうり (nihon ryouri) · Món ăn Nhật' },
            { kana: ' ' },
            { kana: 'が', hl: true },
            { kana: ' ' },
            { kana: 'すき', kanji: '好き', furi: 'す', tip: 'すき (suki) · Thích' },
            { kana: 'です。' }
          ],
          plain: 'わたしはにほんりょうりがすきです。',
          romaji: 'Watashi wa nihon ryouri ga suki desu.',
          vi: 'Tôi thích món ăn Nhật.'
        },
        {
          id: 'g9_1_ex2',
          segments: [
            { kana: 'たなかさん', kanji: '田中さん', furi: 'たなか' },
            { kana: ' は ' },
            { kana: 'えいご', kanji: '英語', furi: 'えいご', tip: 'えいご (eigo) · Tiếng Anh' },
            { kana: ' ' },
            { kana: 'が', hl: true },
            { kana: ' ' },
            { kana: 'じょうず', kanji: '上手', furi: 'じょうず', tip: 'じょうず (jouzu) · Giỏi' },
            { kana: 'です。' }
          ],
          plain: 'たなかさんはえいごがじょうずです。',
          romaji: 'Tanaka-san wa eigo ga jouzu desu.',
          vi: 'Anh Tanaka giỏi tiếng Anh.'
        }
      ],
      warn: 'Lỗi hay gặp nhất: dùng ❌ を thay vì ✅ が cho đối tượng thích/giỏi/hiểu.',
      quizzes: [
        {
          id: 'g9_1_q1',
          before: [
            { kana: 'ナムさん は サッカー ' }
          ],
          after: [
            { kana: 'じょうず', kanji: '上手', furi: 'じょうず' },
            { kana: 'です。' }
          ],
          vi: 'Anh Nam đá bóng giỏi.',
          options: ['が', 'を', 'に'],
          answer: 'が',
          romajiAnswer: 'Namu-san wa sakkaa ga jouzu desu.',
          why: 'じょうず (giỏi) đi với trợ từ が.'
        },
        {
          id: 'g9_1_q2',
          before: [
            { kana: 'わたし', kanji: '私', furi: 'わたし' },
            { kana: ' は ' },
            { kana: 'おんがく', kanji: '音楽', furi: 'おんがく' },
            { kana: ' ' }
          ],
          after: [
            { kana: 'すき', kanji: '好き', furi: 'す' },
            { kana: 'です。' }
          ],
          vi: 'Tôi thích âm nhạc.',
          options: ['が', 'を', 'で'],
          answer: 'が',
          romajiAnswer: 'Watashi wa ongaku ga suki desu.',
          why: 'すき (thích) luôn dùng trợ từ が, không dùng を.'
        }
      ]
    },
    {
      id: 'g9_2',
      lessonId: 'lesson_9',
      lessonLabel: 'Bài 9 · Sở thích & Năng lực',
      goal: 'Nói lý do "vì ... nên ..."',
      shortDesc: 'Nối câu nguyên nhân lịch sự với 〜ますから / 〜ですから.',
      badge: { kana: '〜から、〜', furi: '〜から、〜', kanji: '〜から、〜' },
      badgeRomaji: '~kara, ~',
      meaningExplain: 'Dùng khi muốn giải thích lý do trước rồi nêu kết quả ở vế sau (dạng lịch sự Bài 9).',
      lego: {
        root: [
          { kana: 'いそがしい', kanji: '忙しい', furi: 'いそが' },
          { kana: 'です' }
        ],
        change: [
          { kana: 'いそがしい', kanji: '忙しい', furi: 'いそが' },
          { kana: 'です' },
          { kana: ' + ' },
          { kana: 'から、', hl: true }
        ],
        result: [
          { kana: 'から、', hl: true },
          { kana: 'いきません', kanji: '行きません', furi: 'い' }
        ]
      },
      legoNote: 'Đặt 〜ます / 〜です + から、 trước rồi nêu kết quả',
      examples: [
        {
          id: 'g9_2_ex1',
          segments: [
            { kana: 'いそがしい', kanji: '忙しい', furi: 'いそが', tip: 'いそがしい (isogashii) · Bận' },
            { kana: 'です' },
            { kana: 'から、', hl: true },
            { kana: 'いきません', kanji: '行きません', furi: 'い', tip: 'いきません (ikimasen) · Không đi' },
            { kana: '。' }
          ],
          plain: 'いそがしいですから、いきません。',
          romaji: 'Isogashii desu kara, ikimasen.',
          vi: 'Vì bận nên tôi không đi.'
        },
        {
          id: 'g9_2_ex2',
          segments: [
            { kana: 'きょう', kanji: '今日', furi: 'きょう', tip: 'きょう (kyou) · Hôm nay' },
            { kana: ' は ' },
            { kana: 'テスト' },
            { kana: ' ' },
            { kana: 'が' },
            { kana: ' ' },
            { kana: 'あります' },
            { kana: ' ' },
            { kana: 'から、', hl: true },
            { kana: 'うち', tip: 'うち (uchi) · Nhà' },
            { kana: ' で ' },
            { kana: 'べんきょうします', kanji: '勉強します', furi: 'べんきょう', tip: 'べんきょうします (benkyou shimasu) · Học bài' },
            { kana: '。' }
          ],
          plain: 'きょうはテストがありますから、うちでべんきょうします。',
          romaji: 'Kyou wa tesuto ga arimasu kara, uchi de benkyou shimasu.',
          vi: 'Vì hôm nay có bài kiểm tra nên tôi học bài ở nhà.'
        }
      ],
      warn: 'Trật tự ngược tiếng Việt: luôn nói Lý do + から trước.',
      quizzes: [
        {
          id: 'g9_2_q1',
          before: [
            { kana: 'さむい', kanji: '寒い', furi: 'さむ' },
            { kana: 'です ' }
          ],
          after: [
            { kana: '、' },
            { kana: 'まど', kanji: '窓', furi: 'まど' },
            { kana: ' を ' },
            { kana: 'しめます', kanji: '閉めます', furi: 'し' },
            { kana: '。' }
          ],
          vi: 'Vì trời lạnh nên tôi đóng cửa sổ.',
          options: ['から', 'が', 'を'],
          answer: 'から',
          romajiAnswer: 'Samui desu kara, mado o shimemasu.',
          why: 'Nối vế lý do (さむいです) với kết quả bằng から.'
        },
        {
          id: 'g9_2_q2',
          before: [
            { kana: 'じかん', kanji: '時間', furi: 'じかん' },
            { kana: ' が ' },
            { kana: 'ありません ' }
          ],
          after: [
            { kana: '、' },
            { kana: 'タクシー' },
            { kana: ' で ' },
            { kana: 'いきます', kanji: '行きます', furi: 'い' },
            { kana: '。' }
          ],
          vi: 'Vì không có thời gian nên tôi đi taxi.',
          options: ['から', 'に', 'は'],
          answer: 'から',
          romajiAnswer: 'Jikan ga arimasen kara, takushii de ikimasu.',
          why: 'Dùng 〜ませんから để nêu lý do phủ định lịch sự.'
        }
      ]
    }
  ];

  function getPatternById(id) {
    return GRAMMAR_PATTERNS.find(pattern => pattern.id === id) || null;
  }

  // Câu hoàn chỉnh (dạng Kana) của một câu quiz, để kiểm tra không trùng câu ví dụ.
  function quizPlainText(quiz) {
    const join = tokens => (Array.isArray(tokens) ? tokens : [])
      .map(token => (token && token.kana) || '').join('');
    return join(quiz && quiz.before) + ((quiz && quiz.answer) || '') + join(quiz && quiz.after);
  }

  return {
    GRAMMAR_PATTERNS: GRAMMAR_PATTERNS,
    getPatternById: getPatternById,
    quizPlainText: quizPlainText
  };
});
