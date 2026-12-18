# Discussion Log — H009

Mọi thay đổi phạm vi, nghiệp vụ, Allowed files, protected paths hoặc tiêu chí nghiệm thu ghi tại đây trước khi thi công tiếp. Chat chỉ thông báo ngắn.

## 2026-12-18 — Phong chốt hướng
- Dựng Hiragna theo demo base v3 trước; cơ sở dữ liệu Supabase là ticket sau, không thi công một thể.
- Lộ trình học dạng vòng tròn; Theo dõi tiến độ 3 lớp; dữ liệu mẫu nhất quán một người học Bài 26 N4.
- Mỗi ticket một thư mục; Rika ghi thẳng vào repo local, GitHub chỉ đồng bộ/lưu vết.

- Phong phát hiện chi tiết từ vựng trong demo bị rút gọn so với mẫu local (mất Nghe chậm, nhãn trạng thái/Ôn hôm nay, Thông tin nét, từ ghép; gộp ví dụ với cách dùng). Rika không phát hiện khi rà soát.
- Phong chốt: từ nay thiết kế bằng Stitch, không gen demo HTML nữa. H009 vẫn thực hiện trước, nhưng không động vào hai luồng Học từ vựng và Học ngữ pháp đã có sẵn ở local.

## Lead ghi ý hiểu/bất đồng tại đây
- Ý hiểu:
  - H009 dựng khung ứng dụng thống nhất theo `hiragna_base_demo_v3.html`: Trang chủ lộ trình vòng tròn Bài 26/50 + đúng 5 mục menu, luồng Kana, luồng Luyện tập (Xưởng lắp câu), luồng Theo dõi tiến độ 3 lớp, và bộ chọn chữ `あ / 漢+あ / 漢` chỉ ở màn có chữ Nhật.
  - Tuyệt đối không sửa code, dữ liệu hay giao diện/theme của hai luồng đã nghiệm thu (`Học từ vựng` H004R và `Học ngữ pháp` H007); chỉ nối điều hướng qua `.main-menu-btn` và đồng bộ số liệu qua lớp `progressStore`.
  - Tách sẵn lớp `contentStore` và `progressStore` theo khung bảng tương lai để ticket Supabase (H010) chỉ thay nguồn dữ liệu.
- Bất đồng hoặc điều kiện:
  - `vocabData.js` hiện có Minna Bài 1–7 và `grammarData.js` có Bài 8–9, trong khi demo v3 minh họa Bài 8, Bài 9 và Bài 26. Do không được đụng vào dữ liệu/code của Vocab và Grammar, các tình huống Luyện tập thuộc Bài 26 sẽ chưa có trang chi tiết tương ứng trong `#vocab-shell` / `#grammar-shell`.
- Rủi ro:
  - Nếu người dùng bấm `Xem lại khối bài học →` ở câu sai thuộc Bài 26, app không nhảy vào `#vocab-shell`/`#grammar-shell` được vì thiếu dữ liệu Bài 26 trong 2 luồng gốc.
  - Seed dữ liệu mẫu Bài 26 N4 vào `localStorage` lần đầu cần khớp tuyệt đối schema `hiragna_vocab_state_v2` và `hiragna_grammar_state_v1` để không kích hoạt cơ chế tự reset của `vocabStorage`/`grammarStorage`.
- Điểm cần Phong quyết (Cổng 1):
  1. Duyệt Spec (`04-spec.md`) và Kế hoạch thi công (`03-implementation-plan.md`) gồm Allowed files & Protected paths.
  2. Chốt phương án nút `Xem lại khối bài học →` cho câu Bài 26 trong Luyện tập: hiện thẻ tóm tắt/toast tại chỗ thay vì đụng vào `vocabData.js`/`grammarData.js`.
  3. Chốt việc seed sẵn trạng thái người học Bài 26 N4 khi `localStorage` trống để toàn app có một nguồn dữ liệu nhất quán.

## 2026-12-18 — Phong duyệt Cổng 1 (Item 9)
- **Duyệt Cổng 1**: Cho mở Builder chạy liên mạch Giai đoạn 1 → 4, trình Cổng 2 sau khi Lead QA web thật.
- **Nút `Xem lại khối bài học →` ở câu Bài 26 trong Luyện tập**: **Ẩn nút này ở câu Bài 26** (chỉ hiện ở câu Bài 8 / Bài 9 có dữ liệu chi tiết trong Vocab/Grammar gốc).
- **Seed dữ liệu lần đầu**: **Giữ trống Vocab/Grammar (`hiragna_vocab_state_v2`, `hiragna_grammar_state_v1`), chỉ seed phần Tiến độ/Kana**.

- 18/12/2026: Phong chốt Rika chỉ tạo ticket và các file còn lại; file demo Phong tự sửa và đưa trực tiếp vào `references/`.
