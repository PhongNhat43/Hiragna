# Discussion log H007

- 17/12/2026: Phong khá thích bộ khung demo lego v2, giao Rika trao đổi với Gemini về lỗi, điểm cải thiện, ưu/khuyết điểm để đưa ra bản demo hoàn thiện.
- Rika kiểm chứng v2: đáp án đúng luôn ở lựa chọn đầu 6/6; 5/6 quiz lặp câu ví dụ; không lưu tiến độ thật; SRS sai mốc và ghi từng câu; danh sách thiếu giải thích; chế độ Kanji lẫn Kana; nội dung còn hở; hình Lego chưa rõ 3 khối.
- Gemini agree 7/8 điểm, agree with condition chế độ Kanji (mảnh ghép ngữ pháp luôn Kana), bổ sung luyện từ chi tiết không nâng khống SRS, xuất demo v3. Rika chưa kiểm chứng độc lập mã v3.
- Phong đồng ý bản demo v3, giao Rika bàn với Gemini thống nhất nội dung ticket mới vào thư mục ticket Hiragna để Lead đọc, viết Spec và ghép vào web hiện tại.
- Rika–Gemini thống nhất nội dung ticket H007: Gemini agree mục 1, 2, 5, 6, 8; agree with condition mục 3 (seed kiểm duyệt độc lập), 4 (phương án lưu trữ/schema trình Cổng 1 nếu cơ chế hiện tại chưa đủ), 7 (ghi trạng thái/fallback model, dừng Cổng 1 nếu tiền điều kiện chưa sẵn sàng). Gemini bổ sung: định nghĩa trạng thái phiên/thoát câu cuối, trạng thái rỗng, allowed_files/protected_paths tường minh, trộn đáp án kiểm thử được bằng seed. Không còn bất đồng cần Phong quyết ở mức nội dung ticket.
