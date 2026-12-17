# 03 — Kế hoạch thi công H004R

> Lead đã đọc đủ tài liệu ticket, thao tác trực tiếp demo v4 trên Chrome và khảo sát repo local. Dừng chờ Phong duyệt Cổng 1 trước khi tạo Builder.

## 1. Hiện trạng repo đã khảo sát

- **Base branch/commit:** `develop` @ `f23cfe9` (sau merge H004 `66cb431` và gói ticket `f8311a0`).
- **Trạng thái working tree:** sạch (`## develop...origin/develop`).
- **Code Học từ vựng hiện tại:** `src/vocabStudy.js` (1236 dòng) + `src/index.html` (`#vocab-shell`) + `src/style.css`. Bản H004 hiện tại hiển thị thẻ thông tin kèm quiz trên cùng màn hình (`#vocab-learn-card` + `#vocab-learn-quiz`), không có flashcard lật thẻ, không có Bottom Sheet/chi tiết giống demo v4.
- **Dữ liệu từ vựng hiện tại:** `src/vocabData.js` (655 dòng) gồm `VOCAB_DECKS` (Hiragana/Katakana chunk 5 ký tự) và `VOCAB_MINNA_LESSONS` (7 bài × 4 unit × 5–7 từ), tổng 361 mục `approved`, có `kana`, `romaji`, `example`, `usage`, `kanjiDetails` (`strokes`, `radical`, `meaning`). **Chưa có dữ liệu SVG thứ tự nét Kanji.**
- **Lưu trữ/SRS hiện tại:** `src/vocabSrs.js` + `src/vocabStorage.js` (`hiragna_vocab_state_v2`, thang `1/3/7/14/30`, hạ bậc `30→7, 14→3, 7→3, 3→1, 1→1`, `setEarlyReview` giữ mốc gốc, `pickReviewQueue` tối đa 5 từ đến hạn không bù, `commitLearnSession`/`commitReviewSession` idempotent). `node --test tests/vocab/vocab_srs.test.js` hiện pass **39/39**.
- **Phần H002/H003 tái sử dụng được:** toàn bộ `src/vocabData.js`, `src/vocabSrs.js`, `src/vocabStorage.js`, helper `speakJapanese` (`src/quiz.js`), khung 6 mục ở `mode-selection-screen`.
- **Phần H004 cũ bỏ qua hoặc thay thế:** thay thế phần UI/luồng Học từ vựng trong `src/vocabStudy.js`, block `#vocab-shell` trong `src/index.html` và CSS vocab trong `src/style.css` theo đúng cấu trúc/trải nghiệm demo v4.

## 2. Phương án tích hợp demo

- Giữ nguyên điểm vào từ menu 6 mục (`mode-selection-screen` → nút `← Menu` quay về menu chính); 5 mục còn lại giữ nguyên không chạm.
- Bên trong `#vocab-shell`, port nguyên cấu trúc màn hình, thứ tự thao tác và giao diện từ `references/hiragna_vocab_phase1_v4.html`:
  1. **Header + Segmented Control:** `Bài học | Ôn tập` (kèm badge số từ đến hạn), không tabbar dưới đáy, không có Luyện tập/Luyện tự do.
  2. **Tab Bài học:** giữ điều hướng 3 tầng của dữ liệu thật (Hiragana / Katakana / Minna 7 bài × 4 unit) nhưng card bài học, thanh tiến độ và thẻ "Tiếp tục bài đang học" bám giao diện demo v4.
  3. **Chi tiết bài/nhóm:** nút `Học tiếp X từ mới`, `Ôn tập bài này`, toggle `👁 Nghĩa` (ẩn/hiện nghĩa), chip lọc trạng thái (ẩn chip số lượng 0 gây nhiễu hoặc giữ gọn như demo), danh sách từ hiển thị mặt chữ + kana + romaji + icon trạng thái.
  4. **Bottom Sheet xem nhanh & Trang chi tiết từ:** chạm từ mở Bottom Sheet (`Nghe`, `Xem chi tiết`); trang chi tiết có ví dụ, cách dùng, Kanji cấu thành, `Xem lại Flashcard` (modal 1 thẻ) và `Cần ôn sớm` (gọi `setEarlyReview`).
  5. **Buổi học 5 từ (Focus Mode):**
     - Pha 1: Flashcard lật thẻ (mặt trước chỉ có mặt chữ + nút Nghe, không lộ nghĩa/romaji), lật thẻ mới hiện kana/romaji/nghĩa/ví dụ, chọn `Chưa nhớ` / `Đã nhớ`, có nút `Hoàn tác`.
     - Pha 2: Kiểm tra ngay 2 vòng theo demo (`jp2vi` / `listen2jp` ở vòng 1, `vi2jp` ở vòng 2; dùng `vocabSrs.buildQuestion` để đảm bảo nhiễu 3 tầng không lộ đáp án/không trùng nghĩa); câu sai lặp lại cuối buổi và đổi dạng/vị trí đáp án.
     - Pha 3: Tổng kết buổi học + `commitLearnSession` một lần duy nhất khi hoàn tất; thoát giữa buổi hủy draft, không ghi tiến độ/SRS.
  6. **Tab Ôn tập & Phiên ôn (Focus Mode):** chọn `Ôn trộn các bài đã học` hoặc `Ôn theo bài`, câu hỏi kiểm tra ngay có feedback đúng/sai và tổng kết cuối phiên qua `commitReviewSession` (chờ Phong chốt điểm khác biệt bù từ/số câu ở mục 7).

## 3. Allowed files

Builder chỉ được phép sửa các file sau:
- `src/index.html` — cập nhật cấu trúc DOM bên trong `#vocab-shell` (giữ nguyên thứ tự `<script>` và các màn hình ngoài `#vocab-shell`).
- `src/style.css` — cập nhật CSS cho luồng `#vocab-shell` khớp demo v4 (mobile 390px và desktop), không phá CSS các màn hình legacy/5 mục còn lại.
- `src/vocabStudy.js` — viết lại luồng UI/tương tác Học từ vựng theo demo v4, nối với `vocabData.js`, `vocabSrs.js`, `vocabStorage.js`.
- `tests/vocab/vocab_srs.test.js` — chỉ bổ sung test nếu cần cho helper mới (không xóa/nới lỏng 39 test hiện có).
- `tickets/H004R-vocab-demo-parity/execution-log.md` — ghi mốc thi công của Builder.
- `tickets/H004R-vocab-demo-parity/evidence/*` — lưu ảnh chụp web thật và output verify.

## 4. Protected paths

Không được sửa trong ticket này:
- `tickets/H004R-vocab-demo-parity/references/hiragna_vocab_phase1_v4.html` (nguồn chuẩn đóng băng).
- `scripts/verify.sh`, `scripts/setup-worktree.sh`, `.factory/lock.json`, `.factory/runtime/**`.
- `AGENTS.md`, `CLAUDE.md`, `docs/**` (trừ khi Phong duyệt đổi Spec).
- `src/quiz.js`, `src/progress.js`, `src/hiraganaData.js`, `src/numberData.js`, `src/numberTrainer.js`, `src/dailyLesson.js`, `src/lessonsData.js` (các module ngoài phạm vi / legacy).
- `src/vocabData.js`, `src/vocabSrs.js`, `src/vocabStorage.js` (trừ khi Phong duyệt mở rộng sau Cổng 1).

## 5. Các bước thi công

1. Phong duyệt Cổng 1 và chốt 3 điểm chưa rõ ở mục 7.
2. Tạo worktree `new-child` và branch `feature/h004r-vocab-demo-parity` từ `develop`.
3. Giao Builder (OpenCode Go) triển khai UI/luồng `#vocab-shell` trong `src/index.html`, `src/style.css`, `src/vocabStudy.js` bám demo v4 và `vocabSrs.js`.
4. Chạy `node --test tests/vocab/vocab_srs.test.js` và `./scripts/verify.sh`.
5. Lead tự mở web thật trên trình duyệt (kích thước mobile `390x844` và desktop), thao tác toàn bộ luồng từ danh sách bài đến tổng kết & ôn tập, chụp đủ ảnh vào `evidence/`.
6. Đối chiếu từng tiêu chí trong `02-acceptance.md` và trình Phong duyệt Cổng 2.

## 6. Kiểm chứng

- **Lệnh test/verify:** `node --test tests/vocab/vocab_srs.test.js` và `./scripts/verify.sh` (và `./scripts/setup-worktree.sh --verify` nếu cần).
- **Cách chạy web thật:** phục vụ thư mục repo qua HTTP local (ví dụ `python3 -m http.server`) và mở `src/index.html` trên trình duyệt thật (Chrome).
- **Kích thước màn hình kiểm tra:** Mobile `390x844` và Desktop (`1280x800`).
- **Dữ liệu seed cho từ đã học/đến hạn/Cần ôn sớm:** seed state hợp lệ vào `localStorage["hiragna_vocab_state_v2"]` (hoặc học xong 1 buổi 5 từ rồi lùi `dueDateKey` về hôm qua) để kiểm tra thật màn Ôn tập, quá hạn và Cần ôn sớm.
- **Evidence sẽ lưu:** đủ ảnh các màn hình theo `evidence/README.md`, output test/verify và bảng đối chiếu điểm giống/lệch demo.

## 7. Rủi ro và điểm cần Phong quyết

- **Rủi ro:**
  1. `vocabData.js` chưa có dữ liệu SVG thứ tự nét Kanji (`KANJI_STROKES`), nên nút `Xem nét viết` không có đường nét SVG cho 361 từ thật.
  2. Demo v4 có một số quy tắc SRS lệch nhẹ với `02-acceptance.md` và `vocabSrs.js` đã test (chi tiết ở dưới).
  3. Cần giữ điều hướng 3 tầng (Hiragana / Katakana / Minna) của dữ liệu thật thay vì 3 bài phẳng như demo v4.
- **Điểm chưa rõ cần Phong quyết tại Cổng 1:**
  1. **Phiên ôn tập (bù từ vs không bù):** Demo v4 bù thêm từ chưa đến hạn để đủ 10 câu; `02-acceptance.md` và `vocabSrs.js` quy định **tối đa 5 từ đến hạn, không bù từ chưa đến hạn**. Chọn phương án nào?
  2. **Xem nét Kanji:** Khi `vocabData.js` chưa có SVG nét viết, hiển thị số nét + bộ thủ + nghĩa + từ ghép và thông báo chưa có SVG nét vẽ (hay ẩn nút `Xem nét viết`)?
  3. **Nút tiện ích ⚙️ (`+1 ngày` / `Reset`) trong demo v4:** Bỏ hẳn trên web thật hay giữ nút Reset dữ liệu học từ vựng?
- **Đề xuất của Lead:**
  1. Giữ đúng `02-acceptance.md` & `vocabSrs.js`: phiên ôn tối đa 5 từ đến hạn, **không bù** từ chưa đến hạn; giữ nguyên giao diện tab Ôn tập giống demo v4.
  2. Ở trang chi tiết Kanji, hiển thị đầy đủ số nét, bộ thủ, nghĩa, từ ghép có thật; với nút `Xem nét viết`, mở modal hiển thị thông tin nét + bộ thủ và ghi rõ "Chưa có hình minh họa nét vẽ SVG cho chữ này" (không bịa SVG).
  3. Ẩn nút ⚙️ `+1 ngày` trên web thật (tránh lộ công cụ test cho người dùng); việc test mốc ngày thực hiện bằng seed `localStorage` khi QA.
