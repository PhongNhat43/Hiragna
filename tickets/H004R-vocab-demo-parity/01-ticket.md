# 01 — Ticket H004R

## 1. Vấn đề cần sửa

Bản H004 hiện tại không còn giống trải nghiệm Học từ vựng đã thống nhất trong demo v4. Tính năng chính nhìn lạ và không tìm thấy flashcard như kỳ vọng. QA tự động đạt nhưng sản phẩm không đạt.

Ticket này không sửa từng lỗi giao diện của H004. Ticket này làm lại phần Học từ vựng theo đúng demo v4.

## 2. Mục tiêu

Đưa nguyên luồng Học từ vựng của `references/hiragna_vocab_phase1_v4.html` vào Hiragna:

- Bài học | Ôn tập ở đầu luồng, không tabbar dưới đáy.
- Danh sách bài học.
- Chi tiết bài và danh sách từ.
- Lọc trạng thái, ẩn/hiện nghĩa.
- Chạm từ mở Bottom Sheet xem nhanh.
- Trang chi tiết từ, xem nét Kanji và xem lại flashcard.
- Học 5 từ mới bằng flashcard lật thẻ.
- Chọn Đã nhớ/Chưa nhớ, có Hoàn tác.
- Kiểm tra ngay bằng các dạng trong demo; câu sai lặp cuối buổi.
- Hoàn thành buổi mới ghi tiến độ và đưa từ vào lịch SRS.
- Ôn tập theo bài hoặc trộn bài; cập nhật SRS theo kết quả.

## 3. Quyết định đã chốt

- Demo v4 là nguồn chuẩn duy nhất về trải nghiệm Học từ vựng trong ticket này.
- Không tự thiết kế lại luồng, không bỏ flashcard, không thêm màn hình ngoài demo.
- Không đưa Luyện tập/Luyện tự do vào luồng Học từ vựng.
- Năm mục còn lại của Hiragna giữ nguyên trạng thái hiện tại, ngoài phạm vi ticket.
- Dữ liệu học cũ của web demo không cần migration/backup; được reset sạch nếu cần.
- Không update Software Factory Core trong ticket này.
- H004 cũ đã merge vào `develop` tại `66cb431` theo lệnh của Phong để chốt trạng thái, không phải nghiệm thu; H004R vẫn làm lại theo demo v4, không sửa vá từng lỗi của H004.
- Phong giữ Cổng 1, Cổng 2 và quyết định merge.

## 4. Hiện trạng đầu vào

- H002 và H003 đã merge vào `develop`.
- H004 cũ chưa nghiệm thu Cổng 2; đã merge vào `develop` tại `66cb431` theo lệnh của Phong ngày 17/12/2026 để chốt trạng thái trước khi mở H004R.
- Lead chưa tự chạy trình duyệt thật/xem ảnh trước khi trình H004 cũ.
- Kiểm tra trực quan phát hiện quiz lộ đáp án và nhiều lệch lạc so với kỳ vọng.
- Phong đã dừng update Core để sửa sản phẩm trước.

Lead phải khảo sát trạng thái Git/code thật trước khi lập kế hoạch; không tin nguyên trạng thái ghi trong ticket nếu repo đã thay đổi.

## 5. Phạm vi

### Trong phạm vi

- Tích hợp luồng Học từ vựng của demo v4 vào Hiragna.
- Nối dữ liệu từ vựng thật của project thay dữ liệu mẫu trong demo.
- Lưu tiến độ/SRS đủ để luồng demo hoạt động qua tải lại trang.
- Kiểm chứng bằng trình duyệt thật và đối chiếu trực quan với demo.
- Cập nhật Discussion Log, Execution Log và evidence trong thư mục ticket.

### Ngoài phạm vi

- Update Core/kit Software Factory.
- Học ngữ pháp và bốn mục còn lại.
- Luyện tập/Luyện tự do trong luồng Học từ vựng.
- Thiết kế lại UI/UX ngoài demo.
- Database/backend/AI.
- Merge `main`, push, tag hoặc xóa branch nếu Phong chưa duyệt riêng.

## 6. Cách làm bắt buộc

1. Lead đọc toàn bộ thư mục ticket và mở demo v4 thao tác thật.
2. Lead khảo sát repo, ghi kế hoạch, Allowed files và protected paths vào `03-implementation-plan.md`.
3. Lead ghi ý hiểu, bất đồng và rủi ro vào `discussion-log.md`.
4. Dừng chờ Phong duyệt Cổng 1.
5. Sau Cổng 1 mới tạo Builder/worktree/branch thi công.
6. Builder chỉ sửa Allowed files; phát sinh ngoài phạm vi phải cập nhật ticket và chờ quyết định.
7. Lead tự chạy web thật, thao tác toàn luồng và xem evidence trước khi trình Cổng 2.
8. Reviewer độc lập kiểm tra khi Lead/Phong yêu cầu hoặc khi thay đổi chạm dữ liệu/SRS/điều hướng chính.

## 7. Điều kiện dừng

Dừng và ghi vào `discussion-log.md` nếu:

- Demo xung đột với dữ liệu thật hoặc kiến trúc hiện tại đến mức không thể port nguyên hành vi.
- Cần sửa protected paths hoặc mở rộng Allowed files.
- Cần thay đổi nghiệp vụ, bỏ/thêm màn hình hoặc đổi thứ tự thao tác so với demo.
- Không chạy được web thật để kiểm chứng.
- Builder lỗi tool/quota lặp lại hoặc sửa hai vòng vẫn cùng một lỗi.

Không tự quyết các điểm trên trong chat.

## 8. Báo cáo

Báo cáo cho Phong theo thứ tự:

1. Kết luận đạt/chưa đạt.
2. Sản phẩm thật giống demo ở điểm nào, còn lệch ở điểm nào.
3. Rủi ro còn lại.
4. Phong cần quyết gì.

Chi tiết kỹ thuật, commit, lệnh kiểm chứng và đường dẫn evidence đặt ở cuối báo cáo.
