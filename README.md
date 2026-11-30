# Lingora

Nền tảng học ngoại ngữ với ba vai trò: **Learner** học và ôn tập,
**Teacher** biên soạn nội dung được phân công, **Admin** quản trị và duyệt nội dung.
Mã nguồn gồm hai workspace: `lingora-admin/` (quản trị, biên soạn) và `lingora-web/` (học viên).

## Truy cập

- [Học viên — Lingora](https://lingora-learner-dev.vercel.app/)
- [Giáo viên và quản trị viên](https://lingora-workspace.vercel.app/)

Chạy cục bộ: `npm run dev -w lingora-web -- --port 3001` cho ứng dụng học viên; `npm run dev` cho ứng dụng giáo viên và quản trị viên.

## Stack

Next.js 16, React 19, TypeScript, Zod, Prisma 6 và Supabase Auth/PostgreSQL.
Dùng Node.js 24 và npm workspaces; dependency được khóa trong `package-lock.json`.

## Chạy local

```sh
npm install
cp lingora-admin/.env.product.example lingora-admin/.env
# Điền cấu hình môi trường trước các lệnh truy cập database bên dưới.
npm run db:product:generate
npm run db:product:migrate
npm run db:product:seed
npm run dev
```

`DATABASE_URL` dùng cho Prisma runtime; `DIRECT_URL` dùng kết nối trực tiếp khi migrate.
Auth cần `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (hoặc `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
Không commit `.env`, database credentials, service-role key hay thông tin đăng nhập.

## Kiểm thử

- Chạy test tính năng và UI: `npm run test:feature`, `npm run test:components`, `npm run test:all`.
- Chạy PostgreSQL integration suites (mỗi lệnh tự khởi tạo PostgreSQL tạm qua `embedded-postgres`, không cần database ngoài): `npm run test:integration:lessons`, `:practice`, `:onboarding`, `:srs`, `:writing`, `:gamification`, `:assessment`, `:japanese`, `:chinese`.
- Chạy e2e Playwright từ thư mục gốc repo: `npm run test:e2e:learning`, `:onboarding`, `:gamification`, `:writing`.
- CI (`.github/workflows/ci.yml`) chạy typecheck, feature, components, các suite integration ở trên và các suite e2e.
- Race khởi tạo fixture `en` trong `test:integration:onboarding` đã được xử lý bằng `ON CONFLICT DO NOTHING`; cả 2 lượt chạy liên tiếp trên cluster mới đều đạt 37/37 PASS với concurrency thực tế.

## Tiến độ và tài liệu

Lộ trình và trạng thái hiện tại: [roadmap](plans/roadmap.md), [kế hoạch giai đoạn kế tiếp](plans/2026-11-29-next-phase-implementation-plan.md), [báo cáo trạng thái dự án](docs/acceptance/2026-11-29-project-status-report.md) và [runbook cho chủ dự án](docs/acceptance/2026-11-29-owner-runbook.md). Tài liệu thiết kế/đặc tả: [docs](docs/README.md). Quy tắc làm việc: [AGENTS.md](AGENTS.md). Nhật ký quyết định kiến trúc nằm trong `logs/`.

Các kế hoạch, log nghiệm thu và ảnh chụp theo từng slice/sprint trước đây đã được gỡ khỏi cây làm việc; xem lịch sử Git nếu cần tra cứu.
