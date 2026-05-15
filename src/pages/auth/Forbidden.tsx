import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button, Input, Modal, Result, Space, Typography, message } from 'antd';
import { bootstrapPermissions } from '../../api/permissions';
import { useAuth } from '../../auth/AuthContext';

const Forbidden: React.FC = () => {
  const { user, reloadPermissions } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;
  const [bootstrapOpen, setBootstrapOpen] = useState(false);
  const [bootstrapKey, setBootstrapKey] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const runBootstrapFromForbidden = async () => {
    const key = bootstrapKey.trim();
    if (!key) {
      message.error('Bootstrap key is required');
      return;
    }

    setSubmitting(true);
    try {
      await bootstrapPermissions(key);
      await reloadPermissions();
      message.success('RBAC bootstrap completed. Try opening the page again.');
      setBootstrapOpen(false);
      setBootstrapKey('');
      if (from) {
        navigate(from);
      } else {
        navigate('/rbac');
      }
    } catch (error) {
      const text = error instanceof Error ? error.message : 'Unable to run RBAC bootstrap';
      message.error(text);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: '70vh', display: 'grid', placeItems: 'center' }}>
      <Result
        status="403"
        title="403"
        subTitle="You do not have permission to access this page."
        extra={[
          user?.role === 'ADMIN' && (
            <Button key="bootstrap" type="primary" onClick={() => setBootstrapOpen(true)}>
              Admin Recovery
            </Button>
          ),
          <Button key="back" onClick={() => navigate(from || '/dashboard')}>
            Go Back
          </Button>,
          <Button key="home" type="primary" onClick={() => navigate('/dashboard')}>
            Go to Dashboard
          </Button>,
        ]}
      />

      <Modal
        title="Admin Recovery: Run RBAC Bootstrap"
        open={bootstrapOpen}
        onCancel={() => {
          setBootstrapOpen(false);
          setBootstrapKey('');
        }}
        onOk={() => void runBootstrapFromForbidden()}
        okText="Run Bootstrap"
        confirmLoading={submitting}
        okButtonProps={{ disabled: !bootstrapKey.trim() }}
        destroyOnHidden
      >
        <Space direction="vertical" size={8} style={{ width: '100%' }}>
          <Typography.Text type="secondary">
            Enter x-rbac-bootstrap-key. This value is used only for this request and is not saved.
          </Typography.Text>
          <Input.Password
            value={bootstrapKey}
            onChange={(event) => setBootstrapKey(event.target.value)}
            placeholder="Enter x-rbac-bootstrap-key"
            autoComplete="off"
          />
        </Space>
      </Modal>
    </div>
  );
};

export default Forbidden;
