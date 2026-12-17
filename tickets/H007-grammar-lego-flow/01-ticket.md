# H007 — Luồng Học ngữ pháp Lego

## Mục tiêu
Thay màn hình chờ Học ngữ pháp trong web Hiragna hiện tại bằng luồng Lego như demo `references/hiragna_grammar_lego_demo-v3.html`, ghép vào khung điều hướng và trang chủ hiện có. Không làm vỡ luồng Học từ vựng đã nghiệm thu H004R, không chạm bốn mục còn lại.

Dữ liệu ngữ pháp tách thành dữ liệu có cấu trúc trong web, mở rộng được cho bài sau. Không nhúng nguyên file demo, không lưu lý thuyết dạng HTML nguyên khối. Nội dung seed trong repo phải biên soạn/kiểm duyệt độc lập theo mạch Bài 8–9, không bê nguyên câu/lời giải chưa kiểm chứng từ demo nếu chưa khớp giáo trình.

## Phạm vi Phase 1
- 4 mẫu Bài 8–9 như demo v3. Mỗi mẫu 2 ví dụ, tối thiểu 2 câu đục lỗ khác bối cảnh và từ vựng với ví dụ.
- Danh sách theo mục đích giao tiếp tiếng Việt, kèm dòng giải thích ngắn, mẫu câu và Romaji mẫu, biểu tượng trạng thái.
- Chi tiết 3 phần: (1) ý nghĩa và cách ghép Lego 3 khối gốc → bỏ đuôi cũ + gắn mảnh mới → câu hoàn chỉnh; (2) ví dụ có Romaji bật/tắt, nghe từng câu, chạm từ xem nghĩa; (3) lưu ý tránh sai.
- Ba chế độ chữ: Kana mặc định / Kanji+Kana / Kanji. Mảnh ghép ngữ pháp luôn để Kana, ghi chú rõ quy ước trên giao diện.
- Quiz đục lỗ: trộn vị trí đáp án, đáp án nhiễu không trùng đáp án đúng, ẩn Romaji khi hỏi, hiện Romaji và giải thích sau khi trả lời. Cơ chế trộn/chọn câu kiểm thử được bằng seed riêng cho test.

## SRS và lưu trữ
- Một lịch SRS cho mỗi mẫu, thang 1-3-7-14-30 ngày. Đúng lên bậc, ở 30 giữ nguyên. Sai hạ 30→7, 14→3, 7→3, 3→1, 1→1.
- Mẫu mới hoàn tất luyện từ chi tiết chốt mốc 1 ngày. Luyện thêm mẫu đã học từ chi tiết không nâng khống bậc. Chỉ phiên Ôn tập đến hạn mới nâng/hạ bậc.
- Chốt SRS một lần khi hoàn thành trọn phiên. Thoát giữa chừng, kể cả ở câu cuối sau khi đã chọn đáp án, không ghi kết quả phiên.
- Lưu bền trạng thái, bậc SRS và ngày đến hạn; tải lại trang vẫn còn. Dùng cơ chế lưu trữ hiện tại của web nếu phù hợp. Nếu chưa có namespace/key sạch cho grammar, thiếu schema_version hoặc xử lý dữ liệu hỏng, Lead nêu phương án mở rộng an toàn trong Spec trình Phong ở Cổng 1, không tự tạo khóa trùng lặp.
- Nút giả lập +1 ngày và đặt lại dữ liệu demo không đưa vào web thật; kiểm thử dùng seed riêng.
- Hàng đợi ôn rỗng hiển thị trạng thái rỗng rõ ràng, chuyển về Bài học được, không kẹt, không lỗi console.

## Ngoài phạm vi
AI giải thích/chấm câu tự do; gõ câu tự do; mở rộng quá Bài 8–9; thiết kế lại trang chủ hay luồng Từ vựng; bốn mục khung chờ còn lại; migration dữ liệu cũ.

## Quy trình
Lead đọc thư mục ticket, khảo sát web hiện tại, liệt kê tường minh `allowed_files` và `protected_paths` trong Spec/plan (protected gồm luồng Từ vựng đã nghiệm thu và các mục ngoài phạm vi), viết Spec hai lớp: lớp duyệt nhanh có danh mục luồng nghiệp vụ và sơ đồ trực quan từng luồng gồm điều kiện bắt đầu, rẽ nhánh, thay đổi dữ liệu/thời điểm ghi, ngoại lệ, acceptance liên quan. Dừng Cổng 1 chờ Phong duyệt Spec.

Sau Cổng 1 mới giao Builder trên nhánh feature riêng. Builder dự kiến Muse Ember trong OpenCode, Reviewer tạm họ GLM khác họ model; Lead preflight exact model ID trên máy, ghi model thực tế và fallback vào execution log. Lead đồng thời đo luồng trong `evidence/run-metrics.md`: thời gian/tool calls/quota từng chặng, acceptance đạt ngay lần đầu, lỗi Lead/Reviewer phát hiện, vòng sửa và nguyên nhân, thời gian chờ hai cổng tách khỏi active mins; không đo được ghi `UNVERIFIED`/`null`, không bịa token/cost. Nếu model chưa sẵn sàng hoặc trạng thái tiền điều kiện chưa khép, ghi rõ và dừng ở Cổng 1 chờ Phong. Dừng Cổng 2 chờ Phong nghiệm thu trước khi merge `develop`.

## Rủi ro
- Demo v3 chưa được Rika kiểm chứng độc lập; không tin số liệu tự báo.
- Dữ liệu 4 mẫu chỉ là thí điểm; cấu trúc phải mở rộng được cho bài sau mà không sửa lại luồng.
- TTS trình duyệt khác nhau theo thiết bị; lỗi nghe không được làm vỡ luồng học.
