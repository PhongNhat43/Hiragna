# Ticket `H003`: Giao diện Bài học, Segmented Control, Bottom Sheet & Chi tiết từ

> Giữ nguyên vị trí file ticket từ lúc tạo đến lúc đóng. Mọi cập nhật trạng thái ghi trực tiếp vào đây.

## 1. Metadata

- **ID:** `H003`
- **Trạng thái (`status`):** `ready_to_merge` (`todo` | `in_progress` | `in_review` | `ready_to_merge` | `blocked` | `done`)
- **Mức rủi ro:** `A2` (rộng — chạm UI & luồng dữ liệu) | **`cluster_id`:** `H002-H004`
- **`dependencies`:** `H002` (`done` tại `develop` @ `cb704fa`)
- **Vai trò:** `Lead`: `Factory-Lead` (`google/gemini-4-hydrogen`) | `Builder`: `OpenCode` (`opencode/mimo-v2.6-flash-free`) | `Reviewer`: `Reviewer độc lập` (phiên riêng, model trả phí)
- **Nhánh:** `integration_branch`: `develop` | `base_sha`: `0b43bb0281709c1405786228244a54ccdc03a147` | `feature`: `feature/h003`

## 2. Mục tiêu & Ranh giới

- **Mục tiêu:**
  - Triển khai vỏ điều hướng Từ vựng (`SCR-01`): thanh **Segmented Control: Bài học | Ôn tập** cố định ở đầu màn (kèm nút quay lại menu chính 6 mục) và huy hiệu số đếm `dueQueueCount` trên tab `Ôn tập`. Không có tab `Luyện tự do`, không có tabbar dưới, không có banner nợ ôn, bỏ màn `vocab-settings-screen` cũ.
  - Triển khai Tab **Bài học (`SCR-02`)**: 3 tầng (Hiragana, Katakana, Minna 7 bài) → Nhóm/Danh sách từ; mỗi dòng hiện mặt chữ (`jp`), `kana` (nếu khác `jp`), `romaji`, nghĩa (nếu có), nhãn trạng thái thân thiện (`Chưa học` / `Đang học` / `Thuộc lòng` + `Ôn hôm nay`, không phơi số ngày thô); nút Buổi học (`Học (X từ mới)` hoặc `disabled` "Đã học hết" khi 0 từ chưa học) và nút `Ôn bài này` (bật khi bài có từ trong hàng đợi Hôm nay).
  - Triển khai **Bottom Sheet từ vựng (`SCR-03`)**: mở khi bấm từ; đóng bằng nút đóng, click nền mờ hoặc `Esc`; đúng các trường gọn (`jp`, `kana` nếu có, `romaji`, loa `speakJapanese`, `meaning`, `category` cỡ nhỏ, trạng thái, nút `Xem chi tiết`); **cấm** ví dụ và Hán Việt trong Bottom Sheet.
  - Triển khai **Trang chi tiết từ (`SCR-04`)** & **`FLOW-02`**: giữ nguyên Segmented Control đầu màn; hiện `jp`, `kana`, `romaji`, nghe thường & nghe chậm, nghĩa, loại từ, cách dùng, ví dụ + dịch (khi có), khối Kanji (`Hán Việt`, `On`, `Kun`, số nét, bộ thủ, nét vẽ — trường `null` ẩn gọn, không bịa); bỏ `Từ liên quan / Từ khác dùng chung`, bỏ thẻ lật, bỏ nút `Luyện ngay từ này`; nút **Cần ôn sớm** cố định ở đáy (với từ `Chưa học` thì `disabled` kèm chú thích ngắn, với từ đã học thì bật/tắt `earlyReview` qua `HiragnaVocabStorage` mà không đổi `intervalDays`/`dueDateKey` gốc).
  - Xử lý 2 ghi chú từ Reviewer H002: (1) chỉ gán `approvalStatus` mặc định `'approved'` nếu item chưa khai báo sẵn `approvalStatus`, (2) khử trùng `itemId` trong `commitLearnSession`/`commitReviewSession`, (3) thêm `setEarlyReview(itemId, enabled, storage)` vào `vocabStorage.js`.
- **Non-goals / Invariants:**
  - Chưa làm toàn bộ UI Buổi học 5 từ (`SCR-05`) và Phiên ôn tối đa 5 câu (`SCR-06`) — thuộc `H004` (có thể giữ trigger/placeholder gọn không crash khi bấm Học/Ôn hoặc nối sẵn hook cho H004).
  - Giữ nguyên 6-menu `.main-menu-btn` (`vocab` + 5 mục `placeholder-screen`) và toàn bộ module legacy (`quiz.js`, `numberTrainer.js`, `dailyLesson.js`, `progress.js`).
  - Tuân thủ `WF-HTML-01/02`, `WF-CSS-01` (không tràn ngang ở `390x844` và `1280x800`), `WF-SEC-01/02` (không `innerHTML` với dữ liệu động, không inline `onclick`).

## 3. Context Packet (Nạp theo tầng)

- **Tầng 1 (Bắt buộc):** `AGENTS.md`, `tickets/H003-lesson-detail-ui.md`, `tickets/H002-H004-vocab-feature.md`.
- **Tầng 2 (Theo phạm vi):** `docs/02_specs/vocab_feature_pilot.md` (`SPEC-VOCAB-PILOT` v`0.1.1`), `docs/01_context/decisions_log.md`, `.factory/runtime/kits/web-frontend/rules.md`, `.factory/runtime/kits/web-frontend/qa_checklist.md`, `.factory/runtime/kits/japanese-learning/rules.md`.
- **Tầng 3 (Mã nguồn):** `src/index.html`, `src/style.css`, `src/vocabStudy.js`, `src/vocabData.js`, `src/vocabSrs.js`, `src/vocabStorage.js`, `tests/vocab/vocab_srs.test.js`, `docs/01_context/architecture.md`.

## 4. Phạm vi File (`allowed_files` & `protected_paths`)

- **`allowed_files`:**
  - `src/index.html`
  - `src/style.css`
  - `src/vocabStudy.js`
  - `src/vocabStorage.js`
  - `src/vocabSrs.js` *(chỉ thêm dedupe `itemId` trong `commit*Session`)*
  - `src/vocabData.js` *(chỉ guard `if (!item.approvalStatus)` để không ghi đè item `draft` tương lai)*
  - `tests/vocab/vocab_srs.test.js`
  - `docs/01_context/architecture.md`
  - `tickets/H003-lesson-detail-ui.md`
- **`protected_paths` (cấm tự ý sửa):** `scripts/verify.sh`, `scripts/setup-worktree.sh`, `.factory/lock.json`, `tests/core/`, `tests/spec/`, `docs/02_specs/**`, `src/quiz.js`, `src/numberTrainer.js`, `src/dailyLesson.js`, `src/progress.js`, `index.html`.

## 5. Preflight & Kiểm hiểu (`Comprehension Check`)

- **Preflight (`Lead` / `Builder`):**
  - [x] `H002` đã `done` và merge `develop` tại `cb704fa`.
  - [x] Builder kiểm tra `./scripts/setup-worktree.sh --verify` trong worktree `feature/h003` trước khi sửa file.
- **Kiểm hiểu (`Builder` gửi qua `ask` và điền 3–5 dòng trước khi sửa file):**
  - *Mục tiêu & Phạm vi:* `SCR-01` vỏ Segmented Control `Bài học | Ôn tập` + badge `dueQueueCount` (bỏ màn cài đặt/tabbar/banner nợ ôn); `SCR-02` tab Bài học 3 tầng với nhãn trạng thái thân thiện, nút `Học (X từ mới)`/`Đã học hết`, `Ôn bài này`; `SCR-03` Bottom Sheet gọn (không ví dụ/Hán Việt); `SCR-04` + `FLOW-02` trang chi tiết và nút `Cần ôn sớm` qua `setEarlyReview`; kèm 3 fix H002 (guard `approvalStatus`, dedupe `itemId` ở `commit*Session`, thêm `setEarlyReview`).
  - *Điều cấm & Lệnh verify:* Không sửa `protected_paths` (`scripts/*`, `.factory/lock.json`, `tests/core`, `tests/spec`, `docs/02_specs`, `index.html`) và module legacy (`quiz.js`, `numberTrainer.js`, `dailyLesson.js`, `progress.js`); không `innerHTML` dữ liệu động, không inline `onclick`; chưa làm UI `SCR-05`/`SCR-06` của `H004`; không commit `.factory/evidence/**` hay `.factory/runtime/**`. Verify: `./scripts/setup-worktree.sh --verify`, `./scripts/verify.sh`, `node --test tests/vocab/vocab_srs.test.js` + smoke `390x844`/`1280x800`.
  - *Xác nhận `Lead`:* `Đạt 4/4 — cho phép thi công Bước 2 theo allowed_files và Spec` (Orca `msg_b5e8813d52ea`)

## 6. AC & Verify

- **AC:**
  - [x] `SCR-01`: Segmented Control `Bài học | Ôn tập` ở đầu màn, badge `dueQueueCount`, không tab `Luyện tự do`, không tabbar dưới, không banner nợ ôn, bỏ `vocab-settings-screen`.
  - [x] `SCR-02`: Danh sách 3 tầng → Bài/Nhóm → Từ hiện `jp`, `kana`, `romaji`, nghĩa (nếu có), nhãn trạng thái thân thiện, nút `Học (X từ mới)` / `Đã học hết` (`disabled`), nút `Ôn bài này`.
  - [x] `SCR-03`: Bottom Sheet gọn đúng trường Spec (đóng được bằng nút, backdrop, `Esc`), không có ví dụ và Hán Việt.
  - [x] `SCR-04` & `FLOW-02`: Trang chi tiết giữ Segmented Control, ẩn gọn trường Kanji `null`, bỏ `Từ liên quan`/Flashcard/`Luyện ngay từ này`, nút `Cần ôn sớm` cố định ở đáy hoạt động đúng qua `setEarlyReview`.
  - [x] Fix 2 ghi chú H002 + unit test PASS (`node --test tests/vocab/vocab_srs.test.js`).
  - [x] Smoke check trình duyệt thật (hoặc headless Playwright/Chromium nếu có sẵn, không cài mới) ở `390x844` và `1280x800`: `0` console error, `scrollWidth <= innerWidth`, không `innerHTML` dữ liệu động, 5 mục khung chờ không hỏng.
- **Lệnh verify bắt buộc:**
  ```sh
  ./scripts/setup-worktree.sh --verify
  ./scripts/verify.sh
  node --test tests/vocab/vocab_srs.test.js
  ```

## 7. Ngân sách & Điều kiện dừng (`Resource / Stop / Escalation`)

- **Ngân sách:** `resource_class`: `A2` | `timebox`: `35` phút | `calls (mềm/cứng)`: `45/65` | `model_builder`: `opencode/mimo-v2.6-flash-free` (`opencode-go/mimo-v2.6-flash` nếu hết quota hoặc fail 2 lần cùng lỗi)
- **Circuit Breaker:** `0 / 3` vòng sửa (không tính lỗi hạ tầng).
- **`stop_condition` & Escalation:** Dừng ngay và báo `Lead` qua `ask` nếu thiếu trường, `Spec` mâu thuẫn, chạm `protected_paths`, context `75–85%`, hoặc fail 2 lần liên tiếp cùng lỗi.

## 8. Evidence tóm tắt & Kết luận Review

- **Builder Evidence:** `commit_sha`: `38e6564d35bdd7ea593616dd7f463df558822401` | `env/viewport`: `390x844 & 1280x800` (headless Chrome 159 CDP, không cài package mới) | `commands_run`: `./scripts/setup-worktree.sh --verify` (PASS), `./scripts/verify.sh` (PASS), `node --test tests/vocab/vocab_srs.test.js` (**36/36 PASS** = 33 cũ + 3 mới), `node .factory/evidence/H003/smoke.mjs` (**44/44 PASS**) | `result`: `PASS` — 0 console error, 0 lỗi tải file, không tràn ngang cả 4 trạng thái (vỏ/Badge/Bộ Sheet/trang chi tiết) ở cả 2 viewport, 5 mục khung chờ nguyên vẹn, SCR-01..04 + FLOW-02 đạt | `artifact_ref`: `.factory/evidence/H003/` (`smoke.mjs`, `smoke-report.json`, `smoke-390x844-sheet.png`, `smoke-1280x800.png`)
- **Reviewer (`PASS` → `ready_to_merge`):** `verdict`: `PASS` | `reviewed_commit_sha`: `1cd3483c241f34df4d3fbfd0ebf8570fbd86ccfc` (`1cd3483`) | `vs_builder`: `khác phiên + khác họ model (opencode-go/deepseek-v4.1-flash vs opencode/mimo-v2.6-flash-free)` | `vs_lead`: `khác họ model (DeepSeek vs Gemini 4 Hydrogen)` | `scope`: đúng 9 file `allowed_files`, không chạm `protected_paths`/module legacy, không secret/dependency mới | `semantic`: SCR-01..04 + FLOW-02 + 3 fix H002 đạt, không `innerHTML` dữ liệu động/inline `onclick`, 5 mục chờ nguyên vẹn | `rerun`: `./scripts/setup-worktree.sh --verify` PASS, `./scripts/verify.sh` PASS, `node --test tests/vocab/vocab_srs.test.js` 36/36 PASS, `node .factory/evidence/H003/smoke.mjs` 44/44 PASS (0 console error, không tràn ngang 390x844/1280x800)

## 9. Metrics cuối Ticket

1. `active_minutes`: `~45` (`estimated`)
2. `tool_calls_used`: `~60` (`estimated`)
3. `rework_rounds`: `1` (chỉ sửa script smoke do điều hướng test lùi thiếu 1 cấp; 0 vòng sửa code sau verify)
4. `context_peak_percent`: `N/A`
5. `token_or_cost_used`: `est` (không có số telemetry thật trong phiên này)
6. `telemetry`: `Builder | opencode/mimo-v2.6-flash-free | est | - | - | - | - | ~60 | ~45 | 1 handoff (ask kiểm hiểu đã xác nhận 4/4)`
