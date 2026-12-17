# Backlog — Tính năng Học từ vựng thí điểm

Phong duyệt lại phạm vi ngày 16/12/2026: H002–H004 hoàn thiện **tính năng Học từ vựng** và chạy thử Software Factory. Đây không phải hoàn thiện toàn bộ web demo; năm mục còn lại giữ khung chờ. Dữ liệu học cũ được phép reset, không migration/backup.

1. **H001 — Khởi tạo Software Factory/Orca & docs/specs nền** *(done)*
2. **H001b — Đồng bộ Factory Core 0.2.0-draft & AGENTS.md** *(done)*
   - Đã merge `develop` tại `7b9014602fa8d18a6c440b40a6ff67dff73930a6`; setup/verify PASS.
3. **H002 — Lõi dữ liệu + SRS tối thiểu** *(done)*
   - Chuẩn hóa dữ liệu từ, localStorage schema mới, SRS module riêng và test ca chính.
   - Không migration/backup dữ liệu học cũ; chưa làm giao diện mới.
4. **H003 — Bài học + danh sách / Bottom Sheet / trang chi tiết / Cần ôn sớm** *(done)*
   - Đã merge `develop` tại `8a84a40`.
5. **H004 — Buổi học 5 từ + Ôn tập tối đa 5 câu + nghiệm thu toàn luồng** *(bị thay thế, chưa nghiệm thu)*
   - Kiểm tra trình duyệt thật mobile `390x844` và desktop `1280x800`.
   - Gộp nghiệm thu H005 cũ vào H004; không còn H005 riêng.
   - Không đạt nghiệm thu Cổng 2 và được thay thế bởi H004R; merge `feature/h004` tại `66cb431` chỉ để chốt trạng thái, không phải nghiệm thu sản phẩm.
6. **H004R — Học từ vựng giống demo v4** *(done, đã merge `develop`)*
   - Đã nghiệm thu Cổng 2 và merge `develop` tại `e5573ecde89a970279cdd2862dbe392acdef4e6c`.
   - Demo v4 là chuẩn trải nghiệm; giữ đúng 39 test SRS; branch/worktree đã dọn sau merge.
7. **H006 — Đồng bộ Software Factory Core 0.3.0-draft vào Hiragna** *(todo)*
   - Pin Core `0.3.0-draft` tại `5f9ed489663fb44aa374e645bdc6ecbaa2b7a12e`; bổ sung `adapters_bundle_sha256` và runtime `adapters/`.
   - Cập nhật `scripts/setup-worktree.sh`, `scripts/verify.sh`, `AGENTS.md` theo chuẩn Core v0.3; không sửa tính năng.

Một Spec cấp tính năng bao phủ H002–H004. Mỗi chặng dùng worktree/nhánh riêng, merge tuần tự vào `develop` sau verify/review kỹ thuật. Phong giữ Cổng 1 duyệt Spec và Cổng 2 nghiệm thu cuối; Lead không xin duyệt từng đầu việc nhỏ trong Spec đã chốt.
