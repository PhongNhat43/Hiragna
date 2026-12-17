# Spec H007 — Luồng Học ngữ pháp Lego (Phase 1)

> Trạng thái: **Đã duyệt Cổng 1 (có 3 điều kiện)**. Chuẩn bị giao Builder thi công trên nhánh feature riêng.
> Chuẩn đối chiếu trải nghiệm: `tickets/H007-grammar-lego-flow/references/hiragna_grammar_lego_demo-v3.html` (chỉ dùng làm chuẩn UX, không chép nguyên HTML/logic giả lập).

---

## LỚP 1 — LỚP DUYỆT NHANH (TỔNG QUAN & SƠ ĐỒ LUỒNG)

### 1.1 Danh mục luồng nghiệp vụ

| Mã luồng | Tên luồng | Mục đích | Acceptance liên quan |
|---|---|---|---|
| **F1** | Điều hướng & Danh sách mẫu | Mở Học ngữ pháp từ menu chính, hiển thị 4 mẫu Bài 8–9 theo mục đích giao tiếp, badge số mẫu đến hạn | AC-01, AC-02 |
| **F2** | Chi tiết mẫu 3 phần & Tương tác học | Học ý nghĩa + Lego 3 khối, 2 ví dụ (bật/tắt Romaji, nghe TTS, chạm từ xem nghĩa), lưu ý tránh sai, đổi 3 chế độ chữ | AC-03, AC-04 |
| **F3** | Luyện tập từ chi tiết (Detail Quiz) | Luyện câu đục lỗ của 1 mẫu từ trang chi tiết; mẫu mới hoàn tất chốt mốc 1 ngày; mẫu đã học không nâng khống bậc; thoát giữa chừng không ghi | AC-05, AC-07, AC-08 |
| **F4** | Ôn tập SRS đến hạn & Trạng thái rỗng | Chỉ lấy mẫu đến hạn theo ngày lịch địa phương (`<= today`), tối đa 5 câu; đúng/sai chuyển bậc cuối phiên; hàng đợi rỗng về Bài học được | AC-05, AC-09, AC-10 |
| **F5** | Lưu trữ bền vững & Bảo toàn dữ liệu | Lưu `localStorage` theo namespace riêng `hiragna_grammar_state_v1` (`schemaVersion: 1`), tự khôi phục khi JSON hỏng, không chạm luồng Từ vựng | AC-06, AC-11, AC-13 |

### 1.2 Sơ đồ trực quan từng luồng

#### F1 — Điều hướng & Danh sách mẫu

```mermaid
flowchart TD
    A["Menu chính: bấm 2. Học ngữ pháp"] --> B["Ẩn menu chính, mở #grammar-shell (tab Bài học)"]
    B --> C["Nạp state từ hiragna_grammar_state_v1 + kiểm tra ngày hôm nay"]
    C --> D["Tính dueCount (mẫu status != unlearned và dueDateKey <= today)"]
    D --> E{"dueCount > 0?"}
    E -- "Có" --> F["Hiện badge số mẫu đến hạn trên tab Ôn tập"]
    E -- "Không" --> G["Ẩn badge trên tab Ôn tập"]
    F --> H["Render 4 mẫu Bài 8–9 nhóm theo bài: mục đích, giải thích ngắn, mẫu câu, Romaji, icon trạng thái"]
    G --> H
    H --> I["Bấm <- Menu: đóng #grammar-shell, quay về menu chính (không đổi 5 mục khác)"]
```

- **Điều kiện bắt đầu:** Người dùng bấm `2. Học ngữ pháp` tại màn hình chính.
- **Thay đổi dữ liệu / thời điểm ghi:** Chỉ đọc `state` và cập nhật UI; không thay đổi bậc SRS.
- **Ngoại lệ:** Lần đầu mở chưa có key `hiragna_grammar_state_v1` -> khởi tạo state sạch (tất cả 4 mẫu `unlearned`, `dueCount = 0`).

#### F2 — Chi tiết mẫu 3 phần & Chế độ chữ / Romaji / TTS / Popover

```mermaid
flowchart TD
    A["Từ Danh sách: chạm vào 1 thẻ mẫu"] --> B["Mở màn Chi tiết mẫu (ẩn Segmented Control)"]
    B --> C["Hiển thị ghi chú quy ước: mảnh ghép ngữ pháp luôn giữ Kana ở cả 3 chế độ chữ"]
    C --> D["Phần 1: Ý nghĩa + 3 khối Lego (Gốc -> Bỏ/Ghép -> Hoàn chỉnh) + ghi chú"]
    D --> E["Phần 2: 2 ví dụ thực tế (từ có tip gạch chân, nút Nghe, Romaji theo toggle)"]
    E --> F["Phần 3: Lưu ý tránh sai + nút Luyện lắp câu"]
    B --> G{"Tương tác phụ"}
    G -- "Đổi chế độ chữ (Kana / Kanji+Kana / Kanji)" --> H["Lưu scriptMode vào state, render lại Danh sách/Chi tiết/Quiz"]
    G -- "Bật/tắt Romaji" --> I["Lưu showRomaji vào state, ẩn/hiện Romaji ở ví dụ"]
    G -- "Chạm từ gạch chân" --> J["Mở Word Popover (mặt chữ + đọc + nghĩa); bấm Đóng hoặc chuyển màn để ẩn"]
    G -- "Bấm Nghe" --> K{"speechSynthesis sẵn sàng?"}
    K -- "Có" --> L["Cancel lượt cũ, đọc plain text tiếng Nhật (ja-JP)"]
    K -- "Không / lỗi" --> M["Bỏ qua im lặng hoặc toast nhẹ, không vỡ luồng học"]
```

- **Thay đổi dữ liệu / thời điểm ghi:** Chỉ ghi tùy chọn hiển thị (`scriptMode`, `showRomaji`) khi người dùng bấm đổi; không thay đổi tiến độ SRS.

#### F3 — Luyện tập từ chi tiết (Detail Quiz)

```mermaid
flowchart TD
    A["Chi tiết mẫu: bấm Luyện lắp câu"] --> B["Khởi tạo session source='detail', lấy >= 2 câu quiz của mẫu, trộn vị trí options"]
    B --> C["Hiển thị câu đục lỗ: ẩn Romaji, hiện nghĩa tiếng Việt và 3 lựa chọn"]
    C --> D["Người dùng chọn 1 đáp án"]
    D --> E["Khóa nút chọn, điền vào chỗ trống, hiện Feedback (Đúng/Sai + Romaji + Giải thích why)"]
    E --> F{"Người dùng bấm gì?"}
    F -- "Thoát (kể cả ở câu cuối sau khi chọn đáp án)" --> G["Hủy session nháp, KHÔNG ghi SRS, quay về Chi tiết/Danh sách"]
    F -- "Câu tiếp theo" --> C
    F -- "Hoàn thành & Lưu kết quả (ở câu cuối)" --> H{"Mẫu đang là unlearned?"}
    H -- "Đúng (mẫu mới)" --> I["Chốt 1 lần: status='learning', intervalDays=1, dueDateKey=today+1, ghi state"]
    H -- "Sai (mẫu đã học)" --> J["Giữ nguyên intervalDays, dueDateKey, status (không nâng khống bậc)"]
    I --> K["Hiện màn Tổng kết + nút Quay về danh sách"]
    J --> K
```

- **Ngoại lệ:** Nếu bấm `Thoát` bất kỳ lúc nào trước khi bấm `Hoàn thành & Lưu kết quả` ở câu cuối (kể cả đã chọn đáp án câu cuối), kết quả phiên bị hủy hoàn toàn.

#### F4 — Ôn tập SRS đến hạn & Trạng thái rỗng

```mermaid
flowchart TD
    A["Bấm tab Ôn tập"] --> B["Lọc mẫu có status != unlearned và dueDateKey <= today, tối đa 5 mẫu"]
    B --> C{"Số mẫu đến hạn == 0?"}
    C -- "Có (Rỗng)" --> D["Hiện trạng thái rỗng rõ ràng + nút Về Bài học"]
    C -- "Không (1..5 mẫu)" --> E["Mỗi mẫu chọn 1 câu quiz, trộn vị trí options, ẩn Romaji khi hỏi"]
    E --> F["Người dùng trả lời -> hiện Feedback (Romaji + why)"]
    F --> G{"Thoát giữa chừng hay Hoàn thành?"}
    G -- "Thoát (kể cả câu cuối sau khi chọn)" --> H["Hủy session, KHÔNG ghi SRS, quay về Bài học"]
    G -- "Hoàn thành trọn phiên" --> I["Chốt SRS 1 lần (idempotent theo sessionId) cho từng mẫu trong phiên"]
    I --> J{"Kết quả mẫu trong phiên"}
    J -- "Đúng" --> K["Tăng bậc: 1->3->7->14->30 (30 giữ 30); dueDateKey = today + nextInterval; >=14 -> mastered"]
    J -- "Sai" --> L["Hạ bậc: 30->7, 14->3, 7->3, 3->1, 1->1; dueDateKey = today + nextInterval; status='learning'"]
    K --> M["Lưu state + hiện Tổng kết phiên ôn"]
    L --> M
```

#### F5 — Phương án lưu trữ & Mở rộng an toàn (trình Phong duyệt Cổng 1)

- **Vấn đề khảo sát:** Hiện web chỉ có `hiragna_vocab_state_v2` (`src/vocabStorage.js`), chưa có namespace/key cho grammar.
- **Phương án đề xuất:**
  1. Tạo key độc lập **`hiragna_grammar_state_v1`** với **`schemaVersion: 1`** (không đụng `hiragna_vocab_state_v2` và mọi key legacy khác).
  2. Mọi thao tác `JSON.parse` / `localStorage.getItem` / `setItem` bọc `try/catch`; nếu `localStorage` bị chặn thì fallback `memoryStorage` tương tự `vocabStorage.js`.
  3. Nếu dữ liệu `hiragna_grammar_state_v1` bị hỏng JSON, thiếu object hoặc sai `schemaVersion` -> tự động tạo state mặc định sạch (`unlearned` cho cả 4 mẫu) và ghi lại an toàn, không văng lỗi console.
  4. Lưu `committedSessionIds` (tối đa 50 ID gần nhất) để đảm bảo `commitSession` idempotent, không ghi trùng bậc nếu người dùng bấm lặp.

### 1.3 Kiểm duyệt nội dung seed 4 mẫu Bài 8–9

Đối chiếu 4 mẫu trong `hiragna_grammar_lego_demo-v3.html` theo mạch giáo trình Bài 8–9:
1. **`g8_1` (Bài 8 · Tính từ đuôi い phủ định — `〜くないです`)**: Ví dụ 1 (`この ほん は たかくないです`), Ví dụ 2 (`きょう は あつくないです`). Quiz 1 (`この へや は おおきくないです`), Quiz 2 (`この えいが は よくないです` — ngoại lệ `いい`). Khác bối cảnh/từ vựng với ví dụ. **Đạt.**
2. **`g8_2` (Bài 8 · Danh từ & Tính từ な phủ định — `〜じゃありません`)**: Ví dụ 1 (`ここ は しずかじゃありません`), Ví dụ 2 (`わたし は せんせい じゃありません`). Quiz 1 (`あそこ は えき じゃありません`), Quiz 2 (`きょう は ひま じゃありません`). **Đạt.**
3. **`g9_1` (Bài 9 · Sở thích & Năng lực — `N が すき / じょうず`)**: Ví dụ 1 (`わたし は にほんりょうり が すきです`), Ví dụ 2 (`たなかさん は えいご が じょうずです`). Quiz 1 (`ナムさん は サッカー が じょうずです`), Quiz 2 (`わたし は おんがく が すきです`). **Đạt.**
4. **`g9_2` (Bài 9 · Nêu lý do lịch sự — `〜から、〜`)**: Ví dụ 1 (`いそがしいです から、いきません` — "Vì bận nên tôi không đi."), Ví dụ 2 (đã rà lại cho tự nhiên theo lời Phong: `きょう は テスト が あります から、うち で べんきょうします。` — "Vì hôm nay có bài kiểm tra nên tôi học bài ở nhà."). Quiz 1 (`さむいです から、まど を しめます`), Quiz 2 (`じかん が ありません から、タクシー で いきます`). **Đạt.**

> Lưu ý: Tách toàn bộ chuỗi `<ruby>`, `<span class="strike">`, `<span class="hl">` trong demo v3 thành mảng token có cấu trúc trong `src/grammarData.js` để không lưu HTML nguyên khối trong dữ liệu.

---

## LỚP 2 — CHI TIẾT KỸ THUẬT & HỢP ĐỒNG CODE

### 2.1 Cấu trúc dữ liệu `src/grammarData.js`

Mỗi mẫu ngữ pháp là một object thuần:
```js
{
  id: 'g8_1',
  lessonId: 'lesson_8',
  lessonLabel: 'Bài 8 · Tính từ',
  goal: 'Nói "không ..." với tính từ đuôi い',
  shortDesc: 'Phủ định tính chất như đắt, nóng, lạnh, thú vị.',
  badge: { kana: '〜くないです', furi: '〜くないです', kanji: '〜くないです' },
  badgeRomaji: '~kunai desu',
  meaningExplain: '...',
  lego: {
    root: [{ kana, kanji?, furi?, strike?: false, hl?: false }],
    change: [{ kana, kanji?, furi?, strike?: true|false, hl?: true|false }],
    result: [{ kana, kanji?, furi?, strike?: false, hl?: true|false }]
  },
  legoNote: 'Bỏ い, gắn くないです (quá khứ: くなかったです)',
  examples: [
    {
      id: 'g8_1_ex1',
      segments: [{ kana, kanji?, furi?, hl?: false, tip?: 'ほん (hon) · Sách' }],
      plain: 'このほんはたかくないです。',
      romaji: 'Kono hon wa takakunai desu.',
      vi: 'Quyển sách này không đắt.'
    }
  ],
  warn: 'Ngoại lệ hay sai: ❌ いくないです → ✅ よくないです (riêng いい - tốt/hay).',
  quizzes: [
    {
      id: 'g8_1_q1',
      before: [{ kana, kanji?, furi? }],
      after: [{ kana, kanji?, furi? }],
      vi: 'Căn phòng này không rộng lớn.',
      options: ['くないです', 'じゃありません', 'です'],
      answer: 'くないです',
      romajiAnswer: 'Kono heya wa ookikunai desu.',
      why: 'おおきい là tính từ đuôi い: bỏ い rồi gắn くないです.'
    }
  ]
}
```

- **Ràng buộc dữ liệu (bắt buộc test kiểm tra):**
  - Mọi `id` mẫu, ví dụ, quiz là duy nhất.
  - Mỗi mẫu có đúng 2 `examples` và tối thiểu 2 `quizzes`.
  - Mảnh ghép ngữ pháp (`badge`, phần `hl: true` trong `lego`, `answer`, `options`) luôn giữ Kana ở cả 3 chế độ chữ.
  - Trong mỗi `quiz`, `options` có đúng 3 phần tử không trùng nhau, chứa đúng 1 `answer`, các đáp án nhiễu khác `answer`.
  - Câu `quiz` (`before + answer + after`) không trùng `plain` với bất kỳ `example` nào của mẫu đó.

### 2.2 Hợp đồng SRS & Quiz thuần `src/grammarSrs.js` (UMD-lite)

- **Ngày lịch địa phương:** `getLocalDateKey(nowMs)` (`YYYY-MM-DD`), `addDaysToDateKey(dateKey, days)`. Không dùng `dayOffset` tương đối như demo v3.
- **Trạng thái mẫu:**
  - `unlearned`: `intervalDays = 0, dueDateKey = null`
  - `learning`: `intervalDays` thuộc `{1, 3, 7}`
  - `mastered`: `intervalDays` thuộc `{14, 30}`
- **Thang chuyển bậc khi Ôn tập đến hạn:**
  - Đúng: `1 -> 3 -> 7 -> 14 -> 30`, `30 -> 30`. `dueDateKey = addDaysToDateKey(todayKey, nextInterval)`.
  - Sai: `30 -> 7`, `14 -> 3`, `7 -> 3`, `3 -> 1`, `1 -> 1`. `dueDateKey = addDaysToDateKey(todayKey, nextInterval)`.
- **Hàng đợi ôn tập:**
  - `pickReviewQueue(progressMap, todayKey, limit = 5)`: chỉ lấy mẫu có `status !== 'unlearned'` và `dueDateKey <= todayKey`. Sắp xếp ưu tiên `dueDateKey` nhỏ nhất (quá hạn lâu nhất) trước, tối đa `5` mẫu. Không bù mẫu chưa đến hạn.
- **Trộn & chọn câu kiểm thử được bằng seed:**
  - `createSeededRng(seed)` (ví dụ Mulberry32 hoặc LCG chuẩn): khi truyền `seed` hoặc `rng` vào `buildDetailQuiz(pattern, rng)` / `buildReviewQuiz(patterns, progressMap, todayKey, rng)`, thứ tự `shuffledOptions` và câu quiz được chọn hoàn toàn xác định (deterministic) phục vụ unit test. Khi chạy web thật không truyền seed sẽ dùng `Math.random`.
- **Chốt phiên (commit-once & abort-safe):**
  - `commitDetailPractice(state, patternId, todayKey, sessionId)`: nếu `pattern.status === 'unlearned'` thì cập nhật `intervalDays: 1, status: 'learning', dueDateKey: addDaysToDateKey(todayKey, 1), lastResult: 'learned'`; nếu đã học (`learning` hoặc `mastered`) thì **giữ nguyên** `intervalDays`, `dueDateKey`, `status`. Idempotent theo `sessionId`.
  - `commitReviewSession(state, results, todayKey, sessionId)`: chỉ gọi khi hoàn tất trọn phiên. Với mỗi `grammarId`, tổng hợp kết quả (`allOk`), gọi `nextIntervalOnCorrect` / `nextIntervalOnWrong` đúng 1 lần. Idempotent theo `sessionId`.

### 2.3 Hợp đồng lưu trữ `src/grammarStorage.js`

- Key: `'hiragna_grammar_state_v1'`, `SCHEMA_VERSION = 1`.
- Cấu trúc state:
```js
{
  schemaVersion: 1,
  scriptMode: 'kana', // 'kana' | 'furi' | 'kanji'
  showRomaji: true,
  items: {
    // [patternId]: { status, intervalDays, dueDateKey, lastReviewedDate, lastResult }
  },
  committedSessionIds: [] // tối đa 50
}
```
- **Không** có nút `+1 ngày` hay `Đặt lại dữ liệu demo` trong UI web thật. Kiểm thử SRS theo ngày dùng `todayDateKey` / seed truyền vào hàm thuần trong `tests/grammar/grammar_srs.test.js`.

### 2.4 Hợp đồng UI & Điều hướng `src/grammarStudy.js`

- **Không sửa `src/vocabStudy.js`:** Trong `src/index.html`, đặt `<script src="grammarStudy.js"></script>` trước `<script src="vocabStudy.js"></script>`, hoặc gắn listener trên `button[data-menu="grammar"]` dùng `event.stopImmediatePropagation()` để mở `#grammar-shell` và ẩn `#mode-selection-screen` / `#placeholder-screen` / `#vocab-shell`, giữ nguyên 100% hành vi `vocabStudy.js` cho `vocab` và 4 mục placeholder còn lại.
- **Render an toàn:** Tạo DOM/HTML qua helper escape (`escapeHtml`) cho text thuần, chỉ render `<ruby><rt>` và `<span class="gl-strike|gl-hl|gl-word-tap">` từ cấu trúc token đã kiểm soát, không gán chuỗi HTML thô.
- **TTS:** Bọc `window.speechSynthesis` trong `try/catch`; nếu không hỗ trợ hoặc lỗi thì không ném exception, không chặn thao tác bấm nút khác.
- **Responsive:** CSS scoped hoàn toàn dưới `#grammar-shell` (mobile 390px và desktop), không tràn ngang.
