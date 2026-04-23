import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Table, Tag, Tabs, Input, Alert } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  PlusOutlined, SearchOutlined, HomeOutlined, HeartOutlined,
  GlobalOutlined, ApiOutlined, EllipsisOutlined,
} from '@ant-design/icons';
import { fetchPolicies, toNumber } from '../../api';
import type { Policy } from '../../api/types';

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

const formatDate = (iso: string): string =>
  new Date(iso).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

const mapCategory = (type: Policy['type']): NMPolicy['category'] => {
  if (type === 'HOME') return 'property';
  if (type === 'HEALTH') return 'health';
  if (type === 'LIFE') return 'travel';
  if (type === 'COMMERCIAL') return 'engineering';
  return 'property';
};

const mapStatus = (status: Policy['status']): NMPolicy['status'] => {
  if (status === 'ACTIVE') return 'active';
  if (status === 'PENDING') return 'pending';
  return 'expired';
};

const toNmPolicy = (policy: Policy): NMPolicy => ({
  key: policy.id,
  id: policy.policyNumber,
  client: `${policy.holder.firstName} ${policy.holder.lastName}`.trim(),
  category: mapCategory(policy.type),
  subtype: policy.type === 'COMMERCIAL' ? 'Commercial Cover' : policy.type === 'HOME' ? 'Home Cover' : policy.type === 'HEALTH' ? 'Health Cover' : 'Life Cover',
  sumInsured: toNumber(policy.coverageAmount),
  premium: toNumber(policy.premiumAmount),
  status: mapStatus(policy.status),
  expiry: formatDate(policy.endDate),
});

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
  const [policies, setPolicies] = useState<NMPolicy[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadPolicies = async () => {
      setLoading(true);
      setError(null);

      try {
        const data = await fetchPolicies();
        const nonMotor = data.filter((policy) => policy.type !== 'AUTO').map(toNmPolicy);
        setPolicies(nonMotor);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load non-motor policies');
      } finally {
        setLoading(false);
      }
    };

    void loadPolicies();
  }, []);

  const filtered = useMemo(() => policies.filter(p => {
    const matchTab  = tab === 'all' || p.category === tab;
    const matchSrch = !search || p.client.toLowerCase().includes(search.toLowerCase()) || p.id.includes(search);
    return matchTab && matchSrch;
  }), [policies, search, tab]);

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

        {error && (
          <div style={{ padding: '10px 20px 0' }}>
            <Alert type="error" showIcon message="Failed to load non-motor policies" description={error} />
          </div>
        )}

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
          loading={loading}
          pagination={{ pageSize: 8, showSizeChanger: false }}
          size="small"
          scroll={{ x: 900 }}
        />
      </div>
    </>
  );
};

export default NonMotorInsurance;
