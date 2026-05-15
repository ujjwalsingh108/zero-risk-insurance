import React, { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  Divider,
  Form,
  Input,
  Modal,
  Row,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { DeleteOutlined, ReloadOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import type {
  Action,
  EffectivePermissionItem,
  Resource,
  Role,
  RolePermission,
  UserPermissionOverride,
} from '../../api/types';
import ProtectedAction from '../../auth/ProtectedAction';
import { useAuth } from '../../auth/AuthContext';
import { ACTIONS, RESOURCES } from '../../auth/permissions';
import { usePermissionsAdminData } from './usePermissionsAdminData';

const { Text } = Typography;

type GrantRoleForm = {
  role: Role;
  resource: Resource;
  action: Action;
};

type GrantUserForm = {
  userId: string;
  resource: Resource;
  action: Action;
  granted: 'true' | 'false';
  expiresAt?: string;
};

const roleOptions: Role[] = ['ADMIN', 'AGENT', 'CUSTOMER'];

const RBAC: React.FC = () => {
  const { user } = useAuth();
  const [bootstrapOpen, setBootstrapOpen] = useState(false);
  const [bootstrapKey, setBootstrapKey] = useState('');

  const {
    catalog,
    rolePermissions,
    users,
    selectedUser,
    selectedUserId,
    setSelectedUserId,
    roleFilter,
    setRoleFilter,
    userOverrides,
    effective,
    loading,
    error,
    refreshAll,
    runBootstrap,
    grantRole,
    revokeRole,
    grantUser,
    revokeUser,
  } = usePermissionsAdminData();

  const [roleGrantForm] = Form.useForm<GrantRoleForm>();
  const [userGrantForm] = Form.useForm<GrantUserForm>();

  useEffect(() => {
    roleGrantForm.setFieldValue('role', roleFilter);
  }, [roleFilter, roleGrantForm]);

  useEffect(() => {
    userGrantForm.setFieldValue('userId', selectedUserId);
  }, [selectedUserId, userGrantForm]);

  const onGrantRole = async (values: GrantRoleForm) => {
    const success = await grantRole(values);
    if (success) {
      roleGrantForm.resetFields(['resource', 'action']);
    }
  };

  const onGrantUser = async (values: GrantUserForm) => {
    const success = await grantUser({
      userId: values.userId,
      resource: values.resource,
      action: values.action,
      granted: values.granted === 'true',
      expiresAt: values.expiresAt || undefined,
    });

    if (success) {
      userGrantForm.resetFields(['resource', 'action', 'granted', 'expiresAt']);
    }
  };

  const onRunBootstrap = async () => {
    const success = await runBootstrap(bootstrapKey);
    if (success) {
      setBootstrapOpen(false);
      setBootstrapKey('');
    }
  };

  const roleColumns: ColumnsType<RolePermission> = [
    {
      title: 'Resource',
      dataIndex: ['permission', 'resource'],
      key: 'resource',
      render: (value: Resource) => <Tag color="blue">{value}</Tag>,
    },
    {
      title: 'Action',
      dataIndex: ['permission', 'action'],
      key: 'action',
      render: (value: Action) => <Tag color={value === 'MANAGE' ? 'purple' : 'default'}>{value}</Tag>,
    },
    {
      title: 'Granted At',
      dataIndex: 'grantedAt',
      key: 'grantedAt',
      render: (value: string) => new Date(value).toLocaleString('en-GB'),
    },
    {
      title: 'Action',
      key: 'actions',
      render: (_, row) => (
        <ProtectedAction resource="PERMISSIONS" action="MANAGE" mode="disable">
          <Button danger icon={<DeleteOutlined />} size="small" onClick={() => void revokeRole(row.permissionId)}>
            Revoke
          </Button>
        </ProtectedAction>
      ),
    },
  ];

  const userOverrideColumns: ColumnsType<UserPermissionOverride> = [
    {
      title: 'Resource',
      dataIndex: ['permission', 'resource'],
      key: 'resource',
      render: (value: Resource) => <Tag color="cyan">{value}</Tag>,
    },
    {
      title: 'Action',
      dataIndex: ['permission', 'action'],
      key: 'action',
      render: (value: Action) => <Tag color={value === 'MANAGE' ? 'purple' : 'default'}>{value}</Tag>,
    },
    {
      title: 'Decision',
      dataIndex: 'granted',
      key: 'granted',
      render: (value: boolean) => <Tag color={value ? 'green' : 'red'}>{value ? 'ALLOW' : 'DENY'}</Tag>,
    },
    {
      title: 'Expires At',
      dataIndex: 'expiresAt',
      key: 'expiresAt',
      render: (value: string | null) => value ? new Date(value).toLocaleString('en-GB') : 'Never',
    },
    {
      title: 'Action',
      key: 'action',
      render: (_, row) => (
        <ProtectedAction resource="PERMISSIONS" action="MANAGE" mode="disable">
          <Button danger icon={<DeleteOutlined />} size="small" onClick={() => void revokeUser(row.permissionId)}>
            Revoke
          </Button>
        </ProtectedAction>
      ),
    },
  ];

  const effectiveColumns: ColumnsType<EffectivePermissionItem> = [
    {
      title: 'Resource',
      dataIndex: 'resource',
      key: 'resource',
      render: (value: Resource) => <Tag>{value}</Tag>,
    },
    {
      title: 'Action',
      dataIndex: 'action',
      key: 'action',
      render: (value: Action) => <Tag>{value}</Tag>,
    },
    {
      title: 'Granted',
      dataIndex: 'granted',
      key: 'granted',
      render: (value: boolean) => <Tag color={value ? 'green' : 'red'}>{value ? 'YES' : 'NO'}</Tag>,
    },
    {
      title: 'Source',
      dataIndex: 'source',
      key: 'source',
      render: (value: string) => <Tag color={value === 'role' ? 'geekblue' : 'gold'}>{value}</Tag>,
    },
  ];

  return (
    <div className="rbac-page">
      <div className="page-header-row">
        <div>
          <div className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <SafetyCertificateOutlined /> Admin Permissions
          </div>
          <div className="page-subtitle">
            RBAC/ABAC control center with role grants, user overrides, and effective permission inspection
          </div>
        </div>
        <Space>
          {user?.role === 'ADMIN' && (
            <Button onClick={() => setBootstrapOpen(true)}>
              Run Bootstrap
            </Button>
          )}
          <Button icon={<ReloadOutlined />} onClick={() => void refreshAll()} loading={loading}>
            Refresh
          </Button>
        </Space>
      </div>

      <Modal
        title="Run Strict RBAC Bootstrap"
        open={bootstrapOpen}
        onCancel={() => {
          setBootstrapOpen(false);
          setBootstrapKey('');
        }}
        onOk={() => void onRunBootstrap()}
        okText="Run Bootstrap"
        confirmLoading={loading}
        okButtonProps={{ disabled: !bootstrapKey.trim() }}
        destroyOnHidden
      >
        <Space direction="vertical" size={8} style={{ width: '100%' }}>
          <Text type="secondary">
            Provide the one-time RBAC bootstrap key. It is sent only with this request and is not persisted.
          </Text>
          <Input.Password
            value={bootstrapKey}
            onChange={(event) => setBootstrapKey(event.target.value)}
            placeholder="Enter x-rbac-bootstrap-key"
            autoComplete="off"
          />
        </Space>
      </Modal>

      {error && (
        <Alert
          type="error"
          showIcon
          message="Unable to load permissions dashboard"
          description={error}
          style={{ marginBottom: 12 }}
        />
      )}

      <Tabs
        items={[
          {
            key: 'catalog',
            label: `Permission Catalog (${catalog.length})`,
            children: (
              <Card className="section-card" styles={{ body: { padding: 0 } }}>
                <Table
                  dataSource={catalog}
                  loading={loading}
                  rowKey="id"
                  scroll={{ x: 'max-content' }}
                  pagination={{ pageSize: 12, showSizeChanger: false }}
                  columns={[
                    {
                      title: 'Resource',
                      dataIndex: 'resource',
                      key: 'resource',
                      render: (value: Resource) => <Tag color="blue">{value}</Tag>,
                    },
                    {
                      title: 'Action',
                      dataIndex: 'action',
                      key: 'action',
                      render: (value: Action) => <Tag color={value === 'MANAGE' ? 'purple' : 'default'}>{value}</Tag>,
                    },
                    { title: 'Description', dataIndex: 'description', key: 'description' },
                  ]}
                />
              </Card>
            ),
          },
          {
            key: 'roles',
            label: `Role Permissions (${rolePermissions.length})`,
            children: (
              <Space direction="vertical" size={16} style={{ width: '100%' }}>
                <Card className="section-card">
                  <Row gutter={12} align="middle">
                    <Col xs={24} md={8}>
                      <Text strong>Filter by role</Text>
                      <Select
                        value={roleFilter}
                        onChange={setRoleFilter}
                        style={{ width: '100%', marginTop: 6 }}
                        options={roleOptions.map((role) => ({ label: role, value: role }))}
                      />
                    </Col>
                    <Col xs={24} md={16}>
                      <ProtectedAction resource="PERMISSIONS" action="MANAGE" mode="disable">
                        <Form<GrantRoleForm>
                          layout="vertical"
                          className="rbac-form-grid"
                          form={roleGrantForm}
                          onFinish={(values) => void onGrantRole(values)}
                          initialValues={{ role: roleFilter }}
                        >
                          <Form.Item name="role" initialValue={roleFilter} hidden>
                            <Input />
                          </Form.Item>
                          <div className="rbac-fields-grid">
                            <Form.Item name="resource" label="Resource" rules={[{ required: true, message: 'Resource is required' }]}>
                              <Select placeholder="Select resource" options={RESOURCES.map((r) => ({ label: r, value: r }))} />
                            </Form.Item>
                            <Form.Item name="action" label="Action" rules={[{ required: true, message: 'Action is required' }]}>
                              <Select placeholder="Select action" options={ACTIONS.map((a) => ({ label: a, value: a }))} />
                            </Form.Item>
                            <Form.Item className="rbac-submit-item" label=" ">
                              <Button type="primary" htmlType="submit" block>Grant Permission</Button>
                            </Form.Item>
                          </div>
                        </Form>
                      </ProtectedAction>
                    </Col>
                  </Row>
                </Card>

                <Card className="section-card" styles={{ body: { padding: 0 } }}>
                  <Table
                    dataSource={rolePermissions}
                    columns={roleColumns}
                    rowKey="id"
                    loading={loading}
                    scroll={{ x: 'max-content' }}
                    pagination={{ pageSize: 10, showSizeChanger: false }}
                  />
                </Card>
              </Space>
            ),
          },
          {
            key: 'users',
            label: `User Overrides (${userOverrides.length})`,
            children: (
              <Space direction="vertical" size={16} style={{ width: '100%' }}>
                <Card className="section-card">
                  <ProtectedAction resource="PERMISSIONS" action="MANAGE" mode="disable">
                    <Form<GrantUserForm>
                      layout="vertical"
                      className="rbac-form-grid"
                      form={userGrantForm}
                      onFinish={(values) => void onGrantUser(values)}
                      initialValues={{ userId: selectedUserId, granted: 'true' }}
                    >
                      <div className="rbac-fields-grid rbac-fields-grid-user-unified">
                        <Form.Item name="userId" label="Select user" rules={[{ required: true, message: 'User is required' }]}>
                          <Select
                            placeholder="Pick a user"
                            onChange={setSelectedUserId}
                            options={users.map((item) => ({
                              value: item.id,
                              label: `${item.firstName} ${item.lastName}`.trim() || item.email,
                            }))}
                          />
                        </Form.Item>
                        <Form.Item name="resource" label="Resource" rules={[{ required: true, message: 'Resource is required' }]}>
                          <Select placeholder="Select resource" options={RESOURCES.map((r) => ({ label: r, value: r }))} />
                        </Form.Item>
                        <Form.Item name="action" label="Action" rules={[{ required: true, message: 'Action is required' }]}>
                          <Select placeholder="Select action" options={ACTIONS.map((a) => ({ label: a, value: a }))} />
                        </Form.Item>
                        <Form.Item name="granted" label="Decision" rules={[{ required: true, message: 'Decision is required' }]}>
                          <Select
                            placeholder="Decision"
                            options={[
                              { label: 'Allow', value: 'true' },
                              { label: 'Deny', value: 'false' },
                            ]}
                          />
                        </Form.Item>
                        <Form.Item name="expiresAt" label="Expires At">
                          <Input placeholder="ISO date optional" />
                        </Form.Item>
                        <Form.Item className="rbac-submit-item" label=" ">
                          <Button type="primary" htmlType="submit" disabled={!selectedUserId} block>Grant Override</Button>
                        </Form.Item>
                      </div>
                    </Form>
                  </ProtectedAction>
                  {selectedUser && (
                    <div style={{ marginTop: 8, color: 'var(--c-text-3)', fontSize: 12 }}>
                      {selectedUser.email} · {selectedUser.role}
                    </div>
                  )}
                </Card>

                <Card className="section-card" styles={{ body: { padding: 0 } }}>
                  <Table
                    dataSource={userOverrides}
                    columns={userOverrideColumns}
                    rowKey="id"
                    loading={loading}
                    scroll={{ x: 'max-content' }}
                    pagination={{ pageSize: 10, showSizeChanger: false }}
                  />
                </Card>

                <Divider style={{ margin: '8px 0' }} />

                <Card className="section-card" styles={{ body: { padding: 0 } }}>
                  <Table
                    dataSource={effective}
                    columns={effectiveColumns}
                    rowKey={(row) => `${row.resource}:${row.action}:${row.source}:${String(row.granted)}`}
                    loading={loading}
                    scroll={{ x: 'max-content' }}
                    pagination={{ pageSize: 12, showSizeChanger: false }}
                  />
                </Card>
              </Space>
            ),
          },
        ]}
      />
    </div>
  );
};

export default RBAC;
