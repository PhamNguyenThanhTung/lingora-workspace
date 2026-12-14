import type { Metadata } from 'next';
import Link from 'next/link';
import { ForgotPasswordForm } from './ForgotPasswordForm.tsx';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Quên mật khẩu | Lingora',
  robots: { index: false, follow: false },
};

interface ForgotPasswordPageProps {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function ForgotPasswordPage(props: ForgotPasswordPageProps) {
  const searchParams = props?.searchParams ? await props.searchParams : undefined;
  const linkInvalid = searchParams?.error === 'reset_link_invalid';

  return (
    <main id="authView" className="login-view-wrapper">
      <div className="login-form-wrap" style={{ width: '100%', maxWidth: '440px', boxSizing: 'border-box' }}>
        <div className="login-brand-title">Lingora</div>
        <h1 className="login-heading">Quên mật khẩu</h1>
        <p className="login-subheading" style={{ marginBottom: '16px' }}>
          Nhập email bạn đã dùng để đăng ký. Chúng tôi sẽ gửi liên kết để bạn đặt mật khẩu mới.
        </p>

        {linkInvalid && (
          <div id="resetLinkInvalidAlert" className="login-alert" role="alert" style={{ marginBottom: '16px' }}>
            Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu liên kết mới.
          </div>
        )}

        <ForgotPasswordForm />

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
