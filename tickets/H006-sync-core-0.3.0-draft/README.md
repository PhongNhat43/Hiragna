# H006 — Đồng bộ Software Factory Core 0.3.0-draft vào Hiragna

## Trạng thái

- Trạng thái: `in_review` (đã qua Reviewer độc lập `APPROVE` commit `d161d1d`, chờ Phong duyệt Cổng 2)
- Project: Hiragna
- Mức rủi ro đề xuất: `A2` (chạm lock/setup/verify/AGENTS; không sửa tính năng)
- Base branch: `develop`
- Base SHA Rika kiểm tra ngày 17/12/2026: `e5573ecde89a970279cdd2862dbe392acdef4e6c`
- Branch thi công đề xuất sau Cổng 1: `feature/h006-sync-core-0.3.0-draft`
- Factory-Lead chỉ khảo sát, trả lời kiểm hiểu, điền `plan.md` và dừng chờ Phong duyệt Cổng 1. Chưa sửa lock/script/AGENTS/tính năng trước Cổng 1.

## Mục tiêu một câu

Đưa Hiragna từ Core `0.2.0-draft` lên Core `0.3.0-draft` đã phát hành, dựng runtime gồm `core/`, `kits/`, `adapters/`, cập nhật `AGENTS.md`/verify theo chuẩn mới và chứng minh Spec Reader hiển thị đúng danh mục luồng cùng sơ đồ trực quan, không thay đổi hành vi Học từ vựng.

## Vì sao mã H006

`H005` từng là ticket QA riêng, sau đó đã bỏ và gộp QA toàn luồng vào H004. Dùng `H006` để tránh trùng nghĩa lịch sử. Đây là đề xuất đặt mã của Rika; nếu backlog thật của Lead có mã khác đã giữ chỗ, ghi vào `discussion-log.md` trước Cổng 1.

## Thứ tự đọc

1. `README.md` — điểm vào và trạng thái.
2. `ticket.md` — ngữ cảnh đã kiểm chứng, phạm vi, ranh giới, câu kiểm hiểu và điều kiện dừng.
3. `acceptance.md` — tiêu chí nghiệm thu.
4. `plan.md` — Lead khảo sát repo thật rồi điền; chưa thi công khi Phong chưa duyệt Cổng 1.
5. `discussion-log.md` — phân biệt quyết định của Phong, đề xuất agent và điều chưa kiểm chứng.
6. `execution-log.md` — nhật ký theo mốc.
7. `references/README.md` — commit/hash/nguồn chuẩn.
8. `evidence/README.md` — bằng chứng phải nộp.

## Hai cổng của Phong

- Cổng 1: Phong duyệt kế hoạch, Allowed files, model/routing, reviewer và rủi ro trước khi Lead tạo branch thi công/giao Builder.
- Cổng 2: Phong nghiệm thu diff/evidence/sản phẩm thật trước khi merge `develop`.
- Merge `main`, tag và phát hành GitHub Pages là quyết định riêng của Phong, ngoài ticket này.

Chat Orca chỉ thông báo ngắn và trỏ tới thư mục này. Thay đổi phạm vi phải cập nhật ticket trước.
