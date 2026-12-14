'use client';

import React, { useEffect, useRef, useState } from 'react';

export function ForgotPasswordForm() {
  const [email, setEmail] = useState('');
  const [isPending, setIsPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    timerRef.current = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [cooldown > 0]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPending || cooldown > 0) return;
    setMessage(null);
    setIsError(false);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setIsError(true);
      setMessage('Vui lòng nhập địa chỉ email.');
      return;
    }

    setIsPending(true);
    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmedEmail }),
      });
      const resJson = await response.json().catch(() => null);
      if (!response.ok) {
        setIsError(true);
        setMessage(resJson?.error?.message || 'Không thể gửi email đặt lại mật khẩu. Vui lòng thử lại sau.');
        return;
      }
      setMessage(
        resJson?.message || 'Nếu email đã đăng ký, chúng tôi đã gửi liên kết đặt lại mật khẩu. Vui lòng kiểm tra hộp thư.'
      );
      setCooldown(60);
    } catch {
      setIsError(true);
      setMessage('Lỗi kết nối máy chủ. Vui lòng kiểm tra mạng và thử lại.');
    } finally {
      setIsPending(false);
    }
  };

  return (
    <>
      {message && (
        <div
          id="forgotPasswordAlert"
          className={`login-alert ${isError ? '' : 'is-success'}`}
          role={isError ? 'alert' : 'status'}
          style={isError ? undefined : { backgroundColor: '#eff6ff', color: '#1e40af', borderColor: '#bfdbfe' }}
        >
          {message}
        </div>
      )}

      <form id="forgotPasswordForm" className="login-form" onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label className="form-label" htmlFor="forgotPasswordEmail">
            Email
          </label>
          <input
            type="email"
            id="forgotPasswordEmail"
            className="form-input"
            placeholder="ban@example.com"
            autoComplete="email"
            disabled={isPending}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (isError) setMessage(null);
            }}
          />
        </div>

        <button
          type="submit"
          id="forgotPasswordSubmitBtn"
          className="btn btn-primary"
          disabled={isPending || cooldown > 0}
          style={{ width: '100%' }}
        >
          {isPending ? 'Đang gửi...' : cooldown > 0 ? `Gửi lại sau (${cooldown}s)` : 'Gửi liên kết đặt lại mật khẩu'}
        </button>
      </form>
    </>
  );
}
