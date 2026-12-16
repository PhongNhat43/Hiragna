---
ticket_id: H001b
title: Đồng bộ Factory Core 0.2.0-draft vào Hiragna
status: done
risk_level: A2
owner: Phong
planner: Rika
critic: Gemini
lead: Factory-Lead
builder: OpenCode Go
integration_branch: develop
feature_branch: feature/h001b-sync-core-0.2.0
base_sha: 68a7f0d655988322846de2b8a7231616e6b585ee
factory_repo: git@github.com:PhongNhat43/software-factory.git
factory_version: 0.2.0-draft
factory_commit: f4a673170e72334a51826c81465f9e5b88a746b8
created_at: 2026-12-16T13:31:22+07:00
updated_at: 2026-12-16T14:26:00+07:00
---

# H001b — Đồng bộ Factory Core 0.2.0-draft vào Hiragna

## 1. Mục tiêu

- Hiragna chuyển từ Factory Core `0.1.0-draft` sang `0.2.0-draft`.
- Runtime được dựng từ đúng factory commit đã push trên GitHub.
- `AGENTS.md` khớp mô hình vận hành mới.
- Chưa mở H002 và chưa chạy dry-run trong ticket này.

## 2. Quyết định đã chốt

- Phong đã duyệt Core `0.2.0-draft`, merge vào `main` và push GitHub ngày 16/12/2026.
- Phong đã duyệt giao Factory-Lead đồng bộ Core mới vào Hiragna.
- Ticket này là kênh truyền đạt chính thức từ Rika/Gemini tới Factory-Lead. Lead đọc ticket này là nắm đủ mục tiêu, ngữ cảnh, ranh giới và tiêu chí nghiệm thu; không cần Phong dán lại prompt dài.
- Chỉ lấy Factory Core/kit từ GitHub. Lỗi SSH/quyền/kết nối thì dừng và báo Phong, không dùng repo local làm fallback.
- Phong giữ Cổng 2 nghiệm thu trước khi merge `feature/*` vào `develop`.
- `main`/GitHub Pages là mốc phát hành riêng do Phong quyết.

## 3. Hiện trạng

- `develop` hiện tại: `68a7f0d655988322846de2b8a7231616e6b585ee`.
- `.factory/lock.json` đang pin:
  - `factory_version`: `0.1.0-draft`
  - `factory_commit`: `de49e52b9d003d83f3ba23bf4e608fb77083bc35`
  - `core_bundle_sha256`: `5615e2a80e4b30e8ec7e840394c022820958f53462545a425836446c7f56010b`
  - `web-frontend@0.1.0-draft`: `5f9d63bc1f2ee9fd84ab0ef3ba53a56362c98fc0bb22fdf54d04433d34fb82c6`
  - `japanese-learning@0.1.0-draft`: `0aecf3e0978e9fe974bd994df30fff2d578d065eb7fbb7d32e407b38af27fead`
- Nguồn chuẩn mới:
  - `factory_repo`: `git@github.com:PhongNhat43/software-factory.git`
  - `factory_version`: `0.2.0-draft`
  - `factory_commit`: `f4a673170e72334a51826c81465f9e5b88a746b8`
- Hai kit vẫn giữ version `0.1.0-draft`, nhưng phải tính lại `bundle_sha256` từ đúng `factory_commit` mới.

## 4. Phạm vi

### Trong phạm vi

- Cập nhật `.factory/lock.json`.
- Tính lại hash Core và hai kit từ GitHub tại `factory_commit` mới.
- Dựng lại `.factory/runtime/` bằng setup script hiện có.
- Rà `AGENTS.md` cho khớp Core `0.2.0-draft`.
- Ghi quyết định đồng bộ vào `docs/01_context/decisions_log.md`.
- Cập nhật backlog/ticket nếu cần.
- Kiểm chứng setup, verify và fail-closed.

### Ngoài phạm vi

- Không sửa hành vi app.
- Không sửa Spec Học Từ Vựng hoặc SRS.
- Không mở H002.
- Không chạy dry-run 5 bẫy.
- Không đổi `scripts/setup-worktree.sh`; `scripts/verify.sh` chỉ được cập nhật khối `EXPECTED` (dòng 63–71) sang `0.2.0-draft` / `f4a673170e72334a51826c81465f9e5b88a746b8` / hashes mới theo phê duyệt của Phong trên Orca Item #3 ngày 2026-12-16 13:34 +07 (không đổi logic kiểm tra khác).
- Không merge `develop`, không push Hiragna, không tag trước khi Phong nghiệm thu.

## 5. Allowed files

- `.factory/lock.json`
- `AGENTS.md`
- `docs/01_context/decisions_log.md`
- `docs/03_backlog/BACKLOG.md`
- `scripts/verify.sh` (chỉ cập nhật khối `EXPECTED` dòng 63–71 theo phê duyệt của Phong trên Orca Item #3 ngày 2026-12-16 13:34 +07; không đổi logic kiểm tra khác)
- `tickets/H001b-sync-core-0.2.0.md`

## 6. Protected paths

- `src/**`
- `index.html`
- `docs/ai/**`
- `docs/02_specs/vocab_phase1.md`
- `docs/02_specs/srs_engine.md`
- `scripts/setup-worktree.sh`
- `scripts/verify.sh` (bảo vệ logic kiểm tra; chỉ ngoại lệ cập nhật khối `EXPECTED` dòng 63–71 đã được Phong phê duyệt trên Orca Item #3 ngày 2026-12-16 13:34 +07)
- `.factory/runtime/**`
- `.factory/evidence/**`
- `.env*`

## 7. Yêu cầu `AGENTS.md`

`AGENTS.md` chỉ giữ bản đồ và luật riêng của Hiragna, không chép toàn bộ Core. Phải khớp các điểm sau:

- Lead ở worktree bền vững checkout `develop`.
- Spec nháp dùng `spec/<id>`; Phong duyệt Cổng 1 mới gộp gọn vào `develop`.
- Builder dùng `feature/<id>` tách từ `develop` đã có Spec chuẩn.
- Phong nghiệm thu Cổng 2 trước khi merge `feature/*` vào `develop`.
- `main`/GitHub Pages là mốc phát hành riêng do Phong quyết.
- Lead tự khảo sát, viết Spec, giao Builder, giám sát, xử lý phát sinh và là kênh lỗi duy nhất với Phong.
- Reviewer phân tầng theo `A1/A2/A3`.
- Spec Markdown là nguồn chuẩn; HTML build bằng:

```sh
python3 .factory/runtime/core/tools/spec-reader/build_spec_html.py <input.md> <output.html>
```

- Báo cáo Phong theo chuẩn 5 dòng, chi tiết kỹ thuật ở cuối.
- Bỏ câu “Rika review một lần ở cuối”.
- Ticket là kênh truyền đạt chính thức giữa Rika/Gemini, Phong và Factory-Lead; nội dung quyết định/ngữ cảnh/tiêu chí phải nằm trong ticket hoặc tài liệu được ticket tham chiếu rõ.

## 8. Kế hoạch thực hiện

1. Lead xác nhận `develop` sạch và đúng `base_sha`.
2. Lead đọc ticket này, `AGENTS.md`, `.factory/lock.json`, `docs/01_context/decisions_log.md` và backlog.
3. Lead tạo branch `feature/h001b-sync-core-0.2.0` từ `develop`.
4. Preflight: GitHub SSH, `develop` sạch, runtime/lock hiện tại, ticket có trong worktree.
5. Lead kiểm tra hiểu Builder bằng 1–2 câu trọng yếu trước khi Builder sửa file.
6. Lead spawn OpenCode Builder tạm trong worktree feature riêng.
7. Builder cập nhật các file trong Allowed files.
8. Builder tính lại `core_bundle_sha256` và `bundle_sha256` của hai kit từ GitHub tại `factory_commit` mới.
9. Builder cập nhật `synced_at` theo `Asia/Saigon` và `synced_by` rõ actor.
10. Builder chạy setup, setup lần hai, `--verify`, `verify.sh` và kiểm tra fail-closed.
11. Lead review diff, đối chiếu acceptance và chạy lại verify.
12. Lead chuyển ticket sang `in_review`, báo cáo 5 dòng để Phong nghiệm thu Cổng 2.

## 9. Kiểm chứng bắt buộc

```sh
./scripts/setup-worktree.sh
./scripts/setup-worktree.sh
./scripts/setup-worktree.sh --verify
./scripts/verify.sh
```

Kiểm tra thêm:

- Runtime có đủ bốn skill Core: `factory-lead`, `independent-reviewer`, `spec-reader`, `knowledge-distiller`.
- Sai hash Core hoặc kit phải fail-closed và không phá runtime đúng.
- Diff chỉ nằm trong Allowed files.
- Không commit `.factory/runtime/**`, `.factory/evidence/**`, fixture tạm hoặc secret.

## 10. Acceptance criteria

- [x] `.factory/lock.json` ghi đúng `factory_version: 0.2.0-draft`.
- [x] `.factory/lock.json` ghi đúng `factory_commit: f4a673170e72334a51826c81465f9e5b88a746b8`.
- [x] Hash Core và hai kit khớp nguồn GitHub tại commit đã pin.
- [x] Runtime dựng từ GitHub, setup lần 1 và lần 2 PASS, lần 2 idempotent.
- [x] `./scripts/setup-worktree.sh --verify` PASS.
- [x] `./scripts/verify.sh` PASS.
- [x] Sai hash fail-closed.
- [x] `AGENTS.md` khớp Core `0.2.0-draft` và không còn câu “Rika review một lần ở cuối”.
- [x] Diff chỉ nằm trong Allowed files.
- [x] Không sửa hành vi app.
- [x] Lead báo cáo đúng 5 dòng, kỹ thuật ở cuối, dừng `in_review` chờ Phong nghiệm thu.

## 11. Điều kiện dừng

Dừng ngay, ghi Execution Log và báo Phong nếu:

- `develop` bẩn hoặc lệch `base_sha`.
- GitHub SSH/quyền/kết nối lỗi.
- Hash không khớp nguồn GitHub.
- Phải sửa ngoài Allowed files.
- Setup/verify fail lặp hoặc không rõ nguyên nhân.

Không tự `git reset --hard`, không fallback local, không tự merge.

## 12. Execution Log

Lead/Builder ghi theo từng mốc: thời gian `Asia/Saigon`, actor/vai, Run/Task/Worker ID nếu có, hành động, kết quả/evidence, file đã chạm hoặc lệnh kiểm chứng, blocker/quyết định cần Phong và next step.

| Thời gian | Actor | Hành động | Kết quả / Evidence | Next step |
|---|---|---|---|---|
| 2026-12-16 13:31 +07 | Rika | Tạo ticket H001b theo quyết định của Phong | Ticket là kênh truyền đạt chính thức tới Factory-Lead | Lead đọc ticket, preflight và thực hiện |
| 2026-12-16 13:33 +07 | Factory-Lead (Antigravity) | Preflight `develop`, GitHub SSH, tính hash `0.2.0-draft`, đọc `AGENTS.md`, `.factory/lock.json`, `decisions_log.md`, `BACKLOG.md`, `scripts/verify.sh` | `develop` đúng `68a7f0d655988322846de2b8a7231616e6b585ee`; GitHub SSH trả `f4a673170e72334a51826c81465f9e5b88a746b8 HEAD`; Core hash `11fbfe2e6e8f89197a93f1987a68bdd470445b0babc42e2d5b8f79e4dec558fd`, 2 kit giữ nguyên hash. **Phát hiện blocker (Mục 11):** `scripts/verify.sh` dòng 63–71 hardcode `EXPECTED` bản `0.1.0-draft` (`de49e52b...`, `5615e2a8...`), nên khi nâng `.factory/lock.json` lên `0.2.0-draft` thì `./scripts/verify.sh` sẽ FAIL bước 2, trong khi `scripts/verify.sh` thuộc Protected paths và Ngoài phạm vi. | Dừng trước khi sửa file/gọi Builder; báo Phong quyết cho phép sửa `scripts/verify.sh` (mở rộng Allowed files hoặc hướng xử lý khác). |
| 2026-12-16 13:34 +07 | Phong & Factory-Lead (Antigravity) | Phê duyệt Item #3 + Critique trước thi công (`agree_with_conditions`) | Phong chọn: "Cho phép sửa scripts/verify.sh trong H001b (khuyến nghị)". Critique Lead: Mục đích đồng bộ Core `0.2.0-draft` (`f4a67317...`) từ GitHub vào Hiragna; Ranh giới chỉ 6 Allowed files (`scripts/verify.sh` chỉ sửa `EXPECTED`, giữ nguyên `scripts/setup-worktree.sh`, không chạm `src/**`/`index.html`/`docs/ai/**`/`docs/02_specs/**`); Rủi ro chính là kiểm soát không đổi logic kiểm tra của `verify.sh` và không dùng fallback local; Kế hoạch: Run `run_1db4d86f5080` → spawn OpenCode Builder trên `feature/h001b-sync-core-0.2.0` → kiểm tra hiểu 2 câu trước khi sửa file → cập nhật/chạy setup x2 + `--verify` + kiểm tra 4 skill Core + `verify.sh` + fail-closed → Lead review & dừng `in_review`. | Tạo Run/Task và khởi động OpenCode Builder với bước kiểm tra hiểu trước khi sửa file. |
| 2026-12-16 13:35 +07 | Factory-Lead (Antigravity) | Run `run_1db4d86f5080`, Task `task_dd9f11afb648`, Dispatch `ctx_d741a288a2ae` — khởi động OpenCode Builder trong worktree `new-child` từ `develop` (`68a7f0d`) | Worker khởi động thành công tại `/Users/protonmn004/orca/workspaces/Hiragna/h001b-sync-core-0.2.0` (Item #3). | Chờ Builder gửi câu trả lời kiểm tra hiểu (Mục 8.5) trước khi sửa file. |
| 2026-12-16 13:35 +07 | Builder (OpenCode Go) & Factory-Lead | `ctx_d741a288a2ae` — Kiểm tra hiểu 2 câu trọng yếu trước khi sửa file (`msg_aa259f034a93`) | Builder đổi nhánh sang `feature/h001b-sync-core-0.2.0`, trả lời đúng 2/2 câu (6 Allowed files, giới hạn `EXPECTED`, Protected paths, nguồn GitHub SSH duy nhất, kiểm chứng 4 skill Core + setup/verify/fail-closed). Lead xác nhận đạt 2/2 và cho phép bắt đầu Bước 2. | Builder thực thi đồng bộ Core `0.2.0-draft`, verify và gửi `worker_done`. |
| 2026-12-16 13:35 +07 | Builder (OpenCode Go) — Run `run_1db4d86f5080`, Task `task_dd9f11afb648`, Dispatch `ctx_d741a288a2ae` | Tính lại hash Core và 2 kit trực tiếp từ GitHub SSH tại `f4a673170e72334a51826c81465f9e5b88a746b8` bằng `./scripts/setup-worktree.sh --hash-core` và `--hash-kit` | Core `11fbfe2e6e8f89197a93f1987a68bdd470445b0babc42e2d5b8f79e4dec558fd`, `web-frontend` `5f9d63bc1f2ee9fd84ab0ef3ba53a56362c98fc0bb22fdf54d04433d34fb82c6`, `japanese-learning` `0aecf3e0978e9fe974bd994df30fff2d578d065eb7fbb7d32e407b38af27fead` — khớp kỳ vọng; raw log `.factory/evidence/h001b-hashes.log` | Cập nhật lock, khối `EXPECTED` trong `scripts/verify.sh`, dựng runtime |
| 2026-12-16 13:35 +07 | Builder (OpenCode Go) — Task `task_dd9f11afb648`, Dispatch `ctx_d741a288a2ae` | Cập nhật `.factory/lock.json` lên `0.2.0-draft` / `f4a673170e72334a51826c81465f9e5b88a746b8` / `synced_at 2026-12-16T13:35:44+07:00` / `synced_by OpenCode Go / H001b`; chỉ sửa khối `EXPECTED` (dòng 63–71) trong `scripts/verify.sh`; chạy setup lần 1, lần 2 và `--verify`; kiểm tra 4 skill Core và `build_spec_html.py` | setup lần 1 & lần 2 PASS (`run1_exit=0`, `run2_exit=0`, lần 2 idempotent), `--verify` PASS (`verify_exit=0`); 4 skill `factory-lead`, `independent-reviewer`, `spec-reader`, `knowledge-distiller` PRESENT; `.factory/runtime/core/tools/spec-reader/build_spec_html.py` PRESENT; raw log `.factory/evidence/h001b-setup-verify.log` | Cập nhật tài liệu dự án và chạy verify |
| 2026-12-16 13:36 +07 | Builder (OpenCode Go) — Task `task_dd9f11afb648`, Dispatch `ctx_d741a288a2ae` | Cập nhật `AGENTS.md`, `docs/01_context/decisions_log.md`, `docs/03_backlog/BACKLOG.md`, `tickets/H001b-sync-core-0.2.0.md`; test fail-closed ngoài repo bằng `mktemp -d` với sai `core_bundle_sha256` và sai kit `bundle_sha256` | AGENTS bỏ câu “Rika review một lần ở cuối”, khớp mô hình nhánh/cổng Core `0.2.0-draft`; decisions ghi quyết định 16/12 và ngoại lệ `EXPECTED`; BACKLOG H001 *(done)*, H001b *(in_review)*, giữ H002–H005. Fail-closed: cả 2 case `EXIT=1`, báo mismatch rõ (`core_bundle_sha256 mismatch`, `bundle_sha256 mismatch for kit 'web-frontend'`), không tạo runtime, runtime repo vẫn PASS, đã xóa sạch thư mục tạm; raw log `.factory/evidence/h001b-fail-closed.log` | Chạy `./scripts/verify.sh`, audit diff và commit |
| 2026-12-16 13:37 +07 | Builder (OpenCode Go) — Run `run_1db4d86f5080`, Task `task_dd9f11afb648`, Dispatch `ctx_d741a288a2ae` | Chạy lại `./scripts/setup-worktree.sh` x2, `--verify`, `./scripts/verify.sh`; audit `git status --short`, `git diff --name-only develop`, `git ls-files .factory`; commit lên `feature/h001b-sync-core-0.2.0` và dừng `in_review` | Toàn bộ PASS `EXIT=0`; raw log `.factory/evidence/h001b-verify.log`; diff chỉ gồm 6 Allowed files, không track `.factory/runtime/**`, `.factory/evidence/**`, `.env*`; commit sha ghi trong `worker_done` | Chờ Factory-Lead review và Phong nghiệm thu Cổng 2 trước khi merge vào `develop` |
| 2026-12-16 14:26 +07 | Factory-Lead (Antigravity) | Preflight H002–H004 và đối chiếu trạng thái sau khi Phong đã merge H001b vào `develop` (`7b90146`) | `BACKLOG.md` đã ghi `done`, ticket còn `in_review`; đã đóng `status: done` trong ticket khớp với `develop` | Xin xác nhận của Phong cho các điểm preflight và chốt Spec |

## 13. Báo cáo cuối

Lead báo cáo đúng 5 dòng:

1. Kết luận.
2. Đã xong.
3. Kẹt/rủi ro.
4. Cần Phong quyết.
5. Bước tiếp theo.

Chi tiết kỹ thuật để sau phần 5 dòng.
