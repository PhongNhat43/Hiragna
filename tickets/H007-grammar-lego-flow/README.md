# H007 — Luồng Học ngữ pháp Lego

Trạng thái: chờ Factory-Lead khảo sát, viết Spec và dừng Cổng 1 chờ Phong duyệt. Chưa giao Builder, chưa thi công.

## Thứ tự đọc
1. `README.md` (file này)
2. `01-ticket.md` — mục tiêu, phạm vi, quy tắc nghiệp vụ, ngoài phạm vi, rủi ro
3. `02-acceptance.md` — tiêu chí nghiệm thu Cổng 2
4. `references/hiragna_grammar_lego_demo-v3.html` — demo chuẩn trải nghiệm Phong đã đồng ý
5. `discussion-log.md` — quyết định và đồng thuận Rika–Gemini
6. `execution-log.md` — Lead ghi tiến trình theo mốc
7. `evidence/run-metrics.md` — Lead đo từng chặng Builder Ember / Reviewer GLM, cập nhật theo mốc

## Hai cổng của Phong
- Cổng 1: Lead khảo sát web hiện tại, viết Spec hai lớp + plan, dừng chờ Phong duyệt. Chưa sửa code tính năng trước Cổng 1.
- Cổng 2: thi công xong, Reviewer độc lập đạt, Lead tự thao tác web thật và xem ảnh evidence, dừng chờ Phong nghiệm thu trước khi merge `develop`.

## Lưu ý
Demo v3 là chuẩn trải nghiệm để đối chiếu, không phải mã nguồn để chép nguyên vào web. Rika chưa kiểm chứng độc lập mã v3; Lead không tin số liệu tự báo, phải chứng minh bằng acceptance và thao tác thật.
