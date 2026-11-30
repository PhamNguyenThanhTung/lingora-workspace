'use client';

import React from 'react';
import type { CourseDto } from '@/server/courses';
import { ResourceDeleteDialog } from './ResourceDeleteDialog';

export interface CourseDeleteModalProps {
  isOpen: boolean;
  targetCourse: CourseDto | null;
  triggerElement?: HTMLElement | null;
  onClose: () => void;
  onSuccess: (deletedId: string) => void;
  onForbidden?: (message?: string) => void;
  onSessionExpired: () => void;
}

export function CourseDeleteModal({ targetCourse, onSuccess, ...rest }: CourseDeleteModalProps) {
  const displayName = targetCourse ? targetCourse.names.vi || targetCourse.names.en || 'Khóa học' : '';

  return (
    <ResourceDeleteDialog
      {...rest}
      resetKey={targetCourse}
      endpoint={targetCourse ? `/api/courses/${targetCourse.id}` : null}
      ids={{
        modal: 'courseDeleteModal',
        title: 'courseDeleteModalTitle',
        error: 'courseDeleteError',
        close: 'btnCloseCourseDeleteModal',
        cancel: 'btnCancelCourseDelete',
        confirm: 'confirmDeleteCourseBtn',
      }}
      title="Xác nhận xóa khóa học"
      fallbackError="Không thể xóa khóa học này. Vui lòng thử lại sau."
      onSuccess={() => targetCourse && onSuccess(targetCourse.id)}
    >
      <p style={{ fontSize: 'var(--font-size-body)', lineHeight: 1.5 }}>
        Bạn có chắc chắn muốn xóa khóa học <strong>{displayName}</strong> khỏi hệ thống?
      </p>
      <p style={{ fontSize: 'var(--font-size-sub)', color: 'var(--text-muted)' }}>
        Hành động này sẽ xóa hoàn toàn khóa học nếu khóa học chưa có đơn vị bài học trực thuộc hoặc dữ liệu liên kết.
      </p>
    </ResourceDeleteDialog>
  );
}
