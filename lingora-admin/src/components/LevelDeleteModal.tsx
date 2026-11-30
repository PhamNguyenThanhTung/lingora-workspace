'use client';

import React from 'react';
import type { LevelDto } from '@/server/levels';
import { ResourceDeleteDialog } from './ResourceDeleteDialog';

export interface LevelDeleteModalProps {
  isOpen: boolean;
  frameworkId: string;
  targetLevel: LevelDto | null;
  triggerElement?: HTMLElement | null;
  onClose: () => void;
  onSuccess: (deletedId: string) => void;
  onForbidden?: (message?: string) => void;
  onSessionExpired: () => void;
}

export function LevelDeleteModal({ frameworkId, targetLevel, onSuccess, ...rest }: LevelDeleteModalProps) {
  const displayName = targetLevel ? targetLevel.label.vi || targetLevel.label.en || targetLevel.code : '';

  return (
    <ResourceDeleteDialog
      {...rest}
      resetKey={targetLevel}
      endpoint={targetLevel ? `/api/frameworks/${frameworkId}/levels/${targetLevel.id}` : null}
      ids={{
        modal: 'levelDeleteModal',
        title: 'deleteLevelModalTitle',
        error: 'levelDeleteError',
        confirm: 'confirmDeleteLevelBtn',
      }}
      title="Xác nhận xóa cấp độ"
      fallbackError="Không thể xóa cấp độ này. Vui lòng thử lại sau."
      onSuccess={() => targetLevel && onSuccess(targetLevel.id)}
    >
      <p style={{ fontSize: 'var(--font-size-body)', lineHeight: 1.5 }}>
        Bạn có chắc chắn muốn xóa cấp độ <strong>{displayName}</strong> (Mã: {targetLevel?.code}, Vị trí: {targetLevel?.position}) khỏi khung năng lực?
      </p>
      <p style={{ fontSize: 'var(--font-size-sub)', color: 'var(--text-muted)' }}>
        Hệ thống áp dụng ràng buộc toàn vẹn: cấp độ không thể xóa nếu đang được sử dụng trong các bài học, học phần hoặc tiến trình đánh giá.
      </p>
    </ResourceDeleteDialog>
  );
}
