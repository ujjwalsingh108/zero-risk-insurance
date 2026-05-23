import React from 'react';
import { Button, Card, Empty, Space, Tag, Typography } from 'antd';
import { EditOutlined, StopOutlined, UndoOutlined } from '@ant-design/icons';
import type { User } from '../../api/types';
import ProtectedAction from '../../auth/ProtectedAction';
import StatusBadge from './StatusBadge';

interface UserCardsProps {
  users: User[];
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

const UserCards: React.FC<UserCardsProps> = ({
  users,
  actionUserId,
  onEdit,
  onDeactivate,
  onRestore,
}) => {
  if (!users.length) {
    return <Empty description="No users match current filters" />;
  }

  return (
    <div className="users-cards-grid">
      {users.map((user) => {
        const pending = actionUserId === user.id;

        return (
          <Card key={user.id} className="users-card" size="small">
            <Space direction="vertical" size={10} style={{ width: '100%' }}>
              <div className="users-card-header">
                <div>
                  <Typography.Text strong>{`${user.firstName} ${user.lastName}`.trim()}</Typography.Text>
                  <Typography.Paragraph style={{ margin: 0, color: 'var(--c-text-3)' }}>
                    {user.email}
                  </Typography.Paragraph>
                </div>
                <StatusBadge isActive={user.isActive} />
              </div>

              <Space size={8} wrap>
                <Tag color={roleColor[user.role]}>{user.role}</Tag>
                <Tag>{user.phone || 'No phone'}</Tag>
                <Tag>{new Date(user.createdAt).toLocaleDateString('en-GB')}</Tag>
              </Space>

              <Space wrap>
                <ProtectedAction resource="USERS" action="UPDATE" mode="disable">
                  <Button size="small" icon={<EditOutlined />} onClick={() => onEdit(user)} disabled={pending}>
                    Edit
                  </Button>
                </ProtectedAction>

                {user.isActive ? (
                  <ProtectedAction resource="USERS" action="DELETE" mode="disable">
                    <Button
                      size="small"
                      danger
                      icon={<StopOutlined />}
                      onClick={() => onDeactivate(user)}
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
                      onClick={() => onRestore(user)}
                      loading={pending}
                    >
                      Restore
                    </Button>
                  </ProtectedAction>
                )}
              </Space>
            </Space>
          </Card>
        );
      })}
    </div>
  );
};

export default UserCards;
