# Tổng quan dự án Hiragna

- **Project:** Hiragna (web app học tiếng Nhật cho người Việt)
- **Repo local:** `/Users/protonmn004/Documents/GitHub/Hiragna`
- **Base branch tích hợp:** `develop` (commit audit `7b364107b51d78f7c371eb4b84978cbb574e197c`)
- **Nhánh phát hành/GitHub Pages:** `main` — không merge trực tiếp ticket feature vào `main`
- **Bản public hiện tại:** `https://phongnhat43.github.io/Hiragna/src/index.html` (`index.html` ở root redirect vào `src/index.html`)

## 1. Mục tiêu sản phẩm

- Hiragna hiện là web thử nghiệm nghiệp vụ trước khi làm app học tiếng Nhật; hướng sản phẩm là iOS trước, Android sau, mục tiêu publish app.
- Giai đoạn hiện tại là **retrofit cụm H001–H005** quanh module **Học Từ vựng Phase 1**, không phải toàn bộ roadmap sản phẩm (roadmap 5 phase Phase 1–5 do Phong đã chốt chỉ được tham chiếu, H001–H005 chỉ thuộc Phase 1).

## 2. Công nghệ & ràng buộc kỹ thuật

- **Pure HTML/CSS/JS**, không framework, không bundler, không backend/database.
- Script toàn cục (global scope) nạp bằng thẻ `<script>` tuần tự trong `src/index.html`; thứ tự load là contract (chi tiết tại [architecture.md](architecture.md)).
- Chạy trực tiếp trên browser, deploy tĩnh qua GitHub Pages.
- Dữ liệu học và tiến độ người học lưu phía client bằng `localStorage`/`sessionStorage`; TTS dùng Web Speech API (`SpeechSynthesisUtterance`).
- H001 **không** đổi hành vi app, không sửa `src/**`, `index.html`, dữ liệu học hay localStorage schema.

## 3. Khung sản phẩm & hiện trạng

- **Khung 6 mục trên trang chính:** 1. Học từ vựng, 2. Học ngữ pháp, 3. Ôn tập, 4. Luyện tập, 5. Theo dõi tiến độ, 6. Tìm kiếm/tra cứu.
- Chỉ **Học từ vựng** đã làm đầy đủ để demo; 5 mục còn lại chủ yếu là placeholder (`src/vocabStudy.js` mở `placeholder-screen`).
- **Legacy menu vẫn tồn tại** phía dưới trang chính: Quiz, Flashcard, Ôn Điểm Yếu, Xem Tiến Trình, Luyện Phát Âm, Luyện Số, Học Theo Bài. Các module legacy này vẫn phải tiếp tục chạy được trong retrofit.

### Học Từ vựng hiện có (trước retrofit Phase 1)

- Dữ liệu: `src/vocabData.js` chứa bảng chữ Hiragana/Katakana (mỗi bài 5 ký tự), **Minna 7 bài**, mỗi bài 4 unit, mỗi unit khoảng 5–7 từ; item có `id/jp/reading/meaning/category/usage/example/kanji`; `VOCAB_KANJI_INFO` có `strokes/radical/meaning`.
- Luồng hiện tại trong `src/vocabStudy.js`:
  - Danh sách bài học → danh sách từ dọc/ngang → trang chi tiết từ.
  - Học bằng thẻ lật (Đã nhớ / Chưa nhớ) và cập nhật SRS ngay.
  - Luyện 5 câu với 4 dạng quiz, sai lặp lại cuối buổi.
  - Ôn hôm nay là danh sách từ đến hạn mở lại từng thẻ học, chưa phải phiên Ôn tập theo bài/trộn bài.
- Giới hạn dữ liệu hiện tại: `reading` trộn kana/romaji; chưa tách kana/romaji/Hán Việt; Kanji chưa có Hán Việt/On/Kun/stroke order đầy đủ.
- Logic SRS cũ: thang `1/3/7/14/30` ngày nhưng khi sai reset `intervalDays = 0` và hẹn ôn lại sau 10 phút; chưa có hạ bậc có kiểm soát, mốc chuyển ngày/múi giờ, chống ghi trùng hay Cần ôn sớm giữ mốc.
- Persistence hiện tại: nhiều key `localStorage` (`hiragna_progress`, `hiragna_weak_items`, `hiragna_item_stats`, `hiragna_daily_lessons`, `hiragna_vocab_settings`, `hiragna_vocab_srs`) và session restore (`hiragna_session` trong `sessionStorage`); chưa có `schema_version`/migration/backup, một số lỗi parse/save bỏ qua im lặng.

### Legacy liên quan

- `src/quiz.js`: Quiz/Flashcard/Ôn Điểm Yếu/Luyện Phát Âm; đồng thời cung cấp `speakJapanese()` và `pickWeighted()` cho module khác.
- `src/lessonsData.js` + `src/dailyLesson.js`: Học Theo Bài (Minna no Nihongo, 7 bài đầu, học theo section).
- `src/numberData.js` + `src/numberTrainer.js`: Luyện Số 0–99.
- `src/progress.js`: persistence dùng chung cho tiến độ, weak items, item stats, daily lessons, session.

## 4. Quyết định retrofit & Spec đích

- **Quyết định Phong 15/12/2026:** giữ repo/lịch sử, `src/` chạy được, GitHub Pages, khung 6 mục, dữ liệu Minna/Kanji/TTS; thay dần module Từ vựng theo Spec Học Từ Vựng Phase 1 bản `1.0.0`.
- Không đập toàn bộ Hiragna, không tự thêm nghiệp vụ/UI ngoài Spec đã chốt.
- Spec chuẩn hiện hành: [vocab_phase1.md](../02_specs/vocab_phase1.md) và [srs_engine.md](../02_specs/srs_engine.md).
- Lộ trình backlog: [BACKLOG.md](../03_backlog/BACKLOG.md) (H001–H005).

## 5. Tài liệu legacy

- `docs/ai/**`, `docs/WORKFLOW-GUIDE.md`, `workFlow_main.md`, `.claude/**`, `.codex/**` đóng băng tại chỗ từ H001, **chỉ đọc tham khảo lịch sử, ngừng dùng cho workflow mới**.
- Workflow mới dùng Software Factory Core/Kit đã pin trong `.factory/lock.json` và runtime dựng bởi `./scripts/setup-worktree.sh`; xem [AGENTS.md](../../AGENTS.md).
