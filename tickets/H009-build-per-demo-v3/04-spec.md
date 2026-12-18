# 04 — Spec gọn H009 (theo Demo Base v3)

> Nguồn chuẩn: `references/hiragna_base_demo_v3.html`.
> Nguyên tắc bất biến: **không sửa code/giao diện** của hai luồng đã nghiệm thu (`Học từ vựng` H004R và `Học ngữ pháp` H007); chỉ nối điều hướng và nguồn dữ liệu.

## 1. Kiến trúc tổng thể & 5 mục menu

```mermaid
flowchart TD
    Home["Trang chủ (#mode-selection-screen)<br/>Lộ trình vòng tròn N4 · Bài 26/50<br/>Chọn cấp độ: N5 / N4 / N3(khóa)"]
    Home -->|"1. Học Hiragana & Katakana"| Kana["Kana Shell (#kana-shell)<br/>Bảng chữ + Nghe + Luyện nhận mặt chữ"]
    Home -->|"2. Học từ vựng"| Vocab["Vocab Shell (#vocab-shell · H004R)<br/>Giữ nguyên 100% code & theme sáng"]
    Home -->|"3. Học ngữ pháp"| Grammar["Grammar Shell (#grammar-shell · H007)<br/>Giữ nguyên 100% code & theme sáng"]
    Home -->|"4. Luyện tập"| Practice["Practice Shell (#practice-shell)<br/>Xưởng lắp câu theo tình huống"]
    Home -->|"5. Theo dõi tiến độ"| Progress["Progress Shell (#progress-shell)<br/>3 lớp: Tổng quan / Mạnh-Yếu / Radar & Bài"]

    Vocab -->|"← Menu"| Home
    Grammar -->|"← Menu"| Home
    Kana -->|"←"| Home
    Practice -->|"←"| Home
    Progress -->|"←"| Home
    Progress -->|"Vá điểm yếu (chọn sẵn bài)"| Practice
    Practice -->|"Sai → Xem lại khối bài học"| Vocab
    Practice -->|"Sai → Xem lại khối bài học"| Grammar
```

- **Menu chính**: đúng 5 mục; bỏ mục `Ôn tập`, `Tìm kiếm / tra cứu` và cụm nút legacy ở trang chủ.
- **Bộ chọn chữ (`あ` / `漢+あ` / `漢`)**: chỉ hiện ở màn có chữ Nhật (`Kana`, `Vocab`, `Grammar`, `Practice Run`), ẩn ở `Trang chủ` và `Theo dõi tiến độ`.

---

## 2. Sơ đồ từng luồng

### Luồng 1 — Trang chủ & Lộ trình vòng tròn
```mermaid
flowchart LR
    Boot["Mở app / Quay về Home"] --> Read["Đọc ProgressStore<br/>(profiles + vocab + grammar + kana)"]
    Read --> Render["Vẽ vòng tròn Bài 26/50<br/>3 chặng: ✓ N5 / N4(đang học) / N3(sắp có)<br/>1 dòng Tiếp theo: Bài 26 · X mục tới lượt ôn"]
    Render -->|"Chạm N4 ▾"| SheetLv["Bottom Sheet Chọn cấp độ<br/>N5 (xong) · N4 (đang học) · N3 (khóa + toast)"]
    Render -->|"Chạm Mở ›"| Vocab["Mở #vocab-shell"]
```

### Luồng 2 — Học Hiragana & Katakana
```mermaid
flowchart TD
    KStart["Vào #kana-shell<br/>Tab: Hiragana | Katakana"] --> KGrid["Thanh tiến độ Đã thuộc X/Y<br/>Lưới 5 cột theo hàng (hira/kata)"]
    KGrid -->|"Chạm 1 chữ"| KSheet["Bottom Sheet chữ cái<br/>Chữ lớn · Romaji · Ví dụ · 🔊 Nghe · Đánh dấu đã thuộc"]
    KGrid -->|"Luyện nhận mặt chữ"| KQuiz["Quiz 4 lựa chọn Romaji<br/>Chọn → Phản hồi Đúng/Sai + Ví dụ → Câu tiếp theo"]
    KQuiz -->|"Ghi nhận"| Stats["Cập nhật kana_progress & study_sessions<br/>(không ghi SRS)"]
    KQuiz -->|"Thoát"| KGrid
```

### Luồng 3 — Học từ vựng (H004R — Giữ nguyên)
```mermaid
flowchart LR
    Home["Trang chủ: click Học từ vựng"] -->|"event .main-menu-btn[data-menu=vocab]"| VS["#vocab-shell (vocabStudy.js)"]
    VS --> VTabs["Tab Bài học | Tab Ôn tập (tối đa 5 từ, không bù)"]
    VTabs --> VSheet["Bottom Sheet xem nhanh"] --> VDetail["Chi tiết từ (Nghe chậm, Kanji nét, Từ ghép, Cần ôn sớm)"]
    VTabs --> VSession["Buổi học 5 từ (Flashcard → Quiz ẩn Romaji)"]
    VS -->|"← Menu"| Refresh["Về Home & cập nhật lại badge số từ đến hạn"]
```

### Luồng 4 — Học ngữ pháp (H007 — Giữ nguyên)
```mermaid
flowchart LR
    Home["Trang chủ: click Học ngữ pháp"] -->|"event .main-menu-btn[data-menu=grammar]"| GS["#grammar-shell (grammarStudy.js)"]
    GS --> GTabs["Tab Bài học | Tab Ôn tập (tối đa 5 câu)"]
    GTabs --> GDetail["Chi tiết 3 khối Lego (Gốc → Bỏ/Ghép → Hoàn chỉnh)<br/>Bật/tắt Romaji · Nghe · Chạm từ xem nghĩa · Lưu ý tránh sai"]
    GDetail --> GQuiz["Quiz đục lỗ 3 lựa chọn"]
    GS -->|"← Menu"| Refresh["Về Home & cập nhật lại badge số mẫu đến hạn"]
```

### Luồng 5 — Luyện tập (Xưởng lắp câu theo tình huống)
```mermaid
flowchart TD
    PSelect["Chọn 1 hoặc nhiều bài<br/>(Bài 8, Bài 9, Bài 26...)"] --> PCfg["Bottom Sheet Thiết lập buổi<br/>Số câu (5/10/20) · Đáp án (Ngay/Cuối) · Tính giờ · Chữ"]
    PSelect -->|"Bắt đầu luyện"| PRun["Màn luyện tập<br/>Đối thoại + Tình huống + Câu đục lỗ + Đáp án cột dọc"]
    PRun -->|"Chọn đáp án"| PCheck{"Chế độ đáp án?"}
    PCheck -->|"Ngay"| PFeedback["Hiện Đúng/Sai + Giải thích + Romaji<br/>Nếu sai: nút Xem lại khối bài học →"]
    PCheck -->|"Cuối buổi"| PNext["Nút Câu tiếp theo / Xem kết quả"]
    PFeedback -->|"Xem lại khối bài học →"| JumpBack["Mở chi tiết từ/ngữ pháp tương ứng"]
    PFeedback -->|"Tiếp"| PNext
    PNext -->|"Hết câu"| PResult["Tổng kết: Đúng X/Y · Thời gian · Danh sách từng câu<br/>(Không ghi lịch ôn SRS)"]
    PResult -->|"Nếu có câu sai"| PRetry["Luyện lại câu vừa sai"] --> PRun
```

### Luồng 6 — Theo dõi tiến độ (3 lớp)
```mermaid
flowchart TD
    Pr["Vào #progress-shell<br/>Tính trực tiếp từ ProgressStore"] --> L1["Lớp 1 — Đã học được những gì<br/>Bài xong (25/50) · Kana · Từ vựng · Ngữ pháp · Mục chờ ôn"]
    L1 --> L2["Lớp 2 — Mạnh ở đâu, yếu ở đâu<br/>Bài mạnh nhất · Các bài dưới 65% + nút Vá điểm yếu"]
    L2 --> L3["Lớp 3 — Radar 4 kỹ năng + Nhịp tuần + Phân rã theo bài<br/>Lọc: Tất cả bài | Điểm yếu"]
    L2 -->|"Vá điểm yếu"| PracticePre["Mở Luyện tập (chọn sẵn bài yếu)"]
    L3 -->|"Chạm 1 bài"| PracticePre
```

---

## 3. Tách lớp dữ liệu chuẩn bị cho Supabase (H010)

| Nhóm bảng | File local (H009) | Nội dung | Điểm nối Supabase (H010) |
| --- | --- | --- | --- |
| **Content** (read-only) | `src/data/contentStore.js` | `lessons`, `vocabulary` (wrap `vocabData.js`), `grammar_patterns` (wrap `grammarData.js`), `kana` (wrap `hiraganaData.js`), `practice_scenarios` | Thay `contentStore` đọc từ Supabase `select()` |
| **Progress** (read/write) | `src/data/progressStore.js` | `profiles` (goal N4, Bài 26/50, 4 ngày/tuần), `word_progress` (đọc/seed qua `hiragna_vocab_state_v2`), `pattern_progress` (đọc/seed qua `hiragna_grammar_state_v1`), `kana_progress`, `study_sessions` | Thay `progressStore` đồng bộ `upsert()` lên Supabase |

- Khi khởi tạo lần đầu (storage trống), `progressStore` nạp bộ hạt giống nhất quán người học **Bài 26 N4 (đã xong N5 Bài 1–25)** đúng schema của `vocabStorage.js` và `grammarStorage.js`, đảm bảo **một nguồn dữ liệu duy nhất** cho mọi con số trên Trang chủ, Từ vựng, Ngữ pháp, Luyện tập và Tiến độ.
