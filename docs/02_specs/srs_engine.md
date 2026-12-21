# Spec: SRS Engine — Học Từ Vựng Phase 1

- **Phiên bản Spec:** `1.0.0`
- **Trạng thái:** `approved` — Phong đã chốt ngày 15/12/2026; không bàn lại nghiệp vụ.
- **Project:** Hiragna
- **Liên quan:** [Học Từ Vựng Phase 1](vocab_phase1.md), [Decisions Log](../01_context/decisions_log.md)

## 1. Phạm vi

Các quy tắc SRS đã được Phong chốt cho module Học Từ vựng Phase 1. H001 chỉ ghi nhận Spec; **không sửa code**, không đổi persistence trong H001.

## 2. Quy tắc đã chốt

### 2.1. Thang ôn

- Thang ôn: **1 / 3 / 7 / 14 / 30 ngày**.

### 2.2. Hạ bậc khi trả lời sai

| Mốc hiện tại | Mốc sau khi sai |
| :--- | :--- |
| 30 ngày | 7 ngày |
| 14 ngày | 3 ngày |
| 7 ngày | 3 ngày |
| 3 ngày | 1 ngày |
| 1 ngày | 1 ngày |

- Tức: `30→7`, `14→3`, `7→3`, `3→1`, `1→1`.

### 2.3. Cần ôn sớm

- **Cần ôn sớm giữ nguyên mốc SRS.**
- Khi làm bài ôn sớm: **đúng không tăng bậc sớm**, **sai mới hạ bậc** theo bảng tại mục 2.2.

### 2.4. Cần ôn sớm với từ Thuộc lòng

- Từ ở trạng thái **Thuộc lòng** khi được chọn **Cần ôn sớm**:
  - được đưa vào hàng đợi **Hôm nay**;
  - trả lời **đúng**: giữ trạng thái **Thuộc lòng**;
  - trả lời **sai**: hạ về mốc **7 ngày**.

## 3. Những gì Spec H002 bắt buộc phải khai báo rõ

H002 phải khai báo đầy đủ, tường minh trong Spec/thiết kế trước khi thi công (không được bỏ trống hoặc để code tự suy diễn):

1. **Trạng thái học:** danh sách trạng thái, định nghĩa, trạng thái ban đầu, điều kiện chuyển trạng thái khi đúng/sai, điều kiện/định nghĩa **Thuộc lòng** và **học lại**/`lapse`.
2. **Mốc chuyển ngày/múi giờ:** cách xác định “hôm nay”, mốc chuyển ngày và múi giờ dùng tính đến hạn.
3. **Quá hạn:** định nghĩa và cách xử lý mục quá hạn khi vào phiên ôn/trả lời.
4. **Giới hạn phiên:** phiên ôn tối đa 5 câu (chỉ từ đã đến hạn trong phạm vi bài/trộn bài, không bù từ chưa đến hạn); hàng đợi Hôm nay; các giới hạn liên quan khác.
5. **Chống ghi trùng:** cơ chế đảm bảo một lượt trả lời/buổi ôn không bị ghi nhiều lần, không nhảy bậc hai lần.
6. **Cập nhật một lần theo kết quả cuối phiên:** thời điểm và cách ghi nhận kết quả cuối phiên (không cập nhật rải rác làm lệch mốc SRS).
7. **Tách dữ liệu & migration:** cấu trúc lưu trữ, schema version/backup/migration nếu có, đảm bảo giữ được dữ liệu/progress hiện tại và không phá module legacy.

> Các giá trị/chi tiết triển khai của những mục trên **chưa được chốt trong H001**; H002 phải chốt và ghi vào Spec trước khi thi công, chỉ được triển khai trong khuôn khổ các quy tắc tại mục 2 và [vocab_phase1.md](vocab_phase1.md).

## 4. Đối chiếu code hiện tại (chưa đạt Spec mới)

- `src/vocabStudy.js` hiện dùng `VOCAB_SRS_INTERVALS = [1, 3, 7, 14, 30]`; khi đúng tăng bậc tới mốc kế tiếp; khi sai đặt `intervalDays = 0` và hẹn ôn lại sau 10 phút (`VOCAB_SRS_WRONG_DELAY_MS`).
- `vsToggleDifficult()` đặt `dueAt = Date.now()` cho từ khó; `vsUpdateSRS()` cập nhật SRS ngay trong lúc học/luyện và gọi `updateItemStat()` mỗi lần trả lời.
- Các điểm trên **chưa đạt** quy tắc hạ bậc, Cần ôn sớm giữ mốc, Thuộc lòng/cập nhật kết quả cuối phiên, mốc ngày/chống ghi trùng của Spec này. H001 **không sửa** các file này; việc retrofit thuộc H002 trở đi.

## 5. Tiêu chí nghiệm thu (cho H002+)

- [ ] Thang ôn đúng `1/3/7/14/30` ngày.
- [ ] Sai hạ bậc đúng bảng `30→7`, `14→3`, `7→3`, `3→1`, `1→1`.
- [ ] Cần ôn sớm giữ nguyên mốc SRS; đúng không tăng bậc sớm; sai mới hạ bậc.
- [ ] Cần ôn sớm với từ Thuộc lòng: vào hàng đợi Hôm nay; đúng giữ Thuộc lòng; sai hạ về 7 ngày.
- [ ] Spec H002 khai báo rõ trạng thái, mốc chuyển ngày/múi giờ, quá hạn, giới hạn phiên, chống ghi trùng và cập nhật một lần theo kết quả cuối phiên, có test kiểm chứng.

## 6. Giả định & câu hỏi mở

- Không có câu hỏi mở nào làm thay đổi quy tắc mục 2.
- Chi tiết còn thiếu được H002 tự khai báo theo mục 3 và trình duyệt theo cổng quy trình; H001 không tự bịa giá trị cụ thể.
