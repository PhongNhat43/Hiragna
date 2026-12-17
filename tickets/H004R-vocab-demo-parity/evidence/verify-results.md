# Kết quả kiểm chứng H004R

- Ngày kiểm chứng: 2026-12-17
- Nhánh / worktree: `feature/h004r-vocab-demo-parity` (`h004r-vocab-demo-parity`)
- Builder: OpenCode Go (`opencode-go/mimo-v2.6-flash`), commit `c3f8e2d`

## 1. Test tự động & Verify Factory

- `node --test tests/vocab/vocab_srs.test.js`: **39/39 pass** (0 fail, 0 skipped).
- `./scripts/verify.sh`: **PASSED** (lock.json hợp lệ, `setup-worktree.sh --verify` PASSED, không track runtime/evidence/env, link markdown hợp lệ).

## 2. Kiểm tra trình duyệt thật (Chrome headless + HTTP local)

- Kích thước kiểm tra: Mobile `390x844` và Desktop `1280x800`.
- Lỗi console / exception: **0**.
- Luồng đã thao tác trực tiếp:
  1. Menu 6 mục → `1. Học từ vựng` → Segmented Control `Bài học | Ôn tập` (không tabbar dưới đáy, không Luyện tập/Luyện tự do).
  2. Điều hướng 3 tầng (Hiragana / Katakana / Minna 7 bài × 4 nhóm) → Chi tiết bài/nhóm.
  3. Chạm từ mở Bottom Sheet đủ trường (mặt chữ, kana, romaji, nghĩa, loại từ, trạng thái, `Nghe`, `Xem chi tiết`).
  4. Trang chi tiết từ: ví dụ, cách dùng, Kanji cấu thành, nút `Thông tin nét` (hiển thị số nét/bộ thủ/nghĩa thật + ghi rõ chưa có SVG nét vẽ), `Xem lại Flashcard`, `Cần ôn sớm` cố định đáy màn hình.
  5. Buổi học 5 từ: Flashcard mặt trước không lộ nghĩa/romaji, lật thẻ mới hiện kana/romaji/nghĩa/ví dụ, `Đã nhớ` / `Chưa nhớ`, `Hoàn tác thẻ trước` hoạt động.
  6. Kiểm tra ngay: 2 vòng câu hỏi từ `vocabSrs.buildQuestion`, feedback đúng/sai rõ ràng, tổng kết buổi học lưu tiến độ qua `commitLearnSession`.
  7. Tải lại trang giữ nguyên tiến độ trong `localStorage["hiragna_vocab_state_v2"]`.
  8. Tab `Ôn tập` & Phiên ôn: tối đa 5 từ đến hạn/Cần ôn sớm, không bù từ chưa đến hạn, `commitReviewSession` cập nhật SRS.

## 3. Điểm khác biệt có chủ đích so với demo v4 (đã chốt tại Cổng 1)

1. **Ôn tập không bù từ chưa đến hạn:** tối đa 5 từ đến hạn/Cần ôn sớm (demo v4 bù thêm từ chưa đến hạn lên 10 câu).
2. **Kanji `Thông tin nét`:** hiển thị số nét/bộ thủ/nghĩa thật và ghi chú chưa có SVG nét vẽ, không bịa SVG.
3. **Bỏ nút tiện ích demo ⚙️ (`+1 ngày` / `Reset`):** không đưa vào web thật.
4. **Cấu trúc 3 tầng & nhãn trạng thái thật:** giữ 3 tầng Hiragana/Katakana/Minna để truy cập đủ 361 từ thật; giữ 3 nhãn trạng thái SRS thật (`Chưa học`, `Đang học`, `Thuộc lòng`) + huy hiệu `Ôn hôm nay`; đề quiz ẩn romaji theo contract `JL-QIZ-01`.
