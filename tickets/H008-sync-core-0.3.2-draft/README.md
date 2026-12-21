# H008 — Đồng bộ Core 0.3.2-draft vào Hiragna

Trạng thái: done (đã merge `develop` tại `92307c232ee5684141ee47b1434495235a084383`).

## Bối cảnh
- Hiragna đang pin Core 0.3.0-draft (H006). Core đã qua 0.3.1-draft (E004) và 0.3.2-draft (E005 gom nợ: tách vai web-qa Lead/Reviewer, script snapshot token tự động, verify phía project có máy ép hồ sơ, dọn nợ tài liệu cũ).
- Phong đã push Core lên GitHub ngày 18/12/2026 và giao mở ticket đồng bộ một lần, nhảy thẳng 0.3.0 → 0.3.2, không đồng bộ trung gian 0.3.1.
- Điều kiện tiên quyết Lead phải xác nhận trước thi công: E005 đã merge main, gắn tag 0.3.2-draft và Phong đã push tag đó. Nếu chưa, dừng và báo Phong, không đồng bộ từ nhánh release chưa phát hành.

## Phạm vi
- Cập nhật .factory/lock.json: factory_version 0.3.2-draft, factory_commit đúng commit tag, core/kit/adapters bundle hash theo thuật toán Core.
- Đồng bộ runtime .factory/runtime/ (core, kits, adapters) đúng bản đã pin.
- Chạy verify phía project bằng bộ kiểm mới: checklist đóng ticket, link file tham chiếu, validate metrics.json (ticket cũ thiếu metrics chỉ WARN, sai schema FAIL).
- Không sửa code sản phẩm Hiragna, không sửa nội dung học, không đổi luật riêng project ngoài phần Core yêu cầu.

## Acceptance
1. lock.json pin đúng 0.3.2-draft, commit và hash khớp repo Core tại tag.
2. Runtime khớp bản pin, setup-worktree --verify đạt.
3. Verify phía project đạt, mọi WARN ticket cũ liệt kê rõ trong evidence, không FAIL nào bị bỏ qua.
4. Web Hiragna mở bình thường, Học từ vựng và Học ngữ pháp không hồi quy.
5. Hồ sơ đóng ticket đủ 4 việc, metrics đo bằng script snapshot mới, số không đo được ghi UNVERIFIED.

## Quy trình
Lead khảo sát, viết Spec gọn có sơ đồ luồng đồng bộ, dừng Cổng 1 chờ Phong duyệt. Builder Muse Ember, Reviewer GLM khi rủi ro cần. Thi công xong Lead tự thao tác web thật, dừng Cổng 2 chờ Phong nghiệm thu và merge. Không tự merge, không tự push.
