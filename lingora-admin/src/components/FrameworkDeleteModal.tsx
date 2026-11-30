'use client';

import React from 'react';
import type { FrameworkDto } from '@/server/frameworks';
import { ResourceDeleteDialog } from './ResourceDeleteDialog';

export interface FrameworkDeleteModalProps {
  isOpen: boolean;
  targetFramework: FrameworkDto | null;
  triggerElement?: HTMLElement | null;
  onClose: () => void;
  onSuccess: (deletedId: string) => void;
  onForbidden?: (message?: string) => void;
  onSessionExpired: () => void;
}

export function FrameworkDeleteModal({ targetFramework, onSuccess, ...rest }: FrameworkDeleteModalProps) {
  const displayName = targetFramework
    ? targetFramework.names.vi || targetFramework.names.en || `${targetFramework.code} (${targetFramework.version})`
    : '';

  return (
    <ResourceDeleteDialog
      {...rest}
      resetKey={targetFramework}
      endpoint={targetFramework ? `/api/frameworks/${targetFramework.id}` : null}
      ids={{
        modal: 'frameworkDeleteModal',
        title: 'deleteModalTitle',
        error: 'frameworkDeleteError',
        confirm: 'confirmDeleteFrameworkBtn',
      }}
      title="Xác nhận xóa khung năng lực"
      fallbackError="Không thể xóa khung năng lực này. Vui lòng thử lại sau."
      onSuccess={() => targetFramework && onSuccess(targetFramework.id)}
    >
      <p style={{ fontSize: 'var(--font-size-body)', lineHeight: 1.5 }}>
        Bạn có chắc chắn muốn xóa khung năng lực <strong>{displayName}</strong> ({targetFramework?.code} v{targetFramework?.version}) khỏi hệ thống?
      </p>
      <p style={{ fontSize: 'var(--font-size-sub)', color: 'var(--text-muted)' }}>
        Hành động này sẽ xóa hoàn toàn bản ghi khỏi cơ sở dữ liệu nếu khung chưa có cấp độ trực thuộc hoặc dữ liệu khóa học liên kết.
      </p>
    </ResourceDeleteDialog>
  );
}
