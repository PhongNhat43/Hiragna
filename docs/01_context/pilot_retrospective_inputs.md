# Đầu vào tổng kết thí điểm H002–H004 và Core v3

Phong yêu cầu lưu các nội dung dưới đây trong lúc chạy thí điểm. Sau khi hoàn thiện H004, tổng kết toàn bộ luồng, phân tích bằng bằng chứng/số liệu thật, rồi mới đề xuất cập nhật Core v3. Không sửa Core theo cảm tính giữa thí điểm.

## 1. Spec HTML

Spec hiện tại đúng nội dung nhưng còn giống tài liệu kỹ thuật được render đẹp hơn. Mục tiêu mới:

- Nhìn vào là biết tài liệu nói về gì, người dùng đi qua luồng nào, cần thực hiện những gì.
- Ít chữ hơn, tự nhiên hơn, dữ liệu có cấu trúc hơn.
- Trọng tâm là nghiệp vụ và luồng, trình bày trực quan bằng sơ đồ màn hình, timeline, bảng quy tắc và chặng thi công.
- Chia hai lớp:
  - Lớp duyệt: mục đích, luồng người dùng, quy tắc cốt lõi, lịch/trạng thái, chặng thực hiện, điểm cần Phong quyết.
  - Lớp thi công: mã SCR/FLOW/DATA/AC, data contract, trường hợp biên, verify và evidence.
- Văn phong ngắn, chủ động, nói rõ người dùng làm gì và kết quả là gì; thuật ngữ kỹ thuật chỉ dùng khi cần.
- Markdown vẫn là nguồn chuẩn. Spec Reader dựng phần trực quan từ khối có cấu trúc; không sửa tay HTML, không để LLM viết lại toàn bộ trang mỗi vòng.

## 2. Model routing

- Lead Antigravity chỉ dùng Gemini 4 Hydrogen (`google/gemini-4-hydrogen`); hết quota/không khả dụng thì dừng báo Phong, không tự đổi model.
- Builder OpenCode ưu tiên MiMo V2.6 Flash Free (`opencode/mimo-v2.6-flash-free`) cho web/UI và DeepSeek V4.1 Flash Free (`opencode/deepseek-v4.1-flash-free`) cho logic.
- Hết free trong ngày mới dùng bản trả phí tương ứng; web ưu tiên MiMo V2.6 Flash.
- Chuyển trả phí sớm nếu fail hai lần liên tiếp cùng lỗi hoặc lệch contract ở luồng phức tạp.
- Reviewer dùng phiên riêng, model tối thiểu ngang bản trả phí, không nạp lịch sử chat Builder.
- Ghi model thực tế, lý do chuyển model, token, tool calls, thời gian, vòng sửa và kết quả verify.

## 3. Token/context/checkpoint

Chính sách C004 provisional:

- Lead/Builder: cảnh báo 120k/45%; checkpoint + phiên mới 180k/60%; dừng cứng 240k/70%.
- Reviewer: cảnh báo 100k/45%; checkpoint + phiên mới 150k/60%; dừng cứng 200k/70%.
- Budget A2 mềm/cứng tính `uncached_input + output`: Lead 60k/90k; Builder 120k/180k; Reviewer 50k/80k.
- Giữ tối thiểu 15% ngân sách hoặc 1–2 lượt cuối để checkpoint/bàn giao.
- Chỉ cấp thêm tối đa một lần +50% khi tiến độ đạt ít nhất 70% và nguyên nhân khách quan; lần vượt thứ hai hỏi Phong.
- Telemetry: `role | model | mode | uncached_in | cached_in | output | cache_hit% | tool_calls | mins | handoffs`; không có số thật ghi `mode=est`.
- Checkpoint tối đa 300 từ gồm bước hiện tại, việc đã xong/commit, file đã chạm, blocker, việc tiếp theo chính xác, Spec version, trạng thái reset dữ liệu, commit tích hợp mới nhất, schema/key lưu trữ.
- Phiên mới đọc `AGENTS.md` → ticket → Spec → checkpoint → Git status/diff; đối chiếu checkpoint với Git thật.
- Chạm ngưỡng checkpoint thì mở phiên mới; không dùng nén context để kéo dài xuyên chặng.

## 4. Số liệu cần thu trong H002–H004

- Thời gian và số vòng trao đổi để chốt Spec.
- Số lần Phong phải can thiệp ngoài hai cổng chính.
- Model/token/tool calls/thời gian theo vai trò và chặng.
- Số lần chạm ngưỡng context, checkpoint, mở phiên mới, chuyển model.
- Số vòng Builder sửa, lỗi lặp, Reviewer reject và nguyên nhân.
- Verify/QA bắt được lỗi gì; lỗi nào lọt tới Phong.
- Mức dễ hiểu của báo cáo Lead và Spec HTML.
- Phần nào của Core giúp việc chạy nhanh/chắc hơn; phần nào gây nghi lễ hoặc tốn tài nguyên.

## 5. Sau H004

1. Tổng kết luồng thí điểm từ Spec đến nghiệm thu.
2. Phân tích số liệu và bằng chứng thật.
3. Tách bài học thành giữ nguyên, sửa, bỏ và cần thử thêm.
4. Đề xuất Core v3 trình Phong duyệt.
5. Chỉ cập nhật Core sau khi Phong chốt phạm vi/rủi ro.

## 6. Lớp đệm nhánh tích hợp cho Core v3

Phong đề xuất sau thí điểm H004 thêm một lớp đệm để `develop` không nhận trực tiếp từng chặng chưa qua nghiệm thu cuối:

```text
develop
  -> feature/<ten-tinh-nang>        (nhánh tích hợp của cả tính năng)
       -> ticket/<id-1>              (worktree Builder)
       -> ticket/<id-2>
       -> ticket/<id-3>
```

- Lead merge từng ticket vào nhánh tích hợp sau verify/review kỹ thuật.
- Phong nghiệm thu toàn bộ tính năng trên nhánh tích hợp.
- Đạt mới merge nhánh tích hợp vào `develop`.
- `main` vẫn là mốc phát hành riêng do Phong quyết.
- Cần quy định đồng bộ `develop` vào nhánh tích hợp khi tính năng kéo dài, xử lý xung đột, thời gian sống tối đa và điều kiện bỏ qua lớp đệm cho việc A3 rất nhỏ.
- Đây là ứng viên Core v3, chưa áp dụng ngược cho H002–H004 nếu Phong chưa chốt riêng.

## 7. Khung setup Core v3 (bản tổng hợp trước khi H004 đóng)

Trạng thái: bản chuẩn bị để Phong duyệt phạm vi. Chưa sửa Core khi H004 chưa nghiệm thu Cổng 2 và chưa có metrics cuối/UAT defect escape.

### P0 — phải có

1. **Git integration branch:** `develop -> feature/<tinh-nang> -> ticket/<id>`; Lead merge ticket vào feature sau verify/review; Phong nghiệm thu toàn tính năng rồi mới merge develop; xóa feature/ticket/worktree sau merge; A3 rất nhỏ được bỏ qua lớp đệm.
2. **Model routing + quota fallback:** khai báo model chính/dự phòng theo vai; Lead phát hiện worker dừng do quota/tool error, checkpoint diff hiện tại, chuyển model dự phòng trên cùng worktree/nhánh, không chờ reset và không làm lại từ đầu.
3. **Context packet theo ticket:** chỉ nạp AGENTS rút gọn, ticket, đoạn Spec liên quan, rules liên quan, Repo Map và file code cần thiết; không nạp toàn bộ Spec/kit theo mặc định.
4. **Comprehension Check thật:** 1–2 câu nghiệp vụ/biên có đáp án kiểm chứng được, không chỉ tóm tắt ticket; sai thì bổ sung context và hỏi lại trước khi sửa code.
5. **Ticket sizing/timebox thực tế:** giới hạn file/miền logic; A2 tương tự H002/H003 dự kiến Builder 45–60 phút; ghi riêng thời gian đọc context/code/verify/rework/review/chờ.
6. **Review phân tầng:** Reviewer độc lập cho dữ liệu/UI/rủi ro cao; chỉ chạy lại test trọng yếu + kiểm tra ngữ nghĩa, không mặc định lặp toàn bộ QA nếu evidence Builder đủ tin cậy.
7. **QA harness dùng chung:** đưa script trình duyệt/CDP/Playwright thành công cụ tái sử dụng của Kit/Project; evidence chỉ chứa log/ảnh/kết quả, không chứa script dùng một lần.
8. **Spec hai lớp:** Markdown có Tổng quan duyệt nhanh và Đặc tả thi công; Spec Reader mặc định thu gọn phần thi công; không xây parser/DSL riêng.
9. **Checkpoint/resume:** checkpoint tối đa 300 từ, đối chiếu Git diff/status; chuyển ticket chỉ cập nhật architecture 3–5 dòng, không truyền nguyên checkpoint cũ.
10. **Metrics/telemetry:** ghi model, thời gian theo pha, tool calls, token actual/est, context peak, rework, reject, quota incident, thời gian chờ, số lần Phong can thiệp và UAT defect escape.
11. **Báo cáo Lead:** kết luận trước, tối đa khoảng 120 từ phần chính, kỹ thuật tách cuối; không khẳng định không rủi ro khi chưa có evidence.
12. **Verify Core:** kiểm cấu trúc/link/secret/fixture/Spec Reader/Git workflow/model fallback/checkpoint bằng test xác định; máy không chấm văn phong/nghiệp vụ.

### P1 — làm khi có nhu cầu thật

- Playwright CLI chính thức trong web-qa.
- Context7/Figma/DB MCP read-only theo phiên.
- Plugin telemetry/checkpoint/budget guard chỉ khi có API/hook thật, pin version/hash và rollback một bước.
- Tự động hóa Orca/orca.yaml chỉ sau smoke-test thật.

### Giữ nguyên

- Hai cổng Phong: duyệt Spec và nghiệm thu cuối.
- Ticket là kênh truyền đạt chính thức.
- Lead sở hữu bài toán, Builder tạm theo ticket, Reviewer phiên độc lập theo rủi ro.
- Core/Kit/Project/Adapter tách miền; tên model/quota nằm ở Adapter/Project.
- Không sửa Core theo cảm tính; bài học chỉ thăng hạng khi có bằng chứng hoặc lỗi nghiêm trọng.
