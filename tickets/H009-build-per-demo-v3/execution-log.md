# Execution Log — H009

| Thời gian Asia/Saigon | Actor | Hành động | Kết quả/evidence | Blocker/quyết định cần Phong | Bước tiếp theo |
|---|---|---|---|---|---|
| 2026-12-18 | Rika | Tạo gói ticket H009 theo quyết định của Phong | Chờ đặt demo v3 vào references và giao Lead | Lead chưa khảo sát repo | Lead đọc README, điền kế hoạch, dừng Cổng 1 |
| 2026-12-18 | Factory-Lead | Khảo sát repo + demo v3, viết `04-spec.md`/`04-spec.html`, `03-implementation-plan.md`, trình Cổng 1 (Item 9) | Phong duyệt Cổng 1 (ẩn nút xem lại Bài 26; giữ trống Vocab/Grammar, chỉ seed Tiến độ/Kana) | Đã chốt Cổng 1 | Mở worktree `h009-build-per-demo-v3` và giao Builder Giai đoạn 1 |
| 2026-12-18 | Builder + Lead | Giai đoạn 1 (`d2cada2`): `contentStore.js`, `progressStore.js`, `tests/h009/h009_stores.test.js` | Vocab 39/39, Grammar 24/24, H009 15/15 pass | Không | Giao Giai đoạn 2 |
| 2026-12-18 | Builder + Lead | Giai đoạn 2 (`628b1c9`): Trang chủ vòng tròn Bài 26/50 + 5 mục menu + nối Vocab/Grammar | Toàn bộ unit test pass, giữ nguyên `#vocab-shell` & `#grammar-shell` | Không | Giao Giai đoạn 3 |
| 2026-12-18 | Builder + Lead | Giai đoạn 3 (`a7373c2`) & QA fix (`bab2399`): `#kana-shell`, `#practice-shell`, `#progress-shell`, gỡ 5 script legacy | Vocab 39/39, Grammar 24/24, H009 17/17 pass; Chrome thật Mobile (390×844) & Desktop (1280×800) 0 console/page errors; lưu 9 ảnh vào `evidence/` | Trình Cổng 2 (Item 9) | Chờ Phong duyệt merge `develop` |
| 2026-12-18 | Factory-Lead | Phong duyệt Cổng 2 → merge `feature/h009-build-per-demo-v3` vào `develop`, chạy lại toàn bộ unit test trên `develop`, đóng ticket H009 | Merge sạch, tất cả test pass | Không | Đóng Item 9; chờ ticket Supabase (H010) |
