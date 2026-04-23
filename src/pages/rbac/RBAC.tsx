import React, { useEffect, useMemo, useState } from 'react';
import { Button, Switch, Tag, Alert, Spin } from 'antd';
import { PlusOutlined, UserOutlined } from '@ant-design/icons';
import { fetchUsers } from '../../api';
import type { UserRole } from '../../api/types';

interface RoleCard {
  key: UserRole;
  name: string;
  desc: string;
  color: string;
  users: string[];
  perms: string[];
}

const baseRoles: Record<UserRole, Omit<RoleCard, 'key' | 'users'>> = {
  ADMIN: {
    name: 'Admin',
    desc: 'Full system access for administration and operations',
    color: '#DC2626',
    perms: ['Policy CRUD', 'Claims CRUD', 'User Mgmt', 'Finance', 'Settings', 'Reports', 'Audit Logs'],
  },
  AGENT: {
    name: 'Agent',
    desc: 'Manage clients and policies with limited administrative access',
    color: '#2563EB',
    perms: ['Policy CRUD', 'Policy View', 'Quotes', 'Customer View', 'Claims View'],
  },
  CUSTOMER: {
    name: 'Customer',
    desc: 'View own policies and claims',
    color: '#059669',
    perms: ['Policy View', 'Claims View', 'Documents'],
  },
};

const permSet = ['Policy CRUD', 'Policy View', 'Claims CRUD', 'Claims View', 'User Mgmt', 'Finance', 'Payments View', 'Payments Edit', 'Motor Quotes', 'Non-Motor Quotes', 'Settings', 'Reports', 'Audit Logs', 'Documents', 'Customer View', 'Quotes'];

const RBAC: React.FC = () => {
  const [selectedRole, setSelectedRole] = useState<UserRole>('ADMIN');
  const [usersByRole, setUsersByRole] = useState<Record<UserRole, string[]>>({
    ADMIN: [],
    AGENT: [],
    CUSTOMER: [],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadUsers = async () => {
      setLoading(true);
      setError(null);

      try {
        const users = await fetchUsers();
        const grouped: Record<UserRole, string[]> = {
          ADMIN: [],
          AGENT: [],
          CUSTOMER: [],
        };

        for (const user of users) {
          grouped[user.role].push(`${user.firstName} ${user.lastName}`.trim());
        }

        setUsersByRole(grouped);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load users');
      } finally {
        setLoading(false);
      }
    };

    void loadUsers();
  }, []);

  const roles = useMemo<RoleCard[]>(() => (['ADMIN', 'AGENT', 'CUSTOMER'] as UserRole[]).map((roleKey) => ({
    key: roleKey,
    ...baseRoles[roleKey],
    users: usersByRole[roleKey],
  })), [usersByRole]);

  const selected = roles.find((role) => role.key === selectedRole) ?? roles[0];

  return (
    <>
      <div className="page-header-row">
        <div>
          <div className="page-title">RBAC — Roles &amp; Permissions</div>
          <div className="page-subtitle">Role-based access control for Zero-Risk Insurance platform users</div>
        </div>
        <Button type="primary" icon={<PlusOutlined />} style={{ borderRadius: 8, height: 40 }}>New Role</Button>
      </div>

      {error && (
        <div style={{ marginBottom: 12 }}>
          <Alert type="error" showIcon message="Failed to load users" description={error} />
        </div>
      )}

      {loading && (
        <div className="section-card" style={{ marginBottom: 12, padding: 20, textAlign: 'center' }}>
          <Spin />
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 16 }}>
        {/* Role list */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {roles.map(r => (
            <div
              key={r.key}
              onClick={() => setSelectedRole(r.key)}
              style={{
                background: selected.key === r.key ? 'var(--c-primary-50)' : 'var(--c-surface)',
                border: `1px solid ${selected.key === r.key ? 'var(--c-primary-200)' : 'var(--c-border)'}`,
                borderRadius: 'var(--r-lg)',
                padding: '14px 16px',
                cursor: 'pointer',
                transition: 'all 0.15s',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: r.color, flexShrink: 0 }} />
                <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--c-text-1)' }}>{r.name}</span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--c-text-3)', marginBottom: 8, paddingLeft: 20 }}>{r.desc}</div>
              <div style={{ paddingLeft: 20, fontSize: 12, color: 'var(--c-text-4)' }}>
                <UserOutlined style={{ marginRight: 4 }} />
                {r.users.length === 0 ? 'No users assigned' : `${r.users.length} user${r.users.length > 1 ? 's' : ''}`}
              </div>
            </div>
          ))}
        </div>

        {/* Permission matrix */}
        <div className="section-card">
          <div className="sc-header" style={{ borderBottom: '1px solid var(--c-border)' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                <div style={{ width: 12, height: 12, borderRadius: '50%', background: selected.color }} />
                <div className="sc-title">{selected.name}</div>
              </div>
              <div className="sc-subtitle">{selected.desc}</div>
            </div>
            <Button style={{ borderRadius: 8 }}>Edit Role</Button>
          </div>

          <div style={{ padding: '16px 24px' }}>
            {selected.users.length > 0 && (
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--c-text-2)', marginBottom: 10 }}>Assigned Users</div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {selected.users.map(u => (
                    <Tag key={u} color="blue" style={{ borderRadius: 99, fontWeight: 600 }}>{u}</Tag>
                  ))}
                </div>
              </div>
            )}

            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--c-text-2)', marginBottom: 12 }}>Permission Matrix</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 0 }}>
              {permSet.map((perm, i) => {
                const enabled = selected.perms.includes(perm);
                return (
                  <div
                    key={perm}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 16px',
                      borderBottom: '1px solid var(--c-border)',
                      borderRight: i % 2 === 0 ? '1px solid var(--c-border)' : 'none',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--c-text-1)' }}>{perm}</div>
                    </div>
                    <Switch size="small" checked={enabled} disabled />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default RBAC;
