# H009 — Dựng Hiragna theo demo base v3

## Trạng thái
- Trạng thái: `done` (đã merge `feature/h009-build-per-demo-v3` vào `develop`)
- Project: Hiragna (`~/Documents/GitHub/Hiragna`)
- Base branch: `develop`
- Branch thi công dự kiến: `feature/h009-build-per-demo-v3`
- Phong chốt 18/12/2026: dựng sản phẩm theo demo trước, cơ sở dữ liệu Supabase là ticket sau (H010 dự kiến). Không thi công một thể.

## Mục tiêu một câu
Đưa nguyên trải nghiệm trong demo base v3 vào web Hiragna thật, nối dữ liệu hạt giống local nhất quán, tách lớp dữ liệu theo khung bảng tương lai để ticket Supabase chỉ thay nguồn dữ liệu.

## Nguồn chuẩn
`references/hiragna_base_demo_v3.html` — demo là chuẩn về màn hình, thứ tự thao tác, trạng thái và hành vi. Không sửa file demo. Xung đột giữa demo và code/dữ liệu hiện tại: ghi `discussion-log.md`, chờ Phong quyết, không tự thiết kế lại.

## Thứ tự đọc
1. `README.md` — điểm vào, trạng thái, cổng quyết định.
2. `01-ticket.md` — mục tiêu, phạm vi, quyết định đã chốt, điều kiện dừng.
3. `02-acceptance.md` — checklist nghiệm thu đối chiếu demo, gồm danh sách tính năng không được mất.
4. `03-implementation-plan.md` — Lead khảo sát repo, điền kế hoạch + Allowed files trước Cổng 1.
5. `discussion-log.md`, `execution-log.md`, `evidence/README.md`.

## Cổng quyết định
- Cổng 1: Phong duyệt Spec gọn (kèm sơ đồ từng luồng) và kế hoạch của Lead trước khi tạo Builder.
- Cổng 2: Phong thao tác web thật đối chiếu demo v3, nghiệm thu trước khi merge `develop`.
- Merge `main`, push, tag: quyết định riêng của Phong.
