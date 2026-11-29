# Runbook cho chủ dự án: các lệnh cần chạy (29/11/2026)

Repo: `PhamNguyenThanhTung/lingora-workspace`. Mọi lệnh chạy từ thư mục gốc repo (`lingora-workspace`), trừ khi ghi khác.

- **Làm đúng thứ tự** của các bước. Bước 3 (migration production) **phải xong trước** bước 4 (merge #33).
- Bước nào có ô "Kiểm tra" thì chạy lệnh kiểm tra và đối chiếu với kết quả mong đợi trước khi sang bước sau.
- Không dán mật khẩu DB vào file hay commit. Các lệnh dưới đây dùng `read -s` để nhập mật khẩu, mật khẩu không lưu vào lịch sử shell.

---

## Bước 0. Chuẩn bị một lần

```bash
gh auth status
```

```bash
cd ~/workspace/school/project1/lingora-workspace && git fetch origin --prune
```

**Kiểm tra:** `gh auth status` báo `Logged in`. Nếu chưa, chạy `gh auth login`.

---

## Bước 1. Merge PR #38 (mở rộng core EN/JA/ZH)

```bash
gh pr checks 38 --repo PhamNguyenThanhTung/lingora-workspace
```

```bash
gh pr merge 38 --repo PhamNguyenThanhTung/lingora-workspace --merge --delete-branch
```

**Kiểm tra:** lệnh `checks` không có dòng `fail`. Sau khi merge:

```bash
gh pr view 38 --repo PhamNguyenThanhTung/lingora-workspace --json state -q .state
```

Kết quả mong đợi: `MERGED`.

---

## Bước 2. Seed core courses vào DB **dev** (không phải production)

Script `scripts/seed-core-courses.mjs` tự chặn production. Nó chỉ chạy với DB local tạm, hoặc với DB dev khi đặt `LINGORA_ALLOW_DEMO_SEED_TARGET`.

```bash
git checkout main && git pull --ff-only origin main && npm ci && npm run db:product:generate
```

Nhập chuỗi kết nối DB **dev** (dạng `postgresql://...?...schema=app`). Mật khẩu không hiện khi gõ:

```bash
read -rs -p "DEV DATABASE_URL: " DATABASE_URL && export DATABASE_URL && echo
```

```bash
LINGORA_ALLOW_DEMO_SEED_TARGET=sncfyvpzwedqgwfpffkh npm run db:product:seed:core -- en ja zh
```

```bash
unset DATABASE_URL
```

**Kiểm tra:**

- Log có dòng `[seed-core]` cho từng khoá `en`, `ja`, `zh`, không có `CRITICAL TARGET SAFETY ERROR`.
- Guard chỉ cho phép đúng project Supabase dev `sncfyvpzwedqgwfpffkh`, cùng giá trị trong `lingora-admin/src/server/curriculum/demo-a1.ts`. Ở mọi project khác, script sẽ từ chối chạy.
- **Lưu ý:** nếu bản Vercel đang deploy cũng dùng chính project `sncfyvpzwedqgwfpffkh`, thì "dev" và "production" là **cùng một DB**. Khi đó, seed ở bước này sẽ hiện ngay cho học viên thật. Bước 3 cũng chạy trên chính DB này.
- Seed chạy lại nhiều lần không sao (idempotent, PR #37).

---

## Bước 3. Chạy migration #33 trên **production** (TRƯỚC khi merge #33)

Migration `20261128010000_vocabulary_reading_fields` chỉ thêm 2 cột nullable vào `app.vocabulary_concepts`. Nó có `lock_timeout = 5s`, không backfill. Code cũ bỏ qua 2 cột này, nên chạy trước khi merge code là an toàn.

Lấy migration từ nhánh của PR:

```bash
git fetch origin feat/ext01-japanese-reading && git checkout --detach origin/feat/ext01-japanese-reading
```

Xem trước SQL:

```bash
cat lingora-admin/prisma/product/migrations/20261128010000_vocabulary_reading_fields/migration.sql
```

Nhập hai chuỗi kết nối **production** (Supabase → Project Settings → Database). `DIRECT_URL` là cổng 5432 trên `db.<project>.supabase.co`. `DATABASE_URL` là pooler. Cả hai đều có `?schema=app`.

```bash
read -rs -p "PROD DIRECT_URL: " DIRECT_URL && export DIRECT_URL && echo
```

```bash
read -rs -p "PROD DATABASE_URL: " DATABASE_URL && export DATABASE_URL && echo
```

Xem trạng thái migration trước khi chạy:

```bash
npx prisma migrate status --schema lingora-admin/prisma/product/schema.prisma
```

Kết quả mong đợi: liệt kê đúng **một** migration chưa chạy là `20261128010000_vocabulary_reading_fields`. Nếu có migration lạ khác, **dừng lại** và không chạy deploy.

```bash
npx prisma migrate deploy --schema lingora-admin/prisma/product/schema.prisma
```

```bash
npx prisma migrate status --schema lingora-admin/prisma/product/schema.prisma
```

```bash
unset DIRECT_URL DATABASE_URL && git checkout main
```

**Kiểm tra:** lần `status` thứ hai báo `Database schema is up to date!`.

---

## Bước 4. Merge #33, rồi #30

```bash
gh pr checks 33 --repo PhamNguyenThanhTung/lingora-workspace
```

```bash
gh pr merge 33 --repo PhamNguyenThanhTung/lingora-workspace --merge --delete-branch
```

#30 tách nhánh từ main cũ, nên cập nhật trước, chờ CI xanh rồi mới merge:

```bash
gh pr update-branch 30 --repo PhamNguyenThanhTung/lingora-workspace
```

```bash
gh pr checks 30 --repo PhamNguyenThanhTung/lingora-workspace --watch
```

```bash
gh pr merge 30 --repo PhamNguyenThanhTung/lingora-workspace --merge --delete-branch
```

**Kiểm tra:** sau mỗi lần merge, Vercel tự deploy. Mở <https://lingora-learner-dev.vercel.app>, đăng nhập, mở một bài tiếng Nhật. Trang không lỗi 500, vì cột mới đã có trên DB.

Nếu deploy sau #33 lỗi `column ... does not exist`, nghĩa là bước 3 chưa chạy đúng DB. Chạy lại bước 3 với đúng DB production.

---

## Bước 5. PR #29 (báo cáo M4 cũ, LOCAL_FAIL)

Kết quả M4 mới đã nằm trong `docs/acceptance/2026-11-29-project-status-report.md` (PASS sau #41). Evidence ACC-04 đã được chuyển sang PR runbook này. **Đề xuất: đóng #29**, giữ nhánh làm lịch sử.

```bash
gh pr close 29 --repo PhamNguyenThanhTung/lingora-workspace --comment "Superseded: M4 re-accepted after #41 (see docs/acceptance/2026-11-29-project-status-report.md); ACC-04 evidence moved to docs/acceptance/2026-11-27-acc04-slice12-owner-evidence.md."
```

---

## Bước 6. Sửa nội dung Bài 7 trên production (H12) — làm trên giao diện Admin

Lỗi: "Bài 7: Gọi món" (khoá A1) có câu nghe hỏi về chỉ đường ở ngân hàng, vốn là nội dung của Bài 8.

1. Đăng nhập Admin bằng tài khoản giáo viên được phân công Bài 7, hoặc admin thì phân công cho chính mình.
2. Mở Bài 7, bấm "Tạo bản sửa mới" để có revision mới.
3. Ở bài tập nghe bị lạc chủ đề, làm một trong hai việc:
   - thay câu hỏi và audio bằng nội dung gọi món (ví dụ "Người nói gọi món gì?"); hoặc
   - xoá bài tập nghe đó.
4. Bấm "Lưu bản nháp", rồi "Nộp kiểm duyệt".
5. Đăng nhập bằng admin, duyệt revision, rồi bấm "Xuất bản và mở cho học viên".
6. Mở Bài 8 và nghe audio để chắc audio chỉ đường nằm đúng ở Bài 8. Phần nghe đối chiếu bằng người này vẫn là mục "chưa kiểm chứng".

**Kiểm tra:** học viên mở Bài 7 thì không còn câu hỏi về ngân hàng.

---

## Bước 7. Writing SRS trên production (quyết định rollout)

Cờ đang TẮT. Muốn bật thử cho một vài học viên trước:

```bash
cd lingora-web && npx vercel link --project lingora-learner-dev
```

```bash
printf 'true' | npx vercel env add WRITING_SRS_ENABLED production --force
```

Dán UUID tài khoản học viên được thử, cách nhau bằng dấu phẩy:

```bash
read -r -p "Learner UUIDs (comma-separated): " IDS && printf '%s' "$IDS" | npx vercel env add WRITING_SRS_LEARNER_IDS production --force
```

```bash
npx vercel --prod && cd ..
```

Tắt lại khi cần:

```bash
cd lingora-web && printf 'false' | npx vercel env add WRITING_SRS_ENABLED production --force && npx vercel --prod && cd ..
```

**Kiểm tra:** học viên trong danh sách học viên thử thấy thẻ viết khi ôn. Học viên khác không thấy.

Cờ chỉ bật cho những UUID có trong `WRITING_SRS_LEARNER_IDS` (`isWritingSrsEnabled`, `lingora-web/src/server/srs/session-service.ts:186`). Để trống danh sách thì **không ai** thấy thẻ viết, kể cả khi `WRITING_SRS_ENABLED=true`. Sau PR plan C, đặt `WRITING_SRS_LEARNER_IDS` là `*` để bật cho **tất cả** học viên (vẫn cần `WRITING_SRS_ENABLED=true`). Thẻ viết hiện nằm ở trang `/write`, không còn trong `/review`.

---

## Bước 8. Benchmark Save/Submit (H7)

Đo trên production bằng DevTools:

1. Mở editor bài học trên Admin.
2. Mở DevTools, tab Network.
3. Bấm "Lưu bản nháp" 5 lần, ghi lại thời gian của request.
4. Làm tương tự với "Nộp kiểm duyệt" trên một bài nháp khác.
5. Ghi trung vị và giá trị lớn nhất vào `docs/acceptance/2026-11-journey-round2-production.md`, dòng H7.

---

## Bước 10. Vượt cấp (plan D): migration D1a, merge, rồi D1b

Thứ tự bắt buộc (D1b làm hỏng code cũ nếu chạy sớm). Cả hai migration đều có `lock_timeout = 5s`.

### 10a. Chạy D1a (TRƯỚC khi merge PR #48)

Lấy migration từ nhánh của PR:

```bash
git fetch origin feat/u5-level-skip && git checkout --detach origin/feat/u5-level-skip
```

Xem trước SQL:

```bash
cat lingora-admin/prisma/product/migrations/20261130010000_level_skip_attempts/migration.sql
```

Nhập hai chuỗi kết nối **production** (giống bước 3):

```bash
read -rs -p "PROD DIRECT_URL: " DIRECT_URL && export DIRECT_URL && echo
```

```bash
read -rs -p "PROD DATABASE_URL: " DATABASE_URL && export DATABASE_URL && echo
```

Xem trạng thái trước khi chạy:

```bash
npx prisma migrate status --schema lingora-admin/prisma/product/schema.prisma
```

Kết quả mong đợi: chỉ **hai** migration chưa chạy là `20261130010000_level_skip_attempts` và `20261201010000_level_completed_per_level`. **Đừng chạy `migrate deploy` lúc này**, vì nó sẽ chạy cả D1b. Chạy riêng D1a bằng `db execute`:

```bash
npx prisma db execute --schema lingora-admin/prisma/product/schema.prisma --file lingora-admin/prisma/product/migrations/20261130010000_level_skip_attempts/migration.sql
```

Đánh dấu D1a đã áp dụng để Prisma không chạy lại:

```bash
npx prisma migrate resolve --applied 20261130010000_level_skip_attempts --schema lingora-admin/prisma/product/schema.prisma
```

```bash
unset DIRECT_URL DATABASE_URL && git checkout main
```

### 10b. Merge PR #48

Chờ CI xanh, merge, chờ Vercel deploy xong.

### 10c. Chạy D1b (SAU khi deploy)

```bash
git fetch origin main && git checkout --detach origin/main
```

```bash
read -rs -p "PROD DIRECT_URL: " DIRECT_URL && export DIRECT_URL && echo
```

```bash
read -rs -p "PROD DATABASE_URL: " DATABASE_URL && export DATABASE_URL && echo
```

Lúc này chỉ còn D1b chưa chạy, nên dùng `migrate deploy` được:

```bash
npx prisma migrate status --schema lingora-admin/prisma/product/schema.prisma
```

```bash
npx prisma migrate deploy --schema lingora-admin/prisma/product/schema.prisma
```

```bash
unset DIRECT_URL DATABASE_URL && git checkout main
```

**Kiểm tra:** `migrate status` cuối cùng báo `Database schema is up to date!`. Trên `/learn/<contextId>/sections` hiện nút "Kiểm tra để nhảy tới ..." ở Level kế tiếp (khi Level đó có bài publish và Level hiện tại có từ 8 câu trở lên). Làm đề, nộp: Level đổi, +20 XP.

Trước 10a, nút vượt cấp tự ẩn (lỗi truy vấn bị bỏ qua), nên deploy sớm không gây lỗi trang. Level đã qua trước D1b không được cấp huy hiệu bù.

---

## Bước 9. Dọn dẹp local (DOC-03)

Chỉ chạy **sau khi** bước 1, 4 và 5 đã xong. Các worktree dưới đây trỏ tới nhánh đã merge hoặc đã đóng.

```bash
cd ~/workspace/school/project1/lingora-workspace && git worktree list
```

```bash
git worktree remove ../lingora-u2 && git worktree remove ../lingora-c1 && git worktree remove ../lingora-c4 && git worktree remove ../lingora-accept
```

Khi PR runbook/plan này đã merge:

```bash
git worktree remove ../lingora-plan
```

```bash
git worktree prune && git fetch origin --prune
```

Đưa checkout chính về `main`. Nhánh `fix/review-comment-and-wrong-answer-hints` đã merge:

```bash
git checkout main && git pull --ff-only origin main && git branch -d fix/review-comment-and-wrong-answer-hints
```

File sao lưu WIP (16 MB, ngày 29/11). Xoá khi chắc không cần nữa:

```bash
tar -tzf ~/workspace/school/wip-backup-20261129.tar.gz | head -50
```

```bash
rm ~/workspace/school/wip-backup-20261129.tar.gz
```

**Kiểm tra:** `git worktree list` chỉ còn `lingora-workspace [main]`.

Nếu `git worktree remove` báo có thay đổi chưa commit, **đừng thêm `--force`**. Xem bằng lệnh dưới, rồi quyết định:

```bash
git -C ../lingora-u2 status
```
