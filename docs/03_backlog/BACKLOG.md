# Backlog — Tính năng Học từ vựng thí điểm

Phong duyệt lại phạm vi ngày 16/12/2026: H002–H004 hoàn thiện **tính năng Học từ vựng** và chạy thử Software Factory. Đây không phải hoàn thiện toàn bộ web demo; năm mục còn lại giữ khung chờ. Dữ liệu học cũ được phép reset, không migration/backup.

1. **H001 — Khởi tạo Software Factory/Orca & docs/specs nền** *(done)*
2. **H001b — Đồng bộ Factory Core 0.2.0-draft & AGENTS.md** *(done)*
   - Đã merge `develop` tại `7b9014602fa8d18a6c440b40a6ff67dff73930a6`; setup/verify PASS.
3. **H002 — Lõi dữ liệu + SRS tối thiểu**
   - Chuẩn hóa dữ liệu từ, localStorage schema mới, SRS module riêng và test ca chính.
   - Không migration/backup dữ liệu học cũ; chưa làm giao diện mới.
4. **H003 — Bài học + danh sách / Bottom Sheet / trang chi tiết / Cần ôn sớm**
5. **H004 — Buổi học 5 từ + Ôn tập tối đa 5 câu + nghiệm thu toàn luồng**
   - Kiểm tra trình duyệt thật mobile `390x844` và desktop `1280x800`.
   - Gộp nghiệm thu H005 cũ vào H004; không còn H005 riêng.

Một Spec cấp tính năng bao phủ H002–H004. Mỗi chặng dùng worktree/nhánh riêng, merge tuần tự vào `develop` sau verify/review kỹ thuật. Phong giữ Cổng 1 duyệt Spec và Cổng 2 nghiệm thu cuối; Lead không xin duyệt từng đầu việc nhỏ trong Spec đã chốt.
