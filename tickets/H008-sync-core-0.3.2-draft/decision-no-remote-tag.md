# H008 — Quyết định bỏ yêu cầu tag trên remote (18/12/2026)

Phong chốt: bỏ yêu cầu tag 0.3.2-draft trên GitHub remote khỏi ticket H008. Lý do: Phong dùng GitHub Desktop, công cụ chỉ đẩy nhánh, không đẩy tag; không bắt Phong chạy lệnh git.

Thay thế: khóa bản Core bằng đúng mã commit của nhánh chính repo software-factory trên remote tại thời điểm đồng bộ (bản 0.3.2-draft đã merge main và push). lock.json ghi factory_version 0.3.2-draft, factory_commit là mã commit đó, hash bundle tính tại đúng commit. Tag local 0.3.2-draft vẫn tồn tại trên máy Phong làm mốc đối chiếu, không còn là điều kiện tiên quyết.

Factory-Lead cho Builder chạy ngay theo Spec đã duyệt Cổng 1, thay bước xác nhận tag bằng xác nhận commit nhánh chính trên remote khớp bản 0.3.2-draft.
