import React, { useMemo } from 'react';
import { Button, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { EditOutlined, StopOutlined, UndoOutlined } from '@ant-design/icons';
import type { User } from '../../api/types';
import ProtectedAction from '../../auth/ProtectedAction';
import StatusBadge from './StatusBadge';

interface UserTableProps {
  users: User[];
  loading?: boolean;
  actionUserId?: string | null;
  onEdit: (user: User) => void;
  onDeactivate: (user: User) => void;
  onRestore: (user: User) => void;
}

const roleColor: Record<User['role'], string> = {
  ADMIN: 'red',
  AGENT: 'blue',
  CUSTOMER: 'purple',
};

const UserTable: React.FC<UserTableProps> = ({
  users,
  loading,
  actionUserId,
  onEdit,
  onDeactivate,
  onRestore,
}) => {
  const columns = useMemo<ColumnsType<User>>(() => [
    {
      title: 'User',
      key: 'identity',
      render: (_, row) => (
        <div>
          <div style={{ fontWeight: 600 }}>{`${row.firstName} ${row.lastName}`.trim()}</div>
          <div style={{ fontSize: 12, color: 'var(--c-text-3)' }}>{row.email}</div>
        </div>
      ),
    },
    {
      title: 'Phone',
      dataIndex: 'phone',
      key: 'phone',
      render: (value: string | null) => value || '-',
    },
    {
      title: 'Role',
      dataIndex: 'role',
      key: 'role',
      render: (role: User['role']) => <Tag color={roleColor[role]}>{role}</Tag>,
    },
    {
      title: 'Status',
      dataIndex: 'isActive',
      key: 'isActive',
      render: (isActive: boolean) => <StatusBadge isActive={isActive} />,
    },
    {
      title: 'Created',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (value: string) => new Date(value).toLocaleDateString('en-GB'),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 220,
      render: (_, row) => {
        const pending = actionUserId === row.id;

        return (
          <div style={{ display: 'flex', gap: 8 }}>
            <ProtectedAction resource="USERS" action="UPDATE" mode="disable">
              <Button
                size="small"
                icon={<EditOutlined />}
                onClick={() => onEdit(row)}
                disabled={pending}
              >
                Edit
              </Button>
            </ProtectedAction>

            {row.isActive ? (
              <ProtectedAction resource="USERS" action="DELETE" mode="disable">
                <Button
                  size="small"
                  danger
                  icon={<StopOutlined />}
                  onClick={() => onDeactivate(row)}
                  loading={pending}
                >
                  Deactivate
                </Button>
              </ProtectedAction>
            ) : (
              <ProtectedAction resource="USERS" action="UPDATE" mode="disable">
                <Button
                  size="small"
                  icon={<UndoOutlined />}
                  onClick={() => onRestore(row)}
                  loading={pending}
                >
                  Restore
                </Button>
              </ProtectedAction>
            )}
          </div>
        );
      },
    },
  ], [actionUserId, onDeactivate, onEdit, onRestore]);

  return (
    <Table
      rowKey="id"
      dataSource={users}
      columns={columns}
      loading={loading}
      pagination={{ pageSize: 10, showSizeChanger: false }}
      scroll={{ x: 960 }}
    />
  );
};

export default UserTable;
