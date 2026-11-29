# Prompt bàn giao luồng U1 (agent mới tiếp tục)

Dán nguyên khối dưới đây vào session mới.

```text
Bạn tiếp tục luồng U1 (server cho trang chủ dạng lộ trình) mà agent trước làm dở vì hết token. KHÔNG làm lại từ đầu.

Thư mục làm việc: /home/tung/workspace/school/project1/lingora-u1 (worktree có sẵn, nhánh feat/learner-path-server). Chỉ làm trong thư mục này. Không tạo worktree mới, không đổi nhánh.
Quy tắc dự án: đọc /home/tung/workspace/school/project1/lingora-u1/AGENTS.md.
Plan: /home/tung/workspace/school/project1/lingora-workspace/plans/2026-11-27-learner-home-gamified-path-plan.md. Đọc §2.1, §2.2, §2.4, §4 (luồng U1), §5 và §8.1. Phạm vi U1 = §2.1 + §2.2 (TRỪ huy hiệu LEVEL_COMPLETED, đã hoãn sang giai đoạn 2 theo §8.1) + §2.4. Không migration.

Trạng thái hiện tại (chưa commit, kiểm bằng git status / git diff):
- Đã sửa: lingora-web/src/server/context/{dto,home-dto,home-loader,loader,path-service,service}.ts, lingora-web/src/server/lessons/practice-service.ts, lingora-web/package.json.
- Đã thêm: src/server/context/level-progression.ts (advanceCompletedLevel: chỉ lên trình độ khi xong hết bài bắt buộc PUBLISHED của level hiện tại và level kế có bài PUBLISHED; updateMany có điều kiện workingLevelId cũ, tăng rowVersion 1), src/server/context/progress.ts, src/server/profile/{dto,service}.ts, src/app/api/learner/profile/route.ts, tests profile*.test.mjs và level-progression-postgres.test.mjs.
- Đã được chủ dự án cho phép và đã sửa: 2 fixture tests/feature/harness/isolated-harness-entry.tsx và onboarding-entry.tsx (chỉ thêm trường DTO mới, không đổi logic/selector).
- Đã PASS theo báo cáo trước: typecheck, test:feature, test:components, integration lessons/practice/gamification, build.
- Còn FAIL: onboarding 59/62. Ba ca trong lingora-web/tests/feature/context-concurrency.test.mjs (quanh dòng 400–420) gửi expectedRowVersion cứng ('2', '3'...) sau finalize; nay finalize có thể lên trình độ nên rowVersion tăng và CAS trả 409 STALE_ROW_VERSION đúng.

Việc cần làm:
1. Tự xác minh lại trạng thái: chạy typecheck và các bộ test liên quan để thấy đúng 3 ca fail đó trước khi sửa.
2. ĐƯỢC PHÉP sửa đúng 3 ca đó trong context-concurrency.test.mjs. Không thay số cứng bằng số cứng mới: trước mỗi patchLearningContext, đọc rowVersion hiện tại của context từ DB rồi truyền vào expectedRowVersion. Giữ nguyên các assert 409 STALE_ROW_VERSION, CONTEXT_INACTIVE, khóa đồng thời và kiểm tra dữ liệu.
3. Thêm assert: finalize KHÔNG lên trình độ thì rowVersion giữ nguyên; có lên trình độ thì tăng đúng 1 (đặt trong level-progression-postgres.test.mjs nếu hợp hơn).
4. Rà lại phạm vi U1 theo plan: sections + currentLevel trong HomeDto (§2.1), levelUp {from,to} trả về từ finalize và idempotent khi replay (§2.2, không cấp huy hiệu), GET/PATCH hồ sơ displayName (Zod 1–40 ký tự, rowVersion, kiểm quyền, same-origin) (§2.4). Thiếu gì thì bổ sung tối thiểu.
5. main đã đi tiếp (đã merge PR #31 EXT-03 và #32 EXT-02). Trước khi mở PR: git fetch origin && git merge origin/main (KHÔNG rebase, KHÔNG force-push), sửa xung đột nếu có, giữ ý cả hai bên.
6. Gate cuối, chạy sau lần sửa cuối cùng: npm run typecheck; npm run test:feature; npm run test:components; onboarding/context-concurrency (phải 62/62); npm run test:integration:practice; integration lessons và gamification; npm run build; git diff --check.
7. Commit, push nhánh feat/learner-path-server, mở PR vào main. Mô tả PR ghi rõ: 2 fixture harness + 3 ca context-concurrency đã chỉnh và lý do; huy hiệu LEVEL_COMPLETED đã hoãn; khi levelUp khác null thì rowVersion của LearningContext tăng nên client (luồng U2) phải tải lại context sau màn kết quả bài.

Giới hạn:
- Không sửa file UI (src/app/**/page.tsx, component) — thuộc U2. Không sửa file ngoài phạm vi trên; nếu bắt buộc phải chạm file khác thì DỪNG và hỏi.
- Không migration, không SQL trigger. Không merge PR, không deploy, không chạm production/Vercel/Supabase, không bật feature flag, không đăng ký bằng email thật.
- Không xóa worktree.

Báo cáo cuối theo mẫu §19.2 của spec (Requirement/Test ID, branch/SHA, môi trường, fixture, expected, actual, lệnh đã chạy + kết quả, giới hạn còn lại, commit/PR status). Ghi rõ PASS/FAIL thật, không suy đoán.
```
