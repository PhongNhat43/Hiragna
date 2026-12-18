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
7. **H006 — Đồng bộ Software Factory Core 0.3.0-draft vào Hiragna** *(done)*
   - Pin Core `0.3.0-draft` tại `5f9ed489663fb44aa374e645bdc6ecbaa2b7a12e`; bổ sung `adapters_bundle_sha256` và runtime `adapters/`.
   - Cập nhật `scripts/setup-worktree.sh`, `scripts/verify.sh`, `AGENTS.md` theo chuẩn Core v0.3; không sửa tính năng.
8. **H007 — Luồng Học ngữ pháp Lego (Phase 1 — 4 mẫu Bài 8–9)** *(done, đã merge `develop` tại `4d957c4ce6e450c7a3997bd769fbe6312464ad45`)*
   - Triển khai `src/grammarData.js`, `src/grammarSrs.js`, `src/grammarStorage.js`, `src/grammarStudy.js`, `tests/grammar/grammar_srs.test.js` (24/24 pass) và `#grammar-shell` scoped CSS.
   - **Nợ kỹ thuật & 4 minor từ Reviewer (`opencode-go/glm-5.3`) chuyển sang ticket ngữ pháp / refactor kế tiếp:**
     1. *(Minor 1)* Dọn dead code `showToast` trong `src/grammarStudy.js` (dòng 70) hoặc nối vào thông báo lỗi TTS nhẹ nếu cần.
     2. *(Minor 2)* Bổ sung test DOM/controller mô phỏng thao tác `exitQuiz` ở câu cuối sau khi chọn đáp án trong `tests/grammar/grammar_srs.test.js` (hiện test `ABORT` chủ yếu kiểm tra lớp engine/storage).
     3. *(Minor 3)* Đồng bộ văn bản `spec.md` mục 2.4 (đang ghi `escapeHtml`) với cách render hiện tại dùng DOM API `createElement`/`textContent` an toàn.
     4. *(Minor 4)* Trong `src/grammarStorage.js`, chuẩn hóa từng entry của `items` ngay trong `_normalizeLoaded` thay vì chỉ chuẩn hóa khi đọc/ghi qua `normalizeProgress`.
     5. *(Nợ kỹ thuật Cổng 1)* Tách bộ định tuyến menu chính (`data-menu`) ra khỏi `src/vocabStudy.js` thành `menuRouter.js` dùng chung khi mở rộng thêm mục mới, thay cho cơ chế `stopImmediatePropagation()` hiện tại trong `src/grammarStudy.js`.
9. **H008 — Đồng bộ Core 0.3.2-draft vào Hiragna** *(done, đã merge `develop` tại `92307c232ee5684141ee47b1434495235a084383`)*
   - Pin `.factory/lock.json` tại `0.3.2-draft` (`cba3342db78d307ccceba0cb24ad77ff3089742e` theo `decision-no-remote-tag.md`); cập nhật `scripts/verify.sh` và `.factory/runtime/`.
   - `setup-worktree.sh --verify`, `verify.sh --mode project .` (0 error, 0 warning), `vocab` 39/39, `grammar` 24/24 và kiểm tra web thật đều đạt.

Một Spec cấp tính năng bao phủ H002–H004. Mỗi chặng dùng worktree/nhánh riêng, merge tuần tự vào `develop` sau verify/review kỹ thuật. Phong giữ Cổng 1 duyệt Spec và Cổng 2 nghiệm thu cuối; Lead không xin duyệt từng đầu việc nhỏ trong Spec đã chốt.
