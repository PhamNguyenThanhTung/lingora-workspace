'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export interface ResourceDeleteDialogIds {
  modal: string;
  title: string;
  error: string;
  confirm: string;
  close?: string;
  cancel?: string;
}

export interface ResourceDeleteDialogProps {
  isOpen: boolean;
  /** Identity of the current target; the dialog resets pending/error state whenever it changes. */
  resetKey: unknown;
  /** DELETE endpoint; null while no target is selected (the dialog renders nothing). */
  endpoint: string | null;
  ids: ResourceDeleteDialogIds;
  title: string;
  children: React.ReactNode;
  fallbackError: string;
  triggerElement?: HTMLElement | null;
  onClose: () => void;
  onSuccess: () => void;
  onForbidden?: (message?: string) => void;
  onSessionExpired: () => void;
}

/**
 * Shared confirm-delete dialog for admin resources (course, framework, level, unit).
 * Owns the pending guard, focus trap, Esc/overlay dismissal and the 401/403/204/error handling.
 */
export function ResourceDeleteDialog({
  isOpen,
  resetKey,
  endpoint,
  ids,
  title,
  children,
  fallbackError,
  triggerElement,
  onClose,
  onSuccess,
  onForbidden,
  onSessionExpired,
}: ResourceDeleteDialogProps) {
  const [mounted, setMounted] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const modalRef = useRef<HTMLDivElement>(null);
  const cancelBtnRef = useRef<HTMLButtonElement>(null);
  const isPendingRef = useRef(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    isPendingRef.current = isPending;
  }, [isPending]);

  useEffect(() => {
    isPendingRef.current = false;
    setIsPending(false);
    setErrorMsg(null);
    if (!isOpen || (!mounted && typeof document === 'undefined')) return;

    // Initial focus strictly on the cancel button
    const focusTimer = setTimeout(() => cancelBtnRef.current?.focus(), 50);
    return () => clearTimeout(focusTimer);
  }, [isOpen, mounted, resetKey]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isPendingRef.current) {
          e.preventDefault();
          e.stopPropagation();
          return;
        }
        handleDismiss();
        return;
      }

      if (e.key === 'Tab' && modalRef.current) {
        const focusables = modalRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          last.focus();
          e.preventDefault();
        } else if (!e.shiftKey && document.activeElement === last) {
          first.focus();
          e.preventDefault();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const settle = () => {
    isPendingRef.current = false;
    setIsPending(false);
  };

  const handleDismiss = () => {
    if (isPendingRef.current) return;
    onClose();
    setTimeout(() => {
      if (triggerElement && typeof triggerElement.focus === 'function') {
        triggerElement.focus();
      }
    }, 50);
  };

  const handleConfirmDelete = async () => {
    if (isPendingRef.current || !endpoint) return;

    isPendingRef.current = true;
    setIsPending(true);
    setErrorMsg(null);

    try {
      const response = await fetch(endpoint, {
        method: 'DELETE',
        headers: { Origin: window.location.origin },
      });

      if (response.status === 401) {
        settle();
        onSessionExpired();
        return;
      }

      if (response.status === 403) {
        settle();
        const data = await response.json().catch(() => ({}));
        onClose();
        onForbidden?.(data?.error?.message || 'Bạn không có quyền thực hiện thao tác xóa.');
        return;
      }

      if (response.status === 204) {
        settle();
        onClose();
        onSuccess();
        return;
      }

      // 409 (in use), 404, 503, etc.
      const data = await response.json().catch(() => ({}));
      settle();
      setErrorMsg(data?.error?.message || fallbackError);
    } catch {
      settle();
      setErrorMsg('Không thể kết nối đến máy chủ. Vui lòng kiểm tra mạng và thử lại.');
    }
  };

  if (!isOpen || (!mounted && typeof document === 'undefined') || !endpoint) return null;

  const modalContent = (
    <div
      id={ids.modal}
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby={ids.title}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isPending) {
          handleDismiss();
        }
      }}
    >
      <div className="modal-dialog" style={{ maxWidth: '480px' }} ref={modalRef}>
        <div className="modal-header">
          <h2 id={ids.title} className="modal-title">
            {title}
          </h2>
          <button
            type="button"
            className="modal-close-btn"
            id={ids.close}
            onClick={handleDismiss}
            disabled={isPending}
            aria-label="Đóng cửa sổ"
          >
            ✕
          </button>
        </div>

        <div className="modal-body">
          {errorMsg && (
            <div className="login-alert" role="alert" id={ids.error}>
              {errorMsg}
            </div>
          )}
          {children}
        </div>

        <div className="modal-footer">
          <button
            type="button"
            ref={cancelBtnRef}
            id={ids.cancel}
            className="btn btn-secondary"
            onClick={handleDismiss}
            disabled={isPending}
          >
            Hủy
          </button>
          <button
            type="button"
            id={ids.confirm}
            className="btn btn-danger"
            onClick={handleConfirmDelete}
            disabled={isPending}
          >
            {isPending ? 'Đang xóa...' : 'Xác nhận xóa'}
          </button>
        </div>
      </div>
    </div>
  );

  const modalRoot = document.getElementById('modalRoot') || document.body;
  return createPortal(modalContent, modalRoot);
}
