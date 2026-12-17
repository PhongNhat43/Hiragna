# 02 — Tiêu chí nghiệm thu H004R

Mọi tiêu chí được đối chiếu trực tiếp với `references/hiragna_vocab_phase1_v4.html`. Test tự động đạt không thay thế thao tác web thật.

## A. Điều hướng và danh sách

- [ ] Vào Học từ vựng thấy Segmented Control `Bài học | Ôn tập`.
- [ ] Không có tabbar dưới đáy trong luồng Học từ vựng.
- [ ] Không có Luyện tập/Luyện tự do trong luồng Học từ vựng.
- [ ] Danh sách bài học hiển thị tiến độ từng bài như demo.
- [ ] Mở bài thấy danh sách từ, số từ đã học và nút học tiếp 5 từ mới.
- [ ] Lọc trạng thái hoạt động; chip trạng thái có số lượng 0 không gây nhiễu giao diện.
- [ ] Ẩn/hiện nghĩa hoạt động.
- [ ] Romaji hiển thị ở danh sách như demo.

## B. Xem nhanh và chi tiết từ

- [ ] Chạm một từ mở Bottom Sheet xem nhanh.
- [ ] Bottom Sheet có mặt chữ, kana, romaji, nghĩa, loại từ, trạng thái và nút nghe/xem chi tiết như demo.
- [ ] Xem chi tiết mở trang riêng và quay lại đúng vị trí trước đó.
- [ ] Trang chi tiết có thông tin từ, ví dụ, cách dùng, Kanji và Cần ôn sớm như demo.
- [ ] Xem nét Kanji hoạt động và đóng lại quay về trang chi tiết.
- [ ] Xem lại Flashcard từ trang chi tiết hoạt động.

## C. Buổi học flashcard

- [ ] Bấm học tiếp mở buổi tối đa 5 từ chưa học.
- [ ] Màn hình đầu tiên của mỗi từ là flashcard, không phải thẻ thông tin kèm quiz.
- [ ] Mặt trước flashcard không lộ nghĩa/romaji đáp án trước khi lật.
- [ ] Lật thẻ mới hiện kana/romaji, nghĩa và ví dụ.
- [ ] Có Đã nhớ và Chưa nhớ sau khi lật.
- [ ] Hoàn tác thẻ trước hoạt động.
- [ ] Thoát giữa buổi không ghi tiến độ và không đổi SRS.
- [ ] Hoàn thành đủ flashcard mới chuyển sang kiểm tra.

## D. Kiểm tra ngay

- [ ] Câu hỏi không kèm thẻ hoặc nội dung lộ đáp án.
- [ ] Có đủ các dạng kiểm tra trong demo: nhận diện Nhật → Việt, nghe → chọn từ, gợi nhớ Việt → Nhật.
- [ ] Đáp án nhiễu hợp lý, không trùng đáp án đúng.
- [ ] Chọn đáp án có feedback đúng/sai rõ ràng.
- [ ] Câu sai lặp lại cuối buổi và đổi dạng/vị trí đáp án khi có thể.
- [ ] Hoàn thành buổi hiển thị kết quả từng từ và mốc ôn ngày mai.

## E. Ôn tập và SRS

- [ ] Ôn tập hiển thị số từ đến hạn/Cần ôn sớm.
- [ ] Ôn theo bài và ôn trộn bài hoạt động như demo.
- [ ] Không bù từ chưa đến hạn vào phiên ôn.
- [ ] Đúng/sai cập nhật mốc SRS theo bảng đã chốt trong demo/Spec hiện hành.
- [ ] Cần ôn sớm đưa từ vào hàng đợi hôm nay nhưng giữ nguyên mốc gốc trước khi trả lời.
- [ ] Tải lại trang không làm mất tiến độ đã hoàn thành.
- [ ] Thoát giữa phiên không ghi trùng hoặc làm hỏng tiến độ.

## F. Kiểm chứng bắt buộc

- [ ] Lead tự mở web thật và thao tác toàn bộ luồng.
- [ ] Có ảnh bằng chứng cho danh sách bài, chi tiết bài, Bottom Sheet, chi tiết từ, flashcard trước/sau lật, quiz, tổng kết và Ôn tập.
- [ ] Kiểm tra ở kích thước điện thoại và desktop.
- [ ] Chạy test/verify hiện có của project và ghi kết quả vào evidence.
- [ ] Báo cáo nêu rõ điểm còn lệch demo, không chỉ báo số test đạt.
