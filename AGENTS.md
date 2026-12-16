# AGENTS.md — Hiragna

> Điểm vào ngắn gọn cho mọi agent làm việc trên repo Hiragna. File này chỉ giữ bản đồ định tuyến, thứ tự đọc và các luật bất biến; không nhồi nội dung Spec dài dòng. Tham chiếu mẫu `AGENTS.template.md` trong `.factory/runtime/core/templates/AGENTS.template.md`.

## 1. Tóm tắt Project

- **Repo:** **Hiragna** — web app học tiếng Nhật cho người Việt bằng pure HTML/CSS/JS (không framework, không backend/database).
- **Hướng hiện tại:** retrofit cụm **H001–H005** quanh module **Học Từ vựng Phase 1**; không đập toàn bộ app, giữ repo/lịch sử, `src/` chạy được, GitHub Pages, khung 6 mục, dữ liệu Minna/Kanji/TTS và thay dần module Từ vựng.
- **Ngôn ngữ mặc định khi trao đổi:** tiếng Việt.
- **Nguyên tắc thay đổi:** tối thiểu, đúng phạm vi `allowed_files` của ticket, dễ review; không tự mở rộng nghiệp vụ/UI ngoài Spec đã chốt.

## 2. Bản đồ tài liệu

- **Bối cảnh & quyết định:** [docs/01_context/decisions_log.md](docs/01_context/decisions_log.md), [docs/01_context/project_overview.md](docs/01_context/project_overview.md), [docs/01_context/architecture.md](docs/01_context/architecture.md).
- **Spec (chân lý hành vi):** [docs/02_specs/vocab_phase1.md](docs/02_specs/vocab_phase1.md), [docs/02_specs/srs_engine.md](docs/02_specs/srs_engine.md). Spec Markdown là nguồn chuẩn; HTML build bằng:
  ```sh
  python3 .factory/runtime/core/tools/spec-reader/build_spec_html.py <input.md> <output.html>
  ```
- **Backlog & Tickets:** [docs/03_backlog/BACKLOG.md](docs/03_backlog/BACKLOG.md) và thư mục `tickets/` (ticket đang thực thi). Ticket là kênh truyền đạt chính thức giữa Rika/Gemini, Phong và Factory-Lead; nội dung quyết định/ngữ cảnh/tiêu chí phải nằm trong ticket hoặc tài liệu được ticket tham chiếu rõ.
- **Khóa phiên bản Factory/Kit:** [.factory/lock.json](.factory/lock.json).
- **Tri thức đã duyệt:** chưa có `docs/04_knowledge/INDEX.md` vì chưa có nội dung thật; không tạo file rỗng.

## 3. Thứ tự đọc bắt buộc

1. `AGENTS.md` (file này).
2. `.factory/runtime/core/` — `workflow.md`, `roles.md`, `evidence_and_security.md`, `kit_contract.md`, `resource_policy.md`.
3. `.factory/runtime/kits/web-frontend/` và `.factory/runtime/kits/japanese-learning/` — `README.md`, `rules.md`, `qa_checklist.md`.
4. [docs/01_context/decisions_log.md](docs/01_context/decisions_log.md).
5. `docs/02_specs/` — [vocab_phase1.md](docs/02_specs/vocab_phase1.md) và [srs_engine.md](docs/02_specs/srs_engine.md).
6. Ticket đang thực thi trong `tickets/`.

## 4. Nạp Core & Kit (Runtime tối thiểu)

- `./scripts/setup-worktree.sh` dựng runtime đã pin từ `.factory/lock.json` tại `.factory/runtime/core/` và `.factory/runtime/kits/<ten-kit>/`.
- Agent chỉ đọc runtime để lấy luật; **tuyệt đối không sửa trực tiếp runtime** để đổi luật.
- Nếu thiếu runtime/kit hoặc lệch `bundle_sha256`/commit/version → **DỪNG** và báo Lead/Phong.
- Kỷ luật tài nguyên/phiên theo `.factory/runtime/core/resource_policy.md` (ngưỡng context `60% / 75% / 85%`, mặc định `1` Builder, tối đa `2` song song trên worktree riêng với `allowed_files` không giao nhau).
- Project chỉ được ghi đè thông số của Kit khi ghi minh bạch tại [docs/01_context/decisions_log.md](docs/01_context/decisions_log.md) và **không được** ghi đè cổng kiểm soát của Core.

## 5. Vai trò & Mô hình vận hành (Core `0.2.0-draft`, chốt 16/12/2026)

- **Lập plan:** Plan đơn giản dùng một agent; plan phức tạp do **Rika + Gemini** phối hợp dưới chỉ đạo của **Phong**; Rika phản biện khi cần, chỉ escalate Gemini khi bất đồng, bảo mật/schema hoặc verify fail lặp.
- **Chuyển giao vào dây chuyền:** Gói plan/demo/logic/dữ liệu/ngữ cảnh được chuyển giao đầy đủ cho **Factory-Lead** qua ticket; **Factory-Lead** cũng có thể vận hành độc lập khi không có agent khác.
- **Factory-Lead (Lead):** đứng ở worktree bền vững checkout `develop`; tự khảo sát codebase/hiện trạng, viết Spec nháp trên `spec/<id>` (gồm nghiệp vụ / kỹ thuật / UI / data / bước làm / acceptance / demo), xuất `spec-reader` để Phong đọc; **Phong duyệt Cổng 1 (duyệt Spec) mới gộp gọn `spec/<id>` thành 1 commit sạch vào `develop`** và xóa nhánh nháp. Lead chia ticket từ `develop` đã có Spec chuẩn, giao và giám sát Builder, kiểm tra hiểu trước khi Builder sửa file, xử lý phát sinh trong phạm vi, và là **kênh báo cáo lỗi duy nhất với Phong**; được ủy quyền giới hạn mức `A2`/`A3` khi Phong vắng mặt (không tự mở rộng ngoài cổng Core).
- **OpenCode Go — Builder:** dùng nhánh `feature/<id>` tách từ `develop` đã có Spec chuẩn; thi công đúng `allowed_files`, chạy verify, ghi evidence, commit và dừng `in_review`; khác họ model với Reviewer (không dùng model họ Gemini).
- **Reviewer:** phân tầng theo `A1/A2/A3` — `A3` và `A2` hẹp (không chạm UI/dữ liệu lõi) do Lead review + verify; `A2` chạm UI/dữ liệu/SRS do Lead + 1 Reviewer độc lập khác phiên Builder + test xác định/`web-qa` thật; `A1`/bảo mật/dữ liệu khó đảo ngược/bất đồng dùng Reviewer khác họ cả Builder lẫn Lead hoặc Arbitrator. Reviewer có quyền `REJECT`/chặn merge nhưng không tự merge và không sửa code trong lượt review.
- **Vai trò Phong (Owner):** giữ **Cổng 1** duyệt Spec & luật Core/Kit; giữ **Cổng 2** nghiệm thu trước khi merge `feature/*` vào `develop`; xử lý việc khó/bất đồng; quyết định và thực hiện merge `develop` vào `main`/gắn tag — `main`/GitHub Pages là mốc phát hành riêng do Phong quyết.
- **Báo cáo Phong:** theo chuẩn 5 dòng (Kết luận; Đã xong; Kẹt/rủi ro; Cần Phong quyết; Bước tiếp theo), chi tiết kỹ thuật (branch, commit, file sửa, lệnh verify & kết quả) ở cuối sau đường kẻ ngang.

## 6. Đường dẫn được bảo vệ (`protected_paths`)

Builder **không được** tự ý sửa các đường dẫn sau trong ticket tính năng thông thường (chỉ sửa khi ticket được cấp phép rõ ràng, qua Reviewer độc lập và mức rủi ro phù hợp):

- `scripts/verify.sh`
- `scripts/setup-worktree.sh`
- `.factory/lock.json`
- `tests/core/`
- `tests/spec/`

**Phạm vi legacy app:** không sửa `src/**`, `index.html`, dữ liệu học, localStorage schema, `docs/ai/**`, `docs/WORKFLOW-GUIDE.md`, `workFlow_main.md`, `.claude/**`, `.codex/**` trừ khi ticket cấp phép rõ ràng.

## 7. Lệnh Verify chuẩn

```sh
./scripts/setup-worktree.sh --verify
./scripts/verify.sh
```

## 8. Trạng thái legacy

- `docs/ai/**`, `docs/WORKFLOW-GUIDE.md`, `workFlow_main.md`, `.claude/**`, `.codex/**` đóng băng tại chỗ trong H001; **chỉ đọc tham khảo lịch sử, ngừng dùng cho workflow mới**.
- Archive/xóa legacy xét riêng sau khi kiểm kê; không tự xóa/archive trong H001.

## 9. Điều cấm tuyệt đối

- Không commit trực tiếp lên `main` hoặc `develop`; Builder commit trên `feature/<id>`, Spec nháp trên `spec/<id>`, Lead chỉ merge `feature/*` vào `develop` sau khi Phong nghiệm thu Cổng 2 (trừ ủy quyền vắng mặt `A2`/`A3` hợp lệ đã ghi rõ); chỉ Phong merge `develop` vào `main`/gắn tag.
- Không tự `git reset --hard` khi `develop` bẩn; không tự chọn `ours`/`theirs` khi xung đột code; không fallback sang nguồn factory local khi GitHub lỗi.
- Không tự hạ mức rủi ro (`A1` / `A2` / `A3`) để né review.
- Không tự chấm đạt (`PASS`) khi chưa qua Reviewer độc lập.
- Không sửa `protected_paths` để làm xanh test giả tạo.
- Không đưa secret, token hoặc nội dung `.env` thật vào Git, chat, log hoặc evidence.
- Không commit `.factory/runtime/**`, `.factory/evidence/**` hoặc fixture tạm.
