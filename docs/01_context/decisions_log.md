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
