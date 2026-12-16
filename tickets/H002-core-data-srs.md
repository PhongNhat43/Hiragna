# Ticket `H002`: Lõi dữ liệu chuẩn hóa, Storage v2 và SRS Engine tối thiểu

> Giữ nguyên vị trí file ticket từ lúc tạo đến lúc đóng. Mọi cập nhật trạng thái ghi trực tiếp vào đây.

## 1. Metadata

- **ID:** `H002`
- **Trạng thái (`status`):** `todo` (`todo` | `in_progress` | `in_review` | `ready_to_merge` | `blocked` | `done`)
- **Mức rủi ro:** `A2` (rộng — chạm dữ liệu lõi & SRS) | **`cluster_id`:** `H002-H004`
- **`dependencies`:** Cổng 1 Spec (`SPEC-VOCAB-PILOT` v`0.1.1` đã duyệt tại `e319e67`)
- **Vai trò:** `Lead`: `Factory-Lead` (`google/gemini-4-hydrogen`) | `Builder`: `OpenCode` (`opencode/deepseek-v4.1-flash-free`) | `Reviewer`: `Reviewer độc lập` (phiên riêng, model trả phí)
- **Nhánh:** `integration_branch`: `develop` | `base_sha`: `pending_commit_on_develop` | `feature`: `feature/h002`

## 2. Mục tiêu & Ranh giới

- **Mục tiêu:**
  - Chuẩn hóa toàn bộ dữ liệu từ vựng trong `src/vocabData.js`: tách rõ `kana` và `romaji`, xử lý trường hợp đặc biệt (`~san`, `nooto`, `boorupen`, `konpyuutaa`), bổ sung `kanjiDetails` (`null` cho trường thiếu `hanViet`/`on`/`kun`/`strokeOrder`, không bịa), gắn `approvalStatus` mặc định `draft` và xuất bảng audit 100% mục ra `.factory/evidence/H002/data-audit.md` để Lead kiểm tra đối chiếu trước khi xác nhận `approved`.
  - Tạo `src/vocabSrs.js` (pure JS UMD-lite, chạy được trên cả trình duyệt và Node) triển khai đầy đủ hợp đồng SRS & chọn câu/đáp án nhiễu trong `SPEC-VOCAB-PILOT` (`STATE-01`, `SCR-05`/`SCR-06` quiz/distractors, `dueQueueCount`).
  - Tạo `src/vocabStorage.js` quản lý `localStorage["hiragna_vocab_state_v2"]` (`schemaVersion: 2`), reset sạch dữ liệu học từ vựng cũ (`hiragna_vocab_srs`, `hiragna_vocab_settings`, bucket `vocab` trong `hiragna_item_stats`), không migration/backup/tương thích ngược, fallback an toàn khi JSON hỏng.
  - Viết bộ unit test thuần Node (`tests/vocab/vocab_srs.test.js`, không cài dependency ngoài) kiểm chứng 100% ca SRS, quiz/distractor, reset/corrupt storage và kiểm tra toàn bộ dữ liệu chuẩn hóa.
- **Non-goals / Invariants:**
  - Chưa làm giao diện mới; không sửa `src/vocabStudy.js`, `src/style.css`, `src/quiz.js`, `src/numberTrainer.js`, `src/dailyLesson.js`, `src/progress.js`, hoặc 5 mục khung chờ.
  - Giữ tương thích tạm với `src/vocabStudy.js` hiện tại: giữ `VOCAB_DECKS`, `VOCAB_MINNA_LESSONS`, `VOCAB_KANJI_INFO` và giữ trường `reading` trên item trong H002 (H003 mới chuyển UI sang `kana` + `romaji`) để `src/` không lỗi `undefined` sau H002.
  - Không tự gắn hàng loạt `approvalStatus: "approved"` nếu chưa qua kiểm tra tự động và bảng đối chiếu audit.

## 3. Context Packet (Nạp theo tầng)

- **Tầng 1 (Bắt buộc):** `AGENTS.md`, `tickets/H002-core-data-srs.md`, `tickets/H002-H004-vocab-feature.md`.
- **Tầng 2 (Theo phạm vi):** `docs/02_specs/vocab_feature_pilot.md` (`SPEC-VOCAB-PILOT` v`0.1.1`), `docs/01_context/decisions_log.md`, `.factory/runtime/kits/japanese-learning/rules.md`, `.factory/runtime/kits/web-frontend/rules.md`.
- **Tầng 3 (Mã nguồn):** `src/vocabData.js`, `src/index.html` (chỉ vùng `<script>` dòng 510–519), `src/vocabStudy.js` (chỉ đọc tham chiếu hợp đồng cũ, không sửa), `docs/01_context/architecture.md`.

## 4. Phạm vi File (`allowed_files` & `protected_paths`)

- **`allowed_files`:**
  - `src/vocabData.js`
  - `src/vocabSrs.js` (mới)
  - `src/vocabStorage.js` (mới)
  - `src/index.html` *(chỉ thêm `<script src="vocabSrs.js"></script>` và `<script src="vocabStorage.js"></script>` ngay sau `vocabData.js` và trước `quiz.js`; không sửa bất kỳ phần tử DOM nào khác)*
  - `tests/vocab/vocab_srs.test.js` (mới)
  - `docs/01_context/architecture.md` *(chỉ cập nhật thứ tự `<script>` và mô tả 2 module mới)*
  - `tickets/H002-core-data-srs.md`
- **`protected_paths` (cấm tự ý sửa):** `scripts/verify.sh`, `scripts/setup-worktree.sh`, `.factory/lock.json`, `tests/core/`, `tests/spec/`, `docs/02_specs/**`, `src/vocabStudy.js`, `src/style.css`, `src/quiz.js`, `src/numberTrainer.js`, `src/dailyLesson.js`, `src/progress.js`, `index.html`.

## 5. Preflight & Kiểm hiểu (`Comprehension Check`)

- **Preflight (`Lead` / `Builder`):**
  - [x] Đã đồng bộ `develop`, gộp Spec `SPEC-VOCAB-PILOT` v`0.1.1` tại `e319e67` và chạy `./scripts/setup-worktree.sh --verify` + `./scripts/verify.sh` `PASS`.
  - [ ] Builder kiểm tra `./scripts/setup-worktree.sh --verify` trong worktree `feature/h002` trước khi sửa file.
- **Kiểm hiểu (`Builder` gửi qua `ask` và điền 3–5 dòng trước khi sửa file):**
  - *Mục tiêu & Phạm vi:* `<Builder điền>`
  - *Điều cấm & Lệnh verify:* `<Builder điền>`
  - *Xác nhận `Lead`:* `<Chờ Builder gửi & Lead duyệt>`

## 6. AC & Verify

- **AC:**
  - [ ] `DATA-01`: Toàn bộ mục trong `VOCAB_DECKS` và `VOCAB_MINNA_LESSONS` có đủ `id`, `jp`, `kana`, `romaji` (chuẩn `~` và trường âm lặp chữ như `nooto`, `boorupen`, `konpyuutaa`), `kanjiDetails` (`null` cho `hanViet`/`on`/`kun`/`strokeOrder` thiếu, không bịa), `approvalStatus` mặc định `draft`, vẫn giữ tương thích `reading` cho `vocabStudy.js` hiện tại.
  - [ ] Audit dữ liệu: script kiểm tra 100% dữ liệu (unique `id`, regex `kana` không có Latin, `romaji` không có ký tự Nhật và không có `-` trường âm cũ) PASS; bảng đối chiếu đầy đủ xuất tại `.factory/evidence/H002/data-audit.md` (không commit vào Git).
  - [ ] `DATA-02` / `DATA-03`: `src/vocabStorage.js` quản lý `hiragna_vocab_state_v2` (`schemaVersion: 2`), reset sạch `hiragna_vocab_srs`, `hiragna_vocab_settings` và `hiragna_item_stats.vocab` ngay lần đầu, giữ nguyên key legacy khác (`hiragna_progress`, `hiragna_weak_items`, `hiragna_daily_lessons`), khôi phục an toàn khi JSON hỏng hoặc sai version.
  - [ ] `STATE-01`: `src/vocabSrs.js` đạt 100% ca test: thang `1/3/7/14/30`, hạ bậc sai (`30→7, 14→3, 7→3, 3→1, 1→1`), `Thuộc lòng >= 14d` (`14/30d`), `Cần ôn sớm` giữ mốc (`Thuộc lòng` đúng giữ `Thuộc lòng` + mốc cũ; `Thuộc lòng` sai hạ về `7d` thành `learning`), `getLocalDateKey` địa phương, ưu tiên quá hạn, giới hạn 5 từ/5 câu không bù, `dueQueueCount` union không đếm trùng, chống ghi trùng `sessionId`, cập nhật một lần cuối phiên.
  - [ ] Quiz/Distractor logic trong `src/vocabSrs.js`: lọc chỉ lấy mục `approvalStatus === "approved"` cho buổi học & quiz; xử lý từ sai buổi học đưa về cuối hàng đợi và chỉ lên `learning` khi qua đúng; 4 dạng Minna + 3 dạng Kana; 3 tầng lấy đáp án nhiễu, chống trùng/đồng nghĩa, fallback 2–3 lựa chọn hoặc đổi dạng nếu < 2.
  - [ ] `src/index.html` load đủ script theo thứ tự mới; kiểm tra load sạch trong môi trường JS/DOM tối thiểu không syntax/reference error; diff chỉ nằm trong `allowed_files`.
- **Lệnh verify bắt buộc:**
  ```sh
  ./scripts/setup-worktree.sh --verify
  ./scripts/verify.sh
  node --test tests/vocab/vocab_srs.test.js
  ```

## 7. Ngân sách & Điều kiện dừng (`Resource / Stop / Escalation`)

- **Ngân sách:** `resource_class`: `A2` | `timebox`: `30` phút | `calls (mềm/cứng)`: `40/60` | `model_builder`: `opencode/deepseek-v4.1-flash-free` (`opencode-go/deepseek-v4.1-flash` nếu hết quota hoặc fail 2 lần cùng lỗi)
- **Circuit Breaker:** `0 / 3` vòng sửa (không tính lỗi hạ tầng).
- **`stop_condition` & Escalation:** Dừng ngay và báo `Lead` qua `ask` nếu thiếu trường, `Spec` mâu thuẫn, chạm `protected_paths`, context `75–85%`, hoặc fail 2 lần liên tiếp cùng lỗi.

## 8. Evidence tóm tắt & Kết luận Review

- **Builder Evidence:** `commit_sha`: `<pending>` | `env/viewport`: `Node v22.17.1` | `commands_run`: `<pending>` | `result`: `<PENDING>` | `artifact_ref`: `.factory/evidence/H002/`
- **Reviewer (`PASS` → `ready_to_merge`):** `verdict`: `PENDING` | `reviewed_commit_sha`: `<pending>` | `vs_builder`: `khác phiên + model trả phí` | `vs_lead`: `độc lập`

## 9. Metrics cuối Ticket

1. `active_minutes`: `<pending>`
2. `tool_calls_used`: `<pending>`
3. `rework_rounds`: `0`
4. `context_peak_percent`: `N/A`
5. `token_or_cost_used`: `<pending>` (`estimated`)
