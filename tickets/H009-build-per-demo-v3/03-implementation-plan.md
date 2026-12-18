# 03 — Kế hoạch thi công H009

> Lead điền sau khi khảo sát repo và đối chiếu demo v3. Dừng chờ Phong duyệt Cổng 1 trước khi tạo Builder.

## 1. Hiện trạng repo đã khảo sát
- Base branch/commit: `develop` (`97c6ad2 docs(h008): đóng ticket H008, chốt metrics v1.1 và cập nhật backlog`).
- Trạng thái working tree: chỉ có thư mục `tickets/H009-build-per-demo-v3/` chưa commit; code `src/` sạch.
- Code hiện tại tái sử dụng được (giữ nguyên 100%, không sửa):
  - **Học từ vựng (H004R)**: `src/vocabData.js`, `src/vocabSrs.js`, `src/vocabStorage.js`, `src/vocabStudy.js`, `#vocab-shell` và `#vocab-sheet` trong `src/index.html`, test `tests/vocab/vocab_srs.test.js` (39/39 pass).
  - **Học ngữ pháp (H007)**: `src/grammarData.js`, `src/grammarSrs.js`, `src/grammarStorage.js`, `src/grammarStudy.js`, `#grammar-shell` trong `src/index.html`, test `tests/grammar/grammar_srs.test.js` (24/24 pass).
  - **Dữ liệu Kana**: `src/hiraganaData.js` (98 Hiragana + 98 Katakana).
- Phần phải viết mới:
  - Trang chủ mới trong `#mode-selection-screen` (lộ trình vòng tròn Bài 26/50, 3 chặng N5/N4/N3, 1 dòng việc tiếp theo, đúng 5 mục menu, nút chọn cấp độ `N4 ▾` + Bottom Sheet cấp độ).
  - Luồng `Học Hiragana & Katakana` (`#kana-shell`): tab Hiragana/Katakana, bảng chữ theo hàng, thanh tiến độ, Bottom Sheet nghe + ví dụ + đánh dấu đã thuộc, luyện nhận mặt chữ 4 lựa chọn.
  - Luồng `Luyện tập — Xưởng lắp câu` (`#practice-shell`): chọn nhiều bài (Bài 8, Bài 9, Bài 26), Bottom Sheet thiết lập (số câu 5/10/20, hiện đáp án ngay/cuối buổi, tính giờ, chế độ chữ), đáp án cột dọc, phản hồi kèm nút `Xem lại khối bài học →`, tổng kết + `Luyện lại câu vừa sai`, không ghi lịch ôn SRS.
  - Luồng `Theo dõi tiến độ 3 lớp` (`#progress-shell`): Lớp 1 Tổng quan, Lớp 2 Mạnh/Yếu + nút `Vá điểm yếu`, Lớp 3 Radar SVG 4 kỹ năng + nhịp tuần + phân rã theo bài.
- Lớp dữ liệu hiện tại & cách tách theo khung bảng tương lai:
  - Tạo `src/data/contentStore.js` (tách `lessons`, `vocabulary`, `grammar_patterns`, `kana`, `practice_scenarios`) và `src/data/progressStore.js` (tách `profiles`, `word_progress`, `pattern_progress`, `kana_progress`, `study_sessions`).
  - `progressStore.js` nạp trước `vocabStudy.js` và `grammarStudy.js` để khởi tạo dữ liệu hạt giống Bài 26 N4 đúng schema `hiragna_vocab_state_v2` và `hiragna_grammar_state_v1` khi `localStorage` trống, đồng thời đọc lại trực tiếp từ 2 storage đó để mọi con số giữa Trang chủ, Từ vựng, Ngữ pháp, Luyện tập và Tiến độ luôn khớp nhau.

## 2. Phương án tích hợp demo
- Giữ nguyên cơ chế điều hướng dựa trên `.main-menu-btn[data-menu]` để `vocabStudy.js` (`data-menu="vocab"`) và `grammarStudy.js` (`data-menu="grammar"`) tự động mở `#vocab-shell` và `#grammar-shell` với theme sáng gốc, không sửa một dòng code nào của hai luồng này.
- Thay phần giao diện `#mode-selection-screen` cũ (6 nút + 7 nút legacy) bằng Trang chủ mới theo demo v3; gắn observer/listener khi `#mode-selection-screen` hiện lại (lúc bấm `← Menu` từ Vocab/Grammar) để tự cập nhật lại số liệu và badge trên Trang chủ.
- Toàn bộ giao diện mới (Trang chủ, Kana, Luyện tập, Tiến độ) bám sát cấu trúc, màu sắc, typography và thứ tự thao tác của `references/hiragna_base_demo_v3.html`.

## 3. Allowed files
- `src/index.html` — cập nhật `#mode-selection-screen` (5 mục + lộ trình vòng tròn), thêm `#kana-shell`, `#practice-shell`, `#progress-shell`, `#h009-sheet-slot`, `#h009-toast` và nạp các script mới; **không sửa** markup bên trong `#vocab-shell`, `#vocab-sheet`, `#grammar-shell`.
- `src/style.css` — thêm style cho Trang chủ mới, Kana, Luyện tập, Tiến độ 3 lớp và Bottom Sheet (scope theo class/id mới, không ghi đè style của `#vocab-shell` và `#grammar-shell`).
- `src/data/contentStore.js` (mới) — lớp dữ liệu nội dung tách riêng (`lessons`, `vocabulary`, `grammar_patterns`, `kana`, `practice_scenarios`).
- `src/data/progressStore.js` (mới) — lớp dữ liệu tiến độ tách riêng + seed hạt giống nhất quán Bài 26 N4 + tính metrics dùng chung.
- `src/h009App.js` (mới) — điều phối Trang chủ, Kana, Luyện tập, Tiến độ, Bottom Sheet, bộ chọn chữ `あ / 漢+あ / 漢` và cầu nối quay lại bài học.
- `tests/h009/h009_stores.test.js` (mới) — unit test cho `contentStore`, `progressStore`, tính nhất quán số liệu và seed Bài 26 N4.

## 4. Protected paths
- `tickets/H009-build-per-demo-v3/references/hiragna_base_demo_v3.html` (tuyệt đối không sửa).
- Toàn bộ code hai luồng đã nghiệm thu:
  - `src/vocabData.js`, `src/vocabSrs.js`, `src/vocabStorage.js`, `src/vocabStudy.js`, `tests/vocab/vocab_srs.test.js`
  - `src/grammarData.js`, `src/grammarSrs.js`, `src/grammarStorage.js`, `src/grammarStudy.js`, `tests/grammar/grammar_srs.test.js`
- Các script hệ thống/Core: `scripts/verify.sh`, `scripts/setup-worktree.sh`, `.factory/`, `AGENTS.md`.

## 5. Các bước thi công (phân chia 4 giai đoạn)
- **Giai đoạn 1 — Khởi tạo nhánh & Lớp dữ liệu tách rời**:
  1. Tạo worktree mới từ `develop` trên nhánh `feature/h009-build-per-demo-v3`.
  2. Xây dựng `src/data/contentStore.js` và `src/data/progressStore.js` (seed Bài 26 N4 khớp schema `hiragna_vocab_state_v2` và `hiragna_grammar_state_v1`).
  3. Viết `tests/h009/h009_stores.test.js` và chạy kiểm tra cùng bộ test Vocab/Grammar hiện có.
- **Giai đoạn 2 — Trang chủ & Điều hướng 5 mục**:
  1. Dựng Trang chủ mới trong `#mode-selection-screen` (lộ trình vòng tròn Bài 26/50, 3 chặng N5/N4/N3, 1 dòng Việc tiếp theo, Bottom Sheet cấp độ `N4 ▾`, đúng 5 mục menu).
  2. Nối `data-menu="vocab"` và `data-menu="grammar"` vào `#vocab-shell` / `#grammar-shell` nguyên bản; tự cập nhật số liệu Trang chủ khi quay lại `← Menu`.
- **Giai đoạn 3 — 3 luồng mới (Kana, Luyện tập, Tiến độ 3 lớp)**:
  1. Dựng `#kana-shell` (bảng 5 cột, sheet nghe + ví dụ, quiz nhận mặt chữ 4 lựa chọn).
  2. Dựng `#practice-shell` (chọn nhiều bài, sheet thiết lập, đáp án cột dọc, `Xem lại khối bài học →`, `Luyện lại câu vừa sai`, không ghi SRS).
  3. Dựng `#progress-shell` (3 lớp: Tổng quan / Mạnh-Yếu + `Vá điểm yếu` / Radar 4 kỹ năng + Nhịp tuần + Phân rã bài) và bộ chọn chữ `あ / 漢+あ / 漢` chỉ ở màn có chữ Nhật.
- **Giai đoạn 4 — Kiểm chứng, QA web thật & Trình Cổng 2**:
  1. Chạy toàn bộ unit tests và `./scripts/verify.sh --mode core`.
  2. Lead mở web thật thao tác toàn bộ 5 mục ở khổ `390×844` và `1280×800`, chụp ảnh đối chiếu `02-acceptance.md` và demo v3 lưu vào `evidence/`.
  3. Dừng Cổng 2 chờ Phong nghiệm thu trước khi merge `develop`.

## 6. Kiểm chứng
- Lệnh test/verify:
  - `node tests/vocab/vocab_srs.test.js`
  - `node tests/grammar/grammar_srs.test.js`
  - `node tests/h009/h009_stores.test.js`
  - `./scripts/verify.sh --mode core`
- Cách chạy web thật: `npx serve src` hoặc `python3 -m http.server` tại `src/`, mở trình duyệt không lỗi console.
- Kích thước màn hình kiểm tra: Mobile `390×844` và Desktop `1280×800`.
- Evidence sẽ lưu: `tickets/H009-build-per-demo-v3/evidence/` (ảnh chụp từng màn hình chính mobile & desktop + log test).

## 7. Rủi ro và điểm cần Phong quyết
- **Rủi ro 1 (Lệch phạm vi bài học giữa repo và demo)**: `vocabData.js` hiện có Minna Bài 1–7, `grammarData.js` có Bài 8–9, còn demo v3 minh họa Bài 8, Bài 9 và Bài 26. Nếu giữ nguyên 100% hai luồng Vocab/Grammar, các từ/mẫu Bài 26 trong Luyện tập sẽ chưa có màn chi tiết tương ứng trong `#vocab-shell` / `#grammar-shell`.
- **Rủi ro 2 (Seed dữ liệu lần đầu)**: Khởi tạo seed Bài 26 N4 vào `hiragna_vocab_state_v2` và `hiragna_grammar_state_v1` khi `localStorage` trống giúp số liệu khớp ngay ở lần mở đầu, nhưng sẽ ghi đè trạng thái "trống hoàn toàn" nếu chưa có dữ liệu.
- **Điểm chưa rõ / Cần Phong duyệt Cổng 1**:
  1. Duyệt Spec gọn (`04-spec.md`) và danh sách Allowed files / Protected paths ở trên.
  2. Chốt cách xử lý nút `Xem lại khối bài học →` trong Luyện tập khi câu sai thuộc Bài 26 (chưa có trong `vocabData`/`grammarData` hiện tại): mở thẳng tới Bài 8/9 nếu có trong `#grammar-shell`/`#vocab-shell`, còn câu Bài 26 thì hiện toast/thẻ tóm tắt ngay tại chỗ (để không phải sửa `vocabData.js`/`grammarData.js`).
  3. Cho phép seed sẵn trạng thái người học Bài 26 N4 vào `localStorage` khi khởi tạo lần đầu để đồng bộ số liệu với Trang chủ và Tiến độ 3 lớp.
