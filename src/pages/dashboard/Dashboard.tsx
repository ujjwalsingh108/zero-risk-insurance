import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Table, Tag, Avatar } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  ArrowUpOutlined, ArrowDownOutlined, FileTextOutlined,
  CarOutlined, AlertOutlined, DollarOutlined, PlusOutlined,
  EllipsisOutlined, ReloadOutlined,
} from '@ant-design/icons';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts';
import { fetchPolicies, toNumber } from '../../api';
import type { Policy as ApiPolicy } from '../../api/types';

/* ─── Mock data ──────────────────────────────────── */
const revenueData = [
  { month: 'Jan', premium: 2400000, claims: 800000 },
  { month: 'Feb', premium: 2800000, claims: 1100000 },
  { month: 'Mar', premium: 3200000, claims: 950000 },
  { month: 'Apr', premium: 2900000, claims: 1300000 },
  { month: 'May', premium: 3600000, claims: 900000 },
  { month: 'Jun', premium: 4100000, claims: 1200000 },
  { month: 'Jul', premium: 3800000, claims: 1050000 },
  { month: 'Aug', premium: 4500000, claims: 1400000 },
  { month: 'Sep', premium: 4200000, claims: 1100000 },
  { month: 'Oct', premium: 4800000, claims: 1300000 },
  { month: 'Nov', premium: 5100000, claims: 1600000 },
  { month: 'Dec', premium: 5600000, claims: 1800000 },
];

const policyMix = [
  { name: 'Motor',      value: 42, color: '#2563EB' },
  { name: 'Property',   value: 28, color: '#059669' },
  { name: 'Health',     value: 18, color: '#7C3AED' },
  { name: 'Marine',     value: 8,  color: '#D97706' },
  { name: 'Travel',     value: 4,  color: '#0EA5E9' },
];

interface Policy {
  key: string;
  id: string;
  client: string;
  type: string;
  premium: number;
  status: 'active' | 'pending' | 'expired';
  expiry: string;
}

const typeMap: Record<ApiPolicy['type'], string> = {
  AUTO: 'Motor',
  HOME: 'Property',
  HEALTH: 'Health',
  COMMERCIAL: 'Commercial',
  LIFE: 'Life',
};

const statusMap: Record<ApiPolicy['status'], Policy['status']> = {
  ACTIVE: 'active',
  PENDING: 'pending',
  EXPIRED: 'expired',
  CANCELLED: 'expired',
};

const formatDate = (iso: string): string =>
  new Date(iso).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

const toRecentPolicy = (policy: ApiPolicy): Policy => ({
  key: policy.id,
  id: policy.policyNumber,
  client: `${policy.holder.firstName} ${policy.holder.lastName}`.trim(),
  type: typeMap[policy.type],
  premium: toNumber(policy.premiumAmount),
  status: statusMap[policy.status],
  expiry: formatDate(policy.endDate),
});

const activities = [
  { id: 1, emoji: '📄', color: '#EFF6FF', title: 'Policy POL-2847 created',      desc: 'Motor policy for Rajesh Patel — MUR 28,500/yr', time: '2 min ago' },
  { id: 2, emoji: '✅', color: '#D1FAE5', title: 'Claim CLM-0412 approved',        desc: 'MUR 85,000 settlement for Marie Dupont',         time: '1 hr ago' },
  { id: 3, emoji: '🔄', color: '#FEF3C7', title: 'Policy POL-2840 renewed',        desc: 'Auto-renewal processed — Property cover',         time: '3 hrs ago' },
  { id: 4, emoji: '👤', color: '#EDE9FE', title: 'New client onboarded',           desc: 'Anish Goorah completed KYC verification',         time: '5 hrs ago' },
  { id: 5, emoji: '💳', color: '#E0F2FE', title: 'Payment received — MUR 45,200',  desc: 'Property policy payment from Marie Dupont',       time: 'Yesterday' },
];

const statusBadge = (status: Policy['status']) => {
  const map = {
    active:  { cls: 'badge-active',  label: 'Active'  },
    pending: { cls: 'badge-pending', label: 'Pending' },
    expired: { cls: 'badge-expired', label: 'Expired' },
  };
  const { cls, label } = map[status];
  return <span className={`badge ${cls}`}>{label}</span>;
};

const columns: ColumnsType<Policy> = [
  { title: 'Policy ID',  dataIndex: 'id',     key: 'id',     render: v => <span style={{ fontWeight: 600, color: 'var(--c-primary)', fontFamily: 'monospace' }}>{v}</span> },
  { title: 'Client',     dataIndex: 'client', key: 'client', render: (v) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <Avatar size={28} style={{ background: 'linear-gradient(135deg,#2563EB,#7C3AED)', fontSize: 11, flexShrink: 0 }}>
        {v.split(' ').map((n: string) => n[0]).join('')}
      </Avatar>
      <span style={{ fontWeight: 500 }}>{v}</span>
    </div>
  )},
  { title: 'Type',    dataIndex: 'type',    key: 'type',    render: v => <Tag color={v === 'Motor' ? 'blue' : v === 'Property' ? 'green' : v === 'Health' ? 'purple' : 'orange'} style={{ borderRadius: 99, fontWeight: 600 }}>{v}</Tag> },
  { title: 'Premium (MUR)', dataIndex: 'premium', key: 'premium', render: v => <span style={{ fontWeight: 600 }}>MUR {v.toLocaleString()}</span>, align: 'right' },
  { title: 'Status',  dataIndex: 'status',  key: 'status',  render: statusBadge },
  { title: 'Expiry',  dataIndex: 'expiry',  key: 'expiry',  render: v => <span style={{ color: 'var(--c-text-3)', fontSize: 13 }}>{v}</span> },
  {
    title: '',
    key: 'actions',
    render: () => (
      <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--c-text-3)', padding: '4px 8px' }}>
        <EllipsisOutlined style={{ fontSize: 18 }} />
      </button>
    ),
  },
];

/* ─── Component ──────────────────────────────────── */
const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [recentPolicies, setRecentPolicies] = useState<Policy[]>([]);
  const [loadingRecentPolicies, setLoadingRecentPolicies] = useState(false);

  useEffect(() => {
    const loadRecentPolicies = async () => {
      setLoadingRecentPolicies(true);
      try {
        const policies = await fetchPolicies();
        const recent = [...policies]
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
          .slice(0, 5)
          .map(toRecentPolicy);
        setRecentPolicies(recent);
      } catch {
        setRecentPolicies([]);
      } finally {
        setLoadingRecentPolicies(false);
      }
    };

    void loadRecentPolicies();
  }, []);

  return (
    <>
      {/* Welcome row */}
      <div className="page-header-row" style={{ marginBottom: 28 }}>
        <div>
          <div className="page-title">Good morning, Admin 👋</div>
          <div className="page-subtitle">Here's what's happening across your portfolio today — Tuesday, 21 April 2026</div>
        </div>
        <div className="page-actions">
          <Button icon={<ReloadOutlined />} style={{ borderRadius: 8 }}>Refresh</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/policies/new')} style={{ borderRadius: 8 }}>
            New Policy
          </Button>
        </div>
      </div>

      {/* Metric cards */}
      <div className="metric-grid">
        {[
          { label: 'Total Policies',   value: '1,247',   change: '+12.4% vs last month', up: true,  icon: <FileTextOutlined />, cls: 'mc-blue'   },
          { label: 'Premium Revenue',  value: 'MUR 5.6M',change: '+8.2% vs last month',  up: true,  icon: <DollarOutlined />,   cls: 'mc-green'  },
          { label: 'Open Claims',      value: '38',      change: '+3 new this week',      up: false, icon: <AlertOutlined />,    cls: 'mc-amber'  },
          { label: 'Renewals Due',     value: '94',      change: 'Due in next 30 days',   up: false, icon: <CarOutlined />,      cls: 'mc-purple' },
        ].map(m => (
          <div key={m.label} className={`metric-card ${m.cls}`}>
            <div className="mc-icon">{m.icon}</div>
            <div className="mc-label">{m.label}</div>
            <div className="mc-value">{m.value}</div>
            <div className="mc-change">
              {m.up ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
              {m.change}
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="chart-grid">
        {/* Revenue trend */}
        <div className="section-card">
          <div className="sc-header">
            <div>
              <div className="sc-title">Revenue vs Claims</div>
              <div className="sc-subtitle">Monthly comparison — last 12 months (MUR)</div>
            </div>
          </div>
          <div className="sc-body">
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={revenueData} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="premGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#2563EB" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="claimGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#DC2626" stopOpacity={0.10} />
                    <stop offset="95%" stopColor="#DC2626" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={v => `${(v/1000000).toFixed(1)}M`} tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} width={45} />
                <Tooltip
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  formatter={(v: any, name: any) => [typeof v === 'number' ? `MUR ${v.toLocaleString()}` : `${v}`, name === 'premium' ? 'Premium' : 'Claims']}
                  contentStyle={{ borderRadius: 10, border: '1px solid #E2E8F0', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', fontSize: 12 }}
                />
                <Area type="monotone" dataKey="premium" stroke="#2563EB" strokeWidth={2.5} fill="url(#premGrad)" dot={false} activeDot={{ r: 5 }} />
                <Area type="monotone" dataKey="claims"  stroke="#DC2626" strokeWidth={2}   fill="url(#claimGrad)" dot={false} activeDot={{ r: 5 }} />
              </AreaChart>
            </ResponsiveContainer>
            <div style={{ display: 'flex', gap: 20, marginTop: 8, justifyContent: 'center' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--c-text-3)' }}>
                <span style={{ width: 24, height: 3, borderRadius: 99, background: '#2563EB', display: 'inline-block' }} />
                Premium Revenue
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--c-text-3)' }}>
                <span style={{ width: 24, height: 3, borderRadius: 99, background: '#DC2626', display: 'inline-block' }} />
                Claims Paid
              </span>
            </div>
          </div>
        </div>

        {/* Policy mix */}
        <div className="section-card">
          <div className="sc-header">
            <div>
              <div className="sc-title">Policy Mix</div>
              <div className="sc-subtitle">By insurance type</div>
            </div>
          </div>
          <div className="sc-body" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <ResponsiveContainer width="100%" height={160}>
              <PieChart>
                <Pie data={policyMix} cx="50%" cy="50%" innerRadius={50} outerRadius={76} paddingAngle={3} dataKey="value">
                  {policyMix.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  formatter={(v: any) => [typeof v === 'number' ? `${v}%` : `${v ?? ''}`, '']}
                  contentStyle={{ borderRadius: 10, fontSize: 12 }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%', marginTop: 8 }}>
              {policyMix.map(p => (
                <div key={p.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 10, height: 10, borderRadius: '50%', background: p.color, flexShrink: 0 }} />
                    <span style={{ fontSize: 13, color: 'var(--c-text-2)', fontWeight: 500 }}>{p.name}</span>
                  </div>
                  <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--c-text-1)' }}>{p.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom row */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>
        {/* Recent Policies table */}
        <div className="table-card">
          <div className="table-card-header">
            <div>
              <div className="tch-title">Recent Policies</div>
              <div style={{ fontSize: 12, color: 'var(--c-text-3)', marginTop: 2 }}>Latest policy activity</div>
            </div>
            <Button size="small" onClick={() => navigate('/policies')} style={{ borderRadius: 8, fontSize: 12 }}>
              View All →
            </Button>
          </div>
          <Table
            dataSource={recentPolicies}
            columns={columns}
            pagination={false}
            loading={loadingRecentPolicies}
            size="small"
            style={{ borderRadius: 0 }}
          />
        </div>

        {/* Activity feed */}
        <div className="section-card">
          <div className="sc-header">
            <div>
              <div className="sc-title">Recent Activity</div>
              <div className="sc-subtitle">Last 24 hours</div>
            </div>
          </div>
          <div className="sc-body" style={{ paddingTop: 8 }}>
            <div className="activity-feed">
              {activities.map(a => (
                <div className="activity-item" key={a.id}>
                  <div
                    className="activity-dot"
                    style={{ background: a.color, minWidth: 32 }}
                  >
                    {a.emoji}
                  </div>
                  <div className="activity-content">
                    <div className="activity-title">{a.title}</div>
                    <div className="activity-desc">{a.desc}</div>
                    <div className="activity-time">{a.time}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Dashboard;
