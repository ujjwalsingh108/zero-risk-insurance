import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Table, Button, Input, Select, Tag, Avatar, Dropdown, Tabs } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  SearchOutlined, PlusOutlined, DownloadOutlined, FilterOutlined,
  EllipsisOutlined, EyeOutlined, EditOutlined, DeleteOutlined,
} from '@ant-design/icons';
import type { MenuProps } from 'antd';

const { Option } = Select;

interface Policy {
  key: string;
  id: string;
  client: string;
  type: string;
  subtype: string;
  premium: number;
  sumInsured: number;
  status: 'active' | 'pending' | 'expired' | 'cancelled';
  startDate: string;
  expiry: string;
  agent: string;
}

const policies: Policy[] = [
  { key: '1',  id: 'POL-2847', client: 'Rajesh Patel',           type: 'Motor',    subtype: 'Comprehensive',    premium: 28500,  sumInsured: 850000,  status: 'active',    startDate: '01 Jan 2026', expiry: '31 Dec 2026', agent: 'A. Kumar' },
  { key: '2',  id: 'POL-2846', client: 'Marie Dupont',           type: 'Property', subtype: 'Building & Contents', premium: 45200, sumInsured: 4500000, status: 'active',  startDate: '01 Mar 2025', expiry: '28 Feb 2026', agent: 'S. Bhurtun' },
  { key: '3',  id: 'POL-2845', client: 'Anish Goorah',           type: 'Motor',    subtype: 'Third Party',      premium: 9800,   sumInsured: 0,        status: 'pending',   startDate: '15 Mar 2026', expiry: '14 Mar 2027', agent: 'A. Kumar' },
  { key: '4',  id: 'POL-2844', client: 'Priya Ramkhelawon',      type: 'Health',   subtype: 'Individual',       premium: 67000,  sumInsured: 2000000, status: 'active',    startDate: '01 Jul 2025', expiry: '30 Jun 2026', agent: 'M. Sobrun' },
  { key: '5',  id: 'POL-2843', client: 'Jean-Claude Rivet',      type: 'Marine',   subtype: 'Cargo',            premium: 120000, sumInsured: 8000000, status: 'expired',   startDate: '11 Jan 2025', expiry: '10 Jan 2026', agent: 'S. Bhurtun' },
  { key: '6',  id: 'POL-2842', client: 'Sunita Ramsamy',         type: 'Travel',   subtype: 'Annual Multi-trip',premium: 12500,  sumInsured: 500000,  status: 'active',    startDate: '01 Apr 2026', expiry: '31 Mar 2027', agent: 'M. Sobrun' },
  { key: '7',  id: 'POL-2841', client: 'Dev Boodhun',            type: 'Motor',    subtype: 'Comprehensive',    premium: 34200,  sumInsured: 1200000, status: 'active',    startDate: '01 Feb 2026', expiry: '31 Jan 2027', agent: 'A. Kumar' },
  { key: '8',  id: 'POL-2840', client: 'Leela Narrainen',        type: 'Property', subtype: 'Commercial',       premium: 88000,  sumInsured: 12000000,status: 'active',    startDate: '01 Jan 2026', expiry: '31 Dec 2026', agent: 'S. Bhurtun' },
  { key: '9',  id: 'POL-2839', client: 'François Lagesse',       type: 'Health',   subtype: 'Family',           premium: 145000, sumInsured: 5000000, status: 'cancelled', startDate: '01 Aug 2025', expiry: '31 Jul 2026', agent: 'M. Sobrun' },
  { key: '10', id: 'POL-2838', client: 'Asha Seewoodharry',      type: 'Motor',    subtype: 'Third Party',      premium: 8500,   sumInsured: 0,        status: 'active',    startDate: '15 Oct 2025', expiry: '14 Oct 2026', agent: 'A. Kumar' },
];

const typeColors: Record<string, string> = {
  Motor: 'blue', Property: 'green', Health: 'purple', Marine: 'orange', Travel: 'cyan',
};

const statusBadge = (status: Policy['status']) => {
  const map = { active: 'badge-active', pending: 'badge-pending', expired: 'badge-expired', cancelled: 'badge-cancelled' };
  const labels = { active: 'Active', pending: 'Pending', expired: 'Expired', cancelled: 'Cancelled' };
  return <span className={`badge ${map[status]}`}>{labels[status]}</span>;
};

const rowMenu = (_record: Policy): MenuProps => ({
  items: [
    { key: 'view',   label: 'View Detail',   icon: <EyeOutlined /> },
    { key: 'edit',   label: 'Edit Policy',   icon: <EditOutlined /> },
    { key: 'endorse', label: 'Add Endorsement' },
    { key: 'renew',  label: 'Renew Policy' },
    { type: 'divider' },
    { key: 'cancel', label: 'Cancel Policy', icon: <DeleteOutlined />, danger: true },
  ],
});

const PolicyList: React.FC = () => {
  const navigate       = useNavigate();
  const [search, setSearch]   = useState('');
  const [typeFilter, setType] = useState<string | undefined>();
  const [activeTab, setTab]   = useState('all');

  const filtered = policies.filter(p => {
    const matchTab  = activeTab === 'all' || p.status === activeTab;
    const matchType = !typeFilter || p.type === typeFilter;
    const matchSrch = !search || p.client.toLowerCase().includes(search.toLowerCase()) || p.id.includes(search);
    return matchTab && matchType && matchSrch;
  });

  const columns: ColumnsType<Policy> = [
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
      render: (v, r) => (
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
      render: (_, record) => (
        <Dropdown menu={rowMenu(record)} trigger={['click']} placement="bottomRight">
          <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--c-text-3)', padding: '4px 6px', borderRadius: 6 }}>
            <EllipsisOutlined style={{ fontSize: 18 }} />
          </button>
        </Dropdown>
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
          <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/policies/new')} style={{ borderRadius: 8 }}>
            New Policy
          </Button>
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
            {['Motor', 'Property', 'Health', 'Marine', 'Travel'].map(t => (
              <Option key={t} value={t}>{t}</Option>
            ))}
          </Select>
          <Button icon={<FilterOutlined />} style={{ borderRadius: 8 }}>More Filters</Button>
          <div style={{ marginLeft: 'auto', fontSize: 13, color: 'var(--c-text-3)' }}>
            {filtered.length} of {policies.length} policies
          </div>
        </div>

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
