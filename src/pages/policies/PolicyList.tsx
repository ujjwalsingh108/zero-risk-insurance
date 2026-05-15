import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Table, Button, Input, Select, Tag, Avatar, Dropdown, Tabs, Alert } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  SearchOutlined, PlusOutlined, DownloadOutlined, FilterOutlined,
  EllipsisOutlined, EyeOutlined, EditOutlined, DeleteOutlined,
} from '@ant-design/icons';
import type { MenuProps } from 'antd';
import { fetchPolicies, toNumber } from '../../api';
import type { Policy } from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import ProtectedAction from '../../auth/ProtectedAction';

const { Option } = Select;

interface UiPolicy {
  key: string;
  id: string;
  client: string;
  type: 'Motor' | 'Property' | 'Health' | 'Commercial' | 'Life';
  subtype: string;
  premium: number;
  sumInsured: number;
  status: 'active' | 'pending' | 'expired' | 'cancelled';
  startDate: string;
  expiry: string;
  agent: string;
}

const policyTypeMap: Record<Policy['type'], UiPolicy['type']> = {
  AUTO: 'Motor',
  HOME: 'Property',
  HEALTH: 'Health',
  COMMERCIAL: 'Commercial',
  LIFE: 'Life',
};

const policySubtypeMap: Record<Policy['type'], string> = {
  AUTO: 'Auto Cover',
  HOME: 'Home Cover',
  HEALTH: 'Health Cover',
  COMMERCIAL: 'Business Cover',
  LIFE: 'Life Cover',
};

const policyStatusMap: Record<Policy['status'], UiPolicy['status']> = {
  ACTIVE: 'active',
  PENDING: 'pending',
  EXPIRED: 'expired',
  CANCELLED: 'cancelled',
};

const formatDate = (iso: string): string =>
  new Date(iso).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

const toUiPolicy = (policy: Policy): UiPolicy => ({
  key: policy.id,
  id: policy.policyNumber,
  client: `${policy.holder.firstName} ${policy.holder.lastName}`.trim(),
  type: policyTypeMap[policy.type],
  subtype: policySubtypeMap[policy.type],
  premium: toNumber(policy.premiumAmount),
  sumInsured: toNumber(policy.coverageAmount),
  status: policyStatusMap[policy.status],
  startDate: formatDate(policy.startDate),
  expiry: formatDate(policy.endDate),
  agent: 'Unassigned',
});

const typeColors: Record<UiPolicy['type'], string> = {
  Motor: 'blue', Property: 'green', Health: 'purple', Commercial: 'orange', Life: 'cyan',
};

const statusBadge = (status: UiPolicy['status']) => {
  const map = { active: 'badge-active', pending: 'badge-pending', expired: 'badge-expired', cancelled: 'badge-cancelled' };
  const labels = { active: 'Active', pending: 'Pending', expired: 'Expired', cancelled: 'Cancelled' };
  return <span className={`badge ${map[status]}`}>{labels[status]}</span>;
};

const rowMenu = (canUpdate: boolean, canDelete: boolean): MenuProps => ({
  items: [
    { key: 'view', label: 'View Detail', icon: <EyeOutlined /> },
    { key: 'edit', label: 'Edit Policy', icon: <EditOutlined />, disabled: !canUpdate },
    { key: 'endorse', label: 'Add Endorsement', disabled: !canUpdate },
    { key: 'renew', label: 'Renew Policy', disabled: !canUpdate },
    { type: 'divider' },
    { key: 'cancel', label: 'Cancel Policy', icon: <DeleteOutlined />, danger: true, disabled: !canDelete },
  ],
});

const PolicyList: React.FC = () => {
  const navigate       = useNavigate();
  const { can } = useAuth();
  const [search, setSearch]   = useState('');
  const [typeFilter, setType] = useState<string | undefined>();
  const [activeTab, setTab]   = useState('all');
  const [policies, setPolicies] = useState<UiPolicy[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadPolicies = async () => {
      setLoading(true);
      setError(null);

      try {
        const data = await fetchPolicies();
        setPolicies(data.map(toUiPolicy));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load policies');
      } finally {
        setLoading(false);
      }
    };

    void loadPolicies();
  }, []);

  const filtered = useMemo(() => policies.filter(p => {
    const matchTab  = activeTab === 'all' || p.status === activeTab;
    const matchType = !typeFilter || p.type === typeFilter;
    const matchSrch = !search || p.client.toLowerCase().includes(search.toLowerCase()) || p.id.includes(search);
    return matchTab && matchType && matchSrch;
  }), [activeTab, policies, search, typeFilter]);

  const columns: ColumnsType<UiPolicy> = [
    {
      title: 'Policy ID', dataIndex: 'id', key: 'id',
      render: (v, r) => (
        <button
          onClick={() => navigate(`/policies/${r.key}`)}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--c-primary)', fontWeight: 700, fontFamily: 'monospace', fontSize: 13, padding: 0 }}
        >
          {v}
        </button>
      ),
      sorter: (a, b) => a.id.localeCompare(b.id),
    },
    {
      title: 'Client', dataIndex: 'client', key: 'client',
      render: v => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <Avatar size={30} style={{ background: 'linear-gradient(135deg,#2563EB,#7C3AED)', fontSize: 11, flexShrink: 0 }}>
            {v.split(' ').map((n: string) => n[0]).join('').slice(0, 2)}
          </Avatar>
          <span style={{ fontWeight: 500, fontSize: 13.5 }}>{v}</span>
        </div>
      ),
      sorter: (a, b) => a.client.localeCompare(b.client),
    },
    {
      title: 'Type', dataIndex: 'type', key: 'type',
      render: (v: UiPolicy['type'], r) => (
        <div>
          <Tag color={typeColors[v]} style={{ borderRadius: 99, fontWeight: 600, marginBottom: 2 }}>{v}</Tag>
          <div style={{ fontSize: 11, color: 'var(--c-text-4)' }}>{r.subtype}</div>
        </div>
      ),
    },
    {
      title: 'Sum Insured', dataIndex: 'sumInsured', key: 'sumInsured', align: 'right',
      render: v => v > 0 ? <span style={{ fontWeight: 500 }}>MUR {v.toLocaleString()}</span> : <span style={{ color: 'var(--c-text-4)' }}>N/A</span>,
    },
    {
      title: 'Premium / yr', dataIndex: 'premium', key: 'premium', align: 'right',
      render: v => <span style={{ fontWeight: 700, color: 'var(--c-text-1)' }}>MUR {v.toLocaleString()}</span>,
      sorter: (a, b) => a.premium - b.premium,
    },
    { title: 'Status', dataIndex: 'status', key: 'status', render: statusBadge },
    {
      title: 'Expiry', dataIndex: 'expiry', key: 'expiry',
      render: v => <span style={{ fontSize: 13, color: 'var(--c-text-3)' }}>{v}</span>,
      sorter: true,
    },
    {
      title: 'Agent', dataIndex: 'agent', key: 'agent',
      render: v => <span style={{ fontSize: 13, color: 'var(--c-text-3)' }}>{v}</span>,
    },
    {
      title: '', key: 'actions',
      render: () => (
        <ProtectedAction
          any={[
            { resource: 'POLICIES', action: 'UPDATE' },
            { resource: 'POLICIES', action: 'DELETE' },
          ]}
          mode="disable"
          disabledReason="You do not have rights to modify this policy"
        >
          <Dropdown menu={rowMenu(can('POLICIES', 'UPDATE'), can('POLICIES', 'DELETE'))} trigger={['click']} placement="bottomRight">
            <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--c-text-3)', padding: '4px 6px', borderRadius: 6 }}>
              <EllipsisOutlined style={{ fontSize: 18 }} />
            </button>
          </Dropdown>
        </ProtectedAction>
      ),
    },
  ];

  const tabs = [
    { key: 'all',       label: `All Policies (${policies.length})` },
    { key: 'active',    label: `Active (${policies.filter(p => p.status === 'active').length})` },
    { key: 'pending',   label: `Pending (${policies.filter(p => p.status === 'pending').length})` },
    { key: 'expired',   label: `Expired (${policies.filter(p => p.status === 'expired').length})` },
    { key: 'cancelled', label: `Cancelled (${policies.filter(p => p.status === 'cancelled').length})` },
  ];

  return (
    <>
      {/* Header */}
      <div className="page-header-row">
        <div>
          <div className="page-title">Policies</div>
          <div className="page-subtitle">Manage all insurance policies across your portfolio</div>
        </div>
        <div className="page-actions">
          <Button icon={<DownloadOutlined />} style={{ borderRadius: 8 }}>Export</Button>
          <ProtectedAction resource="POLICIES" action="CREATE" mode="disable">
            <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/policies/new')} style={{ borderRadius: 8 }}>
              New Policy
            </Button>
          </ProtectedAction>
        </div>
      </div>

      {/* Filters */}
      <div className="table-card" style={{ marginTop: 8 }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--c-border)', display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <Input
            prefix={<SearchOutlined style={{ color: '#94A3B8' }} />}
            placeholder="Search by client name, policy ID…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ width: 280, borderRadius: 8 }}
          />
          <Select
            placeholder="Filter by type"
            allowClear
            value={typeFilter}
            onChange={setType}
            style={{ width: 160, borderRadius: 8 }}
          >
            {['Motor', 'Property', 'Health', 'Commercial', 'Life'].map(t => (
              <Option key={t} value={t}>{t}</Option>
            ))}
          </Select>
          <Button icon={<FilterOutlined />} style={{ borderRadius: 8 }}>More Filters</Button>
          <div style={{ marginLeft: 'auto', fontSize: 13, color: 'var(--c-text-3)' }}>
            {filtered.length} of {policies.length} policies
          </div>
        </div>

        {error && (
          <div style={{ padding: '10px 20px 0' }}>
            <Alert
              type="error"
              showIcon
              message="Failed to load policies"
              description={error}
            />
          </div>
        )}

        <Tabs
          activeKey={activeTab}
          onChange={setTab}
          style={{ padding: '0 20px' }}
          items={tabs.map(t => ({ key: t.key, label: t.label }))}
          size="small"
        />

        <Table
          dataSource={filtered}
          columns={columns}
          rowKey="key"
          loading={loading}
          pagination={{ pageSize: 8, showSizeChanger: false, showTotal: (t) => `${t} results` }}
          size="small"
          scroll={{ x: 900 }}
          onRow={record => ({ onClick: () => navigate(`/policies/${record.key}`) })}
          style={{ cursor: 'pointer' }}
        />
      </div>
    </>
  );
};

export default PolicyList;
