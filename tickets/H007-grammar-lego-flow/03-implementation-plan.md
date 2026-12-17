# 03 — Kế hoạch thi công H007

> Lead đã đọc đủ tài liệu ticket (gồm `hiragna_grammar_lego_demo-v3.html`), khảo sát repo local, kiểm tra test hiện tại và preflight model OpenCode. Dừng chờ Phong duyệt **Cổng 1** trước khi giao Builder.

## 1. Hiện trạng repo đã khảo sát

- **Base branch:** `develop` (working tree có thư mục `tickets/H007-grammar-lego-flow/`).
- **Menu & điều hướng hiện tại:** `src/index.html` có nút `2. Học ngữ pháp` (`data-menu="grammar"`). Hiện tại `src/vocabStudy.js` (dòng 1957–1970) điều hướng mọi nút khác `vocab` về `#placeholder-screen`.
- **Module Từ vựng (đã nghiệm thu H004R):** `src/vocabData.js`, `src/vocabSrs.js`, `src/vocabStorage.js`, `src/vocabStudy.js`. Bộ test `node --test tests/vocab/vocab_srs.test.js` pass **39/39**.
- **Lưu trữ hiện tại:** `src/vocabStorage.js` dùng key `hiragna_vocab_state_v2` (`schemaVersion: 2`). Chưa có key cho grammar.
- **Preflight model OpenCode trên máy:**
  - Builder chính: `opencode-go/muse-ember-1.1` (dự phòng: `opencode/muse-ember-1.1-free`).
  - Reviewer độc lập (khác họ model, theo điều kiện Cổng 1 của Phong): `opencode-go/glm-5.3` (chỉ đổi khi preflight thất bại và phải ghi rõ lý do).

## 2. Phương án thi công theo Spec

1. **Dữ liệu có cấu trúc (`src/grammarData.js`):** Tách 4 mẫu Bài 8–9 (`g8_1`, `g8_2`, `g9_1`, `g9_2`) thành token có cấu trúc (không lưu HTML nguyên khối), mỗi mẫu 2 ví dụ và 2 câu quiz đục lỗ khác bối cảnh/từ vựng với ví dụ.
2. **SRS & Quiz thuần (`src/grammarSrs.js`):** Thang `1-3-7-14-30`, hạ `30→7, 14→3, 7→3, 3→1, 1→1`, ngày lịch địa phương (`YYYY-MM-DD`), trộn/chọn câu hỗ trợ `seed` cho test, chốt 1 lần cuối phiên (thoát giữa chừng không ghi, mẫu đã học luyện từ chi tiết không nâng khống).
3. **Lưu trữ riêng (`src/grammarStorage.js`):** Namespace `hiragna_grammar_state_v1`, `schemaVersion: 1`, bọc `try/catch`, fallback `memoryStorage`, tự reset state grammar an toàn khi JSON hỏng.
4. **Giao diện & điều hướng (`src/grammarStudy.js`, `src/index.html`, `src/style.css`):**
   - Khớp trải nghiệm demo v3: Segmented Control `Bài học | Ôn tập` + badge đến hạn, bộ chuyển 3 chế độ chữ (`あ Kana`, `漢+あ`, `漢`) kèm ghi chú quy ước mảnh ghép luôn Kana, chi tiết 3 phần (Lego 3 khối, ví dụ bật/tắt Romaji + nghe TTS + chạm từ xem nghĩa, lưu ý tránh sai), quiz đục lỗ + feedback + tổng kết, trạng thái rỗng ôn tập.
   - Bỏ hoàn toàn nút giả lập `+1 ngày` và `Đặt lại dữ liệu demo` khỏi web thật.
   - Chặn nút `data-menu="grammar"` trong `grammarStudy.js` (đặt `<script>` trước `vocabStudy.js` và dùng `stopImmediatePropagation()`) để **không phải sửa `src/vocabStudy.js`**.

## 3. Allowed files

Builder chỉ được phép tạo mới hoặc sửa đúng các file sau:
- `src/grammarData.js` (tạo mới)
- `src/grammarSrs.js` (tạo mới)
- `src/grammarStorage.js` (tạo mới)
- `src/grammarStudy.js` (tạo mới)
- `src/index.html` (chỉ thêm `#grammar-shell` và 4 thẻ `<script>` grammar; giữ nguyên `#vocab-shell` và các màn hình khác)
- `src/style.css` (chỉ thêm CSS scoped dưới `#grammar-shell`)
- `tests/grammar/grammar_srs.test.js` (tạo mới — unit test đầy đủ cho data, SRS, seeded shuffle, storage, commit/abort)
- `tickets/H007-grammar-lego-flow/execution-log.md` (cập nhật mốc thi công)
- `tickets/H007-grammar-lego-flow/evidence/*` (lưu ảnh chụp web thật & log test)

## 4. Protected paths

Tuyệt đối không được sửa trong ticket H007:
- `src/vocabStudy.js`, `src/vocabData.js`, `src/vocabSrs.js`, `src/vocabStorage.js`, `tests/vocab/vocab_srs.test.js`
- `src/quiz.js`, `src/progress.js`, `src/hiraganaData.js`, `src/numberData.js`, `src/numberTrainer.js`, `src/dailyLesson.js`, `src/lessonsData.js`
- `tickets/H007-grammar-lego-flow/references/hiragna_grammar_lego_demo-v3.html`
- `scripts/verify.sh`, `scripts/setup-worktree.sh`, `.factory/lock.json`, `.factory/runtime/**`
- `AGENTS.md`, `CLAUDE.md`, `docs/**`

## 5. Quy trình triển khai sau khi Phong duyệt Cổng 1

1. Tạo worktree `new-child` và nhánh `feature/h007-grammar-lego-flow` từ `develop`.
2. Giao Builder (`opencode-go/muse-ember-1.1`) thi công đúng `allowed_files` và `spec.md`.
3. Chạy `node --test tests/grammar/grammar_srs.test.js`, `node --test tests/vocab/vocab_srs.test.js`, `./scripts/verify.sh`.
4. Giao Reviewer độc lập (`opencode-go/glm-5.3`) review diff + acceptance.
5. Lead tự thao tác web thật trên trình duyệt desktop và mobile, chụp đủ ảnh evidence (danh sách, chi tiết, quiz, feedback, ôn tập, trạng thái rỗng, **kèm evidence thao tác thật nút `1. Học từ vựng`, `2. Học ngữ pháp` và 1 mục chờ**), cập nhật `evidence/run-metrics.md`.
6. Dừng **Cổng 2** chờ Phong nghiệm thu trước khi merge `develop`.
