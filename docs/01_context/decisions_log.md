# Decisions Log — Hiragna

Ghi nhận các quyết định đã chốt của Phong và các workaround/giới hạn tạm thời của project. Khi lệch mặc định Core/Kit phải ghi rõ lý do, phạm vi ảnh hưởng và điều kiện gỡ bỏ.

## 2026-12-15 — Phê duyệt cụm retrofit H001–H005

- **Quyết định:** Phong đã duyệt cụm retrofit **H001–H005** theo gói khuyến nghị ngày 15/12/2026.
- **Phạm vi:** Cụm retrofit Phase 1 quanh module Học Từ vựng; không phải toàn bộ roadmap sản phẩm Phase 1–5.

## 2026-12-15 — Không đập toàn bộ Hiragna

- **Quyết định:** Giữ repo/lịch sử, `src/` chạy được, GitHub Pages, khung 6 mục, dữ liệu Minna/Kanji/TTS và thay dần module Từ vựng.
- **Hệ quả:** Không tái cấu trúc hàng loạt, không đổi hành vi app ngoài phạm vi ticket; retrofit từng bước qua H002–H005.

## 2026-12-15 — Chốt Spec Học Từ Vựng Phase 1 bản 1.0.0

- **Quyết định:** Spec Học Từ Vựng Phase 1 bản `1.0.0` đã chốt; đưa vào [vocab_phase1.md](../02_specs/vocab_phase1.md) và [srs_engine.md](../02_specs/srs_engine.md).
- **Ràng buộc:** Không bàn lại nghiệp vụ; không tự thêm chi tiết/UI/nghiệp vụ chưa chốt.

## 2026-12-15 — Cần ôn sớm với từ Thuộc lòng

- **Quyết định:** Với từ **Thuộc lòng**, khi người học chọn **Cần ôn sớm**: đưa từ vào hàng đợi **Hôm nay**; trả lời đúng giữ trạng thái **Thuộc lòng**; trả lời sai hạ về mốc **7 ngày**.
- **Liên quan:** Cần ôn sớm nói chung giữ nguyên mốc SRS; đúng không tăng bậc sớm, sai mới hạ bậc (xem [srs_engine.md](../02_specs/srs_engine.md)).

## 2026-12-15 — Đóng băng `docs/ai` legacy trong H001

- **Quyết định:** `docs/ai/**`, `docs/WORKFLOW-GUIDE.md`, `workFlow_main.md`, `.claude/**`, `.codex/**` đóng băng tại chỗ trong H001, chỉ đọc legacy/ngừng dùng cho workflow mới.
- **Điều kiện xem xét lại:** Archive/xóa legacy xét riêng sau khi kiểm kê; không xóa/archive trong H001.

## 2026-12-15 — Phân vai duyệt & phối hợp

- **Quyết định:** Phong chỉ duyệt phạm vi/rủi ro và merge cuối. Luồng làm việc: Antigravity (Factory-Lead) critique → điều phối thi công → verify; Rika review một lần ở cuối; chỉ escalate Gemini khi bất đồng, bảo mật/schema hoặc verify fail lặp.
- **Bổ sung từ critique 16:25:** Không evidence commit/merge phụ và không push lần hai nếu không có lý do truy vết thật.

## 2026-12-15 16:38 — Nguồn factory duy nhất là GitHub private

- **Quyết định của Phong:** Chỉ lấy nguồn factory từ GitHub private `git@github.com:PhongNhat43/software-factory.git`; **không dùng local fallback**.
- **Hành vi khi lỗi:** Khi GitHub lỗi kết nối/xác thực/quyền thì dừng bước lấy nguồn và báo Phong cấp quyền; không thay thế bằng nguồn local, không coi runtime dựng từ nguồn khác là evidence đạt.
- **Phạm vi ảnh hưởng:** `.factory/lock.json` trường `factory_repo` dùng đúng SSH URL GitHub private; giữ nguyên `factory_version`, `factory_commit`, `core_bundle_sha256` và 2 kit đã pin. Nếu `.factory/runtime/` chưa dựng được từ GitHub thì dừng ở trạng thái `blocked` chờ Phong cấp quyền SSH/GitHub.

## 2026-12-15 — Việc còn mở: `orca.yaml` local worktree setup hook

- **Trạng thái:** Chưa xác nhận cú pháp `orca.yaml` cho local worktree setup hook (Orca repo lưu `hookSettings.scripts.setup` ở metadata repo; không có tài liệu schema xác nhận).
- **Quyết định:** Không đoán schema, không tạo `orca.yaml` trong H001. H001 dựng setup thủ công bằng `./scripts/setup-worktree.sh`; sau khi H001 merge vào `develop` mới smoke-test setup/lock/hash trên worktree thật và quyết định dùng `--setup run` cho H002.
- **Điều kiện gỡ bỏ:** Có tài liệu/cú pháp `orca.yaml` được xác nhận từ Orca guide hoặc kiểm chứng thực tế trên máy Phong; ghi nhận lại vào decisions log trước khi thêm file.

## 2026-12-16 — Đồng bộ Factory Core `0.2.0-draft` từ GitHub vào Hiragna

- **Quyết định:** Đồng bộ Factory Core từ `0.1.0-draft` lên `0.2.0-draft` tại GitHub SSH `git@github.com:PhongNhat43/software-factory.git` @ `f4a673170e72334a51826c81465f9e5b88a746b8` (không dùng local fallback); cập nhật `.factory/lock.json` (Core hash `11fbfe2e6e8f89197a93f1987a68bdd470445b0babc42e2d5b8f79e4dec558fd`, giữ 2 kit `web-frontend@0.1.0-draft` và `japanese-learning@0.1.0-draft` với hash tính lại từ commit mới) và rà `AGENTS.md` cho khớp Core `0.2.0-draft`.
- **Mô hình nhánh/cổng áp dụng:** Lead ở worktree bền vững checkout `develop`; Spec nháp trên `spec/<id>` chỉ gộp gọn vào `develop` sau khi Phong duyệt Cổng 1; Builder dùng `feature/<id>` tách từ `develop` đã có Spec chuẩn; Phong nghiệm thu Cổng 2 trước khi merge `feature/*` vào `develop`; `main`/GitHub Pages là mốc phát hành riêng do Phong quyết. Ticket là kênh truyền đạt chính thức giữa Rika/Gemini, Phong và Factory-Lead.
- **Ngoại lệ phê duyệt trong H001b (Phong, 2026-12-16 13:34 +07, Orca Item #3):** Cho phép sửa `scripts/verify.sh` trong phạm vi H001b, **chỉ cập nhật khối `EXPECTED` (dòng 63–71)** sang `0.2.0-draft`/`f4a673170e72334a51826c81465f9e5b88a746b8`/3 hash mới; giữ nguyên toàn bộ logic kiểm tra khác và không đổi `scripts/setup-worktree.sh`. Đây là ngoại lệ được ghi minh bạch, không phải thay đổi luật `protected_paths` của Core.
- **Phạm vi H001b:** Chỉ 6 Allowed files (`.factory/lock.json`, `AGENTS.md`, `docs/01_context/decisions_log.md`, `docs/03_backlog/BACKLOG.md`, `scripts/verify.sh` khối `EXPECTED`, `tickets/H001b-sync-core-0.2.0.md`); không sửa hành vi app, không mở H002, không merge/push/tag/xóa nhánh.

## 2026-12-16 — Chốt gói H002–H004, model ID thật và ngoại lệ kit cho tính năng Học từ vựng

- **Gói triển khai:** Một Spec cấp tính năng bao phủ H002–H004; sau Cổng 1 Lead tự chạy tuần tự H002 → H003 → H004 trên worktree/nhánh riêng (`feature/h002`, `feature/h003`, `feature/h004`); gộp nghiệm thu toàn luồng vào H004.
- **Model ID thật (Orca Item #4):** Lead dùng `Gemini 4 Hydrogen` (`google/gemini-4-hydrogen`); Builder OpenCode free dùng `opencode/mimo-v2.6-flash-free` (UI) và `opencode/deepseek-v4.1-flash-free` (logic); trả phí tương ứng `opencode-go/mimo-v2.6-flash` và `opencode-go/deepseek-v4.1-flash`.
- **Ngoại lệ kit & chốt nghiệp vụ bổ sung:**
  - Reset sạch `localStorage` học từ vựng cũ, tạo schema mới kèm `schemaVersion`, không migration/backup/tương thích ngược (ghi đè mặc định migration của `JL-DAT-01` / `WF-STR-01` trong phạm vi module Từ vựng).
  - Giữ script tag cổ điển (không ES modules) theo `architecture.md` để chạy thẳng `src/` trên static hosting (`WF-JS-02` ngoại lệ có đóng gói namespace).
  - `Thuộc lòng` tính từ mốc `14 ngày` trở lên (`14`, `30` ngày); mốc `1, 3, 7` ngày là `Đang học`. Khi từ `Thuộc lòng` bấm `Cần ôn sớm` mà sai → hạ về mốc `7 ngày` (tức về `Đang học`).
  - Bỏ màn Cài đặt từ vựng cũ (`vocab-settings-screen`) và nút `Luyện ngay từ này` ở trang chi tiết để khớp khung **Bài học | Ôn tập** và nút **Cần ôn sớm** cố định ở đáy.
