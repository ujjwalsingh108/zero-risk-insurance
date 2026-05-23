import React from 'react';
import { Modal } from 'antd';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
  confirmLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  danger = false,
  confirmLoading = false,
  onConfirm,
  onCancel,
}) => (
  <Modal
    open={open}
    title={title}
    onCancel={onCancel}
    onOk={onConfirm}
    okText={confirmText}
    cancelText={cancelText}
    okButtonProps={{ danger, loading: confirmLoading }}
    destroyOnHidden
  >
    <p style={{ marginBottom: 0, color: 'var(--c-text-2)' }}>{message}</p>
  </Modal>
);

export default ConfirmDialog;
