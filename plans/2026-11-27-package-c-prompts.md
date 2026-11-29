# Prompt gói C — dán từng khối vào một session agent riêng

Worktree đã tạo sẵn (từ origin/main @ 5e83429): ../lingora-c1, ../lingora-c2, ../lingora-c3, ../lingora-c4. Thứ tự merge: C3 → C2 → C1 → C4.

## C3 — EXT-03 Writing SRS (Sonnet)
```text
Mở session trong thư mục: /home/tung/workspace/school/project1/lingora-c3

Quy tắc chung (bắt buộc):
- Worktree của luồng này ĐÃ được tạo sẵn (xem dòng 'Worktree' bên dưới). Dùng luôn, không tạo lại, không code trong thư mục lingora-workspace (có WIP của chủ dự án).
- Đọc AGENTS.md trong worktree, rồi /home/tung/workspace/school/project1/lingora-workspace/plans/2026-11-27-package-c-proposal.md (§1–§6) và /home/tung/workspace/school/project1/lingora-workspace/plans/2026-11-27-mvp-acceptance-and-gamified-ui-spec.md (§15.3 bất biến, §16 DB disposable và lệnh test). Hai file plan này CHƯA commit nên worktree không có: đọc bằng đường dẫn tuyệt đối, chỉ đọc, không sửa, không commit.
- KHÔNG: merge PR, deploy, chạy prisma migrate deploy trên production, ghi/sửa dữ liệu production, đặt biến môi trường Vercel, bật cờ production, đăng ký email thật, cấu hình SMTP, đổi mật khẩu Admin, nhập dữ liệu nét chữ từ nguồn ngoài. Không dùng credential production.
- Migration chỉ additive, không SQL trigger, không sửa migration cũ.
- Chỉ sửa file thuộc luồng của mình (bảng §4 trong proposal). Cần chạm file luồng khác thì DỪNG và báo.
- Xong: push, mở PR vào main, báo cáo theo spec chính §19.2 (PR, SHA, lệnh đã chạy kèm PASS/FAIL, việc chưa làm và lý do, ảnh). Dùng đúng nhãn trạng thái (CODED, LOCAL_PASS, NOT_RUN…). Không ghi PUBLIC_PASS khi chưa có bằng chứng production.
- Chủ dự án quyết đã chốt: Q-C1..Q-C11 theo cột mặc định trong proposal §6. Không hỏi lại.

Worktree: /home/tung/workspace/school/project1/lingora-c3 (nhánh test/ext03-writing-srs).
Việc: proposal §3 và §7. Làm Bước 1 ở §3.2. Chạy các suite ở §3.4 với WRITING_SRS_ENABLED=true và WRITING_SRS_LEARNER_IDS=<UUID của fixture>. Viết thêm test cho ca 1–5 nếu còn thiếu; đặt cờ trong chính file test và khôi phục sau khi chạy.
Chụp màn ôn viết trên mobile và desktop. Ghi kết quả vào docs/acceptance/2026-11-27-ext03-writing-srs.md, gồm checklist Bước 3 (chủ dự án tự tick) và trạng thái LOCAL_PASS / PUBLIC_NOT_ACCEPTED / FLAG_OFF.
Chỉ sửa test và docs. Nếu test tìm ra lỗi trong code (vd session-service.ts) thì DỪNG và báo, không tự sửa (C1 cũng chạm file này).
Gate: npm run test:feature, test:components, test:integration:srs, test:e2e:srs, test:integration:writing, test:e2e:writing.
```

## C2 — EXT-02 Danh mục ký tự Admin (Sonnet/Opus)
```text
Mở session trong thư mục: /home/tung/workspace/school/project1/lingora-c2

Quy tắc chung (bắt buộc):
- Worktree của luồng này ĐÃ được tạo sẵn (xem dòng 'Worktree' bên dưới). Dùng luôn, không tạo lại, không code trong thư mục lingora-workspace (có WIP của chủ dự án).
- Đọc AGENTS.md trong worktree, rồi /home/tung/workspace/school/project1/lingora-workspace/plans/2026-11-27-package-c-proposal.md (§1–§6) và /home/tung/workspace/school/project1/lingora-workspace/plans/2026-11-27-mvp-acceptance-and-gamified-ui-spec.md (§15.3 bất biến, §16 DB disposable và lệnh test). Hai file plan này CHƯA commit nên worktree không có: đọc bằng đường dẫn tuyệt đối, chỉ đọc, không sửa, không commit.
- KHÔNG: merge PR, deploy, chạy prisma migrate deploy trên production, ghi/sửa dữ liệu production, đặt biến môi trường Vercel, bật cờ production, đăng ký email thật, cấu hình SMTP, đổi mật khẩu Admin, nhập dữ liệu nét chữ từ nguồn ngoài. Không dùng credential production.
- Migration chỉ additive, không SQL trigger, không sửa migration cũ.
- Chỉ sửa file thuộc luồng của mình (bảng §4 trong proposal). Cần chạm file luồng khác thì DỪNG và báo.
- Xong: push, mở PR vào main, báo cáo theo spec chính §19.2 (PR, SHA, lệnh đã chạy kèm PASS/FAIL, việc chưa làm và lý do, ảnh). Dùng đúng nhãn trạng thái (CODED, LOCAL_PASS, NOT_RUN…). Không ghi PUBLIC_PASS khi chưa có bằng chứng production.
- Chủ dự án quyết đã chốt: Q-C1..Q-C11 theo cột mặc định trong proposal §6. Không hỏi lại.

Worktree: /home/tung/workspace/school/project1/lingora-c2 (nhánh feat/ext02-character-catalogue).
Việc: proposal §2 và §7. Không có migration (bảng đã có).
Làm API GET/POST lingora-admin/src/app/api/characters/route.ts, chỉ role ADMIN; kiểm quyền ở server, input dùng Zod; trùng ký tự trả 409.
Làm trang /characters (xem, tìm, lọc theo ngôn ngữ và scriptType, thêm mới có bước xác nhận) và mục Admin trong Sidebar.
Chốt: chưa có sửa/xoá (Q-C7); không upload nét chữ, không nhập nguồn ngoài (Q-C4); không seed tự động (Q-C6). Nếu có kịch bản đếm ký tự trên production thì chỉ SELECT và để chủ dự án tự chạy.
File sở hữu: bảng §4 dòng C2, gồm character-workflow-postgres.test.mjs.
Tiêu chí: §2.4. Gate: npm run typecheck, test:feature, test:components, test:integration:characters, test:integration:character-workflow, test:integration:character-options, build. Chụp /characters desktop và mobile.
```

## C1 — EXT-01 Cách đọc tiếng Nhật (agent mạnh nhất, có migration)
```text
Mở session trong thư mục: /home/tung/workspace/school/project1/lingora-c1

Quy tắc chung (bắt buộc):
- Worktree của luồng này ĐÃ được tạo sẵn (xem dòng 'Worktree' bên dưới). Dùng luôn, không tạo lại, không code trong thư mục lingora-workspace (có WIP của chủ dự án).
- Đọc AGENTS.md trong worktree, rồi /home/tung/workspace/school/project1/lingora-workspace/plans/2026-11-27-package-c-proposal.md (§1–§6) và /home/tung/workspace/school/project1/lingora-workspace/plans/2026-11-27-mvp-acceptance-and-gamified-ui-spec.md (§15.3 bất biến, §16 DB disposable và lệnh test). Hai file plan này CHƯA commit nên worktree không có: đọc bằng đường dẫn tuyệt đối, chỉ đọc, không sửa, không commit.
- KHÔNG: merge PR, deploy, chạy prisma migrate deploy trên production, ghi/sửa dữ liệu production, đặt biến môi trường Vercel, bật cờ production, đăng ký email thật, cấu hình SMTP, đổi mật khẩu Admin, nhập dữ liệu nét chữ từ nguồn ngoài. Không dùng credential production.
- Migration chỉ additive, không SQL trigger, không sửa migration cũ.
- Chỉ sửa file thuộc luồng của mình (bảng §4 trong proposal). Cần chạm file luồng khác thì DỪNG và báo.
- Xong: push, mở PR vào main, báo cáo theo spec chính §19.2 (PR, SHA, lệnh đã chạy kèm PASS/FAIL, việc chưa làm và lý do, ảnh). Dùng đúng nhãn trạng thái (CODED, LOCAL_PASS, NOT_RUN…). Không ghi PUBLIC_PASS khi chưa có bằng chứng production.
- Chủ dự án quyết đã chốt: Q-C1..Q-C11 theo cột mặc định trong proposal §6. Không hỏi lại.

Worktree: /home/tung/workspace/school/project1/lingora-c1 (nhánh feat/ext01-japanese-reading).
Việc: proposal §1 và §7. Thêm 2 cột reading và romanization (nullable). Không backfill (Q-C2). Chỉ tiếng Nhật (Q-C3). Furigana từng chữ để sau (Q-C1).
Thứ tự: migration 20261128010000_vocabulary_reading_fields (chỉ ADD COLUMN NULL) + Prisma → Zod và schema bản chụp ở CẢ admin lẫn web, cùng PR → lưu nháp, successor, publish → helper formatReading trong packages/lesson-content/src/language.ts → renderer, SRS, warm-up → form soạn bài.
File sở hữu: bảng §4 dòng C1. Không sửa character-workflow-postgres.test.mjs (thuộc C2); viết test ở file khác. Không tạo packages/lesson-content/src/speech.ts (thuộc C4).
Migration chỉ chạy trên DB disposable theo spec §16. Trong PR ghi rõ: "chủ dự án chạy migrate deploy trên production TRƯỚC, rồi mới deploy code".
Tiêu chí: §1.4 ca 1–7. Gate: các lệnh ở §1.4.
```

## C4 — EXT-04 Nút 🔊 (Sonnet) — bước 1 làm ngay, bước 2 sau khi C1 merge
```text
Mở session trong thư mục: /home/tung/workspace/school/project1/lingora-c4

Quy tắc chung (bắt buộc):
- Worktree của luồng này ĐÃ được tạo sẵn (xem dòng 'Worktree' bên dưới). Dùng luôn, không tạo lại, không code trong thư mục lingora-workspace (có WIP của chủ dự án).
- Đọc AGENTS.md trong worktree, rồi /home/tung/workspace/school/project1/lingora-workspace/plans/2026-11-27-package-c-proposal.md (§1–§6) và /home/tung/workspace/school/project1/lingora-workspace/plans/2026-11-27-mvp-acceptance-and-gamified-ui-spec.md (§15.3 bất biến, §16 DB disposable và lệnh test). Hai file plan này CHƯA commit nên worktree không có: đọc bằng đường dẫn tuyệt đối, chỉ đọc, không sửa, không commit.
- KHÔNG: merge PR, deploy, chạy prisma migrate deploy trên production, ghi/sửa dữ liệu production, đặt biến môi trường Vercel, bật cờ production, đăng ký email thật, cấu hình SMTP, đổi mật khẩu Admin, nhập dữ liệu nét chữ từ nguồn ngoài. Không dùng credential production.
- Migration chỉ additive, không SQL trigger, không sửa migration cũ.
- Chỉ sửa file thuộc luồng của mình (bảng §4 trong proposal). Cần chạm file luồng khác thì DỪNG và báo.
- Xong: push, mở PR vào main, báo cáo theo spec chính §19.2 (PR, SHA, lệnh đã chạy kèm PASS/FAIL, việc chưa làm và lý do, ảnh). Dùng đúng nhãn trạng thái (CODED, LOCAL_PASS, NOT_RUN…). Không ghi PUBLIC_PASS khi chưa có bằng chứng production.
- Chủ dự án quyết đã chốt: Q-C1..Q-C11 theo cột mặc định trong proposal §6. Không hỏi lại.

Worktree: /home/tung/workspace/school/project1/lingora-c4 (nhánh feat/ext04-vocab-tts).
BƯỚC 1: proposal §3A và §7. Tạo packages/lesson-content/src/speech.ts gồm resolveSpeechLang, pickVoice, isSpeechSupported và component SpeakButton ('use client', aria-label, trạng thái đang đọc và trạng thái tắt, gọi cancel() trước speak(), nghe voiceschanged, rate 0.9). Thêm export vào index.ts. Test §3A.4 ca 1–3, 6.
Không có giọng khớp ngôn ngữ thì nút tắt kèm thông báo; không có API thì không render; không gọi dịch vụ ngoài.
CHƯA sửa LessonContent.ts, WarmUpStep.tsx, ReviewView.tsx (thuộc C1).
Gate: npm run typecheck, npm run typecheck -w @lingora/lesson-content, npm run test:feature -w @lingora/lesson-content. Push, mở PR draft, ghi "bước 2 chờ C1 merge". Rồi DỪNG.

BƯỚC 2 (chỉ khi chủ dự án báo C1 đã merge): rebase lên origin/main; gắn SpeakButton vào LessonContent.ts, WarmUpStep.tsx, ReviewView.tsx; thêm style globals.css. Q-C10: tiếng Nhật đọc reading nếu có, không thì canonicalForm. Q-C11: không thêm cờ. Thẻ SRS WRITING chỉ hiện nút sau khi lật; bài luyện tập không có nút. Test §3A.4 ca 4–5 (đặt trong review-components/lesson-pages hoặc thêm vào script test:components). Gate: §3A.4 ca 8 và npm run test:components.
```
