# Execution Log — H008

Đồng bộ thẳng Core `0.3.0-draft` → `0.3.2-draft` cho Hiragna trên `feature/h008-sync-core-0.3.2-draft` (base `8431c05` từ `develop`). Không ghi secret/token. Raw output nằm trong `evidence/`.

| Thời gian Asia/Saigon | Actor | Hành động | Kết quả/evidence | Blocker/quyết định cần Phong | Bước tiếp theo |
|---|---|---|---|---|---|
| 2026-12-18 16:39–16:41 | Builder (`opencode-go/muse-ember-1.1`) | Clone tạm `software-factory` tại `cba3342db78d307ccceba0cb24ad77ff3089742e` (`mktemp -d`, đã xóa sau khi xong); đối chiếu lịch sử H006 (`0d71863`); tính 4 bundle hash bằng `--hash-core/--hash-adapters/--hash-kit` của `setup-worktree.sh`; cập nhật `.factory/lock.json` (`synced_at: 2026-12-18T16:41:09+07:00`, `synced_by: OpenCode / H008`) | `git show HEAD:VERSION` = `0.3.2-draft` ✓; hash tool đối chiếu ngược tại commit cũ `5f9ed48...` khớp đúng `core_bundle_sha256` trong lock H006 (`923c3447...`) ✓; kit: `web-frontend` v0.3.2-draft, `japanese-learning` v0.1.0-draft (hash không đổi so với 0.3.0) | File `decision-no-remote-tag.md` được trích trong Spec không có trong worktree này (base chưa có thư mục `tickets/H008-*`); Builder thi công theo đúng giá trị commit/version đã chốt trong Spec task | Lead/Reviewer kiểm tra diff & evidence, mở review độc lập |

## Chi tiết thi công

- **`scripts/setup-worktree.sh`**: đối chiếu `cmp` với `core/templates/project/setup-worktree.template.sh` tại Core 0.3.2-draft cho kết quả **giống hệt (0 khác biệt)** — giữ nguyên, không sửa. (H006 cũng đồng bộ file này theo template; lần này template không đổi so với bản Hiragna đang có.)
- **`scripts/verify.sh`**: thay bằng nguyên bản `scripts/verify.sh` của Core 0.3.2-draft (`cmp` khớp 100%, giữ executable) để chạy `./scripts/verify.sh --mode project .` theo Spec bước 6. Lưu ý khác biệt tiền lệ: H006 cập nhật `verify.sh` kiểu pin `EXPECTED` trong script riêng của project; H008 Spec bước 6 yêu cầu cờ `--mode project` kèm mọi `WARN` ticket cũ — hành vi này chỉ có ở bản Core nguyên bản, nên chọn đồng bộ nguyên bản. Hệ quả cần Reviewer lưu ý: chạy `./scripts/verify.sh` không tham số sẽ vào `--mode core` (dành cho repo factory), **không** dùng cho Hiragna; lệnh chuẩn cho project là `--mode project .`.
- **`AGENTS.md`**: không sửa. Đã đạt `check_agents_file` của Core 0.3.2 (41 dòng ≤ 60, không chứa exact model ID), vẫn giữ 6 mục và luật riêng Hiragna.
- **`.factory/lock.json`**: `factory_version: 0.3.2-draft`, `factory_commit: cba3342db78d307ccceba0cb24ad77ff3089742e`, `core_bundle_sha256: bb5f877a...`, `adapters_bundle_sha256: 383a09b2...`, kits `web-frontend/db5e6f1c...`, `japanese-learning/0aecf3e0...` (không yêu cầu remote tag `0.3.2-draft` theo quyết định đã chốt trong Spec).
- **Không chạm:** `src/**`, `tests/**`, `docs/**`, `tickets/H001*`..`H007*`, `AGENTS.md`, `scripts/setup-worktree.sh`.

## Kiểm chứng (evidence trong `evidence/`)

| Kiểm tra | Lệnh | Kết quả |
|---|---|---|
| Dựng runtime | `./scripts/setup-worktree.sh` | PASS (`01-setup-output.txt`) |
| Khớp lock | `./scripts/setup-worktree.sh --verify` | PASS |
| Verify project | `./scripts/verify.sh --mode project .` | PASS, exit 0, 0 FAIL, 0 WARN (`verify-output.txt`); checked 3 ticket folders (H004R/H006/H007), errors=0, warnings=0 |
| Test vocab | `node --test tests/vocab/vocab_srs.test.js` | PASS 39/39 (`vocab-test-output.txt`) |
| Test grammar | `node --test tests/grammar/grammar_srs.test.js` | PASS 24/24 (`grammar-test-output.txt`) |

- Commit thi công: nằm trên `feature/h008-sync-core-0.3.2-draft` (SHA xem `git log` / báo cáo `worker_done`); chưa push, chưa merge `develop` — chờ Reviewer độc lập và Cổng 2 của Phong.

### 3. Lead kiểm tra trước Cổng 2
- Chạy kiểm chứng độc lập trên worktree `feature/h008-sync-core-0.3.2-draft`:
  - `./scripts/setup-worktree.sh --verify`: PASSED (`cba3342db78d307ccceba0cb24ad77ff3089742e`, 2 kits).
  - `./scripts/verify.sh --mode project .`: PASSED (`errors=0, warnings=0`).
  - `node --test tests/vocab/vocab_srs.test.js`: 39/39 pass.
  - `node --test tests/grammar/grammar_srs.test.js`: 24/24 pass.
- Tự thao tác web Hiragna thật qua Chrome headless (desktop 1280x900):
  - Home (`01-home-desktop.png`), Học từ vựng (`02-vocab-desktop.png`), Học ngữ pháp (`03-grammar-desktop.png`) mở bình thường, không hồi quy, `consoleErrors: []`, `pageErrors: []`.
- Dừng **Cổng 2** chờ Phong nghiệm thu và cho phép merge vào `develop`.

### 4. Nghiệm thu Cổng 2, Merge & Đóng Ticket
- Phong duyệt Cổng 2 trên Orca item `8`: `"Duyệt Cổng 2, merge và đóng ticket"`.
- Tắt server nghiệm thu và merge `feature/h008-sync-core-0.3.2-draft` vào `develop` tại commit `92307c232ee5684141ee47b1434495235a084383` (không tự push).
- Chạy `./scripts/setup-worktree.sh` + `./scripts/setup-worktree.sh --verify` trên `develop` để đồng bộ runtime `0.3.2-draft`.
- Hoàn tất checklist đóng 4 việc: `README.md` (`done`), `execution-log.md`, `metrics.json` (schema `1.1` qua `snapshot_metrics.py`), `docs/03_backlog/BACKLOG.md`.
