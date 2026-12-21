# 01 — Ticket H009

## 1. Bối cảnh
Học từ vựng (H004R) và Học ngữ pháp (H007) đã nghiệm thu riêng lẻ. Ngày 18/12/2026 Phong chốt nghiệp vụ toàn app qua demo base v3: trang chủ 5 mục, lộ trình dạng vòng tròn, Theo dõi tiến độ 3 lớp, dữ liệu mẫu nhất quán một người học ở Bài 26 N4. Ticket này nối toàn bộ thành một sản phẩm thống nhất theo đúng demo.

## 2. Mục tiêu
- Trang chủ: mục tiêu JLPT N4, đang ở Bài 26; lộ trình vòng tròn (vòng tiến độ bên trái, 3 chặng N5/N4/N3 xếp dọc bên phải, một dòng việc tiếp theo); đúng 5 mục menu.
- Học Hiragana & Katakana: bảng chữ theo hàng, chạm chữ nghe + ví dụ, luyện nhận mặt chữ.
- Học từ vựng: nguyên chuẩn H004R (bottom sheet xem nhanh → chi tiết, flashcard lật thẻ, quiz ẩn Romaji, Ôn tập nội bộ tối đa 5 từ đến hạn không bù chưa đến hạn, theme sáng gốc).
- Học ngữ pháp: nguyên chuẩn H007 Lego v3 (3 khối Gốc → Bỏ/Ghép → Hoàn chỉnh, theme sáng gốc, lịch ôn 1-3-7-14-30).
- Luyện tập: xưởng lắp câu theo tình huống, chọn bài, thiết lập buổi, đáp án cột dọc, phản hồi kèm đường quay lại bài học, luyện lại câu vừa sai; không ghi lịch ôn.
- Theo dõi tiến độ 3 lớp: đã học được những gì / mạnh yếu ở đâu / radar + nhịp tuần + phân rã theo bài.
- Bộ chọn chữ あ / 漢+あ / 漢 chỉ hiện ở màn có chữ Nhật.

## 3. Quyết định đã chốt
- **Không động vào hai luồng đã có sẵn** (Phong chốt 18/12/2026): Học từ vựng và Học ngữ pháp đang chạy ở local là chuẩn gốc, giữ nguyên code và giao diện, chỉ nối điều hướng/dữ liệu vào khung chung. Mọi thay đổi chạm hai luồng này đều ngoài phạm vi, phải dừng và hỏi Phong. Lý do: demo gen lại liên tục rút gọn mất tính năng (mới nhất: chi tiết từ vựng mất Nghe chậm, nhãn trạng thái, xem nét, từ ghép), nên từ nay thiết kế mới làm bằng Stitch, không gen demo HTML nữa; demo v3 chỉ còn là tham chiếu nghiệp vụ cho các phần chưa có.
- Demo v3 là nguồn chuẩn duy nhất về trải nghiệm. Không tự thiết kế lại, không đổi theme luồng đã nghiệm thu.
- Dữ liệu hạt giống local nhất quán một người học (Bài 26 N4, đã xong N5 Bài 1–25); mọi con số giữa các màn hình khớp nhau, tính từ cùng một nguồn dữ liệu.
- Tách lớp dữ liệu theo khung bảng tương lai: nội dung (lessons, vocabulary, grammar_patterns, kana) tách khỏi tiến độ người học (profiles, word_progress, pattern_progress, study_sessions). Ticket Supabase sau này chỉ thay nguồn dữ liệu, không sửa giao diện/nghiệp vụ.
- Chưa làm trong ticket này: đăng nhập, Supabase, đồng bộ đa thiết bị, AI, Tìm kiếm/tra cứu, Ôn tập ngoài menu chính, sửa/thiết kế lại Học từ vựng và Học ngữ pháp.
- Dữ liệu học cũ của web demo không cần migration/backup.

## 4. Cách làm bắt buộc
1. Lead đọc toàn bộ thư mục ticket, mở demo v3 thao tác thật từng luồng.
2. Lead khảo sát repo, viết Spec gọn kèm sơ đồ trực quan từng luồng, điền `03-implementation-plan.md` (Allowed files, protected paths), ghi ý hiểu/bất đồng vào `discussion-log.md`.
3. Dừng chờ Phong duyệt Cổng 1. Sau Cổng 1 mới tạo Builder.
4. Builder chỉ sửa Allowed files; phát sinh ngoài phạm vi cập nhật ticket, chờ quyết định.
5. Lead tự mở web thật, thao tác toàn luồng, xem ảnh bằng chứng trước khi trình Cổng 2. Test tự động đạt không thay thế thao tác thật.

## 5. Điều kiện dừng
- Demo xung đột dữ liệu/code hiện tại đến mức không port nguyên hành vi được.
- Cần sửa protected paths, mở rộng Allowed files, thêm/bỏ màn hình, đổi thứ tự thao tác so với demo.
- Không chạy được web thật để kiểm chứng.
- Builder lỗi tool/quota lặp lại hoặc sửa hai vòng vẫn cùng một lỗi.

## 6. Báo cáo
Kết luận đạt/chưa đạt → sản phẩm giống demo ở đâu, lệch ở đâu → rủi ro còn lại → Phong cần quyết gì. Chi tiết kỹ thuật ở cuối.
