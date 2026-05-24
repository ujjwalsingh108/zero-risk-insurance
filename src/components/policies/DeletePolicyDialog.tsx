import React from 'react';
import { Modal, Typography } from 'antd';

interface DeletePolicyDialogProps {
  open: boolean;
  loading: boolean;
  policyNumber?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

const DeletePolicyDialog: React.FC<DeletePolicyDialogProps> = ({
  open,
  loading,
  policyNumber,
  onConfirm,
  onCancel,
}) => (
  <Modal
    title="Delete policy?"
    open={open}
    onOk={onConfirm}
    onCancel={onCancel}
    okText="Soft Delete"
    okButtonProps={{ danger: true, loading }}
    cancelButtonProps={{ disabled: loading }}
    destroyOnHidden
  >
    <Typography.Paragraph style={{ marginBottom: 6 }}>
      This will mark policy <strong>{policyNumber ?? 'selected policy'}</strong> as <strong>CANCELLED</strong>.
    </Typography.Paragraph>
    <Typography.Text type="secondary">
      This is a soft delete action and can be reversed by editing status later.
    </Typography.Text>
  </Modal>
);

export default DeletePolicyDialog;
