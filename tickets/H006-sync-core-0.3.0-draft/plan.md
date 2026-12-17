# Plan — H006 Đồng bộ Core 0.3.0-draft

> Factory-Lead đã khảo sát repo thật và đối chiếu GitHub Core v0.3 ngày 17/12/2026. Chưa thi công trước khi Phong duyệt Cổng 1.

## 1. Preflight Git/runtime

- Branch hiện tại / `base_sha`: `develop` @ `e5573ecde89a970279cdd2862dbe392acdef4e6c` (trước commit H006); `base_sha` thi công sau khi commit riêng `tickets/H006-sync-core-0.3.0-draft/`: `2afbb28d5f7d3a2ec50f0721944dd210685b6d6e`.
- `git status --porcelain=v1`: chỉ có `?? tickets/H006-sync-core-0.3.0-draft/` (không có thay đổi lạ ngoài thư mục H006).
- `develop` so với `origin/develop`: sau `git fetch origin --prune`, `develop` và `origin/develop` cùng `e5573ecde89a970279cdd2862dbe392acdef4e6c` (`0 ahead / 0 behind`).
- Branch/worktree H004R: `feature/h004r-vocab-demo-parity` và worktree `/Users/protonmn004/orca/workspaces/Hiragna/h004r-vocab-demo-parity` vẫn tồn tại, working tree sạch (`git status --porcelain=v1` rỗng), đã merge hoàn toàn vào `develop` (`git merge-base --is-ancestor` = true).
- Lock/runtime hiện tại: `.factory/lock.json` pin Core `0.2.0-draft` (`f4a673170e72334a51826c81465f9e5b88a746b8`), 2 kits (`web-frontend`, `japanese-learning`), chưa có `adapters_bundle_sha256`; `.factory/runtime/` chỉ có `core/` và `kits/`, chưa có `adapters/`; `./scripts/setup-worktree.sh --verify` PASS với lock v0.2.
- Kết luận preflight: `PASS` (ghi nhận 1 điểm cần Phong xác nhận ở mục 2: tag `0.3.0-draft` chưa có trên GitHub remote; và mục 7: giữ hay dọn worktree/branch H004R).

## 2. Xác minh Core v0.3 trên GitHub

- Tag `0.3.0-draft` trên GitHub (`git ls-remote git@github.com:PhongNhat43/software-factory.git`): **Chưa tồn tại trên remote**; remote chỉ có `HEAD` và `refs/heads/main` trỏ tới `4a34ebb956bc13d61c6127ef41753a896f72abe7`.
- Commit pin đề xuất cuối cùng và lý do: `5f9ed489663fb44aa374e645bdc6ecbaa2b7a12e` (`merge(release): merge release/v0.3.0-draft into main (E003)`). Commit này nằm trên `main` (parent trực tiếp của `4a34ebb9`), `VERSION` là `0.3.0-draft`, và diff tới `4a34ebb9` chỉ thêm 1 dòng log ở `tickets/E003-core-v3-draft/execution-log.md`. Cần Phong xác nhận pin commit `5f9ed489...` (và quyết định có push tag `0.3.0-draft` lên GitHub hay không).
- `VERSION` tại commit pin: `0.3.0-draft`.
- Hash core tính lại (`--hash-core` tại `5f9ed489`): `923c3447c9b09f81dc3b2765503d28e2b7400a9bcc24432d3e3f905e22df0304` (khớp `references/README.md`).
- Hash adapters tính lại (`--hash-adapters` tại `5f9ed489`): `b0e43cd8111def3543483e3b9db2497fd90334fecb137d5f67781325de054ed1` (khớp `references/README.md`).
- Hash/version kit `web-frontend`: giữ `0.1.0-draft`, hash `5f9d63bc1f2ee9fd84ab0ef3ba53a56362c98fc0bb22fdf54d04433d34fb82c6` (khớp `references/README.md`; kit không đổi).
- Hash/version kit `japanese-learning`: giữ `0.1.0-draft`, hash `0aecf3e0978e9fe974bd994df30fff2d578d065eb7fbb7d32e407b38af27fead` (khớp `references/README.md`; kit không đổi).
- Khác biệt so với `references/README.md`: Toàn bộ `VERSION` và 4 bundle hash khớp 100%; chỉ khác ở chỗ tag `0.3.0-draft` chưa được push lên GitHub remote.

## 3. Trả lời kiểm hiểu

1. **Vì sao chỉ đổi lock là chưa đủ?**
   Chỉ sửa `.factory/lock.json` không đưa được Hiragna lên Core v0.3 vì ba mắt xích kèm theo sẽ gãy: `scripts/setup-worktree.sh` hiện tại chưa đọc `adapters_bundle_sha256` nên không dựng/verify `.factory/runtime/adapters/`; `scripts/verify.sh` đang hard-code commit/hash v0.2 và cấm field lạ nên sẽ báo FAIL ngay; và `AGENTS.md` vẫn giữ cấu trúc 10 mục/103 dòng kèm exact model ID cũ thay vì trỏ về adapter trong runtime mới.
2. **Ba ca biên PASS giả và evidence chặn từng ca:**
   - *Ca 1 — Đổi lock nhưng runtime thiếu `adapters/` hoặc còn cache cũ:* Chặn bằng log chạy `setup-worktree.sh` lần 1 (dựng mới `adapters/`), lần 2 (idempotent), `--verify` và kiểm tra `.manifest.json` có đủ `adapters_bundle_sha256`.
   - *Ca 2 — Nới lỏng `verify.sh` để ép xanh (bỏ check hash adapters hoặc bỏ check exact model ID trong `AGENTS.md`):* Chặn bằng diff `verify.sh` giữ nguyên toàn bộ kiểm tra chặt và chạy test âm tính trên bản sao/fixture tạm ngoài Git chứng minh sai `adapters_bundle_sha256` hoặc xuất hiện exact model ID trong `AGENTS.md` đều bị `verify.sh` bắt FAIL.
   - *Ca 3 — Hạ tầng xanh nhưng hỏng Spec Reader hoặc hồi quy Học từ vựng:* Chặn bằng mở trình duyệt thật (`390x844` và `1280x800`) kiểm tra Spec Reader fixture hai luồng (0 console error, 0 tràn ngang, mở/thu lớp thi công được) và smoke-test Học từ vựng thật + chạy `node --test tests/vocab/vocab_srs.test.js`.
3. **AGENTS giữ gì, bỏ gì, exact model ID nằm ở đâu?**
   `AGENTS.md` rút về đúng 6 mục theo template Core v0.3 (mục tiêu ≤ 60 dòng, tối đa 80 dòng), giữ các luật bất biến riêng của Hiragna: pure HTML/CSS/JS không framework/backend, Học từ vựng là tính năng thí điểm đã nghiệm thu, 5 mục còn lại giữ khung chờ, dữ liệu học cũ được reset, tiếng Việt mặc định, ticket là kênh giao việc, Phong giữ Cổng 1/Cổng 2/merge `main`. Bỏ toàn bộ exact model ID, bảng routing cũ, số liệu token/ngân sách chi tiết của C004 và phần trùng lặp với Core. Toàn bộ exact model ID, routing và trần quỹ nằm duy nhất tại `.factory/runtime/adapters/opencode/model_routing.md` và `.factory/runtime/adapters/orca/orchestration_map.md` (cùng `plan.md` của từng ticket).
4. **Chuẩn Spec HTML và điều fixture hai luồng phải chứng minh:**
   Markdown là nguồn chuẩn (không sửa tay HTML); Spec HTML có 2 lớp (Tổng quan duyệt nhanh ít chữ, Đặc tả thi công mặc định thu gọn), đầu phần nghiệp vụ có bảng danh mục đầy đủ luồng và mỗi `FLOW-xx` có một sơ đồ trực quan riêng (không sơ đồ ASCII). Fixture `valid_spec.md` render từ Spec Reader của runtime mới phải chứng minh trên trình duyệt thật (`390x844` & `1280x800`): hiển thị đủ bảng danh mục luồng, render đúng sơ đồ cho từng `FLOW-xx`, lớp Đặc tả thi công mặc định thu gọn và mở/thu được khi thao tác, 0 console error và 0 tràn ngang.
5. **Điều cấm sửa và điều kiện dừng chờ Phong:**
   Tuyệt đối không sửa tính năng/sản phẩm (`src/**`, `index.html`, `tests/**`, Spec tính năng, dữ liệu học), không sửa Core/kit/adapter trong repo `software-factory`, không commit `.factory/runtime/**` hoặc `.factory/evidence/**`, không tự merge `develop`/`main` hoặc tag/push phát hành, không fallback sang Core local khi lỗi GitHub. Dừng chờ Phong khi: working tree có thay đổi lạ ngoài H006, tag/commit/hash GitHub lệch chuẩn, lỗi SSH/quyền GitHub, cần sửa ngoài Allowed files, verify chỉ PASS khi nới lỏng kiểm tra, Spec Reader lỗi/thiếu sơ đồ/tràn layout, hết quota hoặc đổi model quá 2 lần, hoặc bất đồng về pin commit/dọn H004R.

## 4. Khảo sát diff và Allowed files cuối cùng

| File | Hiện trạng | Thay đổi dự kiến | Lý do | Rủi ro |
|---|---|---|---|---|
| `.factory/lock.json` | Pin v0.2 (`f4a67317`), chưa có `adapters_bundle_sha256` | Pin `0.3.0-draft` @ `5f9ed489...`, thêm `adapters_bundle_sha256`, giữ 2 kit `0.1.0-draft`, cập nhật `synced_at`/`synced_by` | Khóa đúng Core v0.3 và bộ adapter | Trung bình (sai hash là setup fail) |
| `scripts/setup-worktree.sh` | Khớp template v0.2; chưa có `adapters/` và `--hash-adapters` | Đồng bộ đúng `setup-worktree.template.sh` v0.3 (diff hiện tại = 0 khác biệt project-specific) | Dựng/verify đủ `core/`, `kits/`, `adapters/` và idempotent | Trung bình |
| `scripts/verify.sh` | Hard-code commit/hash v0.2, cấm field lạ; chưa check cấu trúc AGENTS v0.3 | Cập nhật hash/commit v0.3, thêm `adapters_bundle_sha256`, thêm check AGENTS 6 mục / ≤ 80 dòng / không chứa exact model ID cũ | Không nới lỏng kiểm tra; chặn PASS giả | Trung bình |
| `AGENTS.md` | 10 mục / 103 dòng, còn exact model ID và bảng ngân sách C004 | Rút gọn về 6 mục chuẩn v0.3 (≤ 60 dòng), giữ luật riêng Hiragna, trỏ tới `adapters/` | Đạt chuẩn Core v0.3, bỏ hard-code model | Thấp |
| `docs/03_backlog/BACKLOG.md` | Chưa đánh dấu H002–H004R done, chưa có H006 | Cập nhật trạng thái H002–H004R đã merge `develop`, bổ sung H006 | Khớp Git thật | Thấp |
| H004R `README.md` & `execution-log.md` | `README.md` vẫn ghi `gate_1_approved_ready_for_builder` | Ghi nhận trạng thái đã nghiệm thu Cổng 2 và merge `develop` tại `e5573ec...`; giữ nguyên lịch sử thi công | Khớp Git thật theo AC-05 | Thấp |
| `tickets/H006-sync-core-0.3.0-draft/**` | Đang ở `awaiting_lead_survey_gate_1` | Cập nhật `plan.md`, `discussion-log.md`, `execution-log.md`, `evidence/`, `metrics.json`, block đóng ticket | Lưu vết và bằng chứng Cổng 1/Cổng 2 | Thấp |

- **Allowed files cuối cùng trình Cổng 1:** đúng danh sách đề xuất trong `ticket.md` (`.factory/lock.json`, `scripts/setup-worktree.sh`, `scripts/verify.sh`, `AGENTS.md`, `docs/03_backlog/BACKLOG.md`, `tickets/H006-sync-core-0.3.0-draft/**`, `tickets/H004R-vocab-demo-parity/README.md`, `tickets/H004R-vocab-demo-parity/execution-log.md`; không cần chạm `docs/01_context/decisions_log.md` trừ khi có quyết định mới cần lưu).
- **Protected paths xác nhận không chạm:** `src/**`, `index.html`, `tests/**`, `docs/02_specs/**`, `docs/ai/**`, `docs/WORKFLOW-GUIDE.md`, `workFlow_main.md`, `.claude/**`, `.codex/**`, `.factory/runtime/**` và `.factory/evidence/**` trong Git, repo Core local.
- **Khác biệt setup Hiragna so với template Core v0.3:** `diff -u` giữa `scripts/setup-worktree.sh` và `setup-worktree.template.sh` xác nhận **không có khác biệt project-specific nào**; có thể lấy nguyên template v0.3.
- **Cách cập nhật verify mà không nới lỏng kiểm tra:** Giữ nguyên toàn bộ kiểm tra lock (không cho field lạ ngoài `adapters_bundle_sha256`, chặn secret/credential, kiểm 2 kit, chặn track runtime/evidence/.env, kiểm `.gitignore`, kiểm link nội bộ), cập nhật giá trị pin v0.3 và bổ sung rule kiểm `AGENTS.md` (đủ 6 heading chuẩn, `wc -l <= 80`, nhận diện đúng exact model ID như `\b(opencode|opencode-go|google)/[a-z0-9][a-z0-9._-]+` mà **không** cấm máy móc chuỗi `opencode/` vì đường dẫn hợp lệ `.factory/runtime/adapters/opencode/model_routing.md`).
- **Test âm tính adapters hash / exact model ID:** Chạy trên bản sao repo đầy đủ trong `/tmp` ngoài Git (xóa sau khi test) để xác nhận: (a) sửa 1 ký tự `adapters_bundle_sha256` -> `verify.sh` FAIL; (b) chèn exact model ID (ví dụ `opencode/deepseek-v4.1-flash-free`) vào `AGENTS.md` -> `verify.sh` FAIL; (c) giữ nguyên đường dẫn `adapters/opencode/model_routing.md` trong `AGENTS.md` -> `verify.sh` PASS.

## 5. Vai trò, model và ngân sách

- **Lead/model:** Factory-Lead trên Orca (`Gemini 4 Hydrogen`, không tự đổi model).
- **Builder/model chính, model dự phòng, điều kiện chuyển model & cách đếm:**
  - Chính (chặng 1 Free): `opencode/deepseek-v4.1-flash-free`.
  - Chuyển lần 1 (đổi lần 1/2): `opencode-go/deepseek-v4.1-flash` (nếu hết quỹ Free) hoặc `opencode-go/glm-5.3-flash` (nếu lỗi tool/parse hoặc fail 2 lần liên tiếp cùng lỗi).
  - Chuyển lần 2 (đổi lần 2/2): `opencode-go/glm-5.3-flash` hoặc `opencode-go/glm-5.3` (cứu hộ).
  - **Cách đếm chuyển model:** Mỗi lần đổi sang exact model ID khác cho Builder trên ticket H006 tính là `1` lần chuyển (`model_switches`), tối đa `2` lần/ticket; cần chuyển lần thứ `3` → dừng ngay, lập `checkpoint.md` và báo Phong.
- **Reviewer/model, tính độc lập phiên/họ model:** Mở phiên Reviewer độc lập (không nạp lịch sử chat Builder), exact model ID: `opencode-go/glm-5.3` (khác họ GLM so với Builder DeepSeek). Nếu trong quá trình thi công Builder buộc phải chuyển sang họ GLM, Reviewer đổi sang `antigravity` (Gemini) để luôn giữ khác họ model. Verdict gắn với commit SHA cuối đã review.
- **Preflight exact model ID theo Adapter v0.3:** Đã chạy `opencode models` trên `opencode v2.4.2` ngày 17/12/2026 — toàn bộ ID tuyến trên (`opencode/deepseek-v4.1-flash-free`, `opencode-go/deepseek-v4.1-flash`, `opencode-go/glm-5.3-flash`, `opencode-go/glm-5.3`) đều `VERIFIED`.
- **Timebox, tool-call/token budget, trần quỹ Go/ngày:** Timebox Builder dự kiến 45 phút; trần chi phí Adapter: model ngoài Go ≤ 5 USD/ngày, gói Go ≤ 20% quỹ tuần/ngày. Quỹ tuần Go còn lại: `UNVERIFIED` (chưa có endpoint đọc trực tiếp). Đo usage bằng `opencode stats --days 0 --models --cost --json`; nếu không đo được ghi `token_mode: "unavailable"` và `token_uncached_out: null` vào `metrics.json`.
- **Checkpoint/resume nếu đổi model/phiên:** Ghi tối đa 300 từ tại `.factory/evidence/H006/checkpoint.md` (không commit vào Git), giữ nguyên worktree/diff trước khi chuyển model.

## 6. Kế hoạch thi công sau Cổng 1

1. Commit riêng thư mục `tickets/H006-sync-core-0.3.0-draft/` lên `develop`, ghi `base_sha` mới vào `plan.md` và `execution-log.md`; dọn worktree/branch H004R sau khi xác nhận không còn worker/tiến trình chạy và lưu evidence trước/sau dọn. Tạo worktree `new-child` (`h006-sync-core-0.3.0-draft`) và branch `feature/h006-sync-core-0.3.0-draft` từ `develop` @ `base_sha` mới.
2. Giao Builder (`opencode/deepseek-v4.1-flash-free`) cập nhật đúng Allowed files: `.factory/lock.json`, `scripts/setup-worktree.sh`, `scripts/verify.sh`, `AGENTS.md` (≤ 60 dòng), `docs/03_backlog/BACKLOG.md` (ghi rõ: H002/H003 done, H004 bị thay thế và chưa nghiệm thu, H004R done/đã merge `develop`; không gộp thành `H002–H004R done`), H004R `README.md` + `execution-log.md`.
3. Chạy xác minh hạ tầng:
   - Kiểm chứng nâng cấp từ runtime v0.2 cũ thiếu `adapters/` bằng `./scripts/setup-worktree.sh` (lần 1: dựng đủ `adapters/` trên nền runtime v0.2 cũ);
   - `./scripts/setup-worktree.sh` (lần 2: kiểm idempotent);
   - `./scripts/setup-worktree.sh --verify`;
   - `./scripts/verify.sh`;
   - Test âm tính trên bản sao repo đầy đủ ngoài Git (sai `adapters_bundle_sha256` & lọt exact model ID vào `AGENTS.md`), lưu log vào `tickets/H006-sync-core-0.3.0-draft/evidence/`.
4. Render và kiểm tra Spec Reader fixture hai luồng:
   - `python3 .factory/runtime/core/tools/spec-reader/build_spec_html.py .factory/runtime/core/tools/spec-reader/fixtures/valid_spec.md /tmp/h006-spec-fixture.html`
   - Lead tự mở `/tmp/h006-spec-fixture.html` trên Chrome thật ở `390x844` và `1280x800`, đối chiếu đủ: danh mục luồng, sơ đồ từng `FLOW-xx`, quy tắc rẽ nhánh, dữ liệu/trạng thái, ngoại lệ và acceptance liên quan; thao tác mở/thu lớp Đặc tả thi công; xác nhận 0 console error, 0 tràn ngang, chụp ảnh + ghi checklist đối chiếu vào `evidence/`.
5. Smoke-test sản phẩm thật & test hiện có:
   - Chạy `node --test tests/vocab/vocab_srs.test.js` (kỳ vọng 39/39 PASS).
   - Lead mở web Hiragna thật qua HTTP local, vào Học từ vựng, kiểm tra danh sách bài/từ, mở Bottom Sheet/chi tiết và 1 flashcard, xác nhận 0 console error, chụp ảnh lưu `evidence/`.
6. Reviewer độc lập kiểm diff, Allowed files, acceptance và evidence theo commit SHA.
7. Lead tạo `metrics.json` hợp lệ theo `core/schemas/ticket_metrics.schema.json`, ghi block đóng ticket 5–8 dòng trong `execution-log.md`, cập nhật `README.md` sang `in_review` và dừng chờ Phong duyệt Cổng 2.

## 7. Rủi ro, rollback và điều kiện dừng

- **Rủi ro chính:**
  1. Tag `0.3.0-draft` chưa có trên GitHub remote dù commit `5f9ed489...` đã nằm trên `main`.
  2. Chạm `verify.sh` và `setup-worktree.sh` có nguy cơ làm lệch kiểm tra nếu viết thiếu case hoặc nới lỏng điều kiện.
  3. Spec Reader fixture trên mobile `390x844` có thể phát sinh tràn ngang sơ đồ nếu chưa test thật.
- **Rollback nếu setup/verify fail:** Toàn bộ thay đổi nằm trên branch `feature/h006-sync-core-0.3.0-draft` trong worktree riêng; `develop` giữ nguyên `e5573ec...`. Nếu hỏng có thể revert từng file hoặc bỏ worktree/branch mà không ảnh hưởng `develop`.
- **Điều kiện dừng chờ Phong:** Không tự sửa Core/kit/adapter nếu phát hiện lỗi Spec Reader; không tự push tag; dừng ngay nếu GitHub lỗi, cần đụng `src/**`, hoặc đổi model quá 2 lần.
- **Việc dọn branch/worktree H004R:** Đã xác minh `feature/h004r-vocab-demo-parity` là ancestor của `develop` và worktree `h004r-vocab-demo-parity` sạch. Đề xuất Phong duyệt xóa worktree + branch H004R để gọn workspace (chỉ thực hiện khi Phong duyệt riêng ở Cổng 1 hoặc Cổng 2).

## 8. Đề xuất trình Cổng 1

- **Kết luận:** `Đủ điều kiện thi công` sau khi Phong chốt 2 điểm dưới đây.
- **Phạm vi/Allowed files cần Phong duyệt:** Đúng danh sách ở mục 4 (`lock.json`, `setup-worktree.sh`, `verify.sh`, `AGENTS.md`, `BACKLOG.md`, H004R `README.md` + `execution-log.md`, `tickets/H006-sync-core-0.3.0-draft/**`).
- **Điểm cần Phong quyết:**
  1. Xác nhận pin `factory_commit` = `5f9ed489663fb44aa374e645bdc6ecbaa2b7a12e` dù tag `0.3.0-draft` chưa xuất hiện trên GitHub remote (hoặc Phong push tag `0.3.0-draft` lên GitHub trước).
  2. Duyệt tuyến Builder `opencode/deepseek-v4.1-flash-free` (fallback `opencode-go/deepseek-v4.1-flash` → `opencode-go/glm-5.3-flash`) và mở Reviewer độc lập khác phiên.
  3. Có cho phép dọn worktree/branch `h004r-vocab-demo-parity` (đã merge và sạch) ngay hay giữ lại.
- **Rủi ro còn lại:** Quỹ tuần Go hiện `UNVERIFIED`; cần kiểm Spec Reader fixture thực tế trên Chrome mobile `390x844` để chắc không tràn ngang.
