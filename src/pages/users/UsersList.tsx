import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Button, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { fetchUsers } from '../../api';
import type { User } from '../../api/types';
import ProtectedAction from '../../auth/ProtectedAction';

interface UserRow {
  key: string;
  id: string;
  name: string;
  email: string;
  role: User['role'];
  status: 'Active' | 'Inactive';
  createdAt: string;
}

const roleColor: Record<User['role'], string> = {
  ADMIN: 'red',
  AGENT: 'blue',
  CUSTOMER: 'green',
};

const toRow = (user: User): UserRow => ({
  key: user.id,
  id: user.id,
  name: `${user.firstName} ${user.lastName}`.trim(),
  email: user.email,
  role: user.role,
  status: user.isActive ? 'Active' : 'Inactive',
  createdAt: new Date(user.createdAt).toLocaleDateString('en-GB'),
});

const UsersList: React.FC = () => {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);

      try {
        const data = await fetchUsers();
        setUsers(data.map(toRow));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load users');
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, []);

  const columns = useMemo<ColumnsType<UserRow>>(() => [
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
      render: (value, row) => (
        <div>
          <div style={{ fontWeight: 600 }}>{value}</div>
          <div style={{ fontSize: 12, color: 'var(--c-text-3)' }}>{row.email}</div>
        </div>
      ),
    },
    {
      title: 'Role',
      dataIndex: 'role',
      key: 'role',
      render: (value: User['role']) => <Tag color={roleColor[value]}>{value}</Tag>,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (value) => (
        <Tag color={value === 'Active' ? 'green' : 'default'}>{value}</Tag>
      ),
    },
    {
      title: 'Created',
      dataIndex: 'createdAt',
      key: 'createdAt',
    },
    {
      title: 'Actions',
      key: 'actions',
      render: () => (
        <div style={{ display: 'flex', gap: 8 }}>
          <ProtectedAction resource="USERS" action="UPDATE" mode="disable">
            <Button icon={<EditOutlined />} size="small">Edit</Button>
          </ProtectedAction>
          <ProtectedAction resource="USERS" action="DELETE" mode="disable">
            <Button icon={<DeleteOutlined />} size="small" danger>Delete</Button>
          </ProtectedAction>
        </div>
      ),
    },
  ], []);

  return (
    <>
      <div className="page-header-row">
        <div>
          <div className="page-title">Users</div>
          <div className="page-subtitle">Manage platform users and access lifecycle</div>
        </div>
        <ProtectedAction resource="USERS" action="CREATE" mode="disable">
          <Button type="primary" icon={<PlusOutlined />} style={{ borderRadius: 8 }}>
            New User
          </Button>
        </ProtectedAction>
      </div>

      {error && (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 12 }}
          message="Could not load users"
          description={error}
        />
      )}

      <div className="table-card">
        <Table
          dataSource={users}
          loading={loading}
          columns={columns}
          rowKey="id"
          pagination={{ pageSize: 8, showSizeChanger: false }}
        />
      </div>
    </>
  );
};

export default UsersList;
