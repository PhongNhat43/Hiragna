# References — H006

## Nguồn chuẩn

- Factory repo: `git@github.com:PhongNhat43/software-factory.git` (private, GitHub-only; không fallback local).
- Version: `0.3.0-draft`.
- Commit merge phát hành đề xuất pin: `5f9ed489663fb44aa374e645bdc6ecbaa2b7a12e`.
- Tag: `0.3.0-draft` — Lead xác minh target trên GitHub trước Cổng 1.
- `main`/`origin/main` local sau merge còn commit tài liệu `4a34ebb956bc13d61c6127ef41753a896f72abe7`; không tự pin commit này thay commit phát hành nếu Phong chưa duyệt.

## Hash kỳ vọng từ execution log E003

Lead phải tính lại tại commit pin, không chép mù:

- `core_bundle_sha256`: `923c3447c9b09f81dc3b2765503d28e2b7400a9bcc24432d3e3f905e22df0304`
- `adapters_bundle_sha256`: `b0e43cd8111def3543483e3b9db2497fd90334fecb137d5f67781325de054ed1`
- Kit `web-frontend` bundle: `5f9d63bc1f2ee9fd84ab0ef3ba53a56362c98fc0bb22fdf54d04433d34fb82c6`
- Kit `japanese-learning` bundle: `0aecf3e0978e9fe974bd994df30fff2d578d065eb7fbb7d32e407b38af27fead`

## File chuẩn tại commit pin cần đối chiếu

- `VERSION`
- `core/templates/project/lock.template.json`
- `core/templates/project/setup-worktree.template.sh`
- `core/templates/AGENTS.template.md`
- `core/templates/spec.template.md`
- `core/tools/spec-reader/fixtures/valid_spec.md`
- `core/schemas/ticket_metrics.schema.json`
- `adapters/opencode/model_routing.md`
- `adapters/orca/orchestration_map.md`

## Hiện trạng Hiragna trước H006

- `develop`/`origin/develop` local: `e5573ecde89a970279cdd2862dbe392acdef4e6c`.
- Lock hiện tại: Core `0.2.0-draft`, commit `f4a673170e72334a51826c81465f9e5b88a746b8`, core hash `11fbfe2e6e8f89197a93f1987a68bdd470445b0babc42e2d5b8f79e4dec558fd`, chưa adapters hash.
- Runtime hiện tại chỉ có `core/` và `kits/`.
