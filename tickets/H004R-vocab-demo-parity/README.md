# H004R — Học từ vựng giống demo v4

## Trạng thái

- Trạng thái: `awaiting_phong_approval`
- Project: Hiragna
- Base branch dự kiến: `develop`
- Branch thi công dự kiến: `feature/h004r-vocab-demo-parity`
- Ticket thay thế phần thi công H004 cũ chưa nghiệm thu Cổng 2. Lưu ý: `feature/h004` đã được merge vào `develop` tại `66cb431` theo lệnh của Phong ngày 17/12/2026 để chốt trạng thái; merge này không phải nghiệm thu sản phẩm. H004R làm lại luồng Học từ vựng theo demo v4 trên nền `develop` hiện tại.
- Gói này mới được soạn để Phong duyệt ngày 17/12/2026; chưa đặt vào repo Hiragna và chưa gửi Factory-Lead. Sau khi Phong duyệt gói, Lead mới đọc, khảo sát repo, điền `03-implementation-plan.md` và `discussion-log.md`, rồi dừng chờ Phong duyệt Cổng 1 trước khi tạo Builder.

## Mục tiêu một câu

Đưa nguyên luồng Học từ vựng trong demo v4 vào web Hiragna, nối với dữ liệu thật của project, đồng thời không đưa Luyện tập/Luyện tự do vào luồng Học từ vựng.

## Nguồn chuẩn

`references/hiragna_vocab_phase1_v4.html`

- SHA-256: `655c9478d6e98a1f01ab728d9641521d339b075d0ebe8ab3348b7449e7168fcf`
- Demo là chuẩn về màn hình, thứ tự thao tác, trạng thái và hành vi.
- Không sửa file demo.
- Nếu code/dữ liệu thật không thể khớp demo, ghi vào `discussion-log.md` và chờ Phong quyết; không tự thiết kế lại.

## Thứ tự đọc

1. `README.md` — điểm vào và trạng thái.
2. `01-ticket.md` — mục tiêu, phạm vi, quyết định đã chốt, ranh giới và điều kiện dừng.
3. `02-acceptance.md` — tiêu chí nghiệm thu đối chiếu demo.
4. `03-implementation-plan.md` — Lead khảo sát repo rồi điền kế hoạch, Allowed files và protected paths trước thi công.
5. `discussion-log.md` — trao đổi, bất đồng, quyết định và thay đổi phạm vi.
6. `execution-log.md` — nhật ký thi công theo mốc.
7. `evidence/README.md` — quy định bằng chứng kiểm chứng.

## Vị trí đích trong repo Hiragna

Toàn bộ thư mục này được đặt tại:

```text
tickets/H004R-vocab-demo-parity/
```

Không tách demo, ticket, log và evidence sang các thư mục rời nhau. Chat Orca chỉ thông báo ngắn và trỏ tới `tickets/H004R-vocab-demo-parity/README.md`.

## Cổng quyết định

- Trước khi giao Lead: Phong duyệt chính gói ticket này để đặt vào repo và gửi thông báo cho Lead khảo sát.
- Cổng 1: Phong duyệt kế hoạch/Allowed files của Lead trước khi tạo Builder.
- Cổng 2: Phong thao tác web thật, đối chiếu demo và nghiệm thu trước khi merge vào `develop`.
- Merge `main` là quyết định riêng của Phong.
