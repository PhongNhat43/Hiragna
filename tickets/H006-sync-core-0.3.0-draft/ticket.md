# Ticket H006: Đồng bộ Core 0.3.0-draft vào Hiragna

## 1. Metadata

- `ticket_id`: `H006`
- `feature_id`: `FACTORY-CORE-SYNC`
- `status`: `todo`
- `risk_level`: `A2`
- `dependencies`: H004R đã nghiệm thu và merge `develop`; Core `0.3.0-draft` đã merge/tag/push
- Vai trò: Factory-Lead điều phối trong Orca; Builder/Reviewer do Lead đề xuất trong `plan.md`, Phong duyệt ở Cổng 1
- Nhánh tích hợp: `develop`
- `base_sha` đã kiểm tra: `e5573ecde89a970279cdd2862dbe392acdef4e6c`
- Branch đề xuất: `feature/h006-sync-core-0.3.0-draft`

## 2. Hiện trạng Rika đã kiểm chứng ngày 17/12/2026

- Repo Hiragna local đang checkout `develop` tại `e5573ecde89a970279cdd2862dbe392acdef4e6c`; ref `origin/develop` local cũng ở cùng SHA. Đây là bằng chứng H004R đã merge vào `develop` và đã push tới thời điểm ref local được cập nhật.
- Branch `feature/h004r-vocab-demo-parity` và worktree Orca `h004r-vocab-demo-parity` vẫn còn. Ticket H004R vẫn ghi trạng thái chờ Builder/Cổng 2 và backlog chưa đóng H002–H004R. Chưa tự xóa branch/worktree trong lúc khảo sát.
- Rika không chạy được `git status` trên Mac trong phiên này, nên chưa chứng minh working tree sạch tuyệt đối. Không có file không ẩn nào trong repo Hiragna có thời gian sửa sau mốc merge H004R khi Rika quét. Lead phải chạy `git status --porcelain=v1` ở preflight; thư mục H006 chưa commit là thay đổi dự kiến, mọi thay đổi khác phải báo rõ trước Cổng 1.
- `.factory/lock.json` hiện pin Core `0.2.0-draft`, commit `f4a673170e72334a51826c81465f9e5b88a746b8`, chưa có `adapters_bundle_sha256`.
- `.factory/runtime/` hiện chỉ có `core/` và `kits/`, chưa có `adapters/`.
- `scripts/setup-worktree.sh` hiện tại chưa hỗ trợ đồng bộ/hash `adapters/`; bản template Core v0.3 bổ sung đúng phần này và lệnh `--hash-adapters`.
- `scripts/verify.sh` đang hard-code version/commit/core hash của Core v0.2 và cấm field lạ trong lock, nên sẽ fail nếu chỉ đổi lock sang v0.3 mà không cập nhật verify.
- `AGENTS.md` hiện có 10 mục/103 dòng và chứa exact model ID/routing cũ, chưa đạt chuẩn sáu mục của Core v0.3.
- Core v0.3 đã merge `main` tại `5f9ed489663fb44aa374e645bdc6ecbaa2b7a12e`, tag `0.3.0-draft`, Phong xác nhận đã push. Sau merge còn commit tài liệu `4a34ebb956bc13d61c6127ef41753a896f72abe7` trên `main`/`origin/main` local. Ticket đề xuất pin commit phát hành `5f9ed489...`, không pin `main` mới nhất. Lead phải xác minh tag `0.3.0-draft` trên GitHub trỏ tới commit nào; nếu không khớp đề xuất, dừng và ghi vào `discussion-log.md` trước Cổng 1.

## 3. Mục tiêu và phạm vi

### Mục tiêu

1. Cập nhật `.factory/lock.json` lên Core `0.3.0-draft` tại commit pin đã duyệt, gồm core hash, adapters hash và hai kit hiện dùng.
2. Cập nhật `scripts/setup-worktree.sh` theo template Core v0.3 để dựng/verify runtime gồm `core/`, `kits/`, `adapters/` từ GitHub private, idempotent.
3. Cập nhật `scripts/verify.sh` để kiểm đúng lock v0.3, adapters hash, runtime và các luật `AGENTS.md` mới ở mức tối thiểu, không làm xanh giả tạo.
4. Rút `AGENTS.md` Hiragna về sáu mục theo template Core v0.3, giữ luật riêng thật của Hiragna, bỏ exact model ID/routing cũ và trỏ tới Adapter trong runtime.
5. Cập nhật backlog/trạng thái H004R và H006 đúng Git thật; không để tài liệu nói H004R chưa merge.
6. Chứng minh Spec Reader của runtime mới render fixture hai luồng: có bảng danh mục luồng, mỗi `FLOW-xx` có sơ đồ trực quan riêng, lớp Đặc tả thi công mặc định thu gọn, mở được trên trình duyệt thật ở mobile/desktop.
7. Smoke-test web Học từ vựng thật để chứng minh ticket đồng bộ Core không làm hỏng sản phẩm hiện tại.
8. Tạo `metrics.json` hợp lệ theo schema Core v0.3 khi đóng ticket; không bịa token/cost.

### Non-goals / điều cấm

- Không sửa tính năng Hiragna: không chạm `src/**`, `index.html`, dữ liệu học, SRS, UI hoặc năm mục khung chờ.
- Không thi công Học ngữ pháp và không quyết thay Phong điểm SRS ngữ pháp còn mở.
- Không sửa Core/kit/adapter trong repo software-factory; Hiragna chỉ tiêu thụ bản pin từ GitHub.
- Không fallback sang repo Core local khi GitHub/SSH/quyền lỗi; dừng và báo Phong.
- Không commit `.factory/runtime/**` hoặc `.factory/evidence/**`.
- Không tự merge `develop`/`main`, tag, push phát hành hoặc xóa branch/worktree H004R.
- Không tạo Spec tính năng mới cho việc đồng bộ Core; ticket + acceptance + plan là chuẩn thi công. Chuẩn Spec HTML vẫn phải được kiểm chứng bằng fixture.

## 4. Chuẩn Spec HTML phải giữ

- Markdown là nguồn chuẩn; HTML chỉ là bản render để đọc/nhận xét, không sửa tay HTML.
- Hai lớp: Tổng quan duyệt nhanh trực quan ít chữ; Đặc tả thi công mặc định thu gọn.
- Đầu phần Nghiệp vụ/Luồng có bảng danh mục đầy đủ luồng chính/phụ/ngoại lệ.
- Mỗi luồng một mục `FLOW-xx` và một sơ đồ trực quan riêng thể hiện bước, màn hình/trạng thái, rẽ nhánh, đúng/sai, thoát/hủy và kết thúc.
- Mỗi luồng ghi mục đích/điều kiện bắt đầu, quy tắc tại điểm rẽ nhánh, thay đổi dữ liệu/trạng thái và thời điểm ghi, ngoại lệ chính, acceptance liên quan.
- Thiếu sơ đồ cho một luồng thì Spec chưa đủ điều kiện trình Cổng 1, trừ ngoại lệ Phong chấp nhận.
- Không sơ đồ ASCII, không biến lớp tổng quan thành tường chữ.

## 5. Allowed files đề xuất sau Cổng 1

Chỉ được sửa các đường dẫn sau, trừ khi Phong duyệt bổ sung trong `discussion-log.md`:

- `.factory/lock.json`
- `scripts/setup-worktree.sh`
- `scripts/verify.sh`
- `AGENTS.md`
- `docs/03_backlog/BACKLOG.md`
- `docs/01_context/decisions_log.md` (chỉ nếu Lead chứng minh cần ghi quyết định đồng bộ Core; không chép lại toàn bộ Core)
- `tickets/H006-sync-core-0.3.0-draft/**`
- `tickets/H004R-vocab-demo-parity/README.md`
- `tickets/H004R-vocab-demo-parity/execution-log.md`

Protected paths trong ticket này:

- `src/**`, `index.html`, `tests/**`, `docs/02_specs/**`
- `docs/ai/**`, `docs/WORKFLOW-GUIDE.md`, `workFlow_main.md`, `.claude/**`, `.codex/**`
- `.factory/runtime/**` và `.factory/evidence/**` trong Git
- Repo Core local và mọi file ngoài repo Hiragna

Lưu ý: `.factory/lock.json`, `scripts/setup-worktree.sh`, `scripts/verify.sh` vốn là protected paths; ticket H006 cấp phép sửa đúng ba file này chỉ sau khi Phong duyệt Cổng 1.

## 6. Việc Lead phải làm trước Cổng 1

1. Chạy preflight Git thật: branch, `base_sha`, `git status --porcelain=v1`, branch/worktree H004R, trạng thái `develop` so với `origin/develop` sau fetch an toàn nếu có quyền.
2. Xác minh trên GitHub: tag `0.3.0-draft`, commit pin đề xuất, `VERSION`, lock template, setup template, AGENTS template, spec template/fixture và metrics schema tại commit pin.
3. Đối chiếu hash core/adapters/kits trong `references/README.md` bằng cơ chế hash của setup template hoặc Git object tại commit pin; không chép hash theo trí nhớ.
4. Khảo sát diff thật giữa setup/verify/AGENTS hiện tại và chuẩn v0.3; liệt kê file sẽ chạm, file không chạm và mọi khác biệt project-specific cần giữ.
5. Trả lời kiểm hiểu trong `plan.md` bằng lời của Lead, không chép ticket.
6. Đề xuất Builder/Reviewer/model routing theo Adapter v0.3, ngân sách, timebox, điều kiện chuyển model và cách xử lý quota. Exact model ID chỉ ghi trong plan/adapter, không đưa vào `AGENTS.md`.
7. Điền kế hoạch thi công từng bước, lệnh verify, evidence, rủi ro, rollback và block đóng ticket dự kiến.
8. Dừng chờ Phong duyệt Cổng 1. Chưa tạo branch thi công, chưa giao Builder, chưa sửa file trong Allowed files trước Cổng 1; chỉ được cập nhật thư mục H006 để khảo sát/plan/log.

## 7. Câu kiểm hiểu Lead phải trả lời trong plan.md

1. Vì sao chỉ đổi `.factory/lock.json` là chưa đủ để Hiragna lên Core v0.3?
2. Ba ca biên dễ làm đồng bộ Core trông như PASS nhưng thực tế sai là gì, và plan chặn từng ca bằng evidence nào?
3. `AGENTS.md` mới giữ nội dung riêng nào của Hiragna, bỏ nội dung nào, và exact model ID/routing sẽ nằm ở đâu?
4. Chuẩn Spec HTML trọng tâm của Phong là gì; fixture hai luồng phải chứng minh điều gì trên trình duyệt thật?
5. Điều gì tuyệt đối không được sửa trong H006, và khi nào Lead phải dừng chờ Phong thay vì tự xử lý?

Rubric: đạt 5/5 mới trình Cổng 1. Trượt câu 1, 2 hoặc 5 thì chưa đủ điều kiện giao Builder.

## 8. Điều kiện dừng

- Working tree có thay đổi không rõ nguồn ngoài thư mục H006.
- Tag/commit/hash Core trên GitHub không khớp `references/README.md`.
- GitHub private/SSH/quyền lỗi hoặc setup đòi fallback local.
- Cần sửa ngoài Allowed files, sửa tính năng, sửa Core/kit/adapter hoặc thêm dependency/plugin/MCP.
- Verify chỉ PASS bằng cách nới lỏng kiểm tra, bỏ hash, bỏ adapters hoặc sửa runtime tay.
- Spec Reader fixture thiếu danh mục luồng/sơ đồ, lớp thi công không thu gọn, lỗi console hoặc tràn layout mobile/desktop.
- Hết quota/model không khả dụng sau các lần chuyển model được duyệt, hoặc vượt ngân sách/timebox.
- Bất đồng về pin commit, phạm vi AGENTS, reviewer hoặc dọn H004R.
