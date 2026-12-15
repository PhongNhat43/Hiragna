# Backlog — Cụm retrofit H001–H005

Danh sách ngắn gọn và thứ tự ưu tiên của cụm retrofit **H001–H005** quanh module Học Từ vựng Phase 1 (đã được Phong duyệt ngày 15/12/2026). Chi tiết từng ticket nằm trong file ticket tương ứng; backlog không lặp lại lịch sử sửa lỗi.

1. **H001 — Khởi tạo Software Factory/Orca & docs/specs nền** *(in_review)*
   - Lock factory/kit đã pin, `setup-worktree.sh`, `verify.sh`, `.gitignore`, `AGENTS.md`/`CLAUDE.md` shim, context docs, Spec Phase 1 + SRS, backlog, ticket H001.
   - Không đổi hành vi app; đóng băng `docs/ai` legacy.

2. **H002 — Spec chi tiết, dữ liệu mẫu và SRS engine cho module Từ vựng Phase 1**
   - Chốt/khai báo rõ trạng thái, mốc chuyển ngày/múi giờ, quá hạn, giới hạn phiên, chống ghi trùng, cập nhật một lần theo kết quả cuối phiên và migration persistence theo [srs_engine.md](../02_specs/srs_engine.md).
   - Dữ liệu fake/mẫu do Rika/Gemini nháp rồi Phong duyệt, bao phủ các ca đã nêu trong [vocab_phase1.md](../02_specs/vocab_phase1.md).
   - **Ghi chú:** H002 **được phép tách thành H002a/H002b** nếu critique thấy quá lớn.

3. **H003 — Retrofit luồng Bài học / Ôn tập Phase 1**
   - Segmented Control **Bài học | Ôn tập** ở đầu màn, không tab Luyện tự do/tabbar dưới; buổi học 5 từ; phiên ôn tối đa 5 câu chỉ từ đã đến hạn trong phạm vi bài/trộn bài; Focus Mode; hiển thị số từ đến hạn trên mục Ôn tập (không banner nợ ôn).
   - Bám các điểm đã chốt trong [vocab_phase1.md](../02_specs/vocab_phase1.md) và [srs_engine.md](../02_specs/srs_engine.md); chi tiết triển khai cụ thể khai báo theo gói đã duyệt.

4. **H004 — Retrofit hiển thị từ & dữ liệu đã duyệt (danh sách, Bottom Sheet, trang chi tiết)**
   - Romaji ở danh sách/Bottom Sheet/trang chi tiết; quiz ẩn romaji, từ có Kanji hiện Kanji + Kana, feedback hiện lại romaji nhỏ/nhạt.
   - Bottom Sheet gọn đúng trường đã chốt; trang chi tiết đầy đủ, bỏ Từ liên quan/Flashcard lật thẻ; nút **Cần ôn sớm** cố định ở đáy; trường Hán Việt/On/Kun/nét chỉ hiện khi dữ liệu đã duyệt có thật, thiếu thì `null`/`incomplete` và ẩn gọn.

5. **H005 — Hoàn thiện tích hợp, kiểm chứng end-to-end & QA web luồng Từ vựng Phase 1**
   - Kiểm chứng hành vi thật trên browser theo kit `web-frontend` và `japanese-learning`, kiểm tra không phá module legacy, ghi evidence và verify toàn cụm A2; chi tiết phạm vi chốt theo critique/ticket H005.

> Ghi chú: H001–H005 chỉ là cụm retrofit Phase 1 quanh module Học Từ vựng, không phải toàn bộ roadmap sản phẩm Phase 1–5.
