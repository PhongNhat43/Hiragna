# Browser Verification Checklist — H006 (Lead)

- Ngày kiểm tra: 2026-12-17 (Asia/Saigon)
- Công cụ: Google Chrome headless (CDP) trên worktree `h006-sync-core-0.3.0-draft` (`d161d1d1269e3134e6d11997fcd1429b6c854185`).

## 1. Spec Reader (`valid_spec.md` render từ `.factory/runtime/core/tools/spec-reader/build_spec_html.py`)

- **Mobile `390x844`:**
  - `tables`: 4, `svgs`: 2 (cả `FLOW-01` và `FLOW-02` render thành sơ đồ SVG trực quan, không ASCII/mã thô).
  - `detailsCount`: 1, `collapsedByDefault`: `true` (lớp Đặc tả thi công mặc định thu gọn).
  - `scrollWidth`: 390, `innerWidth`: 390 (`overflowX: false`), `consoleErrors`: 0.
  - Ảnh: `14-spec-reader-mobile-390x844.png`.
- **Desktop `1280x800`:**
  - `scrollWidth`: 1265, `innerWidth`: 1280 (`overflowX: false`), `consoleErrors`: 0.
  - Mở lớp Đặc tả thi công (`allOpened: true`): `overflowXAfterOpen: false`, `consoleErrors`: 0.
  - Ảnh: `15-spec-reader-desktop-1280x800.png`, `16-spec-reader-desktop-expanded.png`.
- **Đối chiếu đủ 6 thành phần theo yêu cầu Cổng 1:**
  1. Danh mục luồng nghiệp vụ: Có bảng tổng hợp `FLOW-01`, `FLOW-02` với loại, trạng thái và link neo (`hasFlowCatalog: true`).
  2. Sơ đồ từng `FLOW-xx`: Có 2 SVG riêng cho `FLOW-01` và `FLOW-02` (`svgs: 2`).
  3. Quy tắc rẽ nhánh: Có mục quy tắc/điều kiện rẽ nhánh (`hasBranching: true`).
  4. Dữ liệu / trạng thái: Có mục thay đổi dữ liệu/trạng thái (`hasDataState: true`).
  5. Ngoại lệ: Có mục ngoại lệ chính (`hasExceptions: true`).
  6. Acceptance liên quan: Có đối chiếu `AC-*` (`hasAcceptance: true`).

## 2. Smoke-test sản phẩm thật — Học từ vựng (`src/index.html` ở `390x844`)

- Vào Học từ vựng → mở `Bảng chữ Hiragana — Bài 1` (`17-hiragna-vocab-list.png`, `overflowX: false`).
- Chạm từ `あ` → mở Bottom Sheet chi tiết (`18-hiragna-vocab-detail.png`).
- Đóng sheet → bấm `Học tiếp 5 từ mới` → mở Flashcard `Thẻ 1/5` (`19-hiragna-vocab-flashcard.png`).
- `consoleErrors`: 0.
