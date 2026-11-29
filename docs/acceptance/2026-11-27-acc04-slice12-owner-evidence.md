# ACC-04 — Hồ sơ Evidence Slice 12 (Xác nhận Email Cross-Device)

Ngày soạn khung hồ sơ: 2026-11-27 · Luồng: **L4 — Chỉ đọc** · Spec tham chiếu: [`plans/2026-11-21-slice-12-cross-device-confirmation.md`](../../plans/2026-11-21-slice-12-cross-device-confirmation.md) và [`plans/2026-11-27-mvp-acceptance-and-gamified-ui-spec.md`](../../plans/2026-11-27-mvp-acceptance-and-gamified-ui-spec.md) (§3.1 Q5, §13 ACC-04, §19.2).

## 1. Trạng thái hiện tại (trước khi chủ dự án điền bổ sung)

- **Code trên `origin/main`:** PR #1 (`c2fb319`) đã triển khai luồng `GET /auth/confirm?token_hash=...&type=email` (303 sang `/auth/verify`, **không** đốt token), trang `/auth/verify` với form `POST /auth/confirm` (`verifyOtp` + `signOut({ scope: 'local' })` → `/login?confirmed=1`), và `POST /api/auth/resend-confirmation`.
- **Chủ dự án báo cáo (27/11/2026):** đã tự đăng ký bằng email thật trên production và xác nhận thành công. Không chạy thêm lượt đăng ký email thật từ agent và không chỉnh SMTP.
- **Trạng thái đóng hồ sơ (cập nhật 2026-11-29):** **`PUBLIC_PASS (owner-tested)`** cho luồng template mặc định; xem Mục 2. Trước đó là `OWNER_REPORTED / EVIDENCE_PENDING` — sau khi chủ dự án điền các ô trống ở Mục 2 bên dưới (ngày thử, deployment/SHA và ảnh/ghi chú đã che token/email nhạy cảm nếu có), mục Slice 12 chuyển sang **`PUBLIC_PASS (owner-tested)`**.

## 2. Evidence lượt thử thật của chủ dự án (điền 2026-11-29)

Nguồn: commit status Vercel trên GitHub, `git log`, mục "S12-XDEVICE" trong `plans/roadmap.md` (commit `a6abe46`). Không lưu email, `token_hash` hay link xác nhận trong repo.

```text
Requirement/Test ID: ACC-04 / Slice 12 — Đăng ký mới & xác nhận email (production)
Người thực hiện: Chủ dự án (owner-tested)
Ngày / giờ thử (Asia/Ho_Chi_Minh): 2026-11-21, trong khoảng 22:26–23:03
  - 22:26:36: bản learner của c2fb319 (PR #1) READY trên Vercel
  - 23:03:09: chủ dự án ghi kết quả vào roadmap (a6abe46)
Deployment / URL / Source SHA: https://lingora-learner-dev.vercel.app
  - Source có PR #1: c2fb319fc8d5c7e45b9e916d014867c341130b7c (deployment Vercel HCk6B2uDiuxskDoEb2Zk2PDMoPNX, READY 22:26:36)
  - Nếu thử sau 22:44:56 thì là 21f7bf1 (deployment Chwq4qtE5hyZsEcaZLBy9ZTUPnn8), cũng chứa c2fb319
Môi trường / trình duyệt / thiết bị: chủ dự án tự dùng thiết bị cá nhân; không ghi lại loại trình duyệt
Email template Supabase Dashboard: KHÔNG đổi (dùng email mặc định của Supabase, không SMTP riêng)
Fixture: tài khoản thật mới của chủ dự án (không lưu email vào repo)
Expected (với template mặc định):
  1. Đăng ký ở /register thành công, nhận email xác nhận.
  2. Mở link trong email: Supabase xác nhận email ở phía provider.
  3. Đăng nhập bằng mật khẩu mới thành công.
Actual: Đăng ký, mở link xác nhận trong email và đăng nhập bằng mật khẩu đều thành công (roadmap, 2026-11-21).
  Trang /auth/verify (token_hash) KHÔNG được đi qua vì template chưa đổi; luồng này được kiểm bằng suite local ở Mục 3.
Ảnh/log: không kèm ảnh
Kết quả: PUBLIC_PASS (owner-tested) cho luồng template mặc định
Giới hạn còn lại:
  - Luồng token_hash → /auth/verify → POST /auth/confirm chưa chạy trên production; chỉ chạy khi chủ dự án đổi template email.
  - Không có SMTP riêng (theo quyết định §3.1). Ca link hết hạn, dùng lại link và scanner prefetch được kiểm bằng suite local.
```

## 3. Ranh giới kiểm thử local (cần chạy lại trên SHA tích hợp ở M4)

Lượt thử thật của chủ dự án chứng minh luồng happy-path trên production, không thay thế kiểm tra hồi quy local cho các nhánh lỗi bảo mật/chống quét link. Tại mốc tích hợp cuối (M4), cần chạy và ghi kết quả thực tế cho các suite đã có trên `origin/main`:

| Suite / Lệnh (`lingora-web`) | Phạm vi kiểm tra | Trạng thái trên phiên bản L4 |
|---|---|---|
| `npm run test:feature -w @lingora/lingora-web` | Gồm `auth-registration.test.mjs`, `confirmation-transport.test.mjs`, `confirmation-cross-device.test.mjs` (validate `token_hash`/`type`, `GET` không gọi `verifyOtp`, `POST` same-origin, link hết hạn/`otp_expired`, dùng lại token, `resend-confirmation` chống dò email & 429) | **PASS** 64/64 (`auth-registration`, `confirmation-transport`, `confirmation-cross-device`), 2026-11-29 trên `origin/main` `135695c` |
| `npm run test:components -w @lingora/lingora-web` | Gồm `register-components.test.mjs`, `confirmation-verify-components.test.mjs` (render `/auth/verify` và form `ResendConfirmationForm`) | **PASS** 13/13 (`register-components` 7, `confirmation-verify-components` 6), 2026-11-29 trên `135695c` |
| `npm run test:browser:confirmation -w @lingora/lingora-web` | `tests/feature/confirmation-browser.mjs` (synthetic provider đếm lượt `POST /auth/v1/verify`, giả lập scanner/prefetch ở GET rồi người dùng xác nhận thật) | **PASS**: production build, cross-device verify, anti-prefetch 0 verify, token dùng lại bị từ chối, cookie HttpOnly, 0 lượt gọi provider ngoài; 2026-11-29 trên `135695c` |
