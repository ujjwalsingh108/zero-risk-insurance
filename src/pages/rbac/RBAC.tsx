import React, { useEffect } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  Divider,
  Form,
  Input,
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
    <>
      <div className="page-header-row">
        <div>
          <div className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <SafetyCertificateOutlined /> Admin Permissions
          </div>
          <div className="page-subtitle">
            RBAC/ABAC control center with role grants, user overrides, and effective permission inspection
          </div>
        </div>
        <Button icon={<ReloadOutlined />} onClick={() => void refreshAll()} loading={loading}>
          Refresh
        </Button>
      </div>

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
                          layout="inline"
                          form={roleGrantForm}
                          onFinish={(values) => void onGrantRole(values)}
                          initialValues={{ role: roleFilter }}
                          style={{ gap: 8 }}
                        >
                          <Form.Item name="role" initialValue={roleFilter} hidden>
                            <Input />
                          </Form.Item>
                          <Form.Item name="resource" rules={[{ required: true, message: 'Resource is required' }]}>
                            <Select placeholder="Resource" style={{ width: 180 }} options={RESOURCES.map((r) => ({ label: r, value: r }))} />
                          </Form.Item>
                          <Form.Item name="action" rules={[{ required: true, message: 'Action is required' }]}>
                            <Select placeholder="Action" style={{ width: 140 }} options={ACTIONS.map((a) => ({ label: a, value: a }))} />
                          </Form.Item>
                          <Form.Item>
                            <Button type="primary" htmlType="submit">Grant Permission</Button>
                          </Form.Item>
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
                  <Row gutter={12} align="middle">
                    <Col xs={24} md={8}>
                      <Text strong>Select user</Text>
                      <Select
                        value={selectedUserId}
                        onChange={setSelectedUserId}
                        style={{ width: '100%', marginTop: 6 }}
                        placeholder="Pick a user"
                        options={users.map((item) => ({
                          value: item.id,
                          label: `${item.firstName} ${item.lastName}`.trim() || item.email,
                        }))}
                      />
                      {selectedUser && (
                        <div style={{ marginTop: 8, color: 'var(--c-text-3)', fontSize: 12 }}>
                          {selectedUser.email} · {selectedUser.role}
                        </div>
                      )}
                    </Col>
                    <Col xs={24} md={16}>
                      <ProtectedAction resource="PERMISSIONS" action="MANAGE" mode="disable">
                        <Form<GrantUserForm>
                          layout="inline"
                          form={userGrantForm}
                          onFinish={(values) => void onGrantUser(values)}
                          initialValues={{ userId: selectedUserId, granted: 'true' }}
                          style={{ gap: 8 }}
                        >
                          <Form.Item name="userId" initialValue={selectedUserId} hidden>
                            <Input />
                          </Form.Item>
                          <Form.Item name="resource" rules={[{ required: true, message: 'Resource is required' }]}>
                            <Select placeholder="Resource" style={{ width: 160 }} options={RESOURCES.map((r) => ({ label: r, value: r }))} />
                          </Form.Item>
                          <Form.Item name="action" rules={[{ required: true, message: 'Action is required' }]}>
                            <Select placeholder="Action" style={{ width: 140 }} options={ACTIONS.map((a) => ({ label: a, value: a }))} />
                          </Form.Item>
                          <Form.Item name="granted" rules={[{ required: true, message: 'Decision is required' }]}>
                            <Select
                              placeholder="Decision"
                              style={{ width: 120 }}
                              options={[
                                { label: 'Allow', value: 'true' },
                                { label: 'Deny', value: 'false' },
                              ]}
                            />
                          </Form.Item>
                          <Form.Item name="expiresAt">
                            <Input placeholder="Expires at (ISO optional)" style={{ width: 200 }} />
                          </Form.Item>
                          <Form.Item>
                            <Button type="primary" htmlType="submit" disabled={!selectedUserId}>Grant Override</Button>
                          </Form.Item>
                        </Form>
                      </ProtectedAction>
                    </Col>
                  </Row>
                </Card>

                <Card className="section-card" styles={{ body: { padding: 0 } }}>
                  <Table
                    dataSource={userOverrides}
                    columns={userOverrideColumns}
                    rowKey="id"
                    loading={loading}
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
                    pagination={{ pageSize: 12, showSizeChanger: false }}
                  />
                </Card>
              </Space>
            ),
          },
        ]}
      />
    </>
  );
};

export default RBAC;
