# Ticket `H002`: Lõi dữ liệu chuẩn hóa, Storage v2 và SRS Engine tối thiểu

> Giữ nguyên vị trí file ticket từ lúc tạo đến lúc đóng. Mọi cập nhật trạng thái ghi trực tiếp vào đây.

## 1. Metadata

- **ID:** `H002`
- **Trạng thái (`status`):** `ready_to_merge` (`todo` | `in_progress` | `in_review` | `ready_to_merge` | `blocked` | `done`)
- **Mức rủi ro:** `A2` (rộng — chạm dữ liệu lõi & SRS) | **`cluster_id`:** `H002-H004`
- **`dependencies`:** Cổng 1 Spec (`SPEC-VOCAB-PILOT` v`0.1.1` đã duyệt tại `e319e67`)
- **Vai trò:** `Lead`: `Factory-Lead` (`google/gemini-4-hydrogen`) | `Builder`: `OpenCode` (`opencode/deepseek-v4.1-flash-free`) | `Reviewer`: `Reviewer độc lập` (phiên riêng, model trả phí)
- **Nhánh:** `integration_branch`: `develop` | `base_sha`: `3af7f17e05de187b43f5dee055480ea976652227` | `feature`: `feature/h002`

## 2. Mục tiêu & Ranh giới

- **Mục tiêu:**
  - Chuẩn hóa toàn bộ dữ liệu từ vựng trong `src/vocabData.js`: tách rõ `kana` và `romaji`, xử lý trường hợp đặc biệt (`~san`, `nooto`, `boorupen`, `konpyuutaa`), bổ sung `kanjiDetails` (`null` cho trường thiếu `hanViet`/`on`/`kun`/`strokeOrder`, không bịa), gắn `approvalStatus` (ban đầu `draft`, sau khi Lead đối chiếu bảng audit chuyển `approved` cho 361 mục) và xuất bảng audit 100% mục ra `.factory/evidence/H002/data-audit.md`.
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
  - [x] Builder kiểm tra `./scripts/setup-worktree.sh --verify` trong worktree `feature/h002` trước khi sửa file (`PASS`, Core `0.2.0-draft` @ `f4a6731`).
- **Kiểm hiểu (`Builder` gửi qua `ask` và điền 3–5 dòng trước khi sửa file):**
  - *Mục tiêu & Phạm vi:* Chuẩn hóa 100% `VOCAB_DECKS` + `VOCAB_MINNA_LESSONS` (tách `kana`/`romaji`, `kanjiDetails` với `null` cho trường thiếu), thêm `vocabSrs.js` (`STATE-01`, quiz/distractor, `dueQueueCount`) và `vocabStorage.js` (`hiragna_vocab_state_v2` `schemaVersion: 2`, reset 3 key legacy), kèm unit test Node.
  - *Điều cấm & Lệnh verify:* Chỉ sửa `allowed_files`; không chạm `protected_paths`/UI legacy; giữ `VOCAB_DECKS`/`VOCAB_MINNA_LESSONS`/`VOCAB_KANJI_INFO` + trường `reading` cho `vocabStudy.js`; toàn bộ `approvalStatus: draft`, xuất audit 100% mục ra `.factory/evidence/H002/data-audit.md` trước khi Lead duyệt `approved`. Verify: `./scripts/setup-worktree.sh --verify`, `./scripts/verify.sh`, `node --test tests/vocab/vocab_srs.test.js`, load sạch script `src/`.
  - *Xác nhận `Lead`:* `ĐẠT 4/4` — Lead xác nhận qua Orca mail `msg_95a540fc5bd8` (2026-12-16), chuyển sang `in_progress` và thi công.

## 6. AC & Verify

- **AC:**
  - [x] `DATA-01`: Toàn bộ mục trong `VOCAB_DECKS` và `VOCAB_MINNA_LESSONS` có đủ `id`, `jp`, `kana`, `romaji` (chuẩn `~` và trường âm lặp chữ như `nooto`, `boorupen`, `konpyuutaa`), `kanjiDetails` (`null` cho `hanViet`/`on`/`kun`/`strokeOrder` thiếu, không bịa), `approvalStatus: approved` cho 361 mục đã audit (mục `draft` giả lập vẫn bị loại khỏi quiz/buổi học), vẫn giữ tương thích `reading` cho `vocabStudy.js` hiện tại.
  - [x] Audit dữ liệu: script kiểm tra 100% dữ liệu (unique `id`, regex `kana` không có Latin, `romaji` không có ký tự Nhật và không có `-` trường âm cũ) PASS; bảng đối chiếu 361 mục bản `approved` xuất tại `.factory/evidence/H002/data-audit.md` (không commit vào Git). Lead đã kiểm tra diff, tự chạy lại verify/test (`31/31` tại thời điểm đó) và đối chiếu 361/361 mục khớp dữ liệu gốc trước khi chốt.
  - [x] `DATA-02` / `DATA-03`: `src/vocabStorage.js` quản lý `hiragna_vocab_state_v2` (`schemaVersion: 2`), reset sạch `hiragna_vocab_srs`, `hiragna_vocab_settings` và `hiragna_item_stats.vocab` ngay lần đầu, giữ nguyên key legacy khác (`hiragna_progress`, `hiragna_weak_items`, `hiragna_daily_lessons`), khôi phục an toàn khi JSON hỏng hoặc sai version.
  - [x] `STATE-01`: `src/vocabSrs.js` đạt 100% ca test: thang `1/3/7/14/30`, hạ bậc sai (`30→7, 14→3, 7→3, 3→1, 1→1`), `Thuộc lòng >= 14d` (`14/30d`), `Cần ôn sớm` giữ mốc (`Thuộc lòng` đúng giữ `Thuộc lòng` + mốc cũ; `Thuộc lòng` sai hạ về `7d` thành `learning`), `getLocalDateKey` địa phương, ưu tiên quá hạn, giới hạn 5 từ/5 câu không bù, `dueQueueCount` union không đếm trùng, chống ghi trùng `sessionId`, cập nhật một lần cuối phiên.
  - [x] Quiz/Distractor logic trong `src/vocabSrs.js`: lọc chỉ lấy mục `approvalStatus === "approved"` cho buổi học & quiz; xử lý từ sai buổi học đưa về cuối hàng đợi và chỉ lên `learning` khi qua đúng; 4 dạng Minna + 3 dạng Kana; 3 tầng lấy đáp án nhiễu, chống trùng mặt chữ/cách đọc/nghĩa, fallback 2–3 lựa chọn hoặc đổi dạng nếu < 2.
  - [x] `src/index.html` load đủ script theo thứ tự mới; kiểm tra load sạch trong môi trường JS/DOM tối thiểu không syntax/reference error; diff chỉ nằm trong `allowed_files`.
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

- **Builder Evidence:** `commit_sha`: `4c41b6b` | `env/viewport`: `Node v22.17.1` (không QA trình duyệt ở H002) | `commands_run`: `./scripts/setup-worktree.sh --verify`; `./scripts/verify.sh`; `node --test tests/vocab/vocab_srs.test.js`; load-check 11 script `src/` trong VM DOM tối thiểu | `result`: `PASS` (33/33 test, verify PASS, 361/361 mục `approved` audit PASS, 0 syntax/reference error) | `artifact_ref`: `.factory/evidence/H002/` (`data-audit.md`, `verify-setup.log`, `verify-full.log`, `verify-node-test.log`, `verify-load.log`)
- **Reviewer (`PASS` → `ready_to_merge`):** `verdict`: `PASS` | `reviewed_commit_sha`: `8380d32` | `vs_builder`: `khác phiên + khác họ model (opencode-go/mimo-v2.6-flash vs opencode/deepseek-v4.1-flash-free)` | `vs_lead`: `khác họ model (MiMo vs Gemini 4 Hydrogen)`
- **Reviewer Evidence (`8380d32`, base `3af7f17`):**
  - `scope`: `git diff --name-only` = 7 file đúng `allowed_files` (`vocabData.js`, `vocabSrs.js`, `vocabStorage.js`, `index.html` chỉ +2 `<script>`, `tests/vocab/vocab_srs.test.js`, `architecture.md`, ticket); `protected_paths` & UI/module legacy (`vocabStudy.js`, `style.css`, `quiz.js`, `numberTrainer.js`, `dailyLesson.js`, `progress.js`) nguyên vẹn; không có `.factory/runtime/**`, `.factory/evidence/**`, secret hay dependency ngoài được commit; worktree sạch, HEAD = `8380d32` trên `feature/h002`.
  - `semantic`: đối chiếu `SPEC-VOCAB-PILOT v0.1.1` — `DATA-01` 361/361 mục `approved`, `kana` không Latin/Kanji, `romaji` không ký tự Nhật/không `-` trường âm cũ (`~san`, `nooto`, `boorupen`, `konpyuutaa` khớp), `kanjiDetails` `null` cho trường thiếu, `reading` giữ 361/361; bảng audit khớp dữ liệu thật 361/361 dòng, 0 lệch. `DATA-02/03` `hiragna_vocab_state_v2` `schemaVersion: 2`, reset đúng 3 nguồn cũ, giữ `hiragna_progress`/`hiragna_weak_items`/`hiragna_daily_lessons`/`hiragna_session`, JSON hỏng hoặc sai version → state mặc định an toàn. `STATE-01` đúng toàn bộ ma trận 1/3/7/14/30, hạ bậc sai, `Thuộc lòng >= 14d`, `Cần ôn sớm` giữ mốc (sai → 7d), `getLocalDateKey` địa phương, ưu tiên ôn sớm → quá hạn lâu nhất → đúng hạn, giới hạn 5 không bù, `dueQueueCount` union không trùng, `sessionId` idempotent, commit 1 lần cuối phiên, `committedSessionIds` tối đa 50. `JL-QIZ-01` lọc `approved`, loại `draft`, 4 dạng Minna + 3 dạng Kana (TTS/`fill_blank` có điều kiện), 3 tầng nhiễu đúng thứ tự, loại trùng mặt chữ/cách đọc/nghĩa, fallback 2–3 lựa chọn hoặc đổi dạng khi < 2, Fisher-Yates.
  - `commands_run` (Reviewer tự chạy lại): `./scripts/setup-worktree.sh --verify` → `PASS`; `./scripts/verify.sh` → `Verify PASSED`; `node --test tests/vocab/vocab_srs.test.js` → `33/33 pass, 0 fail, 0 skip`; load-check 11 `<script>` đúng thứ tự `src/index.html` trong VM DOM tối thiểu → `0` lỗi syntax/reference, toàn bộ global legacy (`VOCAB_DECKS`, `VOCAB_MINNA_LESSONS`, `VOCAB_KANJI_INFO`, `speakJapanese`, `vsState`) vẫn truy cập được; thêm ma trận SRS/quiz/storage độc lập (ngoài repo) → `ALL PASSED`.
  - `test_quality`: test assert hành vi thật (giá trị kỳ vọng cụ thể cho từng bậc, mốc ngày, thứ tự hàng đợi, trạng thái storage), có ca âm tính (JSON hỏng, sai `schemaVersion`, `sessionId` trùng, storage ném lỗi, thiếu nhiễu, mục `draft`, từ `unlearned` không vào hàng đợi); không có assert hời hợt/mock quá mức.
  - `note` (không chặn merge, giao H003/H004): (1) `_vocabNormalizeItem` ghi `approvalStatus: 'approved'` cố định khi load nên item `draft` thêm vào `vocabData.js` sau này sẽ bị tự duyệt — cần chuyển sang đọc từ dữ liệu khi có mục mới; (2) `commit*Session` không khử trùng `itemId` trong cùng payload, ràng buộc "mỗi từ 1 câu" do lớp chọn phiên (H004) đảm nhiệm.

## 9. Metrics cuối Ticket

1. `active_minutes`: `~50` (`estimated`)
2. `tool_calls_used`: `~42` (`estimated`)
3. `rework_rounds`: `2` (vòng 1: dedupe đáp án đồng nghĩa + so sánh object cross-realm; vòng 2: chuyển 361 mục sang `approved`, chặn nhiễu trùng `meaning`)
4. `context_peak_percent`: `N/A` (không có telemetry thật)
5. `token_or_cost_used`: `<ước lượng>` (`estimated`)

- **Telemetry:** `Builder | opencode/deepseek-v4.1-flash-free | est | ~110k | ~70k | ~18k | n/a | ~42 | ~50 | 1`
