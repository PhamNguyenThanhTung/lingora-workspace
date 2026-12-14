import type { Metadata } from 'next';
import Link from 'next/link';
import { ResetPasswordForm } from './ResetPasswordForm.tsx';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Đặt lại mật khẩu | Lingora',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

const TOKEN_HASH_REGEX = /^[A-Za-z0-9_-]{1,512}$/;

interface ResetPasswordPageProps {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function ResetPasswordPage(props: ResetPasswordPageProps) {
  const searchParams = props?.searchParams ? await props.searchParams : undefined;
  const rawHash = typeof searchParams?.token_hash === 'string' ? searchParams.token_hash : '';
  const tokenHash = TOKEN_HASH_REGEX.test(rawHash) ? rawHash : undefined;

  return (
    <main id="authView" className="login-view-wrapper">
      <div className="login-form-wrap" style={{ width: '100%', maxWidth: '440px', boxSizing: 'border-box' }}>
        <div className="login-brand-title">Lingora</div>
        <h1 className="login-heading">Đặt lại mật khẩu</h1>
        <p className="login-subheading" style={{ marginBottom: '16px' }}>
          Nhập mật khẩu mới cho tài khoản của bạn. Sau khi đổi, mọi phiên đăng nhập cũ sẽ bị đăng xuất.
        </p>

        <ResetPasswordForm tokenHash={tokenHash} />

        <div className="login-footer" style={{ marginTop: '20px', textAlign: 'center', fontSize: '14px' }}>
          <Link
            href="/login"
            id="toLoginLink"
            className="login-link"
            style={{ color: 'var(--primary-color, #2563eb)', textDecoration: 'underline', fontWeight: 500 }}
          >
            ← Quay lại trang Đăng nhập
          </Link>
        </div>
      </div>
    </main>
  );
}
