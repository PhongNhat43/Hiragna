# Ticket H001: Khởi tạo factory quanh Hiragna bằng Orca

## 1. Metadata

- **ID:** `H001`
- **Risk:** `A2` (khởi tạo lớp vận hành/docs/setup; không đổi hành vi app, không migration dữ liệu)
- **Discussion status:** `approved_for_execution`
- **Status (`status`):** `ready_to_merge`
- **Execution status:** `ready_to_merge`
- **Action mode:** `context_load_then_comprehension_check_then_execute`
- **Required participants:** `Phong` (chốt phạm vi/merge), `Antigravity` (Factory-Lead/Coordinator + Reviewer), `OpenCode` (Builder), `Rika` (review cuối khi cần)
- **Next action owner:** `Factory-Lead/Phong`
- **Next action:** `Factory-Lead kiểm tra commit sửa 3 điểm review trên feature/h001-init-factory và trình Phong duyệt merge cuối vào develop; chưa merge/push/tag/xóa nhánh.`
- **Created at:** `2026-12-15 15:57 Asia/Saigon`
- **Updated at:** `2026-12-16 10:35+ Asia/Saigon`
- **Decision owner:** `Phong`
- **Project repo:** `/Users/protonmn004/Documents/GitHub/Hiragna`
- **Project base branch:** `develop` @ `7b364107b51d78f7c371eb4b84978cbb574e197c` (không tự merge vào `main`)
- **Working branch:** `feature/h001-init-factory` (tách từ `develop`, worktree Orca `h001-init-factory`)
- **Factory repo:** `git@github.com:PhongNhat43/software-factory.git` (private; không ghi token vào lock/file)
- **Factory source policy:** Chỉ lấy nguồn factory từ GitHub private `git@github.com:PhongNhat43/software-factory.git`; không dùng local fallback; khi GitHub lỗi kết nối/xác thực/quyền thì dừng bước lấy nguồn và báo Phong cấp quyền.
- **Factory version:** `0.1.0-draft`
- **Factory commit pin:** `de49e52b9d003d83f3ba23bf4e608fb77083bc35`
- **Factory kits:** `web-frontend@0.1.0-draft`, `japanese-learning@0.1.0-draft`
- **Orca Task ID:** `task_a15680e5af42`
- **Orca Dispatch ID:** `ctx_0b346245bfa8`
- **Orca correction Task ID:** `task_47929a8ea0fd`
- **Orca correction Dispatch ID:** `ctx_9a9da9939bd9`
- **Orca worker session:** `orca_session_id:17d19ee2-d880-48b9-9e21-74b3f2689bf9`
- **Orca rerun Task ID (GitHub SSH setup/verify):** `task_8938cbabf26e`
- **Orca rerun Dispatch ID (GitHub SSH setup/verify):** `ctx_d4e326460ca8`
- **Orca rerun worker session:** `orca_session_id:84d7cfff-517a-4017-b01c-4bf64f15790e`
- **Orca review-fix Task ID (3 điểm review 16/12/2026):** `task_a2811f2fc2c4`
- **Orca review-fix Dispatch ID:** `ctx_b2b6c707fd30`
- **Orca review-fix worker session:** `orca_session_id:05d84071-dca9-42df-9707-3caa3f9585e2`
- **Orca coordinator session:** `orca_session_id:e5ee8cf6-9ca6-478a-a18c-b0eb38883176`

## 2. Mục đích

Khởi tạo lớp Software Factory tối thiểu quanh Hiragna để từ H002 trở đi mọi ticket chạy qua Orca với Core/kit đã pin, Spec rõ, worktree riêng, verify và evidence truy vết được. H001 là ticket bootstrap: `scripts/setup-worktree.sh` chưa tồn tại trước ticket này, nên worker đầu tiên dựng setup theo template factory; các worker sau mới dùng Orca `--setup run`.

### 2.1. Ngữ cảnh dự án hiện tại

- Hiragna là web thử nghiệm nghiệp vụ trước app học tiếng Nhật; hướng sản phẩm iOS trước, Android sau, mục tiêu publish app. Bản public hiện tại: `https://phongnhat43.github.io/Hiragna/src/index.html`; `index.html` ở root redirect vào `src/index.html`.
- Base branch tích hợp là `develop`, commit audit `7b364107b51d78f7c371eb4b84978cbb574e197c`; `main` là nhánh phát hành/GitHub Pages, không merge H001 thẳng vào `main`.
- Công nghệ hiện tại: vanilla HTML/CSS/JS, script global, chưa framework/backend/database. Thứ tự load script trong `src/index.html` là contract: `hiraganaData.js` → `progress.js` → `numberData.js` → `lessonsData.js` → `vocabData.js` → `quiz.js` → `numberTrainer.js` → `dailyLesson.js` → `vocabStudy.js`.
- Khung sản phẩm 6 mục: Học từ vựng, Học ngữ pháp, Ôn tập, Luyện tập, Theo dõi tiến độ, Tìm kiếm/tra cứu. Chỉ Học từ vựng đã làm đầy đủ để demo; 5 mục còn lại chủ yếu là placeholder. Legacy menu Quiz/Flashcard/Ôn điểm yếu/Tiến trình/Luyện phát âm/Luyện số/Học theo bài vẫn còn trong entry hiện tại.
- File chính cần biết khi viết architecture: `src/index.html` chứa mọi màn hình; `src/style.css`; `src/quiz.js` legacy nhưng vẫn là dependency `speakJapanese`/`pickWeighted`; `src/vocabData.js` chứa dữ liệu Minna 7 bài + Kanji info; `src/vocabStudy.js` khoảng 1.214 dòng đang trộn state/storage/SRS/sinh câu hỏi/render/điều hướng; `src/lessonsData.js`, `src/dailyLesson.js`, `src/numberTrainer.js`, `src/progress.js` là các module legacy liên quan.
- Dữ liệu hiện tại giữ được: Minna 7 bài, mỗi bài 4 unit, mỗi unit khoảng 5–7 từ; item có `id/jp/reading/meaning/category/usage/example/kanji`; `VOCAB_KANJI_INFO` có strokes/radical/meaning và TTS đang dùng được. Giới hạn: `reading` trộn kana/romaji, chưa tách kana/romaji/Hán Việt; Kanji chưa có Hán Việt/On/Kun/stroke order đầy đủ.
- Logic cũ chưa đạt Spec mới: Học là flashcard lật, Đã nhớ/Chưa nhớ cập nhật SRS ngay; Luyện 5 câu và sai lặp cuối buổi; Ôn hôm nay là danh sách đến hạn mở từng flashcard, chưa phải phiên Ôn tập theo bài/trộn bài. SRS cũ thang 1/3/7/14/30 nhưng sai reset due sau 10 phút, chưa hạ bậc có kiểm soát/mốc ngày/chống ghi trùng/Cần ôn sớm giữ mốc.
- Persistence hiện tại dùng nhiều key localStorage (`hiragna_progress`, `hiragna_weak_items`, `hiragna_item_stats`, `hiragna_daily_lessons`, `hiragna_vocab_settings`, `hiragna_vocab_srs`), chưa `schema_version`/migration/backup; lỗi parse/save có chỗ im lặng. H001 không đổi persistence; H002 mới xử lý backup/migration.
- Tài liệu/quy trình cũ: `AGENTS.md`, `CLAUDE.md`, `docs/ai/{core,product,playbooks,tasks,templates,history}`, `docs/WORKFLOW-GUIDE.md`, `workFlow_main.md`, `scripts/verify.sh`. Verify cũ chủ yếu kiểm tra scaffold/tồn tại file, chưa kiểm tra hành vi app và chưa bao phủ đầy đủ vocab/daily/number. H001 đóng băng `docs/ai` legacy, không xóa/archive.
- Lộ trình 5 phase Phong đã chốt: (1) logic thô/khuôn mẫu/bố cục bằng data fake; (2) thiết kế database và gắn vào web; (3) tích hợp AI theo từng luồng; (4) điều chỉnh luồng/hệ thống; (5) cải thiện/thống nhất UI/UX. H001–H005 là cụm retrofit Phase 1 quanh module Học từ vựng, không phải toàn bộ roadmap sản phẩm.
- Nguồn Lead/worker phải đọc trước khi viết overview/architecture: ticket này, `AGENTS.md`, `src/index.html`, danh sách file `src/`, `scripts/verify.sh`, cấu trúc `docs/ai/` ở mức kiểm kê. Không suy diễn tính năng từ tên file; điểm chưa kiểm chứng ghi rõ là chưa kiểm chứng.

## 3. Quyết định Phong đã chốt

- Cụm retrofit H001–H005 đã được Phong duyệt theo gói khuyến nghị ngày 15/12/2026.
- Không đập toàn bộ Hiragna; giữ repo/lịch sử, `src/` chạy được, GitHub Pages, khung 6 mục, dữ liệu Minna/Kanji/TTS và thay dần module Từ vựng.
- Spec Học Từ Vựng Phase 1 bản 1.0.0 đã chốt; H001 đưa Spec và `srs_engine.md` vào repo, không bàn lại nghiệp vụ.
- Cần ôn sớm với từ Thuộc lòng: đưa vào hàng đợi Hôm nay; đúng giữ Thuộc lòng; sai hạ về mốc 7 ngày.
- `docs/ai` cũ đóng băng tại chỗ trong H001, chỉ đọc legacy; archive/xóa xét riêng sau kiểm kê.
- Phong chỉ duyệt phạm vi/rủi ro và merge cuối. Antigravity critique → điều phối thi công → verify; Rika review một lần ở cuối; chỉ escalate Gemini khi bất đồng, bảo mật/schema hoặc verify fail lặp.
- Không evidence commit/merge phụ và không push lần hai nếu không có lý do truy vết thật.
- **2026-12-15 16:38 — Phong:** Chỉ lấy nguồn factory từ GitHub private `git@github.com:PhongNhat43/software-factory.git`; không dùng local fallback; khi GitHub lỗi kết nối/xác thực/quyền thì dừng bước lấy nguồn và báo Phong cấp quyền.

## 4. Spec Học Từ Vựng Phase 1 phải đưa vào `docs/02_specs/vocab_phase1.md`

- Không tab Luyện tự do trong luồng Từ vựng, không tabbar dưới; **Bài học | Ôn tập** ở đầu màn.
- Ôn tập là bài tập theo bài hoặc trộn bài, SRS chạy ngầm; không luyện riêng từ điểm yếu.
- Romaji hiện ở danh sách/Bottom Sheet/trang chi tiết. Quiz ẩn romaji; từ có Kanji hiện Kanji + Kana; feedback hiện lại romaji nhỏ/nhạt.
- Bottom Sheet gọn: mặt chữ, Kana, Romaji, loa, nghĩa, loại từ nhỏ, biểu tượng trạng thái; không ví dụ, không Hán Việt.
- “Xem chi tiết” mở trang đầy đủ: Hán Việt, ví dụ, cách dùng, Kanji/nét khi dữ liệu đã duyệt có thật. Phase 1 bỏ Từ liên quan và Flashcard lật thẻ ở trang chi tiết.
- Nút **Cần ôn sớm** cố định ở đáy trang chi tiết.
- Buổi học 5 từ. Phiên ôn tối đa 5 câu, chỉ từ đã đến hạn trong phạm vi bài/trộn bài; không bù từ chưa đến hạn.
- Focus Mode chỉ ẩn Segmented Control khi học/ôn, không ẩn ở trang chi tiết.
- Phase 1 chưa làm banner nợ ôn; chỉ hiện số từ đến hạn trên mục Ôn tập.
- Dữ liệu fake/mẫu do Rika/Gemini nháp rồi Phong duyệt; đủ bao phủ từ Kanji, từ thuần Kana, reading cũ trộn kana/romaji và ca thiếu Hán Việt/nét; không ép golden subset cố định.
- Hán Việt/On/Kun/stroke order chỉ hiển thị khi dữ liệu đã duyệt có thật; thiếu thì `null`/`incomplete` và ẩn gọn, không bịa.

## 5. SRS phải đưa vào `docs/02_specs/srs_engine.md`

- Thang ôn 1/3/7/14/30 ngày.
- Hạ bậc khi sai: 30→7, 14→3, 7→3, 3→1, 1→1.
- Cần ôn sớm giữ nguyên mốc SRS; đúng không tăng bậc sớm, sai mới hạ bậc.
- Cần ôn sớm với từ Thuộc lòng: đưa vào Hôm nay; đúng giữ Thuộc lòng; sai hạ về 7 ngày.
- Spec H002 phải khai báo rõ trạng thái, mốc chuyển ngày/múi giờ, quá hạn, giới hạn phiên, chống ghi trùng và cập nhật một lần theo kết quả cuối phiên.

## 6. Allowed files

Chỉ được tạo/sửa các file sau trong worktree H001:

- `tickets/H001-init-factory-orca.md`
- `.factory/lock.json`
- `.gitignore`
- `AGENTS.md`
- `CLAUDE.md` (chỉ sửa thành shim trỏ về `AGENTS.md` nếu cần)
- `docs/01_context/project_overview.md`
- `docs/01_context/architecture.md`
- `docs/01_context/decisions_log.md`
- `docs/02_specs/vocab_phase1.md`
- `docs/02_specs/srs_engine.md`
- `docs/03_backlog/BACKLOG.md`
- `scripts/setup-worktree.sh`
- `scripts/verify.sh`

Không tạo folder/file rỗng. Không tạo `docs/04_knowledge/INDEX.md` nếu chưa có nội dung thật. Không tạo `orca.yaml` trong H001 vì chưa xác nhận cú pháp local worktree setup hook; ghi nhận là việc còn mở tại `docs/01_context/decisions_log.md`.

## 7. Protected paths / ngoài phạm vi

- Không sửa `src/**`, `index.html`, dữ liệu học, localStorage schema hay hành vi app trong H001.
- Không sửa/xóa/archive `docs/ai/**`, `docs/WORKFLOW-GUIDE.md`, `workFlow_main.md` trong H001; chỉ ghi trạng thái legacy trong `AGENTS.md`/decisions log.
- Không sửa repo `software-factory`, không đổi Core/kit, không tag factory.
- Không commit `.factory/runtime/**`, `.factory/evidence/**`, `.env*`, secret/token hoặc fixture tạm.
- Không merge vào `main`, không push, không xóa nhánh nếu Phong chưa duyệt merge cuối.
- Không tự thêm nghiệp vụ/UI ngoài Spec Phase 1 đã chốt.

## 8. Nội dung thi công

1. **Lock:** tạo `.factory/lock.json` pin factory repo/version/commit ở mục 1, `core_bundle_sha256`, hai kit kèm version/`bundle_sha256`, `synced_at`, `synced_by`. Hash phải tính từ đúng commit pin bằng template/script factory (`--hash-core`, `--hash-kit`), không lấy `main` mới nhất hay working tree bẩn.
2. **Setup:** tạo `scripts/setup-worktree.sh` từ template factory, executable; dựng `.factory/runtime/core/` và `.factory/runtime/kits/<kit>/`; chạy lại idempotent; sai hash/version/commit/kit phải fail rõ và không phá runtime cũ; hỗ trợ `--verify`.
3. **Ignore:** `.gitignore` bỏ qua `.factory/runtime/`, `.factory/evidence/`, `.env*` nhưng không bỏ qua `.factory/lock.json`.
4. **AGENTS:** `AGENTS.md` là bản đồ duy nhất: project, thứ tự đọc Core/kit/Spec/ticket, vai Phong/Lead/Builder/Reviewer, protected paths, verify, trạng thái legacy `docs/ai` chỉ đọc/ngừng dùng.
5. **Docs tối thiểu có nội dung thật:** overview, architecture hiện tại + hướng retrofit, decisions log, Spec vocab Phase 1, SRS engine, backlog H001–H005.
6. **Verify project:** `scripts/verify.sh` kiểm tra tối thiểu cấu trúc factory, lock hợp lệ, setup `--verify`, Allowed/protected paths theo khả năng xác định, link nội bộ chính và không có runtime/evidence/secret bị stage. Không biến verify thành kiểm tra hành vi app trong H001.
7. **Orca setup hook:** nếu xác nhận được cú pháp `orca.yaml`, cấu hình setup chạy `bash scripts/setup-worktree.sh` cho worktree mới; nếu chưa xác nhận, ghi rõ là việc còn mở, không đoán.

## 9. Quy trình Orca bắt buộc

0. **Cổng nạp ngữ cảnh và kiểm tra hiểu:** Trước khi tạo Run/Task/Worker hoặc sửa file, Factory-Lead phải đọc toàn bộ ticket này, `AGENTS.md`, `src/index.html`, danh sách file `src/`, `scripts/verify.sh` và cấu trúc `docs/ai/` ở mức kiểm kê. Sau đó trả lời câu hỏi kiểm tra hiểu của Phong/Rika về mục đích, hiện trạng so với Spec đích, vai trò/cổng quyết định, phạm vi/protected paths, bootstrap setup/hash, rủi ro và kế hoạch. Chỉ khi Phong/Rika xác nhận Factory-Lead đã hiểu đúng ý định mới chuyển sang critique thi công và tạo Run/Task. Nếu trả lời sai/mơ hồ, bổ sung ngữ cảnh và hỏi lại; không giao việc để agent tự đoán.
1. Antigravity mở repo Hiragna trong Orca, xác nhận base branch `develop`, working tree và ticket H001.
2. Antigravity critique trước: nói lại mục đích, ranh giới, rủi ro, kế hoạch, tiêu chí nghiệm thu; ghi `agree`/`agree_with_conditions`/`disagree` vào Discussion Log. Điều kiện không đổi phạm vi/luật/bảo mật/schema thì thi công tiếp; bất đồng hoặc điều kiện chạm các miền đó thì dừng phần tranh cãi và escalate Rika/Phong.
3. Antigravity tạo Orca Run theo giai đoạn cho H001 trước bằng `orca orchestration run-create`; không mở sẵn chuỗi Task H001–H005 khi H001 chưa merge vào `develop` và setup/hash chưa kiểm chứng.
4. Antigravity tạo Task H001 bằng `orca orchestration task-create --spec ...`; spec phải chứa đủ nội dung cốt lõi của ticket này, Allowed files, protected paths, acceptance criteria và lệnh verify, không phụ thuộc worker đọc được file ticket chưa commit trên `develop`.
5. Antigravity khởi động OpenCode Builder bằng `worker-start --task <id> --worktree new-child --agent opencode`. Vì setup script chưa tồn tại, H001 dùng setup thủ công theo ticket; không giả vờ `--setup run` đã chạy.
6. OpenCode chỉ sửa Allowed files trong worktree riêng; xong gửi đúng một `worker_done` kèm kết quả, file đã chạm, verify/evidence; kẹt gửi `escalation` hoặc `ask`, không tự mở rộng phạm vi.
7. Factory-Lead review diff, chạy setup lần hai + `--verify`, `./scripts/verify.sh`, kiểm tra kỹ `.factory/lock.json`, `scripts/verify.sh`, protected paths, `git status`/diff chỉ gồm Allowed files, runtime/evidence không bị commit, app legacy không bị sửa. Nếu tranh cãi/lệch chuẩn, thêm Reviewer độc lập/phiên riêng; Rika review cuối.
8. Dừng ở `in_review`, `next_action_owner: Rika/Phong`. Phong duyệt merge vào `develop`; Lead/worker không tự merge/push/tag/xóa nhánh, không merge thẳng `main`.
9. Sau khi H001 merge vào `develop`, smoke-test setup/lock/hash trên worktree thật; chỉ khi đạt mới dùng `--setup run` cho H002 và mở các Task tiếp theo theo phụ thuộc thực tế.

## 10. Acceptance criteria

- [x] Orca Task/Worker H001 được dispatch thật: Task ID `task_a15680e5af42`, Dispatch ID `ctx_0b346245bfa8`, worker session `orca_session_id:17d19ee2-d880-48b9-9e21-74b3f2689bf9`; correction dispatch Task ID `task_47929a8ea0fd`, Dispatch ID `ctx_9a9da9939bd9`; rerun GitHub SSH Task ID `task_8938cbabf26e`, Dispatch ID `ctx_d4e326460ca8`, worker session `orca_session_id:84d7cfff-517a-4017-b01c-4bf64f15790e`; Run ID `run_7baa74ee9a54`.
- [x] `.factory/lock.json` pin đúng factory commit `de49e52b9d003d83f3ba23bf4e608fb77083bc35`, `factory_repo` là GitHub private `git@github.com:PhongNhat43/software-factory.git`, Core hash `5615e2a80e4b30e8ec7e840394c022820958f53462545a425836446c7f56010b` và hai kit hash `web-frontend` `5f9d63bc1f2ee9fd84ab0ef3ba53a56362c98fc0bb22fdf54d04433d34fb82c6`, `japanese-learning` `0aecf3e0978e9fe974bd994df30fff2d578d065eb7fbb7d32e407b38af27fead`; hash tính lại trực tiếp từ GitHub SSH tại commit pin khớp 100%.
- [x] `scripts/setup-worktree.sh` executable, dựng runtime Core + hai kit từ GitHub SSH (`de49e52b9d003d83f3ba23bf4e608fb77083bc35`), chạy lần hai idempotent, `--verify` PASS, sai hash fail rõ — đạt (`EXIT=0`; fail-closed sai `core_bundle_sha256` và sai kit `web-frontend` đều `EXIT=1`, không tạo runtime).
- [x] `.factory/runtime/` và `.factory/evidence/` không bị Git theo dõi; `.env*` bị ignore (giữ `!.env.example`); `.factory/lock.json` không bị ignore và được commit theo dõi.
- [x] `AGENTS.md` là bản đồ duy nhất và ghi `docs/ai` legacy chỉ đọc/ngừng dùng.
- [x] Spec vocab Phase 1 và SRS engine khớp mục 4–5, gồm Cần ôn sớm Thuộc lòng đã chốt.
- [x] Backlog ghi H001–H005, H002 được phép tách H002a/H002b nếu critique thấy quá lớn.
- [x] `./scripts/verify.sh` PASS đủ 6 mục (`Verify PASSED.`, `EXIT=0`) sau khi dựng runtime từ GitHub SSH.
- [x] `git status`/diff chỉ gồm Allowed files; không sửa `src/**`, `index.html`, `docs/ai/**`; không track `.factory/runtime/**`, `.factory/evidence/**`, `.env*`.
- [x] Ticket dừng `in_review`, `next_action_owner: Rika/Phong`, chờ Rika review và Phong duyệt merge cuối vào `develop`; chưa merge/push/tag/xóa nhánh.

## 11. Discussion Log

### 2026-12-15 15:57 Asia/Saigon — Rika — tạo ticket bootstrap Orca

- **Lập trường:** `agree`
- **Nội dung:** T005 đã khép, `main`/`origin/main` của software-factory cùng ở `de49e52b9d003d83f3ba23bf4e608fb77083bc35`. Phong nhắc chuyển sang bật Orca và khởi tạo theo workflow thay vì tiếp tục giao Antigravity trực tiếp. H001 là ticket bootstrap đầu tiên trong Orca.
- **Đề xuất tiếp theo:** Antigravity critique, tạo Run/Task, khởi động OpenCode worker và dừng `in_review`.

### 2026-12-15 15:59 Asia/Saigon — Rika — kết quả kiểm tra nhận thức Gemini

- **Kết quả:** Gemini nắm đúng khung Spec Phase 1 khi được hỏi theo mục: điều hướng Bài học/Ôn tập, Bottom Sheet/chi tiết, buổi học 5 từ, quiz ẩn romaji/feedback, ôn tối đa 5 câu chỉ từ đến hạn, SRS/hạ bậc/Cần ôn sớm, Focus Mode và dữ liệu Phase 1.
- **Giới hạn:** Gemini tự nhận chưa đọc nguyên văn Spec 1.0.0/mã nguồn mới nhất trong phiên hiện tại; lượt nhớ tự do ban đầu còn lẫn hành vi legacy như thẻ lật/Đã nhớ–Chưa nhớ cập nhật lịch, khu Luyện và lặp câu sai. Một số chi tiết Gemini nêu thêm chưa kiểm chứng: tổng quan quá hạn, hoàn tác/thoát ngang, tên/ký hiệu 5 trạng thái, phát âm từng câu ví dụ, lật thẻ trong buổi học, dạng quiz/đáp án nhiễu chi tiết, mốc ngày/chống ghi trùng.
- **Chuẩn áp dụng:** Worker chỉ dùng mục 3–5 của ticket này làm Spec chuẩn cho H001; không đưa các chi tiết Gemini tự thêm vào `vocab_phase1.md`/`srs_engine.md` nếu chưa được Phong chốt hoặc đối chiếu Spec gốc. Cần ôn sớm Thuộc lòng trong mục 3/5 đã được Phong duyệt sau lượt kiểm tra Gemini.

### 2026-12-15 16:05 Asia/Saigon — Rika/Gemini — đồng thuận setup Orca lại từ đầu

- **Bối cảnh:** Phong đã xóa Bot Factory-Lead cũ và workspace Hiragna khỏi Orca để setup lại chuẩn.
- **Lập trường Gemini:** `agree_with_conditions`; Rika chấp nhận các điều kiện vì không đổi phạm vi H001–H005 đã duyệt.
- **Mô hình chốt để setup:** Project Hiragna gắn workspace điều phối `develop`; Bot `Factory-Lead` là vai Coordinator có quyền critique/tạo-theo dõi Run-Task-worker/review/dừng `in_review`, không tự làm Builder/merge/push; OpenCode Go là worker theo ticket trong worktree `new-child`, không tạo Bot Builder bền vững; chưa tạo Bot Reviewer bền vững, chưa bật automation/gh PR tự động.
- **Điều kiện:** Run/Task mở theo giai đoạn H001 trước; sau H001 merge `develop` mới smoke-test setup/lock/hash rồi quyết dùng `--setup run` cho H002; merge vào `develop` qua review + Phong duyệt, `main` do Phong giữ cổng; H001 review kỹ lock/verify/protected paths và thêm Reviewer riêng nếu tranh cãi/lệch chuẩn.
- **Ticket chưa commit:** Task spec Orca chứa đủ nội dung cốt lõi; worker tạo ticket chuẩn trên branch H001; không commit thẳng `develop` chỉ để chuyển file; sau merge dọn bản tạm trùng nếu còn.

### 2026-12-15 16:27 Asia/Saigon — Phong — cổng nạp ngữ cảnh/kiểm tra hiểu

- **Quyết định:** Từ H001 và các lần giao việc sau, ban đầu phải nạp hết ngữ cảnh/thông tin cần thiết cho agent, sau đó hỏi và trao đổi vài câu để kiểm tra; chỉ khi chắc chắn agent hiểu đúng ý muốn truyền đạt mới giao việc thi công.
- **Áp dụng H001:** Factory-Lead đọc ticket/nguồn bắt buộc, trả lời câu hỏi kiểm tra hiểu và critique trước; chưa tạo Run/Task/Worker hoặc sửa file cho tới khi Phong/Rika xác nhận đạt.

### 2026-12-15 16:25 Asia/Saigon — Antigravity (Factory-Lead) — critique trước thi công

- **Lập trường:** `agree_with_conditions`
- **Mục đích:** Khởi tạo lớp Software Factory tối thiểu quanh Hiragna (Core v0.1 + kit `web-frontend@0.1.0-draft`, `japanese-learning@0.1.0-draft` pin tại `de49e52b9d003d83f3ba23bf4e608fb77083bc35`, `setup-worktree.sh`, `verify.sh`, `AGENTS.md`, context/spec/backlog) để từ H002 trở đi chạy qua Orca với runtime/verify/evidence truy vết được.
- **Ranh giới & đối chiếu thực tế:**
  - Base `develop` ở `7b36410` (`orca-skill`); `tickets/H001-init-factory-orca.md` hiện là file untracked trên `develop` nên worktree `new-child` sẽ không có sẵn file này — Task spec phải tự chứa đủ nội dung cốt lõi và worker tự tạo/cập nhật file ticket trên nhánh `feature/h001-init-factory`.
  - Allowed files cấp phép `docs/03_backlog/BACKLOG.md` và `tickets/H001-init-factory-orca.md` (không tạo `docs/03_tasks/` ngoài danh sách Allowed files, không tạo `docs/04_knowledge/INDEX.md` rỗng).
  - Protected paths: giữ nguyên `src/**`, `index.html`, `docs/ai/**`, `docs/WORKFLOW-GUIDE.md`, `workFlow_main.md`; không commit `.factory/runtime/**`, `.factory/evidence/**`, `.env*`.
- **Rủi ro phát hiện khi kiểm chứng môi trường:**
  1. `git ls-remote git@github.com:PhongNhat43/software-factory.git` trả `Permission denied (publickey)`. (Correction 16:38 của Phong đã bãi bỏ phương án local fallback; chỉ dùng nguồn GitHub private.)
  2. Chưa có tài liệu xác nhận cú pháp `orca.yaml` cho local worktree setup hook (Orca repo đang lưu `hookSettings.scripts.setup` ở metadata repo).
  3. Khi Phong duyệt merge `feature/h001-init-factory` vào `develop`, cần dọn/di dời file untracked `tickets/H001-init-factory-orca.md` trên `develop` trước để `git merge` không bị chặn do ghi đè untracked file.
- **Điều kiện thực thi (không đổi phạm vi/luật/bảo mật/schema):**
  1. Dùng `.factory/lock.json` với `factory_repo` là GitHub private `git@github.com:PhongNhat43/software-factory.git`; ghi rõ giới hạn SSH trong `docs/01_context/decisions_log.md` + evidence; không dùng local fallback.
  2. Không đoán/không tạo `orca.yaml`; ghi nhận trạng thái mở vào `decisions_log.md` và evidence.
  3. Worker OpenCode Go chạy trên model ngoài họ Gemini để giữ độc lập `vs_builder`, trên branch `feature/h001-init-factory` tách từ `develop`.
- **Kế hoạch:** Tạo Item + Run H001 + Task H001 tự chứa → khởi động OpenCode Go worker trong worktree `new-child` từ `develop` (branch `feature/h001-init-factory`) → chờ `worker_done` → Lead review kỹ `.factory/lock.json`, `scripts/verify.sh`, protected paths, diff và chạy lại setup/verify → dừng `in_review` chờ Rika/Phong duyệt merge.
- **Tiêu chí nghiệm thu:** Khớp 10/10 mục ở phần 10 của ticket này; không mở sẵn H002–H005; không tự merge/push/tag/xóa nhánh.

### 2026-12-15 16:36 Asia/Saigon — OpenCode Go (Builder) — execution report H001 (superseded bởi correction 16:38)

- **Trạng thái ban đầu:** báo `in_review`; bị correction 16:38 của Phong thay thế vì đã dùng nguồn local fallback, không được phép.
- **Đã làm ban đầu:** Tạo/cập nhật đủ các Allowed files của H001: `tickets/H001-init-factory-orca.md`, `.factory/lock.json`, `.gitignore`, `AGENTS.md`, `CLAUDE.md`, `docs/01_context/{project_overview.md,architecture.md,decisions_log.md}`, `docs/02_specs/{vocab_phase1.md,srs_engine.md}`, `docs/03_backlog/BACKLOG.md`, `scripts/setup-worktree.sh`, `scripts/verify.sh`. Không tạo `orca.yaml`, không tạo `docs/04_knowledge/INDEX.md`, không tạo `docs/03_tasks/`, không sửa `src/**`/`index.html`/`docs/ai/**`.
- **Bằng chứng bị bãi bỏ:** runtime dựng từ nguồn local fallback đã bị xóa (`rm -rf .factory/runtime`) và không được coi là evidence đạt. Xem correction report bên dưới và mục 13 Evidence.
- **Đề xuất tiếp theo (cũ):** Rika/Phong review; đã thay bằng trạng thái `blocked` chờ Phong cấp quyền GitHub SSH.

### 2026-12-15 16:38 Asia/Saigon — Phong — chỉ lấy nguồn factory từ GitHub

- **Quyết định:** Chỉ lấy nguồn factory từ GitHub private `git@github.com:PhongNhat43/software-factory.git`; không dùng local fallback.
- **Khi lỗi:** Khi GitHub lỗi kết nối/xác thực/quyền thì dừng bước lấy nguồn và báo Phong cấp quyền (không thay bằng nguồn khác, không coi runtime dựng từ nguồn khác là evidence đạt).
- **Áp dụng ngay:** `.factory/lock.json` đổi `factory_repo` về GitHub SSH; xóa runtime dựng từ local; sửa `AGENTS.md`, `docs/01_context/decisions_log.md`, ticket/evidence; thử lại `./scripts/setup-worktree.sh`; nếu GitHub chặn thì cập nhật ticket `blocked`, `next_action_owner: Phong`.

### 2026-12-15 16:40 Asia/Saigon — OpenCode Go (Builder) — correction report H001

- **Trạng thái:** `blocked`, `next_action_owner: Phong`.
- **Đã làm:** Đổi `.factory/lock.json` `factory_repo` thành `git@github.com:PhongNhat43/software-factory.git` (giữ nguyên version/commit/core hash/2 kit hash); xóa `.factory/runtime/`; bỏ tham chiếu local fallback khỏi `AGENTS.md` và `docs/01_context/decisions_log.md`; ghi quyết định 16:38 của Phong vào decisions log + ticket; chạy thử `./scripts/setup-worktree.sh 2>&1` với nguồn GitHub SSH.
- **Kết quả:** `./scripts/setup-worktree.sh` fail với `[FAIL] git clone --no-checkout --quiet git@github.com:PhongNhat43/software-factory.git ... failed: git@github.com: Permission denied (publickey).` (EXIT=1); `.factory/runtime/` không tồn tại; dừng bước lấy nguồn, không fallback. `./scripts/verify.sh` fail đúng 1 lỗi ở bước 3 (`Missing runtime directory .../.factory/runtime`) do chưa có runtime từ GitHub; các bước kiểm tra tĩnh 1,2,4,5,6 đều OK; không sửa `verify.sh` để bỏ qua check runtime.
- **Còn lại:** Phong cấp quyền SSH/GitHub truy cập `git@github.com:PhongNhat43/software-factory.git`; sau đó chạy lại `./scripts/setup-worktree.sh`, kiểm tra idempotent + `--verify`, chạy `./scripts/verify.sh`, cập nhật evidence thực tế từ GitHub rồi mới chuyển `in_review` (`next_action_owner: Rika/Phong`); chưa merge/push/tag/xóa nhánh.

### 2026-12-16 09:41+ Asia/Saigon — Phong — xác nhận chạy lại setup/verify sau khi mở quyền GitHub SSH

- **Quyết định:** Quyền SSH tới `git@github.com:PhongNhat43/software-factory.git` đã thông (`git ls-remote` trả `de49e52b9d003d83f3ba23bf4e608fb77083bc35 HEAD`); chạy lại toàn bộ setup/verify từ nguồn GitHub SSH, tính lại hash tại commit pin, kiểm chứng idempotent + `--verify`, test fail-closed, chạy `./scripts/verify.sh` và cập nhật evidence thực tế.
- **Phạm vi:** Chỉ sửa `tickets/H001-init-factory-orca.md`; không fallback local; không sửa protected paths/legacy app; không merge/push/tag/xóa nhánh; chuyển ticket sang `in_review` (`next_action_owner: Rika/Phong`).

### 2026-12-16 09:44 Asia/Saigon — OpenCode Go (Builder) — rerun setup/verify từ GitHub SSH (`in_review`)

- **Trạng thái:** `in_review`, `next_action_owner: Rika/Phong`.
- **Đã làm:** Kiểm tra nhánh `feature/h001-init-factory` và `.factory/lock.json`; tính lại hash trực tiếp từ GitHub SSH tại `de49e52b9d003d83f3ba23bf4e608fb77083bc35` (Core + `web-frontend` + `japanese-learning` khớp 100% lock); chạy `./scripts/setup-worktree.sh` lần 1 dựng `.factory/runtime/` từ GitHub SSH (`EXIT=0`); chạy lần 2 idempotent (`Runtime already up to date and verified`) và `--verify` (`Runtime verified against lock`, `EXIT=0`); chạy fail-closed trong `mktemp -d` ngoài repo với lock sai `core_bundle_sha256` và sai kit `web-frontend` (`bundle_sha256`) đều `EXIT=1`, fail rõ mismatch, `RUNTIME_CREATED=no`, đã xóa thư mục tạm; chạy `./scripts/verify.sh` PASS đủ 6 mục (`Verify PASSED.`, `EXIT=0`); kiểm tra `git status`/`git diff --name-only develop`/`git ls-files` xác nhận không track `.factory/runtime/**`, `.factory/evidence/**`, `.env*`.
- **Evidence:** `.factory/evidence/h001-github-hashes.log`, `.factory/evidence/h001-github-setup-pass.log`, `.factory/evidence/h001-setup-idempotent-verify.log`, `.factory/evidence/h001-fail-closed.log`, `.factory/evidence/h001-verify-pass.log`, `.factory/evidence/h001-git-status-diff-pass.log`.
- **Còn lại:** Rika review một lần ở cuối (đối chiếu `commit_sha` trên `feature/h001-init-factory`) và trình Phong duyệt merge cuối vào `develop`; chưa merge/push/tag/xóa nhánh; `orca.yaml` vẫn là việc còn mở.

### 2026-12-16 10:35+ Asia/Saigon — Phong — review corrections (3 điểm) & chuyển `ready_to_merge`

- **Quyết định:** Chốt mô hình vận hành 16/12/2026 (plan đơn giản 1 agent; plan phức tạp Rika + Gemini dưới chỉ đạo Phong; gói plan/demo/logic/dữ liệu/ngữ cảnh chuyển giao đầy đủ cho Factory-Lead, Factory-Lead vận hành độc lập được; Factory-Lead khảo sát viết Spec gọn, Spec qua review độc lập, Phong duyệt Spec mới mở dây chuyền, ủy quyền giới hạn `A2`/`A3` khi Phong vắng mặt; Factory-Lead giao/giám sát Builder và là kênh báo cáo lỗi duy nhất với Phong; Phong tập trung lập plan/duyệt Spec/việc khó/nghiệm thu/duyệt merge cuối và giữ cổng `main`).
- **Phân chia H001–H005:** H001 `ready_to_merge`; H002 chỉ tách lõi dữ liệu/SRS trước UI lớn (được tách H002a/H002b); H003 Bài học + danh sách/Bottom Sheet/trang chi tiết/Cần ôn sớm; H004 buổi học 5 từ + ôn tập theo bài/trộn bài tối đa 5 câu; H005 giữ nghiệm thu `web-qa` và dọn legacy có kiểm soát.
- **Phạm vi sửa:** chỉ 4 file `docs/03_backlog/BACKLOG.md`, `AGENTS.md`, `.factory/lock.json`, `tickets/H001-init-factory-orca.md`; lock chỉ đổi `synced_at`; không chạm `src/**`, `index.html`, `docs/ai/**`; chạy lại setup `--verify` + `verify.sh` PASS; chuyển `ready_to_merge` (`next_action_owner: Factory-Lead/Phong`).

## 12. Execution Log

Ghi các mốc quan trọng trong lúc chạy H001 (không chờ `worker_done` mới tổng kết). Raw output dài lưu trong `.factory/evidence/` — thư mục này nằm trong `.gitignore`, **không commit**, không chứa secret/token/`.env`. Run ID dùng chung: `run_7baa74ee9a54`.

| Thời gian (Asia/Saigon) | Actor | Run / Task / Dispatch ID | Hành động | Kết quả / evidence (raw path) | File đã chạm / lệnh kiểm chứng | Blocker / quyết định cần Phong | Next step |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 2026-12-15 16:36 | Builder (OpenCode Go) | Run `run_7baa74ee9a54`; Lượt 1: Task `task_a15680e5af42`, Dispatch `ctx_0b346245bfa8` | Tạo bộ Allowed files H001 ban đầu, tạm dùng local fallback và báo `in_review` | Bị correction 16:38 của Phong bãi bỏ; runtime dựng từ nguồn local đã xóa, không dùng làm evidence đạt | 13 Allowed files H001 (xem mục 13.5) | Quyết định 16:38: chỉ dùng nguồn GitHub private | Nhận và áp dụng correction |
| 2026-12-15 16:38 | Factory-Lead (Antigravity) | Run `run_7baa74ee9a54`; Lượt 2: Task `task_47929a8ea0fd`, Dispatch `ctx_9a9da9939bd9` | Gửi correction GitHub-only: chỉ lấy nguồn từ `git@github.com:PhongNhat43/software-factory.git`; cấm local fallback; lỗi SSH thì dừng và báo Phong cấp quyền | Tiếp thu correction; ghi nhận quyết định vào ticket + decisions log; evidence: `.factory/evidence/h001-correction-github-only.log` | `tickets/H001-init-factory-orca.md`, `docs/01_context/decisions_log.md` | Chưa có (tiếp theo là kiểm chứng GitHub SSH) | Áp dụng correction ngay |
| 2026-12-15 16:39–16:40 | Builder (OpenCode Go) | Run `run_7baa74ee9a54`; Lượt 2: Task `task_47929a8ea0fd`, Dispatch `ctx_9a9da9939bd9` | Đổi `.factory/lock.json` `factory_repo` sang GitHub SSH; `rm -rf .factory/runtime`; sửa `AGENTS.md`, `docs/01_context/decisions_log.md`, ticket; chạy `./scripts/setup-worktree.sh 2>&1` và `./scripts/verify.sh 2>&1` | Setup fail `[FAIL] git clone --no-checkout --quiet git@github.com:PhongNhat43/software-factory.git ... failed: git@github.com: Permission denied (publickey).` (EXIT=1), `.factory/runtime/` không tồn tại; verify fail 1 lỗi bước 3 do thiếu runtime, các bước tĩnh 1,2,4,5,6 OK; raw: `.factory/evidence/h001-github-ssh-setup.log`, `.factory/evidence/h001-verify.log`, `.factory/evidence/h001-correction-github-only.log` | `.factory/lock.json`, `AGENTS.md`, `docs/01_context/decisions_log.md`, `tickets/H001-init-factory-orca.md`; commit `8e2378bec5fa26ef2a8edeb5a97017e347b37926` | GitHub SSH chưa có quyền: cần Phong cấp quyền SSH/GitHub | Dừng ở `blocked`, `next_action_owner: Phong` |
| 2026-12-15 16:44 | Factory-Lead (Antigravity) | Run `run_7baa74ee9a54`; Lượt 3: Task `task_467cbd70135b`, Dispatch `ctx_68b43a20296d` | Yêu cầu bổ sung mục 12 Execution Log theo từng mốc và lưu raw output dài vào `.factory/evidence/` (không commit) | Tiếp thu; thêm mục 12, đẩy Evidence thành mục 13; raw: `.factory/evidence/h001-correction-github-only.log`, `.factory/evidence/h001-github-ssh-setup.log` | `tickets/H001-init-factory-orca.md` | Không có blocker mới | Cập nhật ticket + raw evidence trước khi commit |
| 2026-12-15 16:45 | Builder (OpenCode Go) | Run `run_7baa74ee9a54`; Lượt 3: Task `task_467cbd70135b`, Dispatch `ctx_68b43a20296d` | Hoàn tất thêm `## 12. Execution Log`, đổi Evidence thành `## 13. Evidence`, tạo raw logs `.factory/evidence/{h001-github-ssh-setup.log,h001-verify.log,h001-correction-github-only.log,h001-git-status-diff.log}`, kiểm tra git status/diff | Ticket cập nhật; raw evidence lưu ngoài Git; `git diff --name-only develop` chỉ còn 13 Allowed files; `.factory/evidence/**` ignored/không track; xem `.factory/evidence/h001-git-status-diff.log` | `tickets/H001-init-factory-orca.md` (và raw logs ignored); lệnh `./scripts/verify.sh` (fail đúng bước 3 do chưa có runtime GitHub), `git status`, `git diff --name-only develop` | Giữ blocker hiện tại: Phong cấp quyền SSH/GitHub | Commit lên `feature/h001-init-factory` (SHA ghi trong `worker_done`); chờ Phong cấp quyền rồi chạy lại setup/verify |
| 2026-12-16 09:41+ | Phong | Run ID: `run_7baa74ee9a54`; Task `task_8938cbabf26e`, Dispatch `ctx_d4e326460ca8` | Xác nhận quyền GitHub SSH đã thông (`git ls-remote` trả `de49e52b... HEAD`), giao chạy lại setup/verify từ GitHub SSH và cập nhật ticket/evidence | Nhận lệnh; phạm vi chỉ sửa `tickets/H001-init-factory-orca.md`; không fallback local; không merge/push/tag/xóa nhánh | `tickets/H001-init-factory-orca.md`; `git ls-remote git@github.com:PhongNhat43/software-factory.git HEAD` | Không | Chạy hash + setup từ GitHub SSH |
| 2026-12-16 09:42 | Builder (OpenCode Go) | Run ID: `run_7baa74ee9a54`; Task `task_8938cbabf26e`, Dispatch `ctx_d4e326460ca8` | Kiểm tra nhánh `feature/h001-init-factory`, `git status`, `.factory/lock.json`; tính lại hash Core và hai kit trực tiếp từ GitHub SSH tại commit pin bằng `--hash-core`/`--hash-kit` | Khớp 100% lock: Core `5615e2a8...6010b`, `web-frontend` `5f9d63bc...b82c6`, `japanese-learning` `0aecf3e0...7fead`; raw: `.factory/evidence/h001-github-hashes.log` | `./scripts/setup-worktree.sh --hash-core git@github.com:PhongNhat43/software-factory.git de49e52b9d003d83f3ba23bf4e608fb77083bc35`; `--hash-kit ... web-frontend`; `--hash-kit ... japanese-learning` | Không | Chạy setup lần 1 từ GitHub SSH |
| 2026-12-16 09:42 | Builder (OpenCode Go) | Run ID: `run_7baa74ee9a54`; Task `task_8938cbabf26e`, Dispatch `ctx_d4e326460ca8` | Chạy `./scripts/setup-worktree.sh` lần 1 dựng `.factory/runtime/` (Core + 2 kit) từ GitHub SSH | PASS `[OK] Runtime provisioned and verified at de49e52b9d003d83f3ba23bf4e608fb77083bc35 (0.1.0-draft).` (`EXIT=0`); raw: `.factory/evidence/h001-github-setup-pass.log` | `./scripts/setup-worktree.sh` | Không | Chạy lại setup lần 2 + `--verify` |
| 2026-12-16 09:42 | Builder (OpenCode Go) | Run ID: `run_7baa74ee9a54`; Task `task_8938cbabf26e`, Dispatch `ctx_d4e326460ca8` | Chạy `./scripts/setup-worktree.sh` lần 2 (idempotent) và `./scripts/setup-worktree.sh --verify` | PASS `[OK] Runtime already up to date and verified...` (`EXIT=0`) và `[OK] Runtime verified against lock (de49e52b9d003d83f3ba23bf4e608fb77083bc35, 2 kit(s)).` (`EXIT=0`); raw: `.factory/evidence/h001-setup-idempotent-verify.log` | `./scripts/setup-worktree.sh`; `./scripts/setup-worktree.sh --verify` | Không | Chạy test fail-closed |
| 2026-12-16 09:43 | Builder (OpenCode Go) | Run ID: `run_7baa74ee9a54`; Task `task_8938cbabf26e`, Dispatch `ctx_d4e326460ca8` | Chạy fail-closed trong 2 thư mục `mktemp -d` ngoài repo (copy `scripts/setup-worktree.sh` + lock sai `core_bundle_sha256`; lock sai kit `web-frontend` `bundle_sha256`), trỏ `git@github.com:PhongNhat43/software-factory.git`, sau đó xóa thư mục tạm | Cả 2 case `EXIT=1`, fail rõ mismatch (`core_bundle_sha256 mismatch...`, `bundle_sha256 mismatch for kit 'web-frontend'...`), `RUNTIME_CREATED=no`, `TMP1_EXISTS=no`, `TMP2_EXISTS=no`; raw: `.factory/evidence/h001-fail-closed.log` | `mktemp -d` ngoài repo; `./scripts/setup-worktree.sh` (bản copy trong tmp) | Không | Chạy `./scripts/verify.sh` |
| 2026-12-16 09:43 | Builder (OpenCode Go) | Run ID: `run_7baa74ee9a54`; Task `task_8938cbabf26e`, Dispatch `ctx_d4e326460ca8` | Chạy `./scripts/verify.sh` kiểm tra đủ 6 mục sau khi có runtime từ GitHub SSH | PASS đủ 6 mục, `Verify PASSED.`, `EXIT=0`; raw: `.factory/evidence/h001-verify-pass.log` | `./scripts/verify.sh` | Không | Kiểm tra git status/diff/ls-files |
| 2026-12-16 09:43 | Builder (OpenCode Go) | Run ID: `run_7baa74ee9a54`; Task `task_8938cbabf26e`, Dispatch `ctx_d4e326460ca8` | Kiểm tra `git status`, `git diff --name-only develop`, `git ls-files` xác nhận không track `.factory/runtime/**`, `.factory/evidence/**`, `.env*` | Working tree sạch trước khi sửa ticket; diff `develop` gồm 13 Allowed files; `git ls-files .factory` chỉ có `.factory/lock.json`; raw: `.factory/evidence/h001-git-status-diff-pass.log` | `git status --short`; `git diff --name-only develop`; `git ls-files .factory` | Không | Cập nhật ticket + verify lại + commit |
| 2026-12-16 09:44 | Builder (OpenCode Go) | Run ID: `run_7baa74ee9a54`; Task `task_8938cbabf26e`, Dispatch `ctx_d4e326460ca8` | Cập nhật `tickets/H001-init-factory-orca.md` (metadata `in_review`, Task/Dispatch ID mới, AC, Discussion Log, Execution Log, Evidence 13.1–13.6), chạy lại `./scripts/verify.sh` lần cuối và commit lên `feature/h001-init-factory` | Ticket `in_review`, `next_action_owner: Rika/Phong`; verify cuối PASS 6/6 (`Verify PASSED.`, `EXIT=0`, raw `.factory/evidence/h001-verify-pass.log`); commit chỉ gồm `tickets/H001-init-factory-orca.md` (SHA thực tế ghi trong `worker_done`); chưa push/merge/tag/xóa nhánh | `tickets/H001-init-factory-orca.md`; `./scripts/verify.sh`; `git commit` | Không | Rika review & Phong duyệt merge |
| 2026-12-16 10:35+ | Builder (OpenCode Go) | Review-fix 3 điểm: Task `task_a2811f2fc2c4`, Dispatch `ctx_b2b6c707fd30` | Sửa 3 điểm review của Phong: cập nhật `BACKLOG.md` (H001–H005 theo phân chia 16/12/2026), `AGENTS.md` (mục 5 mô hình vận hành chốt 16/12/2026), `.factory/lock.json` (chỉ `synced_at` → `2026-12-16T09:42:53+07:00`), cập nhật ticket; chạy `./scripts/setup-worktree.sh --verify` và `./scripts/verify.sh` | Cả hai lệnh PASS (`EXIT=0`), raw: `.factory/evidence/h001-review-fixes-verify.log`; `git diff --name-only 085cae04...` chỉ gồm 4 file cho phép; commit `feature/h001-init-factory` (SHA ghi trong `worker_done`); không push/merge/tag/xóa nhánh | `docs/03_backlog/BACKLOG.md`, `AGENTS.md`, `.factory/lock.json`, `tickets/H001-init-factory-orca.md` | Không | Chuyển `ready_to_merge`; Factory-Lead/Phong duyệt merge |

## 13. Evidence

### 13.1. Snapshot & môi trường

- **Run ID:** `run_7baa74ee9a54`; lượt rerun GitHub SSH: Task ID `task_8938cbabf26e`, Dispatch ID `ctx_d4e326460ca8`, worker session `orca_session_id:84d7cfff-517a-4017-b01c-4bf64f15790e`.
- **Base:** `develop` @ `7b364107b51d78f7c371eb4b84978cbb574e197c` (audit `7b36410`).
- **Nhánh:** `feature/h001-init-factory` (worktree `/Users/protonmn004/orca/workspaces/Hiragna/h001-init-factory`); HEAD trước khi cập nhật ticket lượt này: `bb3e4d0d66bcbf1e4e7ad612bf4b5e3f733c61aa`.
- **Commit:** commit cập nhật ticket lượt rerun GitHub SSH trên `feature/h001-init-factory`; SHA thực tế ghi trong `worker_done`.
- **Môi trường:** macOS `26.5.1` (arm64-apple-darwin25), GNU bash `3.2.57`, git `2.50.1 (Apple Git-155)`, Python `3.9.6`; không chạy browser/UI trong H001.
- **Nguồn factory:** chỉ `git@github.com:PhongNhat43/software-factory.git` (private), pin `de49e52b9d003d83f3ba23bf4e608fb77083bc35`; `git ls-remote` trả `de49e52b9d003d83f3ba23bf4e608fb77083bc35 HEAD`; không dùng local fallback.

### 13.2. Hash pin & setup từ GitHub SSH (lần 1, lần 2 idempotent, `--verify`)

- **Hash tính lại trực tiếp từ GitHub SSH tại commit pin** (`--hash-core`, `--hash-kit`, khớp 100% `.factory/lock.json`):
  - `core_bundle_sha256`: `5615e2a80e4b30e8ec7e840394c022820958f53462545a425836446c7f56010b`
  - `web-frontend`: `5f9d63bc1f2ee9fd84ab0ef3ba53a56362c98fc0bb22fdf54d04433d34fb82c6`
  - `japanese-learning`: `0aecf3e0978e9fe974bd994df30fff2d578d065eb7fbb7d32e407b38af27fead`
  - Raw: `.factory/evidence/h001-github-hashes.log`
- **Setup lần 1:** `./scripts/setup-worktree.sh` → `[OK] Runtime provisioned and verified at de49e52b9d003d83f3ba23bf4e608fb77083bc35 (0.1.0-draft).` (`EXIT=0`); raw: `.factory/evidence/h001-github-setup-pass.log`.
- **Setup lần 2 (idempotent):** `./scripts/setup-worktree.sh` → `[OK] Runtime already up to date and verified at de49e52b9d003d83f3ba23bf4e608fb77083bc35 (0.1.0-draft).` (`EXIT=0`).
- **`--verify`:** `./scripts/setup-worktree.sh --verify` → `[OK] Runtime verified against lock (de49e52b9d003d83f3ba23bf4e608fb77083bc35, 2 kit(s)).` (`EXIT=0`); raw lần 2 + verify: `.factory/evidence/h001-setup-idempotent-verify.log`.

### 13.3. Fail-closed (sai hash trong thư mục tạm ngoài repo)

- Chạy trong 2 thư mục `mktemp -d` ngoài repo (copy `scripts/setup-worktree.sh` + `.factory/lock.json` sửa hash, `factory_repo` trỏ `git@github.com:PhongNhat43/software-factory.git`), sau đó xóa thư mục tạm:
  - Case 1 sai `core_bundle_sha256`: `[FAIL] core_bundle_sha256 mismatch: lock expects 0000...0000, computed 5615e2a8...6010b`; `EXIT=1`; `RUNTIME_CREATED=no`.
  - Case 2 sai kit `web-frontend` `bundle_sha256`: `[FAIL] bundle_sha256 mismatch for kit 'web-frontend': lock expects ffff...ffff, computed 5f9d63bc...b82c6`; `EXIT=1`; `RUNTIME_CREATED=no`.
  - Cleanup: `TMP1_EXISTS=no`, `TMP2_EXISTS=no`.
- Raw: `.factory/evidence/h001-fail-closed.log`.

### 13.4. `./scripts/verify.sh` PASS

- Chạy `./scripts/verify.sh` sau khi dựng runtime từ GitHub SSH: PASS đủ 6 mục (`Verify PASSED.`, `EXIT=0`): required factory files; lock JSON hợp lệ/đúng pin/không secret; `setup-worktree.sh --verify` PASSED; không track `.factory/runtime/**`, `.factory/evidence/**`, `.env*`; `.gitignore` rules đúng (giữ `.factory/lock.json` và `!.env.example`); markdown links nội bộ resolve.
- Chạy lại `./scripts/verify.sh` lần cuối sau khi sửa `tickets/H001-init-factory-orca.md`: PASS đủ 6 mục (`Verify PASSED.`, `EXIT=0`).
- Raw: `.factory/evidence/h001-verify-pass.log`.
- **Sau lượt sửa 3 điểm review 16/12/2026 (Task `task_a2811f2fc2c4`, Dispatch `ctx_b2b6c707fd30`):** chạy `./scripts/setup-worktree.sh --verify` và `./scripts/verify.sh` đều PASS (`EXIT=0`, `Runtime verified against lock`, `Verify PASSED.`); raw tổng hợp: `.factory/evidence/h001-review-fixes-verify.log`.

### 13.5. `.factory/lock.json`, phạm vi file & Git

- **Lock:** `factory_repo` `git@github.com:PhongNhat43/software-factory.git`; `factory_version` `0.1.0-draft`; `factory_commit` `de49e52b9d003d83f3ba23bf4e608fb77083bc35`; core hash và 2 kit hash như mục 13.2 (khớp hash tính lại từ GitHub SSH); không chứa token/credential.
- **File đã tạo/sửa trên nhánh (13 Allowed files, không thêm file ngoài Allowed):**
  - `tickets/H001-init-factory-orca.md` (lượt này chỉ sửa file này)
  - `.factory/lock.json`
  - `.gitignore`
  - `AGENTS.md`
  - `CLAUDE.md`
  - `docs/01_context/project_overview.md`
  - `docs/01_context/architecture.md`
  - `docs/01_context/decisions_log.md`
  - `docs/02_specs/vocab_phase1.md`
  - `docs/02_specs/srs_engine.md`
  - `docs/03_backlog/BACKLOG.md`
  - `scripts/setup-worktree.sh` (executable `755`)
  - `scripts/verify.sh` (executable `755`)
- **Không có trong diff:** `src/**`, `index.html`, `docs/ai/**`, `docs/WORKFLOW-GUIDE.md`, `workFlow_main.md`, `.claude/**`, `.codex/**`, `orca.yaml`, `docs/04_knowledge/**`, `docs/03_tasks/**`.
- **Git status/diff/ls-files:** `git diff --name-only develop` gồm đúng 13 Allowed files; `git ls-files .factory` chỉ có `.factory/lock.json`; không có `.factory/runtime/**`, `.factory/evidence/**`, `.env*` bị track; `.factory/evidence/**` ignored cục bộ; raw: `.factory/evidence/h001-git-status-diff-pass.log`.
- **Bảo mật:** không có token/secret/`.env` trong file commit, lock, log hay evidence; không dùng local fallback ở bất kỳ file evidence nào.

### 13.6. Giới hạn & việc còn mở (`ready_to_merge`)

1. **Factory-Lead/Phong kiểm tra & duyệt merge:** ticket chuyển `ready_to_merge`, `next_action_owner: Factory-Lead/Phong`; Factory-Lead kiểm tra commit sửa 3 điểm review trên `feature/h001-init-factory` và trình Phong duyệt merge cuối vào `develop`; chưa merge/push/tag/xóa nhánh.
2. **`orca.yaml`:** chưa xác nhận cú pháp local worktree setup hook nên không tạo/không đoán schema; vẫn là việc còn mở tại `docs/01_context/decisions_log.md`.
3. **Run/Task/Dispatch:** Run ID `run_7baa74ee9a54`; lượt rerun GitHub SSH Task `task_8938cbabf26e`, Dispatch `ctx_d4e326460ca8`, worker session `orca_session_id:84d7cfff-517a-4017-b01c-4bf64f15790e`; lượt sửa 3 điểm review 16/12/2026: Task `task_a2811f2fc2c4`, Dispatch `ctx_b2b6c707fd30`, worker session `orca_session_id:05d84071-dca9-42df-9707-3caa3f9585e2`; các lượt trước ghi tại metadata.
4. **Chưa chạy kiểm thử hành vi app/UI:** đúng phạm vi H001; sẽ thực hiện từ H002 trở đi sau khi H001 merge vào `develop`.
