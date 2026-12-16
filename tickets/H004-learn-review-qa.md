# Ticket `H004`: Buổi học 5 từ, Ôn tập tối đa 5 câu, Focus Mode & QA toàn luồng

> Giữ nguyên vị trí file ticket từ lúc tạo đến lúc đóng. Mọi cập nhật trạng thái ghi trực tiếp vào đây.

## 1. Metadata

- **ID:** `H004`
- **Trạng thái (`status`):** `ready_to_merge` (`todo` | `in_progress` | `in_review` | `ready_to_merge` | `blocked` | `done`)
- **Mức rủi ro:** `A2` (rộng — chạm UI, luồng học/ôn, SRS & QA trình duyệt thật) | **`cluster_id`:** `H002-H004`
- **`dependencies`:** `H003` (`done` tại `develop` @ `8a84a40`)
- **Vai trò:** `Lead`: `Factory-Lead` (`google/gemini-4-hydrogen`) | `Builder`: `OpenCode` (`opencode/mimo-v2.6-flash-free`) | `Reviewer`: `Reviewer độc lập` (phiên riêng, model trả phí)
- **Nhánh:** `integration_branch`: `develop` | `base_sha`: `1fd8daf91c5deb3d1f96aa72a07bb47f556d68a1` | `feature`: `feature/h004`

## 2. Mục tiêu & Ranh giới

- **Mục tiêu:**
  - Triển khai **Buổi học mới 5 từ (`SCR-05`, `FLOW-03`)**:
    - Chỉ mở được khi bài/nhóm còn ≥ 1 từ `Chưa học` (`unlearned`), lấy tối đa 5 từ `Chưa học`.
    - Bật **Focus Mode** (ẩn Segmented Control trong lúc học).
    - Mỗi từ hiển thị ngắn gọn mặt chữ, `kana`, `romaji`, nghĩa, nút nghe phát âm (`speakJapanese`), ví dụ (nếu có) + 1 câu kiểm tra nhanh 4 lựa chọn dùng `HiragnaVocabSrs.buildQuestion` (ẩn `romaji` ở đề từ vựng Minna, hiện `romaji` cỡ nhỏ/nhạt ở phản hồi sau khi chọn).
    - Khi trả lời **sai** câu kiểm tra nhanh: hiện phản hồi `Sai — đáp án đúng: ...` + `romaji` nhỏ/nhạt + nút nghe, đồng thời **đưa từ đó vào cuối hàng đợi buổi học hiện tại** để hỏi lại bằng dạng khác đến khi qua đúng.
    - Kết thúc buổi: gọi `HiragnaVocabStorage.commitLearnSession({ sessionId, passedItemIds, todayDateKey })` một lần duy nhất; chỉ từ đã vượt qua kiểm tra đúng mới lên `learning` (`1 ngày`); thoát giữa chừng không ghi mốc SRS.
  - Triển khai **Tab Ôn tập & Phiên ôn tối đa 5 câu (`SCR-06`, `FLOW-04`)**:
    - Tab `Ôn tập` hiển thị `dueQueueCount` (khớp badge trên Segmented Control) và cho chọn **Ôn trộn bài** (tất cả bài) hoặc **Ôn theo bài** (chọn bài đang có từ trong hàng đợi Hôm nay); khi bấm `Ôn bài này` từ `SCR-02` cũng đi thẳng vào phiên ôn phạm vi bài đó.
    - Nếu không có từ nào trong hàng đợi Hôm nay ở phạm vi đã chọn: hiển thị thông báo rỗng trung thực ("Hôm nay không có từ đến hạn"), **không** bù từ chưa đến hạn, nút bắt đầu ôn `disabled`.
    - Khi vào phiên ôn: bật **Focus Mode** (ẩn Segmented Control); dùng `HiragnaVocabSrs.pickReviewQueue` lấy tối đa **5 từ** (tối đa 5 câu); dựng câu hỏi bằng `HiragnaVocabSrs.buildQuestion` (từ có Kanji hiện `Kanji (Kana)`, ẩn hoàn toàn `romaji` ở đề câu hỏi từ vựng, phản hồi sau trả lời hiện `romaji` cỡ nhỏ/nhạt).
    - Kết thúc câu cuối cùng: gọi `HiragnaVocabStorage.commitReviewSession({ sessionId, outcomes, todayDateKey })` một lần duy nhất (kèm `sessionId` chống ghi trùng); thoát giữa chừng không ghi mốc SRS.
  - **QA trình duyệt thật toàn luồng (`AC-10` + `web-frontend` & `japanese-learning` QA checklists):**
    - Chạy kịch bản end-to-end bằng headless Chrome (CDP, không cài package mới) ở cả `390x844` và `1280x800`:
      `6 mục chính → Học từ vựng → Bài học → Bottom Sheet → Trang chi tiết → Cần ôn sớm → Buổi học 5 từ (gồm ca sai hỏi lại + ca đúng + Focus Mode) → reload kiểm tra state v2 → Ôn tập theo bài/trộn bài (tối đa 5 câu, ẩn romaji, feedback romaji nhỏ/nhạt, Focus Mode) → reload kiểm tra cập nhật SRS cuối phiên → kiểm tra 5 mục khung chờ không vỡ`.
    - Lưu evidence + screenshot + log vào `.factory/evidence/H004/` (không commit vào Git), xác nhận `0` console error, `0` bad responses, `scrollWidth <= innerWidth` trên mọi màn hình.
- **Non-goals / Invariants:**
  - Không sửa nghiệp vụ 5 mục khung chờ và không sửa module legacy (`quiz.js`, `numberTrainer.js`, `dailyLesson.js`, `progress.js`).
  - Không thêm dependency ngoài, không `innerHTML` dữ liệu động, không inline `onclick`.

## 3. Context Packet (Nạp theo tầng)

- **Tầng 1 (Bắt buộc):** `AGENTS.md`, `tickets/H004-learn-review-qa.md`, `tickets/H002-H004-vocab-feature.md`.
- **Tầng 2 (Theo phạm vi):** `docs/02_specs/vocab_feature_pilot.md` (`SPEC-VOCAB-PILOT` v`0.1.1`), `.factory/runtime/kits/web-frontend/qa_checklist.md`, `.factory/runtime/kits/japanese-learning/qa_checklist.md`.
- **Tầng 3 (Mã nguồn):** `src/index.html`, `src/style.css`, `src/vocabStudy.js`, `src/vocabSrs.js`, `src/vocabStorage.js`, `src/vocabData.js`, `tests/vocab/vocab_srs.test.js`, `docs/01_context/architecture.md`.

## 4. Phạm vi File (`allowed_files` & `protected_paths`)

- **`allowed_files`:**
  - `src/index.html`
  - `src/style.css`
  - `src/vocabStudy.js`
  - `tests/vocab/vocab_srs.test.js` *(bổ sung test nếu cần cho helper mới)*
  - `docs/01_context/architecture.md` *(nếu cần cập nhật mô tả luồng hoàn chỉnh)*
  - `tickets/H004-learn-review-qa.md`
  - `tickets/H002-H004-vocab-feature.md` *(cập nhật Execution Log cuối cụm nếu cần)*
- **`protected_paths` (cấm tự ý sửa):** `scripts/verify.sh`, `scripts/setup-worktree.sh`, `.factory/lock.json`, `tests/core/`, `tests/spec/`, `docs/02_specs/**`, `src/quiz.js`, `src/numberTrainer.js`, `src/dailyLesson.js`, `src/progress.js`, `index.html`.

## 5. Preflight & Kiểm hiểu (`Comprehension Check`)

- **Preflight (`Lead` / `Builder`):**
  - [x] `H003` đã `done` và merge `develop` tại `8a84a40`.
  - [x] Builder kiểm tra `./scripts/setup-worktree.sh --verify` trong worktree `feature/h004` trước khi sửa file (PASS, runtime Core khớp lock `f4a6731`).
- **Kiểm hiểu (`Builder` gửi qua `ask` và điền 3–5 dòng trước khi sửa file):**
  - *Mục tiêu & Phạm vi:* `SCR-05/FLOW-03` Buổi học 5 từ (Focus Mode, sai hỏi lại đến khi đúng, `commitLearnSession` 1 lần, thoát giữa chừng không ghi SRS); `SCR-06/FLOW-04` Tab Ôn tập + phiên ôn tối đa 5 câu (`dueQueueCount`, Ôn trộn bài/theo bài, rỗng trung thực, ẩn romaji ở đề, feedback romaji nhỏ/nhạt, Focus Mode, `commitReviewSession` idempotent); QA trình duyệt thật CDP `390x844` & `1280x800` toàn luồng.
  - *Điều cấm & Lệnh verify:* Không chạm `protected_paths`/5 mục chờ/module legacy, không `innerHTML` dữ liệu động, không inline `onclick`, không cài package mới; verify: `./scripts/setup-worktree.sh --verify`, `./scripts/verify.sh`, `node --test tests/vocab/vocab_srs.test.js` + QA thật, evidence vào `.factory/evidence/H004/`.
  - *Xác nhận `Lead`:* `Đạt 4/4 — chấp thuận thi công (msg_5b83dad29b9b, RUN:RUN_8D198DE6D3AA)`

## 6. AC & Verify

- **AC:**
  - [x] `SCR-05` & `FLOW-03`: Buổi học 5 từ hoạt động đúng (Focus Mode ẩn Segmented Control; câu sai đưa về cuối hàng đợi hỏi lại bằng dạng khác; chỉ từ qua đúng mới lên `learning` 1 ngày khi kết thúc buổi; thoát giữa chừng không ghi SRS).
  - [x] `SCR-06` & `FLOW-04`: Tab Ôn tập hiển thị đúng `dueQueueCount`, chọn Ôn trộn bài / Ôn theo bài, trạng thái rỗng trung thực không bù; Phiên ôn tối đa 5 câu, ẩn romaji ở câu hỏi, Kanji hiện `Kanji (Kana)`, feedback hiện romaji nhỏ/nhạt, Focus Mode ẩn Segmented Control, cập nhật 1 lần cuối phiên (idempotent `sessionId`).
  - [x] QA trình duyệt thật toàn luồng (`390x844` & `1280x800`): `0` console error, `scrollWidth <= innerWidth` mọi màn, reload giữ state v2, 5 mục khung chờ nguyên vẹn.
  - [x] Toàn bộ test & verify PASS; metrics & telemetry đầy đủ.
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

- **Builder Evidence:** `commit_sha`: `9f49d29418d27d7539f2e4d4ab322254ae12763e` (`9f49d29`, commit code; commit cập nhật ticket là commit liền sau) | `base_sha`: `1fd8daf91c5deb3d1f96aa72a07bb47f556d68a1` | `env/viewport`: `390x844 & 1280x800` (headless Chrome `159.0.8154.59` CDP WebSocket native Node 22, server `python3 -m http.server 8123` trên `src/`, **không cài package mới**) | `commands_run`: `./scripts/setup-worktree.sh --verify` (**PASS**, runtime khớp lock `f4a6731`, Core `0.2.0-draft`), `./scripts/verify.sh` (**PASS** 6/6), `node --test tests/vocab/vocab_srs.test.js` (**39/39 PASS** = 36 cũ + 3 mới), `node .factory/evidence/H004/qa_cdp.js` (**186/186 PASS** = 93 checks × 2 viewport) | `result`: `PASS` — `0` console error, `0` bad response, `0` tràn ngang ở mọi bước, `44` screenshot; trọn luồng 6 mục → Học từ vựng → Bài học → Bottom Sheet → Chi tiết → Cần ôn sớm → Buổi học 5 từ (sai hỏi lại bằng dạng khác + thoát giữa chừng không ghi SRS + commit 1 lần) → reload state v2 → Ôn tập trộn bài/theo bài 5 câu (ẩn romaji, feedback romaji 12.48px `rgb(156,163,175)`, Focus Mode) → reload SRS cập nhật cuối phiên → `Ôn bài này` → 5 mục khung chờ nguyên vẹn → storage hỏng tự khôi phục; thêm Tab/Enter/Space/Esc | `model_switch_reason`: `free limit reached → opencode-go/mimo-v2.6-flash` (phiên trước `ctx_70cf1ee76df9` hết quota free) | `artifact_ref`: `.factory/evidence/H004/` (`qa_cdp.js`, `qa_report.json`, `report.md`, 44 PNG `*_01..22_*.png`)
- **Reviewer (`PASS` → `ready_to_merge`):** `verdict`: `PASS` | `reviewed_commit_sha`: `87680d2` | `vs_builder`: `khác phiên + khác họ model (opencode-go/deepseek-v4.1-flash vs opencode-go/mimo-v2.6-flash)` | `vs_lead`: `khác họ model (DeepSeek vs Gemini 4 Hydrogen)` | `reverify`: `./scripts/setup-worktree.sh --verify` PASS; `./scripts/verify.sh` PASS (6/6); `node --test tests/vocab/vocab_srs.test.js` 39/39 PASS; `node .factory/evidence/H004/qa_cdp.js` 186/186 PASS ở `390x844` & `1280x800` (`0` console error, `0` bad response, `0` tràn ngang, 44 screenshot); phạm vi `1fd8daf..87680d2` đúng 7 file trong `allowed_files`, không chạm `protected_paths`/legacy/runtime/evidence/secret | `telemetry`: `Reviewer | opencode-go/deepseek-v4.1-flash | est | - | - | - | - | ~28 | ~8 | 0 handoffs`

## 9. Metrics cuối Ticket

1. `active_minutes`: `~55` (`estimated`)
2. `tool_calls_used`: `~75` (`estimated`)
3. `rework_rounds`: `1` (QA script: cài lại bẫy `buildQuestion` sau mỗi reload, đếm `committedSessionIds` đúng tiến trình 6 phiên, phím `Space`/`Enter` CDP; 0 vòng sửa app do test fail — 2 thay đổi app nhỏ trong QA: favicon chống 404 console và `vsBuildSessionQuestion` thử lần lượt các dạng khác)
4. `context_peak_percent`: `N/A`
5. `token_or_cost_used`: `est` (không có số telemetry thật trong phiên này)
6. `telemetry`: `Builder | opencode-go/mimo-v2.6-flash | est | - | - | - | - | ~75 | ~55 | 2 handoffs (ask kiểm hiểu `msg_c99037187ec6`, status `msg_c54689ba2742`)
