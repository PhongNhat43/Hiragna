# AGENTS.md — Hiragna

> Điểm vào ngắn gọn cho mọi agent làm việc trên repo Hiragna. File này chỉ giữ bản đồ định tuyến, thứ tự đọc và các luật bất biến; không nhồi nội dung Spec dài dòng. Tham chiếu mẫu `AGENTS.template.md` trong `.factory/runtime/core/templates/AGENTS.template.md`.

## 1. Tóm tắt Project

- **Repo:** **Hiragna** — web app học tiếng Nhật cho người Việt bằng pure HTML/CSS/JS (không framework, không backend/database).
- **Hướng hiện tại:** retrofit cụm **H001–H005** quanh module **Học Từ vựng Phase 1**; không đập toàn bộ app, giữ repo/lịch sử, `src/` chạy được, GitHub Pages, khung 6 mục, dữ liệu Minna/Kanji/TTS và thay dần module Từ vựng.
- **Ngôn ngữ mặc định khi trao đổi:** tiếng Việt.
- **Nguyên tắc thay đổi:** tối thiểu, đúng phạm vi `allowed_files` của ticket, dễ review; không tự mở rộng nghiệp vụ/UI ngoài Spec đã chốt.

## 2. Bản đồ tài liệu

- **Bối cảnh & quyết định:** [docs/01_context/decisions_log.md](docs/01_context/decisions_log.md), [docs/01_context/project_overview.md](docs/01_context/project_overview.md), [docs/01_context/architecture.md](docs/01_context/architecture.md).
- **Spec (chân lý hành vi):** [docs/02_specs/vocab_phase1.md](docs/02_specs/vocab_phase1.md), [docs/02_specs/srs_engine.md](docs/02_specs/srs_engine.md).
- **Backlog & Tickets:** [docs/03_backlog/BACKLOG.md](docs/03_backlog/BACKLOG.md) và thư mục `tickets/` (ticket đang thực thi).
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

## 5. Vai trò & Mô hình vận hành (chốt 16/12/2026)

- **Lập plan:** Plan đơn giản dùng một agent; plan phức tạp do **Rika + Gemini** phối hợp dưới chỉ đạo của **Phong**.
- **Chuyển giao vào dây chuyền:** Gói plan/demo/logic/dữ liệu/ngữ cảnh được chuyển giao đầy đủ cho **Factory-Lead**; **Factory-Lead** cũng có thể vận hành độc lập khi không có agent khác.
- **Khảo sát, Spec & Cổng duyệt:** **Factory-Lead** tự khảo sát codebase/hiện trạng, viết Spec gọn (gồm nghiệp vụ / kỹ thuật / UI / data / bước làm / acceptance / demo); Spec phải qua review độc lập; **Phong duyệt Spec mới mở dây chuyền**; được ủy quyền giới hạn mức `A2`/`A3` khi Phong vắng mặt (không tự mở rộng ngoài cổng Core).
- **Điều phối Builder & Kênh báo cáo:** **Factory-Lead** giao và giám sát Builder (`OpenCode Go`, khác họ model với Reviewer), xử lý phát sinh trong phạm vi, và là **kênh báo cáo lỗi duy nhất với Phong**.
- **OpenCode Go — Builder:** thi công đúng `allowed_files`, chạy verify, ghi evidence, dừng `in_review`; khác họ model với Reviewer (không dùng model họ Gemini).
- **Vai trò Phong:** Phong chỉ tập trung vào lập plan, duyệt Spec, xử lý việc khó/bất đồng, nghiệm thu và duyệt merge cuối (và giữ cổng `main`).
- **Rika:** review một lần ở cuối và phản biện khi cần; chỉ escalate Gemini khi bất đồng, bảo mật/schema hoặc verify fail lặp.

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

- Không commit trực tiếp lên `main` hoặc `develop`; Builder commit trên `feature/*`, Lead/Phong xử lý merge theo cổng đã duyệt.
- Không tự hạ mức rủi ro (`A1` / `A2` / `A3`) để né review.
- Không tự chấm đạt (`PASS`) khi chưa qua Reviewer độc lập.
- Không sửa `protected_paths` để làm xanh test giả tạo.
- Không đưa secret, token hoặc nội dung `.env` thật vào Git, chat, log hoặc evidence.
- Không commit `.factory/runtime/**`, `.factory/evidence/**` hoặc fixture tạm.
