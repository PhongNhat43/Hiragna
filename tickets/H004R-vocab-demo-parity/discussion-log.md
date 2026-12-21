# Discussion Log — H004R

Mọi trao đổi làm thay đổi phạm vi, nghiệp vụ, Allowed files, protected paths hoặc tiêu chí nghiệm thu phải ghi tại đây trước khi thi công tiếp. Chat chỉ thông báo ngắn.

## 2026-12-17 — Phong chốt hướng sửa

- H004 cũ không đạt kỳ vọng vì tính năng chính không giống demo đã thống nhất và không tìm thấy flashcard.
- Dừng update Software Factory Core.
- Sửa sản phẩm trước bằng ticket H004R.
- Demo v4 trong `references/` là nguồn chuẩn.
- Bỏ Luyện tập/Luyện tự do khỏi luồng Học từ vựng.
- Mỗi ticket được quy hoạch thành một thư mục chứa nội dung, tài liệu tham chiếu, log và evidence.

## Lead ghi ý hiểu/bất đồng tại đây

- **Ý hiểu:**
  - H004R làm lại toàn bộ UI và luồng thao tác của module Học từ vựng (`#vocab-shell` trong `src/index.html`, `src/style.css`, `src/vocabStudy.js`) theo chuẩn trải nghiệm `references/hiragna_vocab_phase1_v4.html`, nối với dữ liệu thật (`src/vocabData.js`) và engine SRS/storage hiện có (`src/vocabSrs.js`, `src/vocabStorage.js`).
  - Điểm vào vẫn từ menu 6 mục (`mode-selection-screen`), có nút `← Menu` quay lại; 5 mục còn lại và các module legacy không đổi.
  - Phải giữ nguyên 2 pha của buổi học: Flashcard lật thẻ (mặt trước không lộ nghĩa/romaji, có `Hoàn tác`) → Kiểm tra ngay (câu sai lặp cuối buổi đổi dạng/vị trí đáp án) → Tổng kết mới `commitLearnSession`.
- **Bất đồng hoặc điều kiện (so sánh demo v4 với `02-acceptance.md` và repo thật):**
  1. *Bù từ trong Ôn tập:* Demo v4 bù thêm từ chưa đến hạn để đủ 10 câu (`startReviewExercise`), nhưng `02-acceptance.md` (mục E) và `vocabSrs.js` (`pickReviewQueue`) yêu cầu **không bù từ chưa đến hạn**, giới hạn 5 câu đến hạn.
  2. *Xem nét Kanji:* Demo v4 có SVG đường nét cho 14 Kanji mẫu; `src/vocabData.js` chưa có dữ liệu SVG nét viết (chỉ có số nét, bộ thủ, nghĩa). Không thể bịa SVG cho toàn bộ Kanji thật trong phạm vi ticket này.
  3. *Cần ôn sớm & nhãn trạng thái:* Demo v4 ghi đè `dueInDays = 0` khi bấm Cần ôn sớm và dùng ngưỡng 30 ngày cho `Đã vững ★`; `02-acceptance.md` và `vocabSrs.js` giữ nguyên mốc gốc trước khi trả lời và dùng ngưỡng `>= 14 ngày` cho `Thuộc lòng`.
  4. *Cấu trúc bài học:* Demo v4 có 3 bài phẳng; dữ liệu thật có 3 tầng (Hiragana / Katakana / Minna 7 bài × 4 unit). Cần giữ 3 tầng chọn bài để truy cập đủ 361 mục thật nhưng giữ giao diện card/chi tiết bài giống demo v4.
- **Rủi ro:**
  - Nếu ép khớp 100% logic bù từ 10 câu của demo v4 sẽ vi phạm `02-acceptance.md` và làm hỏng contract/unit test `vocab_srs.test.js` (39/39 đang pass).
  - Thiếu dữ liệu SVG nét Kanji thật nên trải nghiệm modal `Xem nét viết` không thể vẽ animation từng nét như demo v4 nếu không có nguồn dữ liệu SVG đã duyệt.
- **Điểm cần Phong quyết (chờ duyệt Cổng 1):**
  1. Tab Ôn tập: giữ đúng `02-acceptance.md` (tối đa 5 từ đến hạn, **không bù** từ chưa đến hạn) hay theo demo v4 (bù tối đa 10 câu)? *(Đề xuất Lead: giữ không bù theo `02-acceptance.md` & `vocabSrs.js`)*.
  2. Modal `Xem nét viết` Kanji: hiển thị số nét/bộ thủ/nghĩa thật và ghi rõ chưa có dữ liệu SVG vẽ nét (hay ẩn nút `Xem nét viết`)? *(Đề xuất Lead: mở modal hiển thị số nét/bộ thủ + ghi chú chưa có SVG)*.
  3. Nút ⚙️ (`+1 ngày` / `Reset demo`) ở góc trên demo v4: bỏ trên web thật hay giữ nút Reset? *(Đề xuất Lead: ẩn nút `+1 ngày` trên web thật)*.

## 2026-12-17 10:08 — Phong duyệt Cổng 1

Phong duyệt kế hoạch trong `03-implementation-plan.md` theo đề xuất của Lead, kèm các điều kiện sau:

1. **Ôn tập:** tối đa 5 từ đến hạn/Cần ôn sớm, không bù từ chưa đến hạn để đủ 10 câu như demo v4.
2. **Kanji:** hiển thị số nét, bộ thủ, nghĩa và từ ghép thật; ghi rõ chưa có SVG nét vẽ, không bịa dữ liệu. Khi chưa vẽ được từng nét, nhãn nút là `Thông tin nét`, không dùng `Xem nét viết`.
3. **Nút tiện ích demo:** bỏ `+1 ngày` và Reset khỏi web thật; QA dùng dữ liệu seed riêng.
4. **Bottom Sheet:** phải đủ mặt chữ, kana, romaji, nghĩa, loại từ, trạng thái, `Nghe` và `Xem chi tiết` như `02-acceptance.md`, không rút gọn hơn demo.
5. **Cần ôn sớm:** nút ở trang chi tiết cố định đáy màn hình như demo.
6. **Model Builder:** Lead ghi rõ model Builder vào `execution-log.md` trước khi tạo worker; không dùng MiMo Flash free cho ticket A2 này.

Sau quyết định này, Lead được tạo worktree/branch `feature/h004r-vocab-demo-parity` từ `develop` và giao Builder thi công trong Allowed files. Mọi thay đổi phạm vi vẫn phải cập nhật thư mục ticket trước. Chưa merge `develop`/`main` trước Cổng 2.
