# CLAUDE.md — Compatibility Shim

File này được giữ lại như shim tương thích và **không còn là entrypoint instructions chính**.

## Source Of Truth

- Đọc [AGENTS.md](AGENTS.md) trước: bản đồ duy nhất của Hiragna (tài liệu, thứ tự đọc Core/Kit, vai trò, protected paths, lệnh verify).
- Core/Kit đã pin nằm trong `.factory/runtime/` (dựng bằng `./scripts/setup-worktree.sh`).
- Spec nghiệp vụ: [docs/02_specs/vocab_phase1.md](docs/02_specs/vocab_phase1.md) và [docs/02_specs/srs_engine.md](docs/02_specs/srs_engine.md).
- Bối cảnh/quyết định: [docs/01_context/decisions_log.md](docs/01_context/decisions_log.md).
- Backlog: [docs/03_backlog/BACKLOG.md](docs/03_backlog/BACKLOG.md).

## Legacy Note

- `docs/ai/**`, `docs/WORKFLOW-GUIDE.md`, `workFlow_main.md`, `.claude/**`, `.codex/**` là tài liệu/workflow **legacy**: chỉ đọc tham khảo lịch sử, ngừng dùng cho workflow mới.
- Không xóa/archive legacy trong H001; việc archive/xóa xét riêng sau kiểm kê.
