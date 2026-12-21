# Discussion Log — H006

## Quyết định của Phong đã có trước ticket

- Core `0.3.0-draft` đã nghiệm thu Cổng 2, merge `main`, tag và Phong xác nhận đã push ngày 17/12/2026.
- Bước tiếp theo là triển khai Core mới vào Hiragna; chưa sửa tính năng Hiragna trong ticket đồng bộ Core.
- Factory-Lead khảo sát, kiểm hiểu, điền plan và dừng chờ Cổng 1 trước thi công.
- Giao việc cho Factory-Lead qua thư mục ticket trong repo Hiragna; chat chỉ thông báo ngắn.
- Trọng tâm Spec HTML là danh mục đầy đủ luồng nghiệp vụ, mỗi luồng một sơ đồ trực quan riêng; thiếu sơ đồ thì chưa đủ điều kiện trình Cổng 1, trừ ngoại lệ Phong chấp nhận.
- H004R đã được Phong nghiệm thu đạt; bản demo bám demo v4 và lỗi sửa nhanh được, không đặt yêu cầu quá khắt khe với demo.
- Nguồn factory là GitHub private; lỗi quyền/kết nối thì dừng, không fallback local.

## Đề xuất của Rika trong gói H006, chờ Phong/Lead xác nhận ở Cổng 1

- Dùng mã `H006` vì `H005` từng là QA riêng đã bỏ/gộp vào H004.
- Pin commit phát hành `5f9ed489663fb44aa374e645bdc6ecbaa2b7a12e` thay vì `main` mới nhất `4a34ebb956bc13d61c6127ef41753a896f72abe7`; Lead phải xác minh tag trên GitHub.
- Mức rủi ro `A2`, branch `feature/h006-sync-core-0.3.0-draft`, Allowed files như `ticket.md`.
- Mở Reviewer độc lập vì ticket chạm lock/setup/verify/protected paths.
- Cập nhật trạng thái H004R/backlog trong H006, nhưng chưa xóa branch/worktree H004R nếu chưa có duyệt riêng.

## Điều chưa kiểm chứng

- Working tree Hiragna sạch tuyệt đối hay không: Rika chưa chạy được `git status` trên Mac; Lead preflight phải xác minh.
- Tag `0.3.0-draft` trên GitHub trỏ đúng commit pin đề xuất hay không: Lead xác minh từ GitHub.
- Hash trong `references/README.md` có khớp hash tính lại tại commit pin hay không: Lead tính lại, không chép theo tài liệu.
- Branch/worktree H004R sạch hay còn thay đổi chưa commit: Lead kiểm tra, không xóa cưỡng bức.
- Quỹ tuần OpenCode Go còn lại: không đọc trực tiếp được thì ghi `UNVERIFIED`, không suy diễn.

## Trao đổi/bất đồng mới

| Thời gian Asia/Saigon | Actor | Nội dung | Trạng thái |
|---|---|---|---|
| 2026-12-17 15:08 | Phong | Yêu cầu tiếp tục triển khai Core 0.3.0-draft vào Hiragna, kiểm tra Git thật và soạn ticket để Lead khảo sát/điền plan/dừng Cổng 1 | Đang thực hiện |
| 2026-12-17 15:20 | Factory-Lead | Preflight & xác minh GitHub: `develop` sạch (chỉ có `tickets/H006-sync-core-0.3.0-draft/`), khớp `origin/develop` (`e5573ec...`); H004R đã merge `develop` và worktree sạch. Toàn bộ 4 hash và `VERSION` (`0.3.0-draft`) tại `5f9ed489...` khớp `references/README.md`, nhưng `git ls-remote` cho thấy **tag `0.3.0-draft` chưa có trên GitHub remote** (chỉ có `refs/heads/main` @ `4a34ebb9...`). Đã ghi vào `plan.md` và dừng chờ Phong chốt ở Cổng 1. | Chờ Phong duyệt Cổng 1 |
| 2026-12-17 15:32 | Phong | Duyệt Cổng 1 với 8 điều kiện: (1) Pin `5f9ed489663fb44aa374e645bdc6ecbaa2b7a12e`, thiếu tag không chặn H006; (2) Duyệt Allowed files, Builder theo Adapter v0.3, Reviewer độc lập `opencode-go/glm-5.3` (hoặc `antigravity` nếu Builder đổi sang GLM), đếm tối đa 2 lần đổi model; (3) Commit riêng `tickets/H006-sync-core-0.3.0-draft/` vào `develop` trước khi tạo branch H006 và ghi `base_sha` mới; (4) `verify.sh` không cấm máy móc `opencode/`, test âm tính trên bản sao repo đầy đủ ngoài Git; (5) Bổ sung kiểm chứng nâng cấp runtime v0.2 cũ thiếu `adapters/` rồi setup lần 2 idempotent; (6) Backlog ghi chính xác H002/H003 done, H004 bị thay thế chưa nghiệm thu, H004R done/đã merge; (7) Evidence Spec Reader đối chiếu đủ danh mục luồng, sơ đồ, rẽ nhánh, dữ liệu/trạng thái, ngoại lệ, acceptance; (8) Dọn worktree/branch H004R sau khi xác nhận worker đã dừng, lưu evidence trước/sau dọn. | Đã chốt Cổng 1 |
