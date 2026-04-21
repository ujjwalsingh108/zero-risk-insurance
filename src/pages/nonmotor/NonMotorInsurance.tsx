import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Table, Tag, Tabs, Input } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  PlusOutlined, SearchOutlined, HomeOutlined, HeartOutlined,
  GlobalOutlined, ApiOutlined, EllipsisOutlined,
} from '@ant-design/icons';

interface NMPolicy {
  key: string;
  id: string;
  client: string;
  category: 'property' | 'health' | 'travel' | 'marine' | 'engineering';
  subtype: string;
  sumInsured: number;
  premium: number;
  status: 'active' | 'pending' | 'expired';
  expiry: string;
}

const policies: NMPolicy[] = [
  { key: '1', id: 'NM-4401', client: 'Marie Dupont',           category: 'property',    subtype: 'Building & Contents',    sumInsured: 4500000, premium: 45200,  status: 'active',  expiry: '28 Feb 2027' },
  { key: '2', id: 'NM-4402', client: 'Leela Narrainen',        category: 'property',    subtype: 'Commercial Property',    sumInsured: 12000000,premium: 88000,  status: 'active',  expiry: '31 Dec 2026' },
  { key: '3', id: 'NM-4403', client: 'Priya Ramkhelawon',      category: 'health',      subtype: 'Individual Medical',     sumInsured: 2000000, premium: 67000,  status: 'active',  expiry: '30 Jun 2026' },
  { key: '4', id: 'NM-4404', client: 'François Lagesse',        category: 'health',      subtype: 'Family Floater',         sumInsured: 5000000, premium: 145000, status: 'pending', expiry: '31 Jul 2026' },
  { key: '5', id: 'NM-4405', client: 'Sunita Ramsamy',         category: 'travel',      subtype: 'Annual Multi-Trip',      sumInsured: 500000,  premium: 12500,  status: 'active',  expiry: '31 Mar 2027' },
  { key: '6', id: 'NM-4406', client: 'Jean-Claude Rivet',      category: 'marine',      subtype: 'Cargo — Import',         sumInsured: 8000000, premium: 120000, status: 'expired', expiry: '10 Jan 2026' },
  { key: '7', id: 'NM-4407', client: 'Arun Kumar Industries',  category: 'engineering', subtype: 'Contractors All Risk',   sumInsured: 25000000,premium: 210000, status: 'active',  expiry: '30 Sep 2026' },
];

const categoryConfig = {
  property:    { label: 'Property',    color: 'green',  icon: <HomeOutlined /> },
  health:      { label: 'Health',      color: 'purple', icon: <HeartOutlined /> },
  travel:      { label: 'Travel',      color: 'cyan',   icon: <GlobalOutlined /> },
  marine:      { label: 'Marine',      color: 'orange', icon: <ApiOutlined /> },
  engineering: { label: 'Engineering', color: 'volcano',icon: <HomeOutlined /> },
};

const statusBadge = (s: NMPolicy['status']) => {
  const m = { active: 'badge-active', pending: 'badge-pending', expired: 'badge-expired' };
  const l = { active: 'Active', pending: 'Pending', expired: 'Expired' };
  return <span className={`badge ${m[s]}`}>{l[s]}</span>;
};

const columns: ColumnsType<NMPolicy> = [
  {
    title: 'Policy ID', dataIndex: 'id', key: 'id',
    render: v => <span style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--c-primary)', fontSize: 13 }}>{v}</span>,
  },
  { title: 'Client', dataIndex: 'client', key: 'client', render: v => <span style={{ fontWeight: 500 }}>{v}</span> },
  {
    title: 'Category', dataIndex: 'category', key: 'category',
    render: (v: NMPolicy['category'], r) => (
      <div>
        <Tag color={categoryConfig[v].color} style={{ borderRadius: 99, fontWeight: 600 }}>{categoryConfig[v].label}</Tag>
        <div style={{ fontSize: 11, color: 'var(--c-text-4)', marginTop: 2 }}>{r.subtype}</div>
      </div>
    ),
  },
  { title: 'Sum Insured', dataIndex: 'sumInsured', key: 'si', align: 'right', render: v => <span style={{ fontWeight: 500 }}>MUR {v.toLocaleString()}</span> },
  { title: 'Premium (MUR)', dataIndex: 'premium', key: 'premium', align: 'right', render: v => <span style={{ fontWeight: 700 }}>MUR {v.toLocaleString()}</span> },
  { title: 'Status', dataIndex: 'status', key: 'status', render: statusBadge },
  { title: 'Expiry', dataIndex: 'expiry', key: 'expiry', render: v => <span style={{ color: 'var(--c-text-3)', fontSize: 13 }}>{v}</span> },
  { title: '', key: 'actions', render: () => <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--c-text-3)' }}><EllipsisOutlined style={{ fontSize: 18 }} /></button> },
];

const categories = [
  { key: 'all',         label: 'All Products' },
  { key: 'property',    label: '🏠 Property' },
  { key: 'health',      label: '❤️ Health' },
  { key: 'travel',      label: '✈️ Travel' },
  { key: 'marine',      label: '⚓ Marine' },
  { key: 'engineering', label: '⚙️ Engineering' },
];

const NonMotorInsurance: React.FC = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [tab, setTab]       = useState('all');

  const filtered = policies.filter(p => {
    const matchTab  = tab === 'all' || p.category === tab;
    const matchSrch = !search || p.client.toLowerCase().includes(search.toLowerCase()) || p.id.includes(search);
    return matchTab && matchSrch;
  });

  return (
    <>
      <div className="page-header-row">
        <div>
          <div className="page-title">Non-Motor Insurance</div>
          <div className="page-subtitle">Property, Health, Travel, Marine & Engineering covers</div>
        </div>
        <div className="page-actions">
          <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/non-motor/quote')} style={{ borderRadius: 8 }}>
            New Quote
          </Button>
        </div>
      </div>

      {/* Category KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 12, marginBottom: 20 }}>
        {Object.entries(categoryConfig).map(([k, v]) => {
          const count = policies.filter(p => p.category === k).length;
          const premium = policies.filter(p => p.category === k).reduce((s, p) => s + p.premium, 0);
          return (
            <div
              key={k}
              className="section-card"
              style={{ padding: '16px 18px', cursor: 'pointer', transition: 'box-shadow 0.15s' }}
              onClick={() => setTab(k)}
            >
              <div style={{ fontSize: 22, marginBottom: 8 }}>{['🏠', '❤️', '✈️', '⚓', '⚙️'][Object.keys(categoryConfig).indexOf(k)]}</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--c-text-1)', marginBottom: 2 }}>{v.label}</div>
              <div style={{ fontSize: 12, color: 'var(--c-text-3)' }}>{count} policies</div>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--c-emerald)', marginTop: 4 }}>
                MUR {(premium / 1000).toFixed(0)}K / yr
              </div>
            </div>
          );
        })}
      </div>

      {/* Table */}
      <div className="table-card">
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--c-border)', display: 'flex', gap: 12, alignItems: 'center' }}>
          <Input
            prefix={<SearchOutlined style={{ color: '#94A3B8' }} />}
            placeholder="Search by client or policy ID…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ width: 260, borderRadius: 8 }}
          />
          <div style={{ marginLeft: 'auto', fontSize: 13, color: 'var(--c-text-3)' }}>{filtered.length} policies</div>
        </div>
        <Tabs
          activeKey={tab}
          onChange={setTab}
          style={{ padding: '0 20px' }}
          size="small"
          items={categories.map(c => ({ key: c.key, label: c.label }))}
        />
        <Table
          dataSource={filtered}
          columns={columns}
          rowKey="key"
          pagination={{ pageSize: 8, showSizeChanger: false }}
          size="small"
          scroll={{ x: 900 }}
        />
      </div>
    </>
  );
};

export default NonMotorInsurance;
