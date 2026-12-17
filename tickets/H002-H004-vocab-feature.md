---
ticket_id: H002-H004
title: Hoàn thiện tính năng Học từ vựng thí điểm
status: todo
risk_level: A2
owner: Phong
planner: Rika
critic: Gemini
lead: Factory-Lead
builder: OpenCode
integration_branch: develop
spec_branch: spec/vocab-feature
created_at: 2026-12-16T14:20:47+07:00
---

# H002–H004 — Hoàn thiện tính năng Học từ vựng thí điểm

## 1. Mục đích

Hoàn thiện tính năng Học từ vựng trong Hiragna và dùng chính quá trình này để chạy thử Software Factory.

Đây không phải hoàn thiện toàn bộ web demo. Năm mục còn lại giữ khung chờ, không sửa nghiệp vụ của chúng.

## 2. Quyết định đã chốt

- Một Spec cấp tính năng bao phủ H002, H003 và H004.
- Phong trao đổi trực tiếp với Lead để chốt Spec; Phong giữ Cổng 1 duyệt Spec và Cổng 2 nghiệm thu cuối.
- Sau Cổng 1, Lead tự chạy H002 → H003 → H004 trong Spec đã chốt, không xin Phong duyệt từng đầu việc nhỏ.
- Mỗi chặng dùng worktree và nhánh `feature/h002`, `feature/h003`, `feature/h004` riêng; merge tuần tự vào `develop` sau verify/review kỹ thuật.
- Dữ liệu học cũ không cần giữ. Được reset sạch localStorage cũ, tạo schema mới; không migration, không backup, không viết code tương thích ngược.
- Không chạy dry-run giả lập riêng; H002 là bài chạy thử thật.
- Không còn H005 riêng; nghiệm thu toàn luồng nằm trong H004.
- Ưu tiên khẩn trương và tiết kiệm tài nguyên, nhưng không cắt verify, kiểm tra hiểu, review ngữ nghĩa hoặc QA luồng chính.

## 3. Phạm vi ba chặng

### H002 — Lõi dữ liệu + SRS tối thiểu

- Chuẩn hóa dữ liệu từ: mặt chữ, kana, romaji tách rõ, nghĩa, loại từ, bài học, ví dụ; Kanji/Hán Việt chỉ dùng khi dữ liệu đã duyệt có thật, thiếu thì đánh dấu chưa hoàn thiện, không bịa.
- Tạo localStorage schema mới cho tiến độ/SRS; reset dữ liệu demo cũ.
- SRS module riêng: thang 1/3/7/14/30 ngày, hạ bậc khi sai, Cần ôn sớm giữ mốc, cập nhật một lần theo kết quả cuối phiên.
- Test ca chính: đúng tăng bậc, sai hạ bậc, Cần ôn sớm, từ đến hạn, reset dữ liệu demo.
- Chưa làm giao diện mới.

### H003 — Bài học và chi tiết từ

- Danh sách bài/từ theo Spec đã chốt.
- Bottom Sheet gọn, trang chi tiết đầy đủ, nút Cần ôn sớm cố định ở đáy chi tiết.
- Romaji hiện ở danh sách/sheet/chi tiết.

### H004 — Buổi học, Ôn tập và nghiệm thu

- Buổi học 5 từ.
- Ôn tập theo bài/trộn bài tối đa 5 câu, chỉ từ đến hạn, không bù từ chưa đến hạn.
- Quiz ẩn romaji; feedback hiện romaji nhỏ/nhạt.
- Focus Mode chỉ ẩn Segmented Control khi học/ôn.
- QA trình duyệt thật toàn luồng ở mobile `390x844` và desktop `1280x800`: Bài học → Bottom Sheet → Chi tiết → Cần ôn sớm → Buổi học → Ôn tập → Focus Mode.
- Ghi metrics factory và báo cáo nghiệm thu Cổng 2.

## 4. Khung tài nguyên bắt buộc

### Model routing

- Lead Antigravity chỉ dùng **Gemini 4 Hydrogen** (`google/gemini-4-hydrogen`). Nếu model hết quota/không khả dụng, Lead dừng và báo Phong, không tự đổi model.
- Builder OpenCode ưu tiên **MiMo V2.6 Flash Free** (`opencode/mimo-v2.6-flash-free`) cho web/UI và **DeepSeek V4.1 Flash Free** (`opencode/deepseek-v4.1-flash-free`) cho logic/thuật toán thuần.
- Khi hết giới hạn free trong ngày, chuyển bản trả phí tương ứng (`opencode-go/mimo-v2.6-flash` cho web/UI, `opencode-go/deepseek-v4.1-flash` cho logic).
- Chuyển trả phí sớm nếu Builder fail hai lần liên tiếp trên cùng một lỗi, hoặc lượt đầu lệch contract ở luồng trạng thái/SRS phức tạp.
- Preflight phải kiểm tra model ID thật mà Antigravity/OpenCode nhận; tên hiển thị không khớp CLI thì dừng báo Phong, không tự thay model khác. Lưu ý Orca CLI: truyền `--model` cho OpenCode cần worktree có sẵn.
- Reviewer độc lập dùng phiên riêng, model tối thiểu ngang bản trả phí; không nạp lịch sử chat của Builder.
- Mỗi lượt ghi model thực tế, lý do chuyển model, token actual/estimated, tool calls, thời gian, số vòng sửa và kết quả verify.

### Token/context C004 provisional

- Lead/Builder: cảnh báo 120k hoặc 45%; checkpoint + phiên mới 180k hoặc 60%; dừng cứng 240k hoặc 70%.
- Reviewer: cảnh báo 100k hoặc 45%; checkpoint + phiên mới 150k hoặc 60%; dừng cứng 200k hoặc 70%.
- Token budget mềm/cứng tính `uncached_input + output`: Lead A2 60k/90k; Builder A2 120k/180k; Reviewer A2 50k/80k.
- Giữ tối thiểu 15% ngân sách hoặc 1–2 lượt cuối để checkpoint/bàn giao.
- Chỉ cấp thêm tối đa một lần +50% khi tiến độ đạt ít nhất 70% và nguyên nhân khách quan; A2 Lead duyệt và ghi ticket, lần vượt thứ hai hỏi Phong.
- Lặp cùng một lỗi từ hai lần trở lên khi đã chạm ngân sách thì dừng.
- Telemetry một dòng: `role | model | mode | uncached_in | cached_in | output | cache_hit% | tool_calls | mins | handoffs`. Không có số thật thì ghi `mode=est`, không trình bày ước lượng như số thật.

### Checkpoint/resume

Trước khi nén context hoặc mở phiên mới, ghi checkpoint tối đa 300 từ tại `.factory/evidence/<ticket_id>/checkpoint.md` và cập nhật 3–5 dòng trạng thái vào ticket. Checkpoint gồm:

- `current_step`
- `completed` kèm commit SHA
- `files_touched`
- `blockers_or_open`
- `next_exact_action`
- `active_spec_version`
- `reset_state_verified`
- `latest_integration_commit`
- `storage_schema_version` và key lưu trữ mới

Phiên mới đọc theo thứ tự: `AGENTS.md` → ticket này → Spec đã chốt → checkpoint → Git status/diff. Trước khi tin checkpoint, đối chiếu commit trong checkpoint với Git thật; nếu lệch, Git là chuẩn và phải cập nhật checkpoint trước khi code tiếp.

Chạm ngưỡng checkpoint thì mở phiên mới. Chỉ nén context khi đang dở thao tác nhỏ chưa thể checkpoint ngay; không dùng nén để kéo dài phiên xuyên chặng.

## 5. Giao tiếp với Phong

- Trả lời đúng câu hỏi trước; phần chính tối đa khoảng 120 từ.
- Mỗi đoạn tối đa hai câu ngắn, mỗi câu một ý; tối đa ba bullet, không lồng bullet.
- Không đưa hash, ID, đường dẫn, link file hoặc code chip vào phần chính nếu không cần cho quyết định của Phong.
- Chi tiết kỹ thuật để trong ticket hoặc cuối báo cáo sau đường kẻ ngang.
- Chỉ báo Phong ở Cổng 1, sau mỗi chặng bằng báo cáo ngắn, Cổng 2 và khi bị kẹt.

## 6. Quyền tự chủ và điều kiện dừng

Sau Cổng 1, Lead tự chia việc trong từng chặng, giao Builder, review, merge chặng vào `develop` khi verify/review đạt và mở chặng tiếp theo.

Lead chỉ dừng hỏi Phong khi:

- Đổi nghiệp vụ/hành vi đã chốt trong Spec.
- Mở rộng phạm vi, thêm dependency/plugin/MCP hoặc chạm protected paths.
- Vượt ngân sách sau lần cấp thêm, chạm circuit breaker hoặc Builder lặp cùng lỗi sau khi đã chuyển model trả phí.
- Hết quota/model không khả dụng hoặc lỗi hạ tầng không tự khắc phục được.
- Hoàn tất H004 và trình nghiệm thu Cổng 2.

## 7. Việc Lead làm ngay khi nhận ticket

1. Đọc `AGENTS.md`, ticket này, Spec Học Từ Vựng Phase 1 và SRS hiện có.
2. Xác nhận `develop` sạch, đúng Core `0.2.0-draft`, runtime/verify đạt; đóng trạng thái H001b thành `done` trong ticket nếu còn lệch.
3. Kiểm tra model ID thật của Lead/Builder trong preflight.
4. Khảo sát code hiện tại ở mức đủ viết Spec, không đọc toàn bộ repo.
5. Trao đổi trực tiếp với Phong để chốt một Spec cấp tính năng; render Spec HTML offline để Phong đọc/nhận xét.
6. Chỉ sau khi Phong duyệt Spec ở Cổng 1 mới mở Builder thi công H002.

## 8. Acceptance cuối

- Tính năng Học từ vựng chạy trọn luồng Bài học → xem/chi tiết từ → Cần ôn sớm → Buổi học → Ôn tập.
- Dữ liệu/SRS đúng Spec; reset dữ liệu demo hoạt động; không còn phụ thuộc localStorage cũ.
- QA mobile/desktop đạt, không lỗi console, không tràn ngang, control chính bấm được.
- Năm mục còn lại vẫn là khung chờ, không bị sửa nghiệp vụ.
- Báo cáo cuối ghi rõ model/token/thời gian/vòng sửa và bài học factory.
- Phong nghiệm thu Cổng 2 trước merge phát hành cuối; `main`/GitHub Pages do Phong quyết.

## 9. Execution Log

| Thời gian | Actor | Hành động | Kết quả / Evidence | Next step |
|---|---|---|---|---|
| 2026-12-16 14:20 +07 | Phong | Duyệt gói một Spec + ba chặng + khung tài nguyên | Rika–Gemini đồng thuận có điều kiện; Phong chốt thực hiện | Lead đọc ticket, preflight và trao đổi Spec với Phong |
| 2026-12-16 14:30 +07 | Phong & Factory-Lead | Chốt preflight & 4 điểm Spec qua Orca Item #4 (`e37`) | Đóng H001b `done`; map model thật (`Gemini 4 Hydrogen`, `opencode/deepseek-v4.1-flash-free`, `opencode/mimo-v2.6-flash-free`); cho phép commit baseline sạch lên `develop`; chốt `Thuộc lòng >= 14 ngày` (7 ngày là `Đang học`); bỏ màn Cài đặt cũ và nút `Luyện ngay từ này`. | Commit baseline lên `develop`, tách `spec/vocab-feature` viết Spec Markdown và xuất HTML trình Phong Cổng 1 |
| 2026-12-16 14:40 +07 | Phong & Rika | Review Spec HTML v0.1.0 | Spec đạt khung chính; Phong yêu cầu Lead sửa 4 điểm dưới đây rồi mới duyệt Cổng 1 | Lead sửa Spec Markdown, build lại HTML, báo ngắn |
| 2026-12-16 14:48 +07 | Phong & Factory-Lead | Chốt Cổng 1 (`SPEC-VOCAB-PILOT` v`0.1.1`) qua Orca Item #4 (`e43`) | Phong duyệt Spec v0.1.1 và cho phép mở `H002`; Lead đã squash-merge `spec/vocab-feature` vào `develop` (`e319e67`), xóa nhánh `spec/vocab-feature`, và tách ticket `tickets/H002-core-data-srs.md`. | Commit cập nhật ticket trên `develop`, dựng worktree `feature/h002` và khởi động Builder OpenCode (`opencode/deepseek-v4.1-flash-free`) |
| 2026-12-16 15:23 +07 | Independent Reviewer & Factory-Lead | Nghiệm thu H002 (`opencode-go/mimo-v2.6-flash` `PASS` @ `8380d32`/`5c5ddb0`) và merge `feature/h002` vào `develop` (`cb704fa`) | `verify.sh` PASS, `node --test` 33/33 PASS, 361/361 mục `approved` khớp audit; ghi nhận 2 note không chặn để xử lý ở H003 (`setEarlyReview`, guard `approvalStatus` & dedupe `itemId`). | Đóng H002 `done`, tách ticket `tickets/H003-lesson-detail-ui.md` và mở Builder UI (`opencode/mimo-v2.6-flash-free`) trên `feature/h003` |
| 2026-12-16 16:04 +07 | Independent Reviewer & Factory-Lead | Nghiệm thu H003 (`opencode-go/deepseek-v4.1-flash` `PASS` @ `1cd3483`/`3f64d6b`) và merge `feature/h003` vào `develop` (`8a84a40`) | `verify.sh` PASS, `node --test` 36/36 PASS, smoke headless Chrome 44/44 PASS ở `390x844` & `1280x800` (`0` console error, không tràn ngang). | Đóng H003 `done`, tách ticket `tickets/H004-learn-review-qa.md` và mở Builder UI (`opencode/mimo-v2.6-flash-free`) trên `feature/h004` |
| 2026-12-16 16:59 +07 | Factory-Lead | Chuyển model H004 khi bản free chạm hạn mức (`ctx_70cf1ee76df9` dừng lúc 16:59 +07) | Giữ nguyên worktree `h004-learn-review-qa`, nhánh `feature/h004` và toàn bộ diff (`src/index.html`, `src/style.css`, `src/vocabStudy.js`, `tests/vocab/vocab_srs.test.js`, `tickets/H004-learn-review-qa.md`, `.factory/evidence/H004/qa_cdp.js`); mở tiếp `ctx_1c95873dc23c` dùng `opencode-go/mimo-v2.6-flash` (không chờ 18:13). | Worker mới chạy nốt QA CDP, verify và gửi `worker_done` |
| 2026-12-16 17:31 +07 | Builder (OpenCode) | Hoàn thành H004 trên `feature/h004`: SCR-05/FLOW-03 Buổi học 5 từ, SCR-06/FLOW-04 Tab Ôn tập + Phiên ôn tối đa 5 câu, Focus Mode, QA trình duyệt thật (chuyển sang `opencode-go/mimo-v2.6-flash` vì phiên trước hết quota free) | `./scripts/setup-worktree.sh --verify` PASS, `./scripts/verify.sh` PASS, `node --test tests/vocab/vocab_srs.test.js` 39/39 PASS, QA CDP `node .factory/evidence/H004/qa_cdp.js` **186/186 PASS** ở `390x844` & `1280x800` (`0` console error, `0` bad response, không tràn ngang, 44 screenshot); commit code `9f49d29` | Reviewer độc lập nghiệm thu H004 (không nạp lịch sử Builder) rồi merge vào `develop` |
| 2026-12-17 09:51 +07 | Phong & Factory-Lead | Commit và merge `feature/h004` vào `develop` theo mệnh lệnh của Phong (nghiệm thu Cổng 2 chưa đạt, giữ `H004` ở `in_progress` chờ lệnh sửa) | Commit `dc98050` trên `develop` (`pilot_retrospective_inputs.md`, xóa `.claude`/`.codex`/`.grapuco`) và merge `feature/h004` (`fe51054`) vào `develop`; nhánh `develop` sạch. | Chờ chỉ thị các điểm cần sửa từ Phong |

## 10. Yêu cầu sửa Spec trước Cổng 1

Lead sửa Spec Markdown nguồn, không sửa tay HTML. Sau khi sửa, build lại HTML offline và ghi đường dẫn file Markdown nguồn trên nhánh Spec.

1. **Buổi học:** chốt xử lý khi trả lời sai câu kiểm tra nhanh; chốt nút Buổi học khi bài/nhóm không còn từ Chưa học. Không để Builder tự quyết việc từ sai có chuyển sang Đang học hay không.
2. **Dạng quiz và đáp án nhiễu:** chốt các dạng câu hỏi dùng trong buổi học/phiên ôn, nguồn lấy đáp án nhiễu, cách tránh đáp án trùng/mơ hồ và trường hợp không đủ đáp án nhiễu.
3. **Số trên tab Ôn tập:** chốt rõ số đếm gồm từ đến hạn theo lịch và từ Cần ôn sớm trong hàng đợi Hôm nay, hoặc nêu quy tắc khác đã được Phong duyệt.
4. **Chuẩn hóa romaji và trạng thái duyệt dữ liệu:** chốt cách xử lý trường hợp đặc biệt như `~san`, `no-to`, cách kiểm tra toàn bộ dữ liệu sau chuẩn hóa và điều kiện gắn `approvalStatus`. Không tự gắn toàn bộ dữ liệu hiện có là đã duyệt nếu chưa có kiểm chứng.

Giữ nguyên các phần còn lại của Spec v0.1.0 nếu không mâu thuẫn với bốn điểm trên. Chưa mở Builder trước khi Phong duyệt Spec ở Cổng 1.
