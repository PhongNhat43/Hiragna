# Evidence — H006

Lead/Builder đặt bằng chứng kiểm chứng tại đây hoặc ghi đường dẫn/hash rõ trong execution log. Không ghi secret/token, không commit runtime.

## Bắt buộc trước Cổng 2

1. Preflight Git: branch, base SHA, `git status --porcelain=v1`, trạng thái H004R branch/worktree.
2. Xác minh GitHub tag/commit pin và hash core/adapters/kits tính lại.
3. Diff summary theo Allowed files; xác nhận không chạm `src/**`, `index.html`, `tests/**`, Spec tính năng.
4. Log setup lần một, setup lần hai, `./scripts/setup-worktree.sh --verify`, `./scripts/verify.sh`.
5. Test âm tính sai adapters hash và exact model ID trong AGENTS trên bản sao/fixture tạm ngoài Git.
6. Ảnh Spec Reader fixture hai luồng ở `390x844` và `1280x800`: thấy danh mục luồng, sơ đồ từng `FLOW-xx`, lớp thi công thu gọn/mở được; ghi console error và tràn ngang.
7. Ảnh/log smoke-test Học từ vựng thật và kết quả test vocab hiện có.
8. Reviewer verdict gắn commit SHA đã review.
9. `metrics.json` hợp lệ và block đóng ticket 5–8 dòng.

Ảnh phải xem được, không chỉ ghi PASS. Raw output dài tách file riêng; báo cáo cho Phong chỉ tóm tắt kết quả/ý nghĩa/rủi ro/quyết định cần Phong.
