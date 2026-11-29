# Prompt giai đoạn 1 — trang chủ lộ trình, hồ sơ (dán từng khối vào một session riêng)

Thứ tự merge: U1 trước, U2 sau. U2 làm với dữ liệu giả theo DTO §2.1, nối dữ liệu thật sau khi U1 merge. Giai đoạn 2 (vượt cấp, có migration) chờ giai đoạn 1 xong.

## U1 — Server (agent mạnh)
```text
Quy tắc chung (bắt buộc):
- Tạo worktree riêng từ origin/main (chạy từ /home/tung/workspace/school/project1/lingora-workspace). Không code trong thư mục lingora-workspace (có WIP của chủ dự án).
- Đọc AGENTS.md trong worktree, rồi /home/tung/workspace/school/project1/lingora-workspace/plans/2026-11-27-learner-home-gamified-path-plan.md (toàn bộ, đã chốt Q-U1..Q-U10 theo mặc định), /home/tung/workspace/school/project1/lingora-workspace/plans/2026-11-27-mvp-acceptance-and-gamified-ui-spec.md §15.3 (bất biến) và §16 (DB disposable, lệnh test), và báo cáo nghiệm thu /home/tung/workspace/school/project1/lingora-workspace/docs/acceptance/2026-11-27-m4-local-acceptance.md (5 finding giao diện của Release A: tràn ngang, tương phản, focus modal, lang, tiền tố tên bài). Các file này CHƯA commit nên worktree không có: đọc bằng đường dẫn tuyệt đối, chỉ đọc, không sửa, không commit.
- KHÔNG: merge PR, deploy, chạy prisma migrate deploy trên production, ghi/sửa dữ liệu production, đặt biến môi trường Vercel, bật cờ production, đăng ký email thật, cấu hình SMTP, đổi mật khẩu Admin. Giai đoạn 1 không có migration.
- Chỉ sửa file thuộc luồng của mình. Cần chạm file luồng khác (kể cả WarmUpStep.tsx, ReviewView.tsx, LessonContent.ts, globals.css của gói C) thì DỪNG và báo. CSS mới để trong *.module.css.
- Xong: push, mở PR vào main, báo cáo theo spec chính §19.2 (PR, SHA, lệnh đã chạy kèm PASS/FAIL, việc chưa làm và lý do, ảnh desktop 1440px và mobile 375px). Dùng đúng nhãn trạng thái. Không ghi PUBLIC_PASS khi chưa có bằng chứng production.

Worktree: git worktree add ../lingora-u1 -b feat/learner-path-server origin/main
Việc: plan §2.1, §2.2, §2.4 và §5 (ca 5, 6).
1) Mở rộng PathResult/HomeDto với sections: PathSectionDto[] và currentLevel (§2.1). GIỮ NGUYÊN trường path phẳng. LearningContextSummaryDto thêm levelCode và requiredProgress.
2) Tự lên trình độ (§2.2): trong cùng transaction với INSERT INTO app.lesson_completions ở server/lessons/practice-service.ts (~dòng 916), nếu mọi bài bắt buộc đã publish của workingLevel đã xong và có Level kế tiếp có bài publish thì cập nhật workingLevelId, tăng row_version, idempotent (UPDATE ... WHERE working_level_id = cũ). Trả levelUp {from,to} trong kết quả finalize. Huy hiệu LEVEL_COMPLETED với khoá unique theo levelId, không cộng kim cương.
3) Hồ sơ (§2.4): loadLearnerProfile + GET/PATCH /api/learner/profile; PATCH chỉ đổi displayName (Zod 1–40 ký tự, trim, không ký tự điều khiển, dùng rowVersion).
4) Cookie lingora_ctx lưu lộ trình dùng gần nhất (Q-U6) nếu thuộc phạm vi server.
File sở hữu: server/context/*, server/profile/* (mới), server/lessons/practice-service.ts (chỉ phần finalize), api/learner/profile/*, test postgres mới (level-progression-postgres, profile). Không sửa app/**, components/**.
Thêm test vào đúng script integration/feature để CI chạy. Gate: npm run typecheck, test:feature, test:integration:lessons, test:integration:practice, test:integration:onboarding, test:integration:gamification, build.
```

## U2 — Giao diện (Sonnet/Opus)
```text
Quy tắc chung (bắt buộc):
- Tạo worktree riêng từ origin/main (chạy từ /home/tung/workspace/school/project1/lingora-workspace). Không code trong thư mục lingora-workspace (có WIP của chủ dự án).
- Đọc AGENTS.md trong worktree, rồi /home/tung/workspace/school/project1/lingora-workspace/plans/2026-11-27-learner-home-gamified-path-plan.md (toàn bộ, đã chốt Q-U1..Q-U10 theo mặc định), /home/tung/workspace/school/project1/lingora-workspace/plans/2026-11-27-mvp-acceptance-and-gamified-ui-spec.md §15.3 (bất biến) và §16 (DB disposable, lệnh test), và báo cáo nghiệm thu /home/tung/workspace/school/project1/lingora-workspace/docs/acceptance/2026-11-27-m4-local-acceptance.md (5 finding giao diện của Release A: tràn ngang, tương phản, focus modal, lang, tiền tố tên bài). Các file này CHƯA commit nên worktree không có: đọc bằng đường dẫn tuyệt đối, chỉ đọc, không sửa, không commit.
- KHÔNG: merge PR, deploy, chạy prisma migrate deploy trên production, ghi/sửa dữ liệu production, đặt biến môi trường Vercel, bật cờ production, đăng ký email thật, cấu hình SMTP, đổi mật khẩu Admin. Giai đoạn 1 không có migration.
- Chỉ sửa file thuộc luồng của mình. Cần chạm file luồng khác (kể cả WarmUpStep.tsx, ReviewView.tsx, LessonContent.ts, globals.css của gói C) thì DỪNG và báo. CSS mới để trong *.module.css.
- Xong: push, mở PR vào main, báo cáo theo spec chính §19.2 (PR, SHA, lệnh đã chạy kèm PASS/FAIL, việc chưa làm và lý do, ảnh desktop 1440px và mobile 375px). Dùng đúng nhãn trạng thái. Không ghi PUBLIC_PASS khi chưa có bằng chứng production.

Worktree: git worktree add ../lingora-u2 -b feat/learner-path-ui origin/main
Việc: plan §1.1–§1.4, §1.6, §1.7, §3, §5 (ca 1–4, 6–10). Không làm vượt cấp (§1.5) và chưa bật nút "Nhảy tới".
- LearnerShell/LearnerTopBar/LearnerNav/LanguageSwitcher: desktop 3 cột (sidebar, nội dung, cột nhiệm vụ), mobile 1 cột + tab đáy (Học · Ôn tập · Nhiệm vụ · Hồ sơ). Chip [JA · N5 ▾] với badge mã ngôn ngữ (không cờ), đổi lộ trình qua /home?contextId=, "+ Thêm ngôn ngữ" tắt khi đã có 2 lộ trình ACTIVE. Giữ id #streakBadge, #totalXpBadge, #totalGemsBadge.
- Mỗi page.tsx tự bọc LearnerShell; KHÔNG di chuyển thư mục, KHÔNG route group. Trang làm bài learn/[contextId]/[lessonId] không bọc khung. review/page.tsx chỉ thêm bọc khung, không sửa ReviewView.tsx.
- /home: PathMap (nút uốn lượn theo công thức sóng cố định, popover/bottom sheet, banner chương dính đổi theo cuộn, danh sách bài dạng chữ cho trình đọc màn hình, tự cuộn tới nút CURRENT). Giữ #learningPathSection, #continueLearningBanner, #emptyContextState, pathLink-*. Các trạng thái PAUSED/COURSE_INACTIVE/NO_WORKING_LEVEL/EMPTY_CURRICULUM giữ nội dung thông báo hiện có.
- /profile, /quests, /learn/[contextId]/sections (chỉ xem).
- Tiêu đề bài hiển thị nguyên văn Admin đặt (Q2); chữ tiếng Nhật có lang="ja". Sửa các finding giao diện của báo cáo nghiệm thu mà luồng này chạm tới: tràn ngang 375px, tương phản AA, focus trap + Esc cho popover/bottom sheet.
- Code theo DTO §2.1 với dữ liệu giả cho tới khi U1 merge, rồi nối dữ liệu thật (home-loader).
File sở hữu: components/learner/**, app/home/*, app/profile/*, app/quests/*, app/learn/[contextId]/sections/*, các *.module.css mới, test component. Không sửa server/**, WarmUpStep.tsx, ReviewView.tsx, globals.css.
Sửa test cũ bám vào trang chủ (home-path*, isolated-components, learning-mvp-e2e, onboarding-e2e, home-timezone-semantics) kèm lý do; test mới phải nằm trong script test:components.
Gate: §5 ca 11 (typecheck, test:feature, test:components, e2e, build) + ảnh chụp /home, /profile, /quests, sections ở 1440px và 375px.
```
