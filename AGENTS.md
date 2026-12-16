# AGENTS.md — Hiragna

> Điểm vào ngắn gọn cho mọi agent làm việc trên repo Hiragna. File này chỉ giữ bản đồ định tuyến, thứ tự đọc và các luật bất biến; không nhồi nội dung Spec dài dòng.

## 1. Tóm tắt Project

- **Repo:** Hiragna — web app học tiếng Nhật cho người Việt bằng pure HTML/CSS/JS, không framework, không backend/database.
- **Hướng hiện tại:** hoàn thiện **tính năng Học từ vựng thí điểm** qua H002–H004 và chạy thử Software Factory. Đây không phải hoàn thiện toàn bộ web demo; năm mục còn lại giữ khung chờ.
- **Dữ liệu:** dữ liệu học cũ không cần giữ, được reset sạch; không migration, không backup, không tương thích localStorage cũ.
- **Ngôn ngữ mặc định:** tiếng Việt.
- **Nguyên tắc thay đổi:** tối thiểu, đúng phạm vi ticket, dễ review; không tự mở rộng nghiệp vụ/UI ngoài Spec đã chốt.

## 2. Bản đồ tài liệu

- Bối cảnh/quyết định: `docs/01_context/decisions_log.md`, `docs/01_context/project_overview.md`, `docs/01_context/architecture.md`.
- Spec: `docs/02_specs/vocab_phase1.md`, `docs/02_specs/srs_engine.md`. Spec Markdown là nguồn chuẩn; HTML build bằng `python3 .factory/runtime/core/tools/spec-reader/build_spec_html.py <input.md> <output.html>`.
- Backlog/ticket: `docs/03_backlog/BACKLOG.md`, thư mục `tickets/`. Ticket là kênh truyền đạt chính thức giữa Rika/Gemini, Phong và Factory-Lead.
- Khóa Factory/Kit: `.factory/lock.json`.

## 3. Thứ tự đọc bắt buộc

1. `AGENTS.md`.
2. Ticket đang thực thi.
3. Spec liên quan.
4. `.factory/runtime/core/` và kit liên quan khi cần luật chi tiết.
5. `docs/01_context/decisions_log.md`.

Phiên mới sau checkpoint đọc: `AGENTS.md` → ticket → Spec đã chốt → checkpoint → Git status/diff. Không đọc toàn bộ lịch sử chat.

## 4. Runtime

- `./scripts/setup-worktree.sh` dựng runtime đã pin từ `.factory/lock.json`.
- Chỉ đọc runtime để lấy luật; không sửa trực tiếp runtime.
- Thiếu runtime/kit hoặc lệch hash/commit/version thì dừng và báo Lead/Phong.
- Nguồn factory duy nhất là GitHub private; lỗi SSH/quyền/kết nối thì dừng, không fallback local.

## 5. Vai trò và hai cổng của Phong

- Lead ở worktree bền vững checkout `develop`; tự khảo sát, trao đổi với Phong, viết Spec trên `spec/<id>`, render HTML, giao Builder, giám sát, xử lý phát sinh và là kênh lỗi duy nhất với Phong.
- Phong giữ Cổng 1 duyệt Spec và Cổng 2 nghiệm thu cuối. Sau Cổng 1, Lead tự chạy các chặng trong Spec đã chốt, không xin duyệt từng đầu việc nhỏ.
- Mỗi chặng thi công dùng worktree/nhánh `feature/<id>` riêng, merge tuần tự vào `develop` sau verify/review kỹ thuật.
- Builder thi công đúng allowed files, kiểm tra hiểu trước khi sửa file, chạy verify, ghi evidence và commit.
- Reviewer độc lập dùng phiên riêng, không nạp lịch sử chat Builder; có quyền REJECT, không tự merge/sửa code trong lượt review.
- `main`/GitHub Pages là mốc phát hành riêng do Phong quyết.

Lead chỉ dừng hỏi Phong khi đổi nghiệp vụ/Spec, mở rộng phạm vi/thêm dependency/chạm protected paths, vượt ngân sách/circuit breaker, hết quota/model không khả dụng, lỗi hạ tầng không tự xử lý được, hoặc trình nghiệm thu cuối.

## 6. Khung tài nguyên bắt buộc

### Model routing

- Lead Antigravity chỉ dùng **Gemini 4 Hydrogen** (`google/gemini-4-hydrogen`). Hết quota/không khả dụng thì dừng báo Phong, không tự đổi model.
- Builder OpenCode ưu tiên **MiMo V2.6 Flash Free** (`opencode/mimo-v2.6-flash-free`) cho web/UI và **DeepSeek V4.1 Flash Free** (`opencode/deepseek-v4.1-flash-free`) cho logic/thuật toán thuần.
- Hết giới hạn free trong ngày mới dùng bản trả phí tương ứng (`opencode-go/mimo-v2.6-flash` cho web/UI, `opencode-go/deepseek-v4.1-flash` cho logic).
- Chuyển trả phí sớm nếu Builder fail hai lần liên tiếp cùng một lỗi hoặc lượt đầu lệch contract ở luồng trạng thái/SRS phức tạp.
- Preflight kiểm tra model ID thật Antigravity/OpenCode nhận; không khớp thì dừng báo Phong. Lưu ý Orca CLI: truyền `--model` cho OpenCode yêu cầu worktree có sẵn (tạo worktree trước rồi mới chạy `worker-start --worktree <selector> --model <id>`).
- Reviewer dùng model tối thiểu ngang bản trả phí.
- Ghi model thực tế, lý do chuyển model, token actual/estimated, tool calls, thời gian, vòng sửa và kết quả verify.

### Token/context C004 provisional

- Lead/Builder: cảnh báo 120k/45%; checkpoint + phiên mới 180k/60%; dừng cứng 240k/70%.
- Reviewer: cảnh báo 100k/45%; checkpoint + phiên mới 150k/60%; dừng cứng 200k/70%.
- Budget A2 mềm/cứng tính `uncached_input + output`: Lead 60k/90k; Builder 120k/180k; Reviewer 50k/80k.
- Giữ tối thiểu 15% ngân sách hoặc 1–2 lượt cuối để checkpoint/bàn giao.
- Chỉ cấp thêm tối đa một lần +50% khi tiến độ đạt ít nhất 70% và nguyên nhân khách quan; lần vượt thứ hai hỏi Phong.
- Telemetry: `role | model | mode | uncached_in | cached_in | output | cache_hit% | tool_calls | mins | handoffs`; không có số thật ghi `mode=est`.

### Checkpoint/resume

Trước khi nén context hoặc mở phiên mới, ghi checkpoint tối đa 300 từ tại `.factory/evidence/<ticket_id>/checkpoint.md` và cập nhật trạng thái vào ticket. Checkpoint gồm bước hiện tại, việc đã xong/commit, file đã chạm, blocker, việc tiếp theo chính xác, Spec version, trạng thái reset dữ liệu, commit tích hợp mới nhất, schema/key lưu trữ mới.

Phiên mới đối chiếu checkpoint với Git thật; nếu lệch, Git là chuẩn và cập nhật checkpoint trước khi code tiếp. Chạm ngưỡng checkpoint thì mở phiên mới; không dùng nén để kéo dài phiên xuyên chặng.

## 7. Giao tiếp với Phong

- Trả lời đúng câu hỏi trước; phần chính tối đa khoảng 120 từ.
- Mỗi đoạn tối đa hai câu ngắn, mỗi câu một ý; tối đa ba bullet, không lồng bullet.
- Không đưa hash, ID, đường dẫn, link file hoặc code chip vào phần chính nếu không cần cho quyết định của Phong.
- Chi tiết kỹ thuật để trong ticket hoặc cuối báo cáo sau đường kẻ ngang.
- Báo cáo gồm kết luận, đã xong, kẹt/rủi ro, cần Phong quyết, bước tiếp theo.

## 8. Protected paths và legacy

Builder không tự sửa `scripts/verify.sh`, `scripts/setup-worktree.sh`, `.factory/lock.json`, `tests/core/`, `tests/spec/` trừ khi ticket cấp phép rõ ràng.

Không sửa nghiệp vụ năm mục khung chờ ngoài Học từ vựng. `docs/ai/**`, `docs/WORKFLOW-GUIDE.md`, `workFlow_main.md`, `.claude/**`, `.codex/**` đóng băng, chỉ đọc lịch sử.

## 9. Verify chuẩn

```sh
./scripts/setup-worktree.sh --verify
./scripts/verify.sh
```

## 10. Điều cấm tuyệt đối

- Không commit trực tiếp lên `main`; không tự merge `main`/tag/push phát hành.
- Không tự `git reset --hard` khi `develop` bẩn; không tự chọn `ours`/`theirs` khi xung đột code.
- Không tự hạ mức rủi ro để né review; không báo PASS khi chưa verify thật.
- Không sửa protected paths để làm xanh test giả tạo.
- Không đưa secret/token/`.env` thật vào Git, chat, log hoặc evidence.
- Không commit `.factory/runtime/**`, `.factory/evidence/**` hoặc fixture tạm.
