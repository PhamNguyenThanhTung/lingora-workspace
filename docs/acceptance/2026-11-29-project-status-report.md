# Báo cáo tình trạng dự án Lingora (2026-11-29)

Nguồn: `origin/main` sau PR #36, #37, #39; các PR đang mở; báo cáo nghiệm thu M4 (PR #29); plan ngày 26–27/11.
Trạng thái dùng: `MERGED` (đã vào main), `PR_OPEN`, `OWNER` (chờ chủ dự án), `NOT_STARTED`.

## 1. Đã hoàn thành (trên main)

| Hạng mục | Kết quả |
|---|---|
| Slice 1–11 (catalogue, teacher, authoring, review/publish, assessment authoring, learner auth, tiến độ, luyện tập/chấm) | ACCEPTED, có verification trong `plans/` |
| Slice 12 (onboarding, xác nhận email cross-device) | ACCEPTED (chủ dự án thử public 2026-11-21); hồ sơ ACC-04 còn thiếu ô evidence (`OWNER`) |
| Sprint 3–6 (onboarding, home/gamification, SRS v2, Writing SRS) | Nghiệm thu local; Writing SRS sau cờ `WRITING_SRS_ENABLED` |
| Findings vòng 1–3 (F1–F15, D1–D10, G1–G4, G11–G12) | PR #10–#20 merged |
| Gói C: EXT-02 danh mục ký tự, EXT-03 nghiệm thu Writing SRS | PR #31, #32 merged |
| U1 server + U2 giao diện lộ trình game hoá, hồ sơ, nhiệm vụ | PR #34, #35 merged |
| Trang `/write` (Luyện viết) với dữ liệu nét kana/kanji/hanzi | merged |
| Nội dung core EN/JA/ZH (24 bài/level) + seed | PR #36 merged |
| Sửa seed khi DB dev đã có demo | PR #37 merged |
| Kế hoạch, audit UI, ảnh hành trình | PR #39 merged |

## 2. Nghiệm thu lại M4 trên `main` (2026-11-29)

Chạy trên `origin/main` sau PR #36/#37/#39: Chromium thật (Playwright) với production build local, PostgreSQL disposable, auth synthetic, axe-core `color-contrast`. Học viên đã onboard khoá EN A1, các viewport 375, 390 và 1440 px.

**Gate tự động:** typecheck PASS; feature (web 439, admin, lesson-content 100) và component (web, admin) đều 0 fail; build admin + web PASS. Không chạy integration/E2E PostgreSQL trong lần này.

| Mã | Lỗi M4 | Kết quả trên main | Bằng chứng |
|---|---|---|---|
| M4-F01 | Catalogue tràn ngang 375px | **PASS** | scrollWidth = innerWidth ở `/home`, catalogue, player, `/profile`, `/quests`, `/write` (375, 390, 1440) |
| M4-F02 | Tương phản thấp | **PASS** (sau PR #41) | Lần đầu: catalogue 4 vi phạm (badge 3,66 / 3,54), `/profile` 12 vi phạm (chữ muted 3,57), do `opacity` trên thẻ khoá và huy hiệu chưa đạt. Sau khi bỏ opacity: axe `color-contrast` 0 vi phạm ở `/home`, catalogue, player, `/profile`, `/quests`, `/write` (375, 390, 1440) |
| M4-F03 | Focus thoát modal | **PASS** (popover khoá bài, bottom sheet đổi lộ trình) | Focus vào đúng hộp thoại, Tab giữ trong hộp, Esc đóng và trả focus về nút gọi. Modal xác nhận nộp bài của giáo viên chưa kiểm lại |
| M4-F04 | `lang` sai ở practice/SRS | **PASS cho khối làm bài** (sau PR #41) | Lần đầu: câu hỏi và lựa chọn không có `lang`. Sau khi sửa: lựa chọn, câu điền chỗ trống, câu gốc/cấu trúc, token và ô nhập có `lang={contentLang}` (xác nhận `lang="en"` trên khoá EN). SRS/Warm-up và khoá ja/zh/fr chưa chạy lại |
| M4-F05 | Tiền tố "Bài N" | **PASS** | Home: "Bài 1: Chào hỏi cơ bản"; player và breadcrumb cùng tiêu đề; không còn lệch tiền tố. Tiêu đề bài trong Catalogue dựa vào code (`numberedTitle`), chưa đọc được bằng selector |

Kết luận: F01–F05 đều đạt trên `main` trong phạm vi đã kiểm (khoá EN, Chromium, 3 viewport). Còn mở: SRS/Warm-up và khoá ja/zh/fr cho F04, modal xác nhận nộp bài của giáo viên cho F03. **Release A chưa đóng hẳn** cho tới khi chạy lại phần này và nghiệm thu public.

Không kiểm lại trong lần này: thiết bị thật, IME, trình đọc màn hình, zoom 200%, reduced motion, offline retry, đường giáo viên/Admin, SRS và Writing SRS.

## 3. PR đang mở

| PR | Nội dung | Điều kiện |
|---|---|---|
| #33 EXT-01 cách đọc tiếng Nhật | Migration additive `20261128010000_vocabulary_reading_fields` | Chủ dự án chạy `prisma migrate deploy` trên production **trước**, rồi mới merge/deploy |
| #30 EXT-04 TTS | Bước 1 (helper + `SpeakButton`) | Bước 2 gắn nút vào bài học chờ #33 |
| #38 Mở rộng core EN/JA/ZH ~30 bài/level, 450+ từ | CI xanh | Merge, rồi seed vào DB dev |
| #29 Báo cáo M4 (LOCAL_FAIL) | Chỉ tài liệu, đã cũ so với main | Quyết định: merge làm bằng chứng lịch sử hoặc đóng |

## 4. Đã code, chờ merge

Các PR xếp chồng nên "MERGED" trên #45-#47 chỉ là merge vào nhánh nền, chưa vào `main`. Chỉ cần merge **một** PR cuối:

| PR | Trạng thái |
|---|---|
| #44 | Plan A (nút phát âm): đã vào `main` |
| #45, #46, #47 | Plan B, C, D: đã merge vào nhánh nền của stack, chưa vào `main` |
| #48 | `feat/u5-level-skip` → `main`: gộp B+C+D. **Đây là PR cần merge.** Có migration D1a/D1b, xem runbook bước 10 |

## 4b. Chưa làm

- B6: gỡ trang `/review` (còn nhiều test e2e Postgres dùng `/review`, cần chạy được DB mới sửa an toàn). Hiện `/review` không còn link dẫn tới và chỉ tạo phiên MEANING.
- Giai đoạn 3 (plan E): rương thưởng, avatar, cài đặt hồ sơ.
- Plan F, assessment learner runtime: **đã làm** (PR #52, #53, #56 merged). Plan E, duyệt và xuất bản phiên bản đề ở Admin: **đã làm** (PR #55), xem mục 6.

## 5. Việc của chủ dự án

1. Điền evidence ACC-04 (ngày thử, deployment/SHA) cho Slice 12.
2. Chạy migration #33 trên production trước khi merge.
3. Sửa revision/audio Bài 7/8 trên production (H12).
4. Quyết định rollout Writing SRS (cờ production đang TẮT).
5. Cung cấp benchmark Save/Submit (H7 chưa đo).
6. Duyệt dọn worktree (DOC-03): các worktree của nhánh đã merge.

## 6. Chưa kiểm chứng và vướng mắc

- Plan F: giải pháp thiết kế đã chốt. Band suy ra từ điểm (đạt từ 80%; PLACEMENT chọn Level đầu tiên chưa đạt), đáp án chỉ ghi một lần lúc nộp (trigger chặn UPDATE nên nháp lưu ở sessionStorage), PLACEMENT chạy sau onboarding và re-base context nếu chưa hoàn thành bài nào. Đã kiểm chứng trên production ngày 2026-11-29: LEVEL_UP N5→N4 với đề do GV soạn (6 câu), điểm 100%, +20 XP, DB ghi attempt/result/6 response, working level lên N4, huy hiệu LEVEL_COMPLETED idempotent. PLACEMENT lần đầu trả 503 vì `self_report` ghi JSON null thay vì SQL NULL (vi phạm `learning_contexts_start_shape_check`); đã sửa ở PR #56 (`Prisma.DbNull`, thêm log lỗi bất ngờ). Sau sửa: finalize 200, điểm 100%, đề xuất N4, replay cùng key trả cùng kết quả, cùng key khác nội dung hoặc key mới trả 409 `ALREADY_FINALIZED`. **Chưa kiểm chứng trên production:** hàng DB sau placement (`start_source`, `start_result_id`, plan cũ REPLACED; context test đã ở N4 và chưa có bài hoàn thành nên chưa rõ bước re-base có thực thi), rollback 409 `CONTEXT_CHANGED`. Test Postgres cho start/finalize/PLACEMENT/LEVEL_UP/CONTEXT_CHANGED đã viết (PR #58, `npm run test:integration:assessment`) nhưng **chưa từng chạy**: CI không có Postgres.
- Plan E đã làm (PR #55): API `POST /api/assessment-versions/{id}/transition` (APPROVE, REQUEST_CHANGES, PUBLISH, ARCHIVE, WITHDRAW) và nút trong Catalogue; PUBLISH tự lưu trữ version đang hoạt động cũ. Đã dùng trên production (APPROVE, 409 `STALE_VERSION`, PUBLISH). Đã dọn trên production sau khi test: version PLACEMENT `6a525311-…` chuyển ARCHIVED bằng chính API này, bài 1 và bài 2 giao lại cho Trần Thu Hà. Còn sót: context học của tài khoản test ở N4 với một lượt PLACEMENT (chưa đặt lại), bài 1 còn một revision APPROVED chưa publish, bài 2 còn một revision phát sinh lúc test.
- `loadNextLesson` đã ưu tiên bài mở của level đang học (PR #57), cùng quy tắc với đường học. Hai e2e Playwright (`learning-mvp-e2e`, `writing-practice-e2e`) vẫn mở `/review` (nay chỉ redirect về `/home`) và chưa viết lại. CI không chạy test `*-postgres` hay e2e.
- Admin DB production chậm (~1s/query); transaction mặc định 5s gây 503 khi đổi phân công, đã nâng lên 30s (PR #53).
- Integration/e2e Postgres của plan B, C, D chưa chạy được (không có DB trong môi trường làm việc). Migration D1a/D1b chưa áp lên DB nào.

- Public production sau các PR #34–#37: chưa nghiệm thu public (`PUBLIC_NOT_VERIFIED`).
- Thiết bị thật, IME, trình đọc màn hình: chưa chạy.
- Nghe/đối chiếu nội dung audio Bài 8 bằng người: chưa làm.
