---
spec_id: SPEC-VOCAB-PILOT
version: 0.1.1
status: approved
risk_level: A2
project: Hiragna
owner_approval: approved
---

# Spec: Hoàn thiện tính năng Học Từ vựng thí điểm (H002–H004)

> **Nguồn chuẩn:** File **Spec Markdown** này là nguồn chân lý duy nhất; bản HTML xuất từ `spec-reader` chỉ dùng để đọc và nhận xét, **cấm sửa tay HTML**. Spec này hợp nhất và cụ thể hóa [vocab_phase1.md](vocab_phase1.md), [srs_engine.md](srs_engine.md) và [H002-H004-vocab-feature.md](../../tickets/H002-H004-vocab-feature.md).

## 1. Khảo sát thực tế & Survey Evidence

- **`files_read`:**
  - `docs/01_context/architecture.md` (84 dòng)
  - `docs/02_specs/vocab_phase1.md` (107 dòng)
  - `docs/02_specs/srs_engine.md` (73 dòng)
  - `src/progress.js` (235 dòng)
  - `src/vocabData.js` (đọc dòng 1–120 và 400–465 / 465 dòng)
  - `src/vocabStudy.js` (1.214 dòng)
  - `src/index.html` (đọc dòng 195–390 / 520 dòng)
- **`existing_contracts`:**
  - Ứng dụng static thuần HTML/CSS/JS, chạy qua `<script>` cổ điển theo thứ tự trong `src/index.html`: `hiraganaData.js` → `progress.js` → `numberData.js` → `lessonsData.js` → `vocabData.js` → `quiz.js` → `numberTrainer.js` → `dailyLesson.js` → `vocabStudy.js`.
  - `src/vocabStudy.js` hiện giữ luôn listener của 6 nút `.main-menu-btn` (`vocab` mở module Từ vựng; 5 mục còn lại mở `placeholder-screen`), gọi `speakJapanese()` từ `src/quiz.js` và `speakJapaneseSlow()`.
  - `VOCAB_DECKS` gồm Hiragana và Katakana (mỗi bài 5 ký tự, `meaning: null`, `kanji: []`); `VOCAB_MINNA_LESSONS` gồm 7 bài × 4 nhóm × 5–7 từ; `VOCAB_KANJI_INFO` chỉ có `{ strokes, radical, meaning }`.
  - Lưu trữ cũ: `localStorage["hiragna_vocab_settings"]`, `localStorage["hiragna_vocab_srs"]`, và bucket `vocab` trong `localStorage["hiragna_item_stats"]`.
- **`gaps_found`:**
  - Trường `reading` trong `VOCAB_MINNA_LESSONS` đang trộn kana (`わたし`) và romaji (`anata`, `~san`, `no-to`).
  - Dữ liệu thiếu `hanViet`, `on`, `kun`, `strokeOrder` cho Kanji/từ vựng (chưa có trường biểu diễn `null` / `incomplete`).
  - `vsUpdateSRS()` hiện cập nhật SRS ngay sau mỗi câu (kể cả retry và quiz inline trong chi tiết), khi sai đặt `intervalDays = 0` + 10 phút thay vì bảng hạ bậc `30→7, 14→3, 7→3, 3→1, 1→1`.
  - `vsToggleDifficult()` đặt `dueAt = Date.now()` làm mất phân biệt ôn sớm giữ mốc với đến hạn thường; `vsLevel()` đang đặt ngưỡng thuộc lòng là `>= 7` ngày.
  - Chưa có thanh **Segmented Control: Bài học | Ôn tập**, chưa có **Bottom Sheet** từ vựng, còn dư màn `vocab-settings-screen`, nút `Luyện ngay từ này`, `Từ khác dùng chung`, và màn `Ôn hôm nay` đang mở thẻ lật thay vì quiz tối đa 5 câu chỉ từ đến hạn.

## 2. Nghiệp vụ, Luồng & Trạng thái

### Màn hình & Giao diện (`SCR-*`)

- **`SCR-01` — Vỏ điều hướng Từ vựng & Focus Mode:**
  - Từ màn chính 6 mục (`mode-selection-screen`), bấm `Học từ vựng` mở module Từ vựng với thanh **Segmented Control: Bài học | Ôn tập** ở đầu màn (kèm nút quay lại menu chính).
  - Tab `Ôn tập` hiển thị huy hiệu/số đếm **`dueQueueCount`** = tổng số từ **duy nhất** trong hàng đợi Hôm nay across toàn bộ bài đã duyệt (`status !== 'unlearned' && (dueDateKey <= todayDateKey || earlyReview === true)`): gồm từ đã đến hạn theo lịch (tính cả quá hạn) hợp (union, không đếm trùng) với từ bật `Cần ôn sớm`. Một từ vừa đến hạn vừa bật `Cần ôn sớm` chỉ đếm 1 lần.
  - **Không** có banner nợ ôn, **không** có tab `Luyện tự do`, **không** có tabbar dưới, **không** có màn `Cài đặt` từ vựng cũ.
  - **Focus Mode:** chỉ ẩn thanh Segmented Control khi đang ở **Buổi học (`SCR-05`)** hoặc **Phiên ôn (`SCR-06`)**. Ở danh sách bài/từ, Bottom Sheet và Trang chi tiết, thanh Segmented Control vẫn hiển thị.

- **`SCR-02` — Tab Bài học (Tầng, Bài & Danh sách từ):**
  - Hiển thị 3 tầng nội dung hiện có: **Bảng chữ Hiragana**, **Bảng chữ Katakana**, và **Từ vựng Minna no Nihongo** (7 bài).
  - Khi mở một bài/nhóm: mỗi dòng từ hiển thị mặt chữ (`jp`), cách đọc `kana` (nếu khác `jp`), `romaji`, nghĩa tiếng Việt (nếu có), và nhãn/biểu tượng trạng thái học thân thiện (kèm `Cần ôn sớm` nếu đang gắn cờ).
  - Mỗi nhóm/bài có:
    - Nút **Buổi học**: khi còn ≥ 1 từ `Chưa học` (`unlearned`), hiển thị **"Học (X từ mới)"** với `X = min(5, số từ chưa học)` và bật bình thường; khi còn **0 từ `Chưa học`**, chuyển sang trạng thái **vô hiệu hóa (`disabled`)** với nhãn **"Đã học hết"** (không mở lại buổi học mới cho từ đã học).
    - Nút **Ôn bài này**: chỉ bật khi bài có từ thuộc hàng đợi Hôm nay.

- **`SCR-03` — Bottom Sheet từ vựng:**
  - Bấm một từ ở `SCR-02` mở **Bottom Sheet** trượt gọn (đóng bằng nút đóng, nhấn nền mờ hoặc phím `Esc`).
  - Nội dung đúng các trường gọn: mặt chữ (`jp`), `kana` (nếu có), `romaji`, nút loa phát âm (`speakJapanese`), nghĩa tiếng Việt (hoặc `—` nếu bảng chữ), loại từ (cỡ chữ nhỏ), trạng thái học, và nút **"Xem chi tiết"**.
  - **Cấm** hiển thị câu ví dụ và **cấm** hiển thị Hán Việt trong Bottom Sheet.

- **`SCR-04` — Trang chi tiết từ:**
  - Mở từ nút **"Xem chi tiết"** trên Bottom Sheet; giữ nguyên thanh Segmented Control (không ẩn Focus Mode).
  - Hiển thị đầy đủ dữ liệu thật đã duyệt: mặt chữ, `kana`, `romaji`, nút nghe thường & nghe chậm, nghĩa, loại từ, cách dùng, ví dụ + bản dịch (khi có), khối thông tin Kanji (`Hán Việt`, `On`, `Kun`, `số nét`, `bộ thủ`, `nét vẽ` — trường nào `null`/`incomplete` thì ẩn gọn, không bịa).
  - **Loại bỏ** khỏi trang chi tiết: khối `Từ khác dùng chung / Từ liên quan`, thẻ lật `Flashcard`, và nút `Luyện ngay từ này`.
  - Đáy trang cố định nút **Cần ôn sớm** (bật/tắt đưa vào hàng đợi Hôm nay; với từ `Chưa học` thì hiển thị trạng thái vô hiệu hóa kèm chú thích ngắn "Học từ này trước để bật ôn sớm").

- **`SCR-05` — Buổi học mới (5 từ, Focus Mode):**
  - Ẩn Segmented Control. Chỉ mở được khi bài/nhóm còn ≥ 1 từ `Chưa học` (`unlearned`). Chọn tối đa **5 từ** `Chưa học` trong bài/nhóm (nếu còn ít hơn 5 từ chưa học thì học đúng số từ còn lại, không vượt 5).
  - Mỗi từ trình bày ngắn gọn mặt chữ, `kana`, `romaji`, nghĩa, nghe phát âm và ví dụ (nếu có), kèm 1 câu kiểm tra nhanh 4 lựa chọn theo quy chuẩn quiz ở `SCR-06` (ẩn `romaji` ở đề từ vựng, hiện `romaji` nhỏ/nhạt ở phản hồi sau khi chọn).
  - **Xử lý khi trả lời sai câu kiểm tra nhanh:** hiển thị phản hồi `Sai — đáp án đúng: ...` kèm `romaji` cỡ nhỏ/nhạt và nút nghe lại, đồng thời **đưa từ đó vào cuối hàng đợi của buổi học hiện tại** để hỏi lại bằng một dạng câu khác cho đến khi trả lời đúng trong buổi.
  - **Quy tắc chuyển trạng thái chốt cứng khi xong buổi học:** chỉ các từ đã vượt qua lượt kiểm tra nhận diện **đúng ở lần cuối trong buổi** mới chuyển từ `unlearned → learning` (`1 ngày`, `dueDateKey = hôm nay + 1`). Bất kỳ từ nào trả lời sai mà chưa làm lại đúng (hoặc thoát giữa chừng trước khi kết thúc buổi) **giữ nguyên trạng thái `unlearned`**, tuyệt đối không tự chuyển sang `Đang học`.

- **`SCR-06` — Tab Ôn tập & Phiên ôn tối đa 5 câu (Focus Mode):**
  - Tab `Ôn tập` hiển thị tổng số từ trong hàng đợi Hôm nay (`dueQueueCount` khớp `SCR-01`: hợp của từ đến hạn theo lịch + từ `Cần ôn sớm`, không đếm trùng) và cho phép chọn **Ôn trộn bài** (tất cả bài) hoặc **Ôn theo bài** (chọn bài đang có từ trong hàng đợi Hôm nay).
  - Nếu không có từ nào trong hàng đợi Hôm nay ở phạm vi đã chọn: hiển thị thông báo rỗng trung thực ("Hôm nay không có từ đến hạn"), **không** bù từ chưa đến hạn, nút bắt đầu ôn bị vô hiệu hóa.
  - Khi bắt đầu phiên ôn: ẩn Segmented Control. Chọn tối đa **5 câu** (tối đa 5 từ khác nhau) từ hàng đợi Hôm nay thuộc phạm vi đã chọn.
  - Sau khi trả lời: khóa lựa chọn, hiển thị phản hồi Đúng/Sai kèm **romaji cỡ chữ nhỏ, màu nhạt**.
  - **Ghi nhận một lần khi xong câu cuối cùng** của phiên ôn; thoát giữa chừng không ghi mốc SRS.
  - **Quy chuẩn dạng quiz & đáp án nhiễu (`JL-QIZ-01`, áp dụng cho cả `SCR-05` và `SCR-06`):**
    - *Dạng câu hỏi cho từ vựng Minna (`meaning !== null`):* (1) `jp_to_meaning` (đề `jp` + `(kana)` nếu có Kanji, ẩn romaji → chọn `meaning`), (2) `meaning_to_jp` (đề `meaning`, ẩn romaji → chọn `jp` + `(kana)` nếu có Kanji), (3) `listen_to_jp` (chỉ khi `window.speechSynthesis` khả dụng: phát audio `jp`, ẩn mặt chữ & romaji → chọn `jp` + `(kana)` nếu có Kanji), (4) `fill_blank` (chỉ khi `example !== null` và `example.jp` chứa đúng `item.jp`: đề `example.jp` thay `item.jp` bằng `____` kèm `example.vi`, ẩn romaji → chọn `jp` + `(kana)` nếu có Kanji).
    - *Dạng câu hỏi cho bảng chữ Hiragana/Katakana (`meaning === null`, `category === 'Bảng chữ'`):* (1) `kana_to_romaji` (đề ký tự Kana → chọn `romaji`), (2) `romaji_to_kana` (đề `romaji` → chọn ký tự Kana), (3) `listen_to_kana` (chỉ khi TTS khả dụng: phát audio ký tự → chọn ký tự Kana).
    - *Nguồn lấy đáp án nhiễu (3 tầng ưu tiên):* (1) cùng tầng (`hiragana`/`katakana`/`minna`), cùng `category`, **cùng bài** → (2) mở rộng sang bài khác **cùng tầng**, **cùng `category`** → (3) mở rộng sang mục khác **cùng tầng** (khác `category`). Chỉ lấy từ mục có `approvalStatus === 'approved'`.
    - *Tránh đáp án trùng / mơ hồ:* chuẩn hóa so sánh (`trim().toLowerCase()`) trên cả chuỗi hiển thị lựa chọn lẫn `jp`/`kana`/`meaning`; loại mọi ứng viên trùng chuỗi đáp án đúng, trùng ứng viên nhiễu đã chọn, hoặc đồng nghĩa hiển thị giống nhau để bảo đảm **mỗi câu có duy nhất 1 đáp án đúng**. Xáo trộn vị trí bằng Fisher-Yates.
    - *Thiếu đáp án nhiễu (< 3 nhiễu hợp lệ):* nếu tổng lựa chọn hợp lệ qua cả 3 tầng chỉ có 2 hoặc 3 (1 đúng + 1..2 nhiễu) thì hiển thị đúng 2 hoặc 3 nút lựa chọn, không bịa đáp án giả. Nếu có ít hơn 1 nhiễu hợp lệ (< 2 lựa chọn) thì bỏ qua dạng câu đó và fallback sang dạng khác hợp lệ của mục từ.

### Luồng nghiệp vụ (`FLOW-*`)

- **`FLOW-01` — Khởi tạo & Reset dữ liệu cũ:** Mở app → `VocabStorage` đọc `hiragna_vocab_state_v2`. Nếu chưa tồn tại hoặc chưa gắn `legacyResetDone: true` → xóa sạch `hiragna_vocab_srs`, `hiragna_vocab_settings` và bucket `vocab` trong `hiragna_item_stats`, khởi tạo state v2 sạch. Nếu JSON hỏng/sai `schemaVersion` → khôi phục state mặc định an toàn.
- **`FLOW-02` — Tra cứu & đánh dấu Cần ôn sớm:** Chọn bài (`SCR-02`) → bấm từ mở Bottom Sheet (`SCR-03`) → bấm `Xem chi tiết` (`SCR-04`) → bấm `Cần ôn sớm` → bật/tắt cờ `earlyReview` cho từ đã học và lưu ngay mà không đổi `intervalDays` hay `dueDateKey` gốc.
- **`FLOW-03` — Buổi học mới 5 từ:** Bấm `Học (X từ mới)` từ `SCR-02` → vào `SCR-05` (Focus Mode) → qua đủ tối đa 5 từ (từ nào sai câu kiểm tra nhanh được đưa về cuối hàng đợi buổi để hỏi lại bằng dạng khác) → khi xong buổi gọi `commitLearnSession(sessionId, passedItemIds)` một lần → chỉ các từ đã trả lời đúng ở buổi học mới chuyển `unlearned → learning` (`1 ngày`, `dueDateKey = hôm nay + 1`); từ chưa vượt qua hoặc thoát giữa chừng giữ nguyên `unlearned`.
- **`FLOW-04` — Phiên ôn tối đa 5 câu:** Vào tab `Ôn tập` (`SCR-06`), chọn bài hoặc trộn bài → hệ thống lọc từ đến hạn/hàng đợi Hôm nay (tối đa 5 từ, không bù) → làm từng câu (ẩn romaji) → xem phản hồi (romaji nhỏ/nhạt) → hết câu cuối gọi `commitReviewSession(sessionId, outcomes)` một lần duy nhất → cập nhật SRS và xóa cờ `earlyReview` cho các từ đã ôn.

### Máy trạng thái & Hợp đồng SRS (`STATE-01` — khai báo đầy đủ 7 mục)

1. **Trạng thái học & định nghĩa:**
   - `unlearned` (**Chưa học**): chưa hoàn tất buổi học (`intervalDays = 0`). Không nằm trong hàng đợi ôn.
   - `learning` (**Đang học**): đã học, `intervalDays` ∈ `{1, 3, 7}`.
   - `mastered` (**Thuộc lòng**): `intervalDays` ∈ `{14, 30}` (chốt mốc từ `14 ngày` theo quyết định ngày 16/12/2026).
   - Cờ **`earlyReview`** (`boolean`): đánh dấu **Cần ôn sớm** đưa vào hàng đợi Hôm nay mà **không** đổi trạng thái hay `intervalDays` trước khi ôn.
   - *Ngôn ngữ hiển thị (`JL-UX-01`):* UI chỉ hiện nhãn `Chưa học`, `Đang học`, `Thuộc lòng` và huy hiệu `Ôn hôm nay` (khi `earlyReview = true` hoặc đến hạn), không hiện số ngày thô.

2. **Mốc chuyển ngày & múi giờ:**
   - Mốc "Hôm nay" dùng **ngày lịch địa phương** của trình duyệt (`YYYY-MM-DD`, chuyển ngày lúc `00:00` giờ địa phương) qua hàm thuần `getLocalDateKey(nowMs)`.
   - Điều kiện đến hạn lịch: `dueDateKey <= todayDateKey`. Điều kiện vào hàng đợi Hôm nay: `(status !== 'unlearned') && (dueDateKey <= todayDateKey || earlyReview === true)`.

3. **Xử lý quá hạn (`overdue`):**
   - Mục có `dueDateKey < todayDateKey` là quá hạn. Thứ tự ưu tiên lấy tối đa 5 từ vào phiên ôn: `earlyReview` trước → quá hạn lâu nhất (`dueDateKey` nhỏ nhất) trước → đúng hạn hôm nay.
   - Khi trả lời đúng ở lượt đến hạn: tính mốc mới từ **`todayDateKey + nextIntervalDays`** (không cộng dồn ngày quá hạn).

4. **Quy tắc chuyển bậc khi Đúng / Sai & Cần ôn sớm:**
   - **Lượt ôn thường / đến hạn (`dueDateKey <= todayDateKey`):**
     - **Đúng:** tăng bậc theo thang `1 → 3 → 7 → 14 → 30` (đang `30` giữ `30`); nếu `newIntervalDays >= 14` → `mastered`, ngược lại `learning`; `dueDateKey = todayDateKey + newIntervalDays`; `earlyReview = false`.
     - **Sai (bảng hạ bậc mục 2.2):** `30→7`, `14→3`, `7→3`, `3→1`, `1→1`; vì `newIntervalDays < 14`, trạng thái chuyển về `learning`; `dueDateKey = todayDateKey + newIntervalDays`; `earlyReview = false`.
   - **Lượt ôn sớm (`earlyReview === true && dueDateKey > todayDateKey`):**
     - **Đúng:** giữ nguyên `intervalDays`, giữ nguyên `dueDateKey`, giữ nguyên `status` (`mastered` giữ `mastered`, `learning` giữ `learning`), đặt `earlyReview = false`.
     - **Sai:**
       - Nếu đang ở `mastered` (`14` hoặc `30` ngày) → hạ về mốc **`7 ngày`** (`intervalDays = 7`, `status = 'learning'`, `dueDateKey = todayDateKey + 7`, `earlyReview = false`).
       - Nếu đang ở `learning` (`1, 3, 7`) → hạ bậc theo bảng `7→3`, `3→1`, `1→1`, `status = 'learning'`, `dueDateKey = todayDateKey + newIntervalDays`, `earlyReview = false`.

5. **Giới hạn phiên:** Buổi học tối đa **5 từ**; phiên ôn tối đa **5 câu** (tối đa 5 từ khác nhau, mỗi từ 1 câu trong phiên ôn); không bù từ chưa đến hạn; không có chế độ luyện lại không giới hạn trong phiên ôn.

6. **Chống ghi trùng (`idempotency`):** Mỗi phiên học/ôn sinh `sessionId` duy nhất khi bắt đầu. `VocabStorage` lưu mảng `committedSessionIds` (giữ tối đa 50 ID gần nhất). Nếu `commitLearnSession` hoặc `commitReviewSession` nhận `sessionId` đã có trong `committedSessionIds` → bỏ qua, không ghi trùng, không nhảy bậc hai lần.

7. **Cập nhật một lần theo kết quả cuối phiên:** Kết quả từng câu chỉ giữ trong state phiên trên RAM cho tới câu cuối cùng; chỉ gọi `commit*Session` một lần duy nhất ở màn kết thúc phiên.

```mermaid
stateDiagram-v2
  [*] --> unlearned
  unlearned --> learning: "Xong buổi học (1d)"
  learning --> learning: "Ôn đến hạn đúng (1->3->7d) / sai (7->3, 3->1, 1->1)"
  learning --> mastered: "Ôn đến hạn đúng (7->14d)"
  mastered --> mastered: "Ôn đến hạn đúng (14->30d) hoặc Ôn sớm đúng (giữ mốc)"
  mastered --> learning: "Ôn đến hạn sai (30->7, 14->3) hoặc Ôn sớm sai (về 7d)"
```

### Trường hợp biên & Ngoại lệ

- **Thiếu TTS (`!window.speechSynthesis` hoặc lỗi speak):** Nút nghe hiển thị thông báo nhẹ / fallback cách đọc kana+romaji trên màn học, không treo UI; câu hỏi quiz không bao giờ biến thành quiz lộ đáp án.
- **Thiếu dữ liệu Kanji/Hán Việt/nét:** Đánh dấu `null`/`incomplete`, ẩn khối thiếu trên `SCR-04` thay vì hiển thị `?` hoặc bịa nội dung.
- **Từ thuần Kana & bảng chữ:** Không có Kanji/Hán Việt; quiz với từ có Kanji luôn hiện `Kanji + Kana`; với từ thuần Kana chỉ hiện Kana, vẫn ẩn romaji khi quiz.
- **Ngoài phạm vi (Non-goals):** 5 mục menu chính còn lại giữ `placeholder-screen`; không sửa `quiz.js`, `numberTrainer.js`, `dailyLesson.js`, không tạo banner nợ ôn, không giữ dữ liệu học từ vựng cũ, không dùng backend/AI.
- **Ghi đè thông số Kit (`decisions_log.md`):**
  1. `JL-DAT-01` / `WF-STR-01`: Reset sạch `localStorage` từ vựng cũ thay cho migration vì dữ liệu cũ là bản demo không cần giữ.
  2. `WF-JS-02`: Giữ `<script>` cổ điển (không ES module) để tương thích `src/` static hosting không bundler, đóng gói vào namespace rõ ràng (`HiragnaVocabData`, `HiragnaVocabSrs`, `HiragnaVocabStorage`).
  3. `JL-CNT-01`: Áp dụng ngoại lệ miễn trường `meaning` cho bộ bảng chữ cái Hiragana/Katakana (`category: 'Bảng chữ'`).

## 3. Delta so với hiện trạng

- Tách `vocabStudy.js` (1.214 dòng) thành 4 lớp rõ ranh giới: `vocabData.js` (chuẩn hóa dữ liệu), `vocabSrs.js` (logic SRS thuần), `vocabStorage.js` (storage v2 + reset legacy), `vocabStudy.js` (UI + điều phối 6-menu).
- Thay `vocab-home-screen` + `vocab-lesson-list-screen` + `vocab-review-screen` + `vocab-settings-screen` bằng vỏ **Segmented Control: Bài học | Ôn tập** + Focus Mode + Bottom Sheet + Trang chi tiết tinh gọn + Buổi học 5 từ + Phiên ôn tối đa 5 câu.
- Loại bỏ: màn `Cài đặt` 9 tùy chọn cũ, nút `Luyện ngay từ này` trên trang chi tiết, khối `Từ khác dùng chung`, thẻ lật cũ trên trang chi tiết, và cơ chế SRS cập nhật mỗi lần bấm đáp án / reset về 10 phút.

## 4. Kiến trúc, Giao diện, Component & Luồng dữ liệu

- **Thứ tự `<script>` mới trong `src/index.html`:**
  1. `hiraganaData.js`
  2. `progress.js` *(giữ nguyên cho Quiz/Daily/Number legacy)*
  3. `numberData.js`
  4. `lessonsData.js`
  5. `vocabData.js` *(chuẩn hóa `kana` & `romaji`, export thêm `window.HiragnaVocabData`)*
  6. `vocabSrs.js` *(mới — pure JS UMD-lite: chạy được cả `window.HiragnaVocabSrs` và `module.exports` cho Node test)*
  7. `vocabStorage.js` *(mới — quản lý `hiragna_vocab_state_v2`, reset legacy, `try/catch` fallback)*
  8. `quiz.js`
  9. `numberTrainer.js`
  10. `dailyLesson.js`
  11. `vocabStudy.js` *(UI thuần dùng 3 module trên + `speakJapanese`)*
- **An toàn DOM & Accessibility (`WF-HTML-*`, `WF-SEC-*`, `WF-CSS-01`):**
  - Không dùng `innerHTML` với dữ liệu động (dùng `textContent` và `document.createElement`).
  - Mọi nút tương tác dùng `<button type="button">` + `addEventListener`, không dùng inline `onclick`.
  - Hỗ trợ `Tab`, `Enter`, `Space`, `Esc` đóng Bottom Sheet; responsive ở `390x844` và `1280x800` với `scrollWidth <= innerWidth`.

## 5. Data Contract & Reset Strategy (`DATA-*`)

| Mã mục | Trường | Kiểu | Bắt buộc / Null | Reset & An toàn lưu trữ |
| :--- | :--- | :--- | :--- | :--- |
| `DATA-01` | `VocabItem` (`id`, `jp`, `kana`, `romaji`, `meaning`, `category`, `usage`, `example`, `kanji`, `kanjiDetails`, `approvalStatus`) | Object | `id`, `jp`, `romaji`, `category`, `approvalStatus` (`draft\|approved`) bắt buộc; `kana`, `meaning`, `example`, `kanjiDetails` có thể `null` | Chuẩn hóa `reading` cũ thành `kana` + `romaji`; xem quy tắc chuẩn hóa & điều kiện duyệt bên dưới |
| `DATA-02` | `hiragna_vocab_state_v2` (`schemaVersion`, `legacyResetDone`, `items`, `committedSessionIds`) | JSON Object | `schemaVersion === 2`, `legacyResetDone === true`, `items: {}`, `committedSessionIds: string[]` | Đọc qua `try/catch`; nếu JSON hỏng hoặc `schemaVersion !== 2` → reset về mặc định an toàn |
| `DATA-03` | `VocabItemProgress` (`status`, `intervalDays`, `dueDateKey`, `earlyReview`, `lastReviewedDate`, `lastResult`) | JSON Object | `status` ∈ `unlearned\|learning\|mastered`, `intervalDays` ∈ `0\|1\|3\|7\|14\|30`, `dueDateKey` (`YYYY-MM-DD\|null`), `earlyReview` (`boolean`) | Lần đầu khởi tạo state v2: xóa `hiragna_vocab_srs`, `hiragna_vocab_settings` và `hiragna_item_stats.vocab`; giữ nguyên dữ liệu legacy khác |

- **Quy tắc chuẩn hóa `kana` & `romaji`, kiểm tra dữ liệu và gắn `approvalStatus` (`JL-SRC-01`, `JL-CNT-01`):**
  - *Tách `kana` và `romaji`:* từ có Kanji đặt `kana` là chuỗi hiragana/katakana thuần (không Latin, không Kanji), `romaji` là phiên âm Latin Hepburn chuẩn. Với ký tự thuần Kana/Katakana, `kana = jp` (giữ nguyên dấu `～` tiếng Nhật).
  - *Trường hợp đặc biệt:*
    - Tiền tố/hậu tố `～` (`～さん`, `～ちゃん`, `～から来ました`): `kana` giữ `～` (`～さん`, `～ちゃん`, `～からきました`); `romaji` giữ `~` sát chữ (`~san`, `~chan`, `~kara kimashita`).
    - Trường âm Katakana `ー` (`ノート`, `ボールペン`, `コンピューター`): `kana` giữ nguyên Katakana có `ー`; `romaji` chuẩn hóa trường âm thành nguyên âm kéo dài lặp chữ nhất quán (`nooto`, `boorupen`, `konpyuutaa`), loại bỏ dấu `-` rời rạc kiểu cũ (`no-to`, `bo-rupen`). Dấu `？` trong `romaji` chuẩn hóa về `?` hoặc lược gọn thống nhất.
  - *Kiểm tra tự động 100% dữ liệu trong `H002`:* script kiểm chứng chạy trên toàn bộ `VOCAB_DECKS` và `VOCAB_MINNA_LESSONS` xác nhận: (1) `id` duy nhất toàn app, `jp` không rỗng; (2) `kana` (nếu khác `null`) không chứa `[a-zA-Z]`; (3) `romaji` không rỗng, không chứa ký tự Nhật và không chứa `-` trường âm kiểu cũ; (4) từ có Kanji có `kanjiDetails` khớp, trường thiếu (`hanViet`/`on`/`kun`/`strokeOrder`) là `null`.
  - *Điều kiện gắn `approvalStatus` (`draft` → `approved`):* mặc định sau chuẩn hóa để `draft`, **tuyệt đối không tự gắn hàng loạt `"approved"` nếu chưa kiểm chứng**. Một mục chỉ được gắn `"approved"` khi đạt đủ cả 2 điều kiện: (a) pass script kiểm tra tự động schema/regex, và (b) Lead xuất bảng đối chiếu toàn bộ mục (`id | jp | kana | romaji | meaning | approvalStatus`) ra evidence của `H002` và kiểm tra đối chiếu thủ công khớp nguồn gốc; mục nào chưa đạt/còn nghi ngờ giữ `"draft"` và bị loại khỏi Buổi học + Quiz chấm điểm (`JL-QIZ-01`).

- **Ví dụ `Input → Output`:**
  - *Chuẩn hóa dữ liệu (`DATA-01`):* `{ id: "m1_u1_1", jp: "私", reading: "わたし" }` → `{ id: "m1_u1_1", jp: "私", kana: "わたし", romaji: "watashi", meaning: "Tôi", kanji: ["私"], kanjiDetails: { "私": { hanViet: null, on: null, kun: null, strokes: 7, radical: "禾", strokeOrder: null } }, approvalStatus: "approved" }`; `{ id: "m2_u2_2", jp: "ノート", reading: "no-to" }` → `{ id: "m2_u2_2", jp: "ノート", kana: "ノート", romaji: "nooto", meaning: "Vở, sổ tay", kanji: [], kanjiDetails: null, approvalStatus: "approved" }` *(sau khi đã kiểm chứng đủ 2 điều kiện)*.
  - *SRS Thuộc lòng + Cần ôn sớm đúng (`STATE-01`):* Item `{ status: "mastered", intervalDays: 14, dueDateKey: "2026-12-25", earlyReview: true }` ôn ngày `2026-12-16` trả lời **đúng** → `{ status: "mastered", intervalDays: 14, dueDateKey: "2026-12-25", earlyReview: false }`.
  - *SRS Thuộc lòng + Cần ôn sớm sai (`STATE-01`):* Cùng item trên trả lời **sai** ngày `2026-12-16` → `{ status: "learning", intervalDays: 7, dueDateKey: "2026-12-23", earlyReview: false }`.
  - *Chống ghi trùng:* Gọi lại `commitReviewSession` với cùng `sessionId` → giữ nguyên state, không đổi `intervalDays` hay `dueDateKey`.

## 6. Kế hoạch Ticket

| Thứ tự | Ticket dự kiến | Mức rủi ro (`A1/A2/A3`) | Phụ thuộc | Nhánh & Phạm vi chính |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `H002`: Lõi dữ liệu chuẩn hóa, Storage v2 + reset legacy, SRS engine & tests | `A2` | Cổng 1 Spec | `feature/h002` — `vocabData.js`, `vocabSrs.js`, `vocabStorage.js`, unit test Node |
| 2 | `H003`: Giao diện Bài học, Segmented Control, Bottom Sheet, Trang chi tiết & Cần ôn sớm | `A2` | `H002` | `feature/h003` — `src/index.html`, `src/style.css`, `src/vocabStudy.js` |
| 3 | `H004`: Buổi học 5 từ, Ôn tập tối đa 5 câu, Focus Mode, QA trình duyệt thật & nghiệm thu Cổng 2 | `A2` | `H003` | `feature/h004` — hoàn thiện luồng học/ôn, Playwright/browser QA `390x844` & `1280x800`, metrics |

## 7. Tiêu chí nghiệm thu (`AC-*`) & Truy vết

- `AC-01`: Dữ liệu từ vựng tách rõ `kana` và `romaji`; thiếu Hán Việt/nét biểu diễn `null` và ẩn gọn trên UI, không bịa.
- `AC-02`: Mở app lần đầu với storage cũ (`hiragna_vocab_srs`, `hiragna_vocab_settings`) tự reset sạch sang `hiragna_vocab_state_v2` (`schemaVersion: 2`), không lỗi khi JSON hỏng và không phá các module legacy ngoài Từ vựng.
- `AC-03`: Unit test SRS chạy PASS đầy đủ các nhánh: `1/3/7/14/30`, sai hạ bậc (`30→7, 14→3, 7→3, 3→1, 1→1`), `Thuộc lòng >= 14 ngày`, `Cần ôn sớm` giữ mốc (đúng giữ nguyên; `Thuộc lòng` sai hạ về `7 ngày`), quá hạn, giới hạn 5 câu/từ, chống ghi trùng `sessionId`, cập nhật một lần cuối phiên.
- `AC-04`: Vỏ Từ vựng chỉ có **Segmented Control: Bài học | Ôn tập**, không tab Luyện tự do, không tabbar dưới, không banner nợ ôn, không màn Cài đặt cũ.
- `AC-05`: Bottom Sheet hiển thị gọn mặt chữ, kana, romaji, loa, nghĩa, loại từ, trạng thái, nút `Xem chi tiết`; không có ví dụ, không có Hán Việt.
- `AC-06`: Trang chi tiết hiển thị đầy đủ dữ liệu thật đã duyệt (ẩn gọn trường `null`), không có Từ liên quan/Flashcard/Luyện ngay từ này, nút `Cần ôn sớm` cố định ở đáy.
- `AC-07`: Buổi học tối đa 5 từ; Phiên ôn tối đa 5 câu chỉ lấy từ đến hạn/hàng đợi Hôm nay theo bài hoặc trộn bài, không bù từ chưa đến hạn; trạng thái rỗng trung thực.
- `AC-08`: Quiz ẩn hoàn toàn romaji; từ có Kanji hiện `Kanji + Kana`; feedback sau trả lời hiện romaji cỡ nhỏ/nhạt.
- `AC-09`: Focus Mode chỉ ẩn Segmented Control khi đang học (`SCR-05`) hoặc ôn (`SCR-06`), không ẩn ở danh sách hoặc trang chi tiết.
- `AC-10`: QA trình duyệt thật ở `390x844` và `1280x800` đi trọn luồng `Bài học → Bottom Sheet → Chi tiết → Cần ôn sớm → Buổi học → Ôn tập → Focus Mode`, `0` console error, không tràn ngang, 5 mục còn lại vẫn là khung chờ.

| Intent | Mã mục (`SCR/FLOW/STATE/DATA`) | `AC` | Cách kiểm chứng (`Verify`) |
| :--- | :--- | :--- | :--- |
| Chuẩn hóa dữ liệu & reset storage cũ | `DATA-01`, `DATA-02`, `DATA-03`, `FLOW-01` | `AC-01`, `AC-02` | Test Node kiểm tra dữ liệu + test reset/corrupt JSON |
| SRS engine đúng quy tắc Spec | `STATE-01`, `FLOW-03`, `FLOW-04` | `AC-03` | Bộ unit test Node bao phủ đủ các nhánh & mốc ngày giả lập |
| Giao diện Bài học, Bottom Sheet, Chi tiết | `SCR-01`..`SCR-04`, `FLOW-02` | `AC-04`, `AC-05`, `AC-06` | QA trình duyệt thật trên `390x844` & `1280x800` |
| Buổi học 5 từ, Ôn tối đa 5 câu & Focus Mode | `SCR-05`, `SCR-06`, `FLOW-03`, `FLOW-04` | `AC-07`, `AC-08`, `AC-09`, `AC-10` | QA trình duyệt thật trọn luồng + kiểm tra console & `scrollWidth` |

## 8. Unknowns / Assumptions

- **Giả định:** Mảng `VOCAB_DECKS` (Hiragana/Katakana) và `VOCAB_MINNA_LESSONS` (7 bài Minna) giữ nguyên danh sách bài/từ hiện tại trong H002–H004; H002 chỉ chuẩn hóa schema và tách `kana`/`romaji` trên bộ từ hiện có, không biên soạn thêm bài mới.
- **Hạn chế dữ liệu đã biết:** `VOCAB_KANJI_INFO` hiện có `strokes`, `radical`, `meaning`, chưa có `hanViet`/`on`/`kun`/`strokeOrder` — sẽ biểu diễn `null` và ẩn gọn ở H003 theo nguyên tắc không bịa.
- **Điểm cần `Owner` duyệt tại Cổng 1:** Đã được Phong duyệt tại Cổng 1 (2026-12-16 14:47 +07 qua Orca Item #4 `e43`).

## 9. Revision & Comment Log

| Mã mục | Nhận xét | Cách sửa | Trạng thái |
| :--- | :--- | :--- | :--- |
| `STATE-01` | Chốt ngưỡng `Thuộc lòng >= 14 ngày` (Item #4 `e37`) | Đã cập nhật ngưỡng `14/30d` là `mastered`, `1/3/7d` là `learning` | `Resolved` |
| `SCR-01`, `SCR-04` | Chốt bỏ màn Cài đặt cũ và nút `Luyện ngay từ này` (Item #4 `e37`) | Đã loại bỏ khỏi luồng và ghi vào Delta | `Resolved` |
| `SCR-02`, `SCR-05`, `FLOW-03` | Làm rõ xử lý sai câu kiểm tra nhanh và trạng thái nút Buổi học khi hết từ Chưa học (`H002–H004` §10.1) | Đưa từ sai về cuối hàng đợi buổi học; chỉ từ qua đúng mới sang `learning`, chưa đạt/thoát giữ `unlearned`; nút Buổi học `disabled` ("Đã học hết") khi 0 từ chưa học | `Resolved` |
| `SCR-05`, `SCR-06` | Chốt các dạng quiz, 3 tầng nguồn nhiễu, tránh trùng/mơ hồ và thiếu nhiễu (`H002–H004` §10.2) | Liệt kê đủ 4 dạng Minna + 3 dạng Kana, 3 tầng ưu tiên nhiễu từ mục `approved`, loại trùng/đồng nghĩa, fallback 2–3 lựa chọn hoặc đổi dạng nếu < 2 | `Resolved` |
| `SCR-01`, `SCR-06` | Chốt công thức số đếm trên tab Ôn tập (`H002–H004` §10.3) | `dueQueueCount` = union không trùng từ đến hạn lịch (`<= todayDateKey`) và `earlyReview === true` | `Resolved` |
| `DATA-01` | Chốt chuẩn hóa `~san`, `no-to`, kiểm tra toàn bộ dữ liệu và điều kiện `approvalStatus` (`H002–H004` §10.4) | Quy ước `~` và trường âm lặp chữ (`nooto`), kiểm tra regex 100% + đối chiếu thủ công bảng xuất ra mới gắn `approved` (mặc định `draft`) | `Resolved` |
| `ALL` | Phong duyệt Cổng 1 (`SPEC-VOCAB-PILOT` v`0.1.1`) tại Orca Item #4 `e43` | Chuyển `status: approved`, `owner_approval: approved` và gộp gọn vào `develop` | `Resolved` |
