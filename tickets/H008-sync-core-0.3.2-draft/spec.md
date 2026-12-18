# Spec H008 — Đồng bộ Core `0.3.2-draft` vào Hiragna

> **Trạng thái:** Chờ duyệt **Cổng 1** (chưa thi công).
> **Lưu ý điều kiện tiên quyết:** Đã xác nhận `refs/heads/main` trên `git@github.com:PhongNhat43/software-factory.git` ở commit `cba3342db78d307ccceba0cb24ad77ff3089742e` (`VERSION: 0.3.2-draft`), nhưng `git ls-remote --tags` hiện **chưa thấy `refs/tags/0.3.2-draft`**. Owner cần push tag `0.3.2-draft` lên GitHub trước khi giao Builder thi công.

---

## 1. Mục tiêu & Phạm vi

- **Mục tiêu:** Nâng cấp Hiragna trực tiếp từ Core `0.3.0-draft` lên `0.3.2-draft` (bỏ qua bước trung gian `0.3.1-draft`), đồng bộ `.factory/lock.json`, `.factory/runtime/`, script verify/setup phía project, và kiểm tra không hồi quy sản phẩm.
- **Ngoài phạm vi:** Không sửa mã nguồn tính năng Hiragna (`src/**`), không sửa nội dung học hay unit test hiện có (`tests/**`), không thay đổi luật riêng của project ngoài phần Core `0.3.2-draft` yêu cầu.

---

## 2. Sơ đồ luồng đồng bộ

```mermaid
flowchart TD
  A["Kiểm tra điều kiện tiên quyết<br/>main đã merge + tag 0.3.2-draft trên remote"] -->|Thiếu tag| B["Dừng báo Owner push tag 0.3.2-draft"]
  A -->|Đủ tag & commit khớp| C["Tạo worktree & branch feature/h008-sync-core-0.3.2-draft"]
  C --> D["Tính hash core, adapters, kits tại commit tag<br/>Cập nhật .factory/lock.json"]
  D --> E["Cập nhật scripts/verify.sh & scripts/setup-worktree.sh<br/>theo template Core 0.3.2-draft"]
  E --> F["Chạy ./scripts/setup-worktree.sh --verify<br/>đồng bộ .factory/runtime/"]
  F --> G["Chạy ./scripts/verify.sh --mode project .<br/>+ test vocab/grammar hiện có"]
  G -->|Có WARN ticket cũ| H["Liệt kê rõ WARN trong evidence<br/>Không bỏ qua FAIL"]
  G -->|Đạt| I["Lead tự kiểm tra web Hiragna thật<br/>Từ vựng + Ngữ pháp không hồi quy"]
  H --> I
  I --> J["Dừng Cổng 2 chờ Owner nghiệm thu & merge"]
```

---

## 3. Ranh giới file thi công

- **Được phép sửa (`allowed_files`):**
  - `.factory/lock.json`
  - `scripts/verify.sh`
  - `scripts/setup-worktree.sh`
  - `AGENTS.md` (chỉ khi template Core `0.3.2-draft` có thay đổi bắt buộc và vẫn giữ luật riêng Hiragna)
  - `tickets/H008-sync-core-0.3.2-draft/execution-log.md`
  - `tickets/H008-sync-core-0.3.2-draft/evidence/**`
  - `tickets/H008-sync-core-0.3.2-draft/metrics.json`
- **Đường dẫn bảo vệ (`protected_paths`):**
  - `src/**`
  - `tests/**`
  - `docs/**` (chỉ cập nhật `docs/03_backlog/BACKLOG.md` khi đóng ticket sau Cổng 2)
  - `tickets/H001*` .. `tickets/H007*`

---

## 4. Kế hoạch thực hiện & Kiểm chứng

1. **Xác nhận tag:** Sau khi Owner push tag `0.3.2-draft`, xác nhận SHA của `refs/tags/0.3.2-draft` khớp `cba3342db78d307ccceba0cb24ad77ff3089742e` trên `main`.
2. **Giao Builder (`opencode-go/muse-ember-1.1`):**
   - Chạy trong worktree riêng (`feature/h008-sync-core-0.3.2-draft`).
   - Cập nhật `.factory/lock.json` (`factory_version: "0.3.2-draft"`, `factory_commit`, `core_bundle_sha256`, `adapters_bundle_sha256`, `kits`, `synced_at`, `synced_by`).
   - Đồng bộ `scripts/setup-worktree.sh` và `scripts/verify.sh` từ bản `0.3.2-draft`, chạy `./scripts/setup-worktree.sh --verify` để tái tạo `.factory/runtime/`.
   - Chạy `./scripts/verify.sh --mode project .` (ghi nhận toàn bộ `WARN` của ticket cũ nếu có, bảo đảm 0 `FAIL`) và chạy `node --test tests/vocab/vocab_srs.test.js` + `node --test tests/grammar/grammar_srs.test.js`.
3. **Kiểm tra trước Cổng 2:**
   - Lead tự mở web Hiragna thật (Học từ vựng + Học ngữ pháp) xác nhận không hồi quy và chụp evidence.
   - Đánh giá rủi ro: chỉ mở Reviewer (`opencode-go/glm-5.3`) nếu phát sinh sửa `AGENTS.md` hoặc bất thường ở `verify.sh`.
   - Snapshot metrics qua `core/tools/metrics-snapshot/snapshot_metrics.py` (mục không đo được ghi `UNVERIFIED`).
   - Dừng **Cổng 2** chờ Owner nghiệm thu và merge.
