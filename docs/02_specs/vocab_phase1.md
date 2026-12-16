# Spec: Học Từ Vựng Phase 1

- **Phiên bản Spec:** `1.0.0`
- **Trạng thái:** `approved` — Phong đã chốt ngày 15/12/2026; không bàn lại nghiệp vụ.
- **Project:** Hiragna
- **Liên quan:** [SRS Engine](srs_engine.md), [Architecture](../01_context/architecture.md), [Decisions Log](../01_context/decisions_log.md)

## 1. Tóm tắt

Retrofit module **Học Từ vựng** của Hiragna theo Phase 1 trên nền app hiện có: giữ repo/lịch sử, `src/` chạy được, GitHub Pages, khung 6 mục, dữ liệu Minna/Kanji/TTS và thay dần module Từ vựng. Tài liệu này chỉ ghi các điểm Phong đã chốt trong Spec Phase 1 bản `1.0.0`; H001 không tự bổ sung chi tiết nghiệp vụ chưa chốt.

## 2. Hành vi đã chốt

### 2.1. Điều hướng & phạm vi luyện

- Không có tab **Luyện tự do** trong luồng Từ vựng.
- Không có tabbar dưới.
- Đầu màn có **Segmented Control: Bài học | Ôn tập**.
- Ôn tập là bài tập theo bài hoặc trộn bài; SRS chạy ngầm.
- Không luyện riêng từ điểm yếu.

### 2.2. Hiển thị romaji, Kanji/Kana và phản hồi quiz

- Romaji hiển thị ở danh sách, Bottom Sheet và trang chi tiết.
- Quiz **ẩn romaji**; từ có Kanji hiển thị **Kanji + Kana**.
- Feedback sau trả lời hiện lại romaji cỡ nhỏ/nhạt.

### 2.3. Bottom Sheet từ vựng

- Bottom Sheet gọn gồm: mặt chữ, Kana, Romaji, nút loa, nghĩa, loại từ (cỡ nhỏ), biểu tượng trạng thái.
- Không hiển thị ví dụ và không hiển thị Hán Việt trong Bottom Sheet.

### 2.4. Trang chi tiết từ

- **“Xem chi tiết”** mở trang đầy đủ gồm: Hán Việt, ví dụ, cách dùng, Kanji/nét khi dữ liệu đã duyệt có thật.
- Phase 1 **bỏ Từ liên quan** và **Flashcard lật thẻ** ở trang chi tiết.
- Nút **Cần ôn sớm** cố định ở đáy trang chi tiết.

### 2.5. Buổi học & phiên ôn

- Buổi học mới: **5 từ**.
- Phiên ôn: tối đa **5 câu**, chỉ lấy từ **đã đến hạn** trong phạm vi bài hoặc trộn bài.
- Không bù từ chưa đến hạn vào phiên ôn.

### 2.6. Focus Mode

- Focus Mode chỉ ẩn Segmented Control khi đang học/ôn.
- Không ẩn Segmented Control ở trang chi tiết.

### 2.7. Hàng đợi Hôm nay & nợ ôn

- Phase 1 chưa làm banner nợ ôn.
- Chỉ hiển thị số từ đến hạn trên mục Ôn tập.
- Cần ôn sớm với từ Thuộc lòng: đưa vào hàng đợi Hôm nay; đúng giữ Thuộc lòng; sai hạ về mốc 7 ngày (chi tiết tại [srs_engine.md](srs_engine.md)).

### 2.8. Dữ liệu Phase 1

- Dữ liệu fake/mẫu do Rika/Gemini nháp rồi Phong duyệt.
- Phải đủ bao phủ:
  - từ có Kanji;
  - từ thuần Kana;
  - reading cũ trộn kana/romaji;
  - ca thiếu Hán Việt/nét.
- Không ép một golden subset cố định.
- Hán Việt / On / Kun / stroke order chỉ hiển thị khi dữ liệu đã duyệt có thật; thiếu thì biểu diễn `null`/`incomplete` và ẩn gọn, không bịa.

## 3. Ranh giới & Non-goals

- **Trong phạm vi:** luồng Học Từ vựng Phase 1 và các yêu cầu hiển thị/dữ liệu nêu trên trong cụm retrofit H001–H005.
- **Ngoài phạm vi (Non-goals) Phase 1:**
  - Tab Luyện tự do; tabbar dưới.
  - Luyện riêng từ điểm yếu.
  - Từ liên quan; Flashcard lật thẻ ở trang chi tiết.
  - Banner nợ ôn.
  - Bịa dữ liệu Hán Việt/On/Kun/stroke order khi chưa có bản đã duyệt.
- **Không thay đổi:** hành vi app legacy ngoài module Từ vựng khi chưa có ticket riêng; H001 không sửa `src/**`, `index.html`, dữ liệu học hay localStorage schema.

## 4. Trường hợp biên & dữ liệu thiếu

- **Từ có Kanji:** hiển thị Kanji + Kana; quiz ẩn romaji; chỉ hiện Hán Việt/On/Kun/nét khi dữ liệu đã duyệt có thật.
- **Từ thuần Kana:** không có trường Kanji/Hán Việt; hiển thị gọn theo dữ liệu thật, không bịa Kanji.
- **Reading cũ trộn kana/romaji:** cần được xử lý/chuẩn hóa theo dữ liệu Phase 1 đã duyệt; không tự suy diễn thêm ngoài dữ liệu.
- **Thiếu Hán Việt/nét:** đánh dấu `null`/`incomplete` và ẩn gọn trên UI; không hiển thị giả.
- **Không có từ đến hạn:** phiên ôn không bù từ chưa đến hạn (chi tiết trạng thái/rỗng do H002 khai báo theo [srs_engine.md](srs_engine.md)).

## 5. Tiêu chí nghiệm thu (cho các ticket retrofit H002+)

- [ ] Luồng Từ vựng chỉ còn **Bài học | Ôn tập** ở đầu màn, không tab Luyện tự do, không tabbar dưới.
- [ ] Ôn tập theo bài hoặc trộn bài, SRS chạy ngầm, không luyện riêng từ điểm yếu.
- [ ] Romaji hiện ở danh sách/Bottom Sheet/trang chi tiết; quiz ẩn romaji; từ có Kanji hiện Kanji + Kana; feedback hiện lại romaji nhỏ/nhạt.
- [ ] Bottom Sheet đúng các trường gọn và không có ví dụ/Hán Việt.
- [ ] Trang chi tiết có Hán Việt/ví dụ/cách dùng/Kanji-nét khi dữ liệu đã duyệt có thật; bỏ Từ liên quan và Flashcard lật thẻ; nút Cần ôn sớm cố định ở đáy.
- [ ] Buổi học 5 từ; phiên ôn tối đa 5 câu, chỉ từ đến hạn trong phạm vi bài/trộn bài, không bù từ chưa đến hạn.
- [ ] Focus Mode chỉ ẩn Segmented Control khi học/ôn, không ẩn ở trang chi tiết.
- [ ] Không có banner nợ ôn; chỉ hiện số từ đến hạn trên mục Ôn tập.
- [ ] Dữ liệu mẫu bao phủ đủ 4 nhóm ca và được Phong duyệt; không ép golden subset cố định; trường thiếu dùng `null`/`incomplete` và ẩn gọn.
- [ ] Cần ôn sớm với từ Thuộc lòng đúng luồng đã chốt trong [srs_engine.md](srs_engine.md).

## 6. Yêu cầu kiểm chứng

- H001: chỉ kiểm chứng tài liệu/tồn tại/link/verify factory; không kiểm thử hành vi app.
- H002+: bổ sung test/QA cho dữ liệu, logic SRS/phiên ôn và kiểm tra thực tế trên browser theo `web-frontend` kit (`qa_checklist.md`, `verify/README.md`) và `japanese-learning` kit (`qa_checklist.md`).

## 7. Giả định & nội dung chưa chốt

- Các chi tiết triển khai cụ thể (schema dữ liệu, tên trường, trạng thái SRS, mốc ngày/múi giờ, quá hạn, chống ghi trùng, migration storage, dạng quiz/đáp án nhiễu...) **chưa được quyết trong H001**; H002 và các ticket sau phải khai báo rõ miễn không trái các điểm đã chốt ở mục 2 và [srs_engine.md](srs_engine.md).
- Không dùng các chi tiết chưa được Phong chốt hoặc chưa đối chiếu Spec gốc làm chuẩn hành vi.
