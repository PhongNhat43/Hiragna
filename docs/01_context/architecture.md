# Kiến trúc hiện tại & hướng retrofit Hiragna

- **Trạng thái tài liệu:** mô tả codebase thực tế tại base `develop` @ `7b36410` (đọc trực tiếp `index.html`, `src/index.html`, danh sách `src/`, `scripts/verify.sh`); H001 không sửa code app.

## 1. Kiến trúc tổng thể

- **Kiểu ứng dụng:** static web app thuần HTML/CSS/JS, không framework, không build tool, không module ES (`type="module"`), không backend/database.
- **Entry:** `index.html` ở root chỉ redirect bằng `<meta http-equiv="refresh">` sang `src/index.html`.
- **UI:** toàn bộ màn hình nằm trong `src/index.html`; style tập trung tại `src/style.css` (một stylesheet, có `@media (max-width: 480px)`).
- **Logic:** các file JS trong `src/` đăng ký sự kiện trong `DOMContentLoaded` và dùng chung global scope; không có đóng gói IIFE/module, không có bundler.
- **Data:** các object/array hằng số toàn cục trong các file `*Data.js`.
- **Persistence:** `localStorage`/`sessionStorage` qua `src/progress.js`; module Từ vựng (H003) đọc/ghi tiến độ qua `src/vocabStorage.js` (`hiragna_vocab_state_v2`) thay cho key legacy.
- **TTS:** Web Speech API (`SpeechSynthesisUtterance`), hàm dùng chung `speakJapanese(text)` khai báo trong `src/quiz.js`; `src/vocabStudy.js` thêm `speakJapaneseSlow(text)`.

## 2. Thứ tự load script (contract bắt buộc)

Trong `src/index.html`, cuối `<body>`:

1. `hiraganaData.js` — `hiraganaData`, `katakanaData`, `kanjiData`, `GROUP_CONFIG`, `QUIZ_TYPE_CONFIG`, `CONTENT_SCOPE_CONFIG`.
2. `progress.js` — helpers persistence (`localStorage`/`sessionStorage`).
3. `numberData.js` — `NT_UNIT_PRIMARY`, `NT_UNIT_ALT`, `NT_TENS_PRIMARY`, `numberData`, `NUMBER_LESSONS`.
4. `lessonsData.js` — `lessonsData` (Minna no Nihongo, 7 bài đầu, lesson → sections → vocabularies).
5. `vocabData.js` — `VOCAB_DECKS` (dùng `hiraganaData`/`katakanaData`), `VOCAB_MINNA_LESSONS`, `VOCAB_KANJI_INFO`; chuẩn hóa thêm `kana`, `romaji`, `kanjiDetails`, `approvalStatus` (`approved` sau khi Lead đối chiếu audit) và export `window.HiragnaVocabData`; phụ thuộc `hiraganaData.js` đã load trước.
6. `vocabSrs.js` — engine SRS thuần (`window.HiragnaVocabSrs`): mốc ngày địa phương, thang `1/3/7/14/30`, hạ bậc, Cần ôn sớm, hàng đợi Hôm nay, `dueQueueCount`, commit phiên idempotent, quiz + đáp án nhiễu 3 tầng.
7. `vocabStorage.js` — storage v2 (`window.HiragnaVocabStorage`): `localStorage["hiragna_vocab_state_v2"]` (`schemaVersion: 2`), reset 3 key học từ vựng cũ, fallback khi JSON hỏng; phụ thuộc `vocabSrs.js`.
8. `quiz.js` — `DIFFICULTY_CONFIG`, `quizState`, `generateQuestion()`, `pickWeighted()`, `validateAnswer()`, `speakJapanese()` và flow Quiz/Flashcard/Weak Review/Progress/Pronunciation Trainer; `vocabStudy.js` gọi `speakJapanese()` nên phải load trước.
9. `numberTrainer.js` — `ntState`, flow Luyện Số.
10. `dailyLesson.js` — `dlState`, flow Học Theo Bài.
11. `vocabStudy.js` — vỏ UI Từ vựng (H003: Segmented Control `Bài học | Ôn tập`, tab Bài học 3 tầng, Bottom Sheet, trang chi tiết + `Cần ôn sớm`) và điều hướng 6 mục menu chính; phụ thuộc `vocabData.js`, `vocabSrs.js`, `vocabStorage.js`, `progress.js`, `quiz.js` (`speakJapanese`).

Đảo thứ tự có thể làm biến/hàm toàn cục `undefined` ngay lúc chạy. Khi retrofit cần giữ contract này hoặc cập nhật đồng thời `src/index.html`, data/logic liên quan và ghi rõ trong ticket (không làm ở H001).

## 3. Module hiện có

| File | Vai trò | Ghi chú / phụ thuộc |
| :--- | :--- | :--- |
| `index.html` | Redirect root | `meta refresh` → `src/index.html` |
| `src/index.html` | Toàn bộ màn hình DOM | Chứa screen 6 mục chính, legacy quiz/flashcard/PT/number/daily/vocab; khai báo `<script>` theo thứ tự contract |
| `src/style.css` | Toàn bộ CSS | Style cho mọi màn hình, gồm block Vocab Learning (`HIRA-019`) |
| `src/hiraganaData.js` | Data & config quiz | `hiraganaData`, `katakanaData`, `kanjiData`, `GROUP_CONFIG`, `QUIZ_TYPE_CONFIG`, `CONTENT_SCOPE_CONFIG` |
| `src/progress.js` | Persistence dùng chung | Progress, weak items, session, item stats, daily lesson progress |
| `src/quiz.js` | Logic quiz legacy + helper dùng chung | `quizState` closure lớn; cung cấp `speakJapanese`, `pickWeighted` |
| `src/numberData.js` | Data luyện số | Bảng đơn vị/chục và `NUMBER_LESSONS` |
| `src/lessonsData.js` | Data Học Theo Bài | `lessonsData`: 7 bài, sections, vocabularies |
| `src/vocabData.js` | Data Học Từ vựng | `VOCAB_DECKS` (bảng chữ chunk 5), `VOCAB_MINNA_LESSONS` (7 bài × 4 unit × 5–7 từ), `VOCAB_KANJI_INFO` (strokes/radical/meaning); mỗi item có thêm `kana`, `romaji`, `kanjiDetails`, `approvalStatus` (`approved`), `tier`/`lessonId`/`unitId` |
| `src/vocabSrs.js` | SRS engine thuần (H002) | UMD-lite `HiragnaVocabSrs`; không chạm DOM/storage; đơn vị test bằng `node --test` |
| `src/vocabStorage.js` | Storage v2 + reset legacy (H002) | UMD-lite `HiragnaVocabStorage`; quản lý `hiragna_vocab_state_v2`, reset `hiragna_vocab_srs`/`hiragna_vocab_settings`/bucket `vocab`; phụ thuộc `vocabSrs.js` |
| `src/numberTrainer.js` | Logic luyện số | Học → Luyện → Đảo → Ôn, dùng `speakJapanese` |
| `src/dailyLesson.js` | Logic Học Theo Bài | Overview → Learn vocab → Practice → Summary |
| `src/vocabStudy.js` | Logic & UI Học Từ vựng (H003 + H004) | Vỏ `#vocab-shell` (Segmented Control + badge `dueQueueCount`), tab Bài học 3 tầng → bài/nhóm → dòng từ, Bottom Sheet, trang chi tiết + nút `Cần ôn sớm`; H004 thêm Buổi học 5 từ (`#vocab-learn-session`) và Phiên ôn tối đa 5 câu (`#vocab-review-session`) với Focus Mode ẩn Segmented Control, commit `*Session` một lần cuối phiên; điều hướng 6-menu; không còn màn home/lesson-list/settings/learn/practice/review cũ |

## 4. Luồng màn hình chính

- **Trang chính (`mode-selection-screen`):**
  - Khung 6 mục `.main-menu-btn`: `vocab` mở module Học Từ vựng; 5 mục còn lại mở `placeholder-screen`.
  - Cụm legacy `#mode-buttons`: Quiz, Flashcard, Ôn Điểm Yếu, Xem Tiến Trình, Luyện Phát Âm, Luyện Số, Học Theo Bài.
- **Học Từ vựng (H003 + H004, `vocabStudy.js`):** một vỏ `vocab-shell` duy nhất gồm thanh Segmented Control `Bài học | Ôn tập` (+ nút quay menu 6 mục) → tab `Bài học` 3 tầng (Hiragana / Katakana / Minna 7 bài) → bài/nhóm với dòng từ (nhãn trạng thái thân thiện, nút `Học (X từ mới)` / `Đã học hết`, `Ôn bài này`) → Bottom Sheet (`SCR-03`) → trang chi tiết `vocab-detail-panel` (`SCR-04`, nút `Cần ôn sớm` qua `setEarlyReview`). Tab `Ôn tập` hiển thị `dueQueueCount` + chọn **Ôn trộn bài / Ôn theo bài** rồi bắt đầu phiên. H004: `Học (X từ mới)` mở **Buổi học 5 từ** (`SCR-05`/`FLOW-03`, sai hỏi lại đến khi đúng, `commitLearnSession` một lần) và `Ôn bài này` / nút bắt đầu ôn mở **Phiên ôn tối đa 5 câu** (`SCR-06`/`FLOW-04`, `commitReviewSession` idempotent); cả hai bật **Focus Mode** (chỉ ẩn Segmented Control), thoát giữa chừng không ghi SRS. Màn `vocab-settings-screen` cũ đã bỏ.
- **Legacy Quiz:** `quiztype-screen` → `scope-screen`/`difficulty-screen` → `group-filter-screen` → `settings-screen` → `main-quiz`; Weak Review đi thẳng vào quiz; Flashcard có màn riêng; Pronunciation Trainer và Number Trainer có cụm màn hình riêng; Daily Lesson có cụm `daily-*-screen`.

## 5. Persistence hiện tại

| Key | Storage | Nội dung / nơi dùng |
| :--- | :--- | :--- |
| `hiragna_vocab_state_v2` | localStorage | State Học Từ vựng v2 (`vocabStorage.js`): `schemaVersion: 2`, `legacyResetDone`, `items`, `committedSessionIds` |
| `hiragna_progress` | localStorage | Aggregate progress Quiz Dashboard (`progress.js`, `quiz.js`) |
| `hiragna_weak_items` | localStorage | Weak items theo quiz type (`progress.js`) |
| `hiragna_session` | sessionStorage | Session restore Quiz (`progress.js`, `quiz.js`) |
| `hiragna_item_stats` | localStorage | Per-item stats adaptive selection (`progress.js`; bucket `vocab` bị xóa khi khởi tạo state v2) |
| `hiragna_daily_lessons` | localStorage | Trạng thái section Học Theo Bài (`progress.js`, `dailyLesson.js`) |
| `hiragna_vocab_settings` | localStorage | Thiết lập học từ vựng legacy — **không còn đọc/ghi sau H003**; bị xóa khi khởi tạo state v2 |
| `hiragna_vocab_srs` | localStorage | Lịch SRS từ vựng legacy — **không còn đọc/ghi sau H003**; bị xóa khi khởi tạo state v2 |

- H002 thêm state v2 cho module Từ vựng: lần đầu mở app xóa sạch `hiragna_vocab_srs`, `hiragna_vocab_settings` và bucket `vocab` trong `hiragna_item_stats`; các key legacy khác (`hiragna_progress`, `hiragna_weak_items`, `hiragna_daily_lessons`) giữ nguyên. Không migration/backup/tương thích ngược theo [decisions_log.md](decisions_log.md) và `SPEC-VOCAB-PILOT` (`DATA-02`, `DATA-03`).

## 6. Rủi ro & điểm dễ vỡ

- `src/quiz.js`: object `quizState` và closure `DOMContentLoaded` lớn; sửa lan dễ regression legacy.
- `src/hiraganaData.js`: config/data global phụ thuộc load order.
- `src/index.html`: thứ tự `<script>` và việc mọi màn hình nằm chung một file là contract.
- `src/progress.js`: key localStorage dùng chung giữa nhiều module; đổi schema ảnh hưởng Quiz/Daily/Vocab.
- `src/vocabStudy.js` + `src/vocabData.js`: hiện trộn SRS/storage/UI; đây là trọng tâm retrofit nhưng phải giữ legacy flow chạy được cho đến khi thay thế có kiểm chứng.

## 7. Hướng retrofit module Từ vựng Phase 1

- **Nguyên tắc:** retrofit từng phần, không đập toàn bộ; giữ repo/lịch sử, `src/` chạy được, GitHub Pages, khung 6 mục, dữ liệu Minna/Kanji/TTS hiện có; thay dần luồng Từ vựng theo Spec đã chốt.
- **H001:** chỉ dựng lớp Software Factory (lock/setup/verify), tài liệu context, Spec, backlog, ticket; không sửa code app.
- **H002 trở đi:** bám [vocab_phase1.md](../02_specs/vocab_phase1.md) và [srs_engine.md](../02_specs/srs_engine.md); H002 khai báo rõ contract dữ liệu/SRS/trạng thái/mốc ngày/múi giờ/quá hạn/giới hạn phiên/chống ghi trùng/cập nhật theo kết quả cuối phiên và migration persistence trước khi retrofit UI.
- **Giữ tương thích:** các module legacy (`quiz.js`, `numberTrainer.js`, `dailyLesson.js`) và helper dùng chung (`speakJapanese`, `pickWeighted`, `progress.js`) không bị phá; nếu cần tách module mới, khai báo file và điểm nối qua ticket + cập nhật tài liệu này.
- **Dữ liệu:** Hán Việt/On/Kun/stroke order chỉ hiển thị khi có dữ liệu đã duyệt thật; thiếu thì `null`/`incomplete` và ẩn gọn, không bịa.
