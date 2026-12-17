# Acceptance — H006 Đồng bộ Core 0.3.0-draft

## AC-01 — Pin Core đúng bản phát hành

- `.factory/lock.json` ghi `factory_version: 0.3.0-draft`.
- `factory_commit` là commit pin Phong duyệt ở Cổng 1; đề xuất ban đầu `5f9ed489663fb44aa374e645bdc6ecbaa2b7a12e`.
- Lock có `core_bundle_sha256` và `adapters_bundle_sha256` khớp hash tính từ Git object tại commit pin trên GitHub.
- Hai kit `web-frontend` và `japanese-learning` giữ đúng version/hash tại commit pin; không tự nâng version kit nếu bundle không đổi.
- `synced_at` là ISO 8601 có múi giờ, `synced_by` ghi đúng actor/ticket; lock không chứa secret/token.

## AC-02 — Setup dựng đủ runtime và idempotent

- `scripts/setup-worktree.sh` khớp template Core v0.3 tại commit pin, hoặc mọi khác biệt project-specific được liệt kê và Phong duyệt.
- Chạy setup lần một từ trạng thái runtime cũ/thiếu adapters: dựng đủ `.factory/runtime/core/`, `.factory/runtime/kits/`, `.factory/runtime/adapters/`.
- Chạy setup lần hai: báo runtime đã cập nhật/verified, không đổi nội dung runtime ngoài metadata hợp lệ của chính setup.
- `./scripts/setup-worktree.sh --verify` PASS.
- Runtime manifest ghi đúng factory commit/version, core hash, adapters hash và kit hashes.
- Không sửa tay runtime để đạt PASS; không fallback Core local.

## AC-03 — Verify kiểm đúng chuẩn mới

- `./scripts/verify.sh` PASS sau lần sửa cuối.
- Verify hard-code/kiểm tra đúng version, commit pin, core hash, adapters hash và hai kit của v0.3; field lạ/secret trong lock vẫn bị chặn.
- Verify vẫn chặn runtime/evidence/.env bị track và giữ luật `.gitignore` hiện có.
- Verify kiểm `AGENTS.md` có đúng sáu mục chuẩn, không vượt 80 dòng và không chứa exact model ID/routing cũ. Mục tiêu trình bày là tối đa 60 dòng; nếu 61–80 dòng phải ghi lý do trong plan/evidence.
- Không nới lỏng verify để làm xanh; test âm tính tối thiểu phải chứng minh sai adapters hash hoặc exact model ID trong AGENTS bị phát hiện, thực hiện trên bản sao/fixture tạm ngoài Git.

## AC-04 — AGENTS.md gọn và đúng vai trò

- `AGENTS.md` có sáu mục theo template Core v0.3: Project & Ranh giới; Nguồn chuẩn & Thứ tự đọc; Lệnh chuẩn & Runtime; Con trỏ Model/Adapter; Luật vận hành đặc thù; Protected paths & Điều cấm.
- Giữ luật riêng thật của Hiragna: web học tiếng Nhật pure HTML/CSS/JS, Học từ vựng là tính năng thí điểm đã nghiệm thu, năm mục còn lại là khung chờ, dữ liệu học cũ được reset, tiếng Việt mặc định, ticket là kênh giao việc, Phong giữ Cổng 1/Cổng 2/merge main.
- Bỏ exact model ID, routing cũ, ngân sách/token chi tiết đã thuộc Core/Adapter và nội dung trùng lặp với Core.
- Con trỏ model/adapter trỏ đúng `.factory/runtime/adapters/opencode/model_routing.md` và `.factory/runtime/adapters/orca/orchestration_map.md`.
- Link nội bộ trong `AGENTS.md` và thư mục H006 resolve được.

## AC-05 — Trạng thái tài liệu khớp Git thật

- Backlog ghi H004R đã nghiệm thu/merge `develop` tại `e5573ecde89a970279cdd2862dbe392acdef4e6c` và H006 là ticket đồng bộ Core v0.3.
- README/execution log H004R được cập nhật trạng thái đóng/merge đúng sự thật, không viết lại lịch sử thi công.
- Branch/worktree H004R chỉ được xóa nếu Lead chứng minh sạch/đã merge và Phong duyệt riêng ở Cổng 1 hoặc Cổng 2; nếu chưa xóa, ghi rõ còn tồn tại và lý do.
- Không khẳng định đã push/merge/dọn dẹp nếu chưa có evidence Git.

## AC-06 — Spec Reader chứng minh chuẩn luồng/sơ đồ

- Dùng Spec Reader trong runtime mới render fixture `core/tools/spec-reader/fixtures/valid_spec.md` tại commit pin.
- HTML render có bảng danh mục luồng; mỗi `FLOW-xx` trong fixture có mục riêng và sơ đồ trực quan riêng hiển thị được, không phải mã Mermaid thô/ASCII.
- Lớp Tổng quan duyệt nhanh ít chữ; lớp Đặc tả thi công mặc định thu gọn và mở ra được.
- Lead tự mở HTML trên trình duyệt thật ở `390x844` và `1280x800`, thao tác mở/thu lớp thi công, kiểm tra sơ đồ, chụp evidence; 0 console error, 0 tràn ngang.
- Không commit HTML render chứa thư viện vendored lớn; evidence giữ ảnh/log/hash và lệnh render.

## AC-07 — Không hồi quy sản phẩm

- Diff không chạm `src/**`, `index.html`, `tests/**`, Spec tính năng hoặc dữ liệu học.
- Lead tự mở web Hiragna thật, vào Học từ vựng, kiểm tra tối thiểu danh sách bài/từ, mở một chi tiết hoặc Bottom Sheet và một flashcard; chụp evidence mobile hoặc desktop.
- 0 console error trong smoke-test; nếu có lỗi sẵn có ngoài phạm vi, ghi rõ bằng chứng lỗi tồn tại trước H006 và không tự sửa tính năng.
- Test hiện có liên quan vẫn PASS; tối thiểu chạy test vocab hiện có nếu môi trường cho phép và ghi lệnh/kết quả thật.

## AC-08 — Review, metrics và đóng ticket

- Lead tự kiểm diff/Allowed files/acceptance/evidence/sản phẩm thật trước Cổng 2.
- Reviewer độc lập được mở vì ticket chạm lock/setup/verify/protected paths, trừ khi Phong quyết khác ở Cổng 1; reviewer dùng phiên riêng, verdict gắn với commit SHA đã review.
- `metrics.json` hợp lệ theo `core/schemas/ticket_metrics.schema.json`: đủ `schema_version`, `ticket_id`, `feature_id`, `risk_level`, `closed_at` ISO 8601 có múi giờ, `model_primary`, `active_mins`, `uat_defect_escape` integer >= 0; token/cost chỉ ghi khi đo thật, không đo được thì `token_mode: unavailable` và trường số để `null`.
- Block đóng ticket 5–8 dòng trong `ticket.md` hoặc `execution-log.md`: file đã chạm, commit cuối, test/evidence, tài liệu đã cập nhật, dọn dẹp sau merge, metrics.
- Dừng ở Cổng 2 chờ Phong nghiệm thu; chưa merge `develop`/`main`, chưa tag/push phát hành.
