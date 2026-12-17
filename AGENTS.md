# AGENTS.md — Hiragna

> Điểm vào ngắn gọn (≤ 60 dòng) chỉ giữ bản đồ project và luật bất biến. Không chép luật Core hoặc exact model ID vào đây.

## 1. Project & Ranh giới
- **Mục tiêu:** Hiragna — web app học tiếng Nhật cho người Việt bằng pure HTML/CSS/JS, không framework, không backend/database; tiếng Việt là ngôn ngữ mặc định.
- **Ranh giới:** Core ở `.factory/runtime/core/`, Kit ở `.factory/runtime/kits/`, Adapter ở `.factory/runtime/adapters/`; luật riêng project ở `docs/01_context/decisions_log.md`.
- **Phạm vi hiện tại:** tính năng Học từ vựng thí điểm đã nghiệm thu; năm mục còn lại giữ khung chờ, không tự mở rộng nghiệp vụ/UI ngoài Spec đã chốt.
- **Dữ liệu:** dữ liệu học cũ không cần giữ, được reset sạch; không migration, backup hay tương thích localStorage cũ.

## 2. Nguồn chuẩn & Thứ tự đọc
1. `AGENTS.md` → ticket (`README.md`, `ticket.md`/file ticket) + `acceptance.md`.
2. Chuẩn thi công đã duyệt: Spec tại `docs/02_specs/` (Markdown là nguồn chuẩn; HTML build bằng `python3 .factory/runtime/core/tools/spec-reader/build_spec_html.py <input.md> <output.html>`) + `docs/01_context/decisions_log.md`.
3. Luật lõi tại `.factory/runtime/core/roles.md`, `workflow.md`, `resource_policy.md`, `evidence_and_security.md` và Kit liên quan.
- Backlog ở `docs/03_backlog/BACKLOG.md`; ticket là kênh giao việc chính thức giữa Phong/Lead và agent.

## 3. Lệnh chuẩn & Runtime
```sh
./scripts/setup-worktree.sh
./scripts/setup-worktree.sh --verify
./scripts/verify.sh
```
- `setup-worktree.sh` dựng runtime đã pin từ `.factory/lock.json` (core, kits, adapters); chỉ đọc runtime để lấy luật, không sửa tay.
- Thiếu `.factory/runtime/`, lệch hash/commit/version hoặc lỗi GitHub/SSH/quyền → **DỪNG**, báo Lead/Phong; nguồn factory duy nhất là GitHub private, không fallback local.

## 4. Con trỏ Model/Adapter
- Tuyến model, exact model ID, trần quỹ và lệnh preflight đọc duy nhất tại `.factory/runtime/adapters/opencode/model_routing.md` và `.factory/runtime/adapters/orca/orchestration_map.md`; không chép exact model ID vào file này.

## 5. Luật vận hành đặc thù
- Phong giữ Cổng 1 (duyệt Spec/kế hoạch/Allowed files/routing) và Cổng 2 (nghiệm thu thật trước merge `develop`); merge `main`/tag/GitHub Pages là quyết định riêng của Phong.
- Lead điều phối trên worktree `develop`, giao Builder theo ticket và mở Reviewer độc lập khi cần; mỗi chặng dùng worktree/nhánh `feature/<id>` riêng, merge tuần tự vào `develop` sau verify/review.
- Builder chỉ sửa đúng Allowed files của ticket, chạy verify thật, ghi evidence và commit; Reviewer không sửa code trong lượt review và có quyền REJECT.
- Chưa chạy verify thật sau lần sửa cuối → **không** báo xong; tách rõ Đã kiểm chứng / Chưa kiểm chứng.
- Chạm tính năng/dữ liệu/luồng chính → Lead tự thao tác sản phẩm thật ở mobile và desktop, lưu evidence trước Cổng 2.

## 6. Protected paths & Điều cấm tuyệt đối
- **Protected paths (cấm tự sửa nếu ticket không cấp phép):** `scripts/verify.sh`, `scripts/setup-worktree.sh`, `.factory/lock.json`, `tests/core/`, `tests/spec/`, `src/**`, `index.html`, `tests/**`, `docs/02_specs/**`.
- `docs/ai/**`, `docs/WORKFLOW-GUIDE.md`, `workFlow_main.md`, `.claude/**`, `.codex/**` đóng băng, chỉ đọc lịch sử.
- Cấm commit `.factory/runtime/**`, `.factory/evidence/**`, `.env*` hoặc secret/token vào Git/chat/log/evidence.
- Cấm commit trực tiếp lên `main`, tự merge `develop`/`main`/tag/push phát hành khi chưa được duyệt; cấm `git reset --hard` khi `develop` bẩn và tự chọn `ours`/`theirs` khi xung đột code.
- Cấm hạ mức rủi ro để né review hoặc báo PASS khi chưa verify thật.
