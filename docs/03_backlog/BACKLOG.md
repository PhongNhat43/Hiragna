# Backlog — Cụm retrofit H001–H005

Danh sách ngắn gọn và thứ tự ưu tiên của cụm retrofit **H001–H005** quanh module Học Từ vựng Phase 1 (đã được Phong duyệt ngày 15/12/2026, phân chia H001–H005 chốt lại ngày 16/12/2026). Chi tiết từng ticket nằm trong file ticket tương ứng; backlog không lặp lại lịch sử sửa lỗi.

1. **H001 — Khởi tạo Software Factory/Orca & docs/specs nền** *(done)*
   - Lock factory/kit đã pin, `setup-worktree.sh`, `verify.sh`, `.gitignore`, `AGENTS.md`/`CLAUDE.md` shim, context docs, Spec Phase 1 + SRS, backlog, ticket H001.
   - Không đổi hành vi app; đóng băng `docs/ai` legacy.

2. **H001b — Đồng bộ Factory Core 0.2.0-draft & AGENTS.md** *(in_review — đồng bộ Core 0.2.0-draft & AGENTS.md)*
   - Đồng bộ `.factory/lock.json` lên Core `0.2.0-draft` (`f4a673170e72334a51826c81465f9e5b88a746b8`) từ GitHub, cập nhật khối `EXPECTED` trong `scripts/verify.sh` theo phê duyệt của Phong, rà `AGENTS.md`, ghi decisions log và ticket H001b.
   - Chưa mở H002; chờ Phong nghiệm thu Cổng 2.

3. **H002 — Tách lõi dữ liệu/SRS trước UI lớn**
   - Schema `VocabItem`, chuẩn hoá `reading`, `StorageRepository`/`schema_version`/backup/migration.
   - `srs_engine` thuần + test (bám [srs_engine.md](../02_specs/srs_engine.md)).
   - **Ghi chú:** H002 **được tách thành H002a/H002b** nếu critique thấy quá lớn.

4. **H003 — Bài học + danh sách / Bottom Sheet / trang chi tiết / Cần ôn sớm**
   - Retrofit luồng Bài học và hiển thị từ đã duyệt: danh sách, Bottom Sheet gọn, trang chi tiết đầy đủ, nút **Cần ôn sớm** cố định ở đáy; bám [vocab_phase1.md](../02_specs/vocab_phase1.md).

5. **H004 — Buổi học 5 từ + Ôn tập theo bài / trộn bài tối đa 5 câu**
   - Retrofit luồng học/ôn: Segmented Control **Bài học | Ôn tập** ở đầu màn, buổi học 5 từ, phiên ôn tối đa 5 câu chỉ từ đã đến hạn trong phạm vi bài/trộn bài, Focus Mode; bám [vocab_phase1.md](../02_specs/vocab_phase1.md) và [srs_engine.md](../02_specs/srs_engine.md).

6. **H005 — Giữ nguyên nghiệm thu `web-qa` và dọn legacy có kiểm soát**
   - Kiểm chứng hành vi thật trên browser theo kit `web-frontend`/`japanese-learning`, kiểm tra không phá module legacy, ghi evidence và verify toàn cụm.
   - Kiểm kê/dọn legacy có kiểm soát; chi tiết phạm vi chốt theo critique/ticket H005.

> Ghi chú: H001–H005 chỉ là cụm retrofit Phase 1 quanh module Học Từ vựng, không phải toàn bộ roadmap sản phẩm Phase 1–5.
