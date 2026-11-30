'use client';

import React from 'react';
import type { UnitDto } from '@/server/units';
import { ResourceDeleteDialog } from './ResourceDeleteDialog';

export interface UnitDeleteModalProps {
  isOpen: boolean;
  courseId: string;
  targetUnit: UnitDto | null;
  triggerElement?: HTMLElement | null;
  onClose: () => void;
  onSuccess: (deletedId: string) => void;
  onForbidden?: (message?: string) => void;
  onSessionExpired: () => void;
}

export function UnitDeleteModal({ courseId, targetUnit, onSuccess, ...rest }: UnitDeleteModalProps) {
  const displayName = targetUnit ? targetUnit.names.vi || targetUnit.names.en || targetUnit.code : '';

  return (
    <ResourceDeleteDialog
      {...rest}
      resetKey={targetUnit}
      endpoint={targetUnit ? `/api/courses/${courseId}/units/${targetUnit.id}` : null}
      ids={{
        modal: 'unitDeleteModal',
        title: 'unitDeleteModalTitle',
        error: 'unitDeleteError',
        close: 'btnCloseUnitDeleteModal',
        cancel: 'btnCancelUnitDelete',
        confirm: 'confirmDeleteUnitBtn',
      }}
      title="Xác nhận xóa đơn vị bài học"
      fallbackError="Không thể xóa đơn vị bài học này. Vui lòng thử lại sau."
      onSuccess={() => targetUnit && onSuccess(targetUnit.id)}
    >
      <p style={{ fontSize: 'var(--font-size-body)', lineHeight: 1.5 }}>
        Bạn có chắc chắn muốn xóa đơn vị bài học <strong>{displayName}</strong> ({targetUnit?.code}) khỏi khóa học?
      </p>
      <p style={{ fontSize: 'var(--font-size-sub)', color: 'var(--text-muted)' }}>
        Hành động này sẽ xóa hoàn toàn đơn vị nếu chưa có bài học trực thuộc nào được gắn vào.
      </p>
    </ResourceDeleteDialog>
  );
}
