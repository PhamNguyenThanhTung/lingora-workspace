'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

interface ResetPasswordFormProps {
  tokenHash?: string;
}

export function ResetPasswordForm({ tokenHash }: ResetPasswordFormProps) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isPending, setIsPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [linkInvalid, setLinkInvalid] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPending) return;
    setErrorMessage(null);

    if (password.length < 8) {
      setErrorMessage('Mật khẩu phải có ít nhất 8 ký tự');
      return;
    }
    if (password.length > 72) {
      setErrorMessage('Mật khẩu quá dài. Vui lòng rút ngắn mật khẩu.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Mật khẩu xác nhận không khớp.');
      return;
    }

    setIsPending(true);
    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tokenHash ? { password, tokenHash } : { password }),
      });
      const resJson = await response.json().catch(() => null);
      if (!response.ok) {
        setLinkInvalid(resJson?.error?.code === 'RESET_LINK_INVALID');
        setErrorMessage(resJson?.error?.message || 'Không thể đổi mật khẩu. Vui lòng thử lại sau.');
        setIsPending(false);
        return;
      }
      router.replace('/login?reset=1');
    } catch {
      setErrorMessage('Lỗi kết nối máy chủ. Vui lòng kiểm tra mạng và thử lại.');
      setIsPending(false);
    }
  };

  return (
    <>
      {errorMessage && (
        <div id="resetPasswordAlert" className="login-alert" role="alert">
          {errorMessage}
          {linkInvalid && (
            <>
              {' '}
              <a href="/forgot-password" id="requestNewResetLink" className="login-link">
                Gửi lại liên kết
              </a>
            </>
          )}
        </div>
      )}

      <form id="resetPasswordForm" className="login-form" onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label className="form-label" htmlFor="resetPassword">
            Mật khẩu mới
          </label>
          <input
            type="password"
            id="resetPassword"
            className="form-input"
            autoComplete="new-password"
            placeholder="Ít nhất 8 ký tự"
            disabled={isPending}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="resetPasswordConfirm">
            Nhập lại mật khẩu mới
          </label>
          <input
            type="password"
            id="resetPasswordConfirm"
            className="form-input"
            autoComplete="new-password"
            disabled={isPending}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </div>
        <button
          type="submit"
          id="resetPasswordSubmitBtn"
          className="btn btn-primary"
          disabled={isPending}
          style={{ width: '100%' }}
        >
          {isPending ? 'Đang lưu...' : 'Đặt mật khẩu mới'}
        </button>
      </form>
    </>
  );
}
