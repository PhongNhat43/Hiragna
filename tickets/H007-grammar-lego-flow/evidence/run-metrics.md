# Run metrics H007 — đo luồng Core 0.3.0-draft

Lead cập nhật bảng này theo từng mốc, không đợi đóng ticket mới nhớ lại. Đây là số đo thí điểm cho tính năng đầu tiên sau H006: Builder Muse Ember, Reviewer họ GLM. Không bịa số: không đo được thì ghi `UNVERIFIED` hoặc `null` và nêu lý do.

| Chặng | Provider / exact model | Bắt đầu–kết thúc (Asia/Saigon) | Active mins | Tool calls | Quota trước → sau | Kết quả đo được |
|---|---|---|---:|---:|---|---|
| Lead khảo sát + viết Spec/plan | Antigravity / Gemini 4 Hydrogen (Medium) | 17/12/2026 16:44–16:55 (trừ ~6m chờ demo v3) | 5 | `UNVERIFIED` | `UNVERIFIED` | Hoàn tất `spec.md` (2 lớp + 5 sơ đồ) & `03-implementation-plan.md`; test vocab 39/39 pass; preflight Builder `opencode-go/muse-ember-1.1`, Reviewer `opencode-go/glm-5.4` |
| Chờ Phong duyệt Cổng 1 | Phong | 17/12/2026 16:55–17:01 | Không tính active (6m) | — | — | Duyệt Cổng 1 kèm 3 điều kiện (đường dẫn demo v3, Reviewer `opencode-go/glm-5.3`, evidence 3 nút menu) + chỉnh ví dụ `から` thứ 2 |
| Builder thi công | OpenCode / `opencode-go/muse-ember-1.1` | 17/12/2026 17:02–17:06 | 4 | `UNVERIFIED` | `UNVERIFIED` | Acceptance đạt ngay lần đầu: 13/14 (1 lỗi nhỏ CSS box-sizing trên mobile); chạm 8 allowed files (`acdd87e`) |
| Lead tự kiểm sản phẩm thật | Antigravity / Gemini 4 Hydrogen (Medium) | 17/12/2026 17:06–17:13 | 5 | `UNVERIFIED` | `UNVERIFIED` | 0 blocker/major; phát hiện 2 lỗi CSS nhỏ (box-sizing mobile 390px + Lego desktop wrap); 10 ảnh evidence + 0 lỗi console |
| Reviewer độc lập | OpenCode / `opencode-go/glm-5.3` | 17/12/2026 17:06–17:11 | 5 | `UNVERIFIED` | `UNVERIFIED` | `PASS_WITH_NOTES @ acdd87e`; 0 blocker, 0 major, 4 minor không chặn |
| Sửa sau Lead/Reviewer | OpenCode / `opencode-go/muse-ember-1.1` | 17/12/2026 17:12–17:12 | 1 | `UNVERIFIED` | `UNVERIFIED` | 1 vòng sửa; nguyên nhân `loi-code` (box-sizing `#grammar-shell` + `.grammar-lego-steps` desktop, commit `89b8d2f`) |
| Chờ Phong nghiệm thu Cổng 2 | Phong | 17/12/2026 17:14–17:21 | Không tính active (7m) | — | — | Nghiệm thu đạt Cổng 2; 0 lỗi lọt tới nghiệm thu (`uat_defect_escape: 0`) |

## Ghi thêm khi phát sinh

- Đổi model/fallback: thời điểm, exact model cũ → mới, lý do quota/khu vực/tool/parse/chất lượng, checkpoint/diff được giữ thế nào. Tối đa hai lần đổi model thật; lần thứ ba dừng báo Phong.
- Worker treo, hết quota, nén context hoặc mở phiên mới: thời điểm, chặng, cách khôi phục, thời gian mất.
- Nguyên nhân vòng sửa chọn một nhãn chính: `spec-thieu`, `builder-hieu-sai`, `loi-code`, `loi-test`, `doi-yeu-cau`, `quota-tool`.
- Token/cost chỉ ghi khi đo thật theo phiên; không tách được thì `token_mode: unavailable`, các trường token/cost để `null`.
- `closed_at` và `uat_defect_escape` trong `metrics.json` chỉ chốt sau khi Phong duyệt Cổng 2, không ghi trước như H006.
- Khi trình Cổng 2, Lead tóm tắt ba số để điều chỉnh luồng: tổng active mins không gồm chờ Phong, acceptance đạt ngay lần đầu, tổng vòng sửa kèm nguyên nhân chính.
