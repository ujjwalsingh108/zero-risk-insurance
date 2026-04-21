import React from 'react';
import { Table, Button, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  ArrowUpOutlined, ArrowDownOutlined, DownloadOutlined,
  CheckCircleOutlined, ClockCircleOutlined,
} from '@ant-design/icons';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer,
} from 'recharts';

const monthlyData = [
  { month: 'Jan', collected: 4200000, outstanding: 850000 },
  { month: 'Feb', collected: 3800000, outstanding: 620000 },
  { month: 'Mar', collected: 5100000, outstanding: 910000 },
  { month: 'Apr', collected: 4700000, outstanding: 750000 },
  { month: 'May', collected: 5600000, outstanding: 440000 },
  { month: 'Jun', collected: 6200000, outstanding: 380000 },
];

interface Transaction {
  key: string;
  ref: string;
  client: string;
  policy: string;
  amount: number;
  type: 'premium' | 'refund' | 'settlement';
  method: string;
  date: string;
  status: 'completed' | 'pending' | 'failed';
}

const transactions: Transaction[] = [
  { key: '1', ref: 'TXN-008921', client: 'Rajesh Patel',           policy: 'POL-2847', amount: 28500,   type: 'premium',    method: 'Bank Transfer', date: '01 Apr 2026', status: 'completed' },
  { key: '2', ref: 'TXN-008920', client: 'Leela Narrainen',        policy: 'NM-4402',  amount: 88000,   type: 'premium',    method: 'Direct Debit',  date: '01 Apr 2026', status: 'completed' },
  { key: '3', ref: 'TXN-008919', client: 'Priya Ramkhelawon',      policy: 'NM-4403',  amount: 67000,   type: 'premium',    method: 'Bank Transfer', date: '31 Mar 2026', status: 'completed' },
  { key: '4', ref: 'TXN-008918', client: 'Marie Dupont',           policy: 'CLM-0410', amount: 45000,   type: 'settlement', method: 'EFT',           date: '30 Mar 2026', status: 'completed' },
  { key: '5', ref: 'TXN-008917', client: 'Dev Boodhun',            policy: 'MOT-1022', amount: 34200,   type: 'premium',    method: 'Online Banking',date: '28 Mar 2026', status: 'completed' },
  { key: '6', ref: 'TXN-008916', client: 'Anish Goorah',           policy: 'MOT-1023', amount: 9800,    type: 'premium',    method: 'Cash',          date: '15 Mar 2026', status: 'pending'   },
  { key: '7', ref: 'TXN-008915', client: 'François Lagesse',        policy: 'NM-4404',  amount: 145000,  type: 'premium',    method: 'Cheque',        date: '10 Mar 2026', status: 'failed'    },
  { key: '8', ref: 'TXN-008914', client: 'Jean-Claude Rivet',      policy: 'CLM-0408', amount: 580000,  type: 'settlement', method: 'EFT',           date: '08 Mar 2026', status: 'completed' },
];

const typeColors: Record<string, string> = { premium: 'blue', refund: 'orange', settlement: 'purple' };

const statusBadge = (s: Transaction['status']) => {
  const m = { completed: 'badge-active', pending: 'badge-pending', failed: 'badge-expired' };
  const l = { completed: 'Completed', pending: 'Pending', failed: 'Failed' };
  return <span className={`badge ${m[s]}`}>{l[s]}</span>;
};

const columns: ColumnsType<Transaction> = [
  { title: 'Ref.', dataIndex: 'ref', key: 'ref', render: v => <code style={{ fontSize: 12, background: '#F1F5F9', padding: '2px 8px', borderRadius: 6 }}>{v}</code> },
  { title: 'Client', dataIndex: 'client', key: 'client', render: v => <span style={{ fontWeight: 500 }}>{v}</span> },
  { title: 'Policy', dataIndex: 'policy', key: 'policy', render: v => <span style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--c-primary)' }}>{v}</span> },
  { title: 'Type', dataIndex: 'type', key: 'type', render: v => <Tag color={typeColors[v]} style={{ borderRadius: 99, fontWeight: 600, textTransform: 'capitalize' }}>{v}</Tag> },
  {
    title: 'Amount (MUR)', dataIndex: 'amount', key: 'amount', align: 'right',
    render: (v, r) => (
      <span style={{ fontWeight: 700, color: r.type === 'settlement' ? 'var(--c-red)' : 'var(--c-emerald)' }}>
        {r.type === 'settlement' ? '−' : '+'} MUR {v.toLocaleString()}
      </span>
    ),
  },
  { title: 'Method', dataIndex: 'method', key: 'method', render: v => <span style={{ fontSize: 13, color: 'var(--c-text-3)' }}>{v}</span> },
  { title: 'Date', dataIndex: 'date', key: 'date', render: v => <span style={{ fontSize: 13, color: 'var(--c-text-3)' }}>{v}</span> },
  { title: 'Status', dataIndex: 'status', key: 'status', render: statusBadge },
];

const PaymentDashboard: React.FC = () => {
  return (
    <>
      <div className="page-header-row">
        <div>
          <div className="page-title">Payments</div>
          <div className="page-subtitle">Premium collections, settlements and financial overview</div>
        </div>
        <div className="page-actions">
          <Button icon={<DownloadOutlined />} style={{ borderRadius: 8 }}>Export Statement</Button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="metric-grid">
        {[
          { label: 'Collected (April)',   value: 'MUR 6.2M', change: '+18% vs March', up: true,  cls: 'mc-green',  icon: <CheckCircleOutlined /> },
          { label: 'Outstanding',         value: 'MUR 380K', change: '−58% vs March', up: true,  cls: 'mc-blue',   icon: <ClockCircleOutlined /> },
          { label: 'Claims Paid (April)', value: 'MUR 1.1M', change: '8 settlements', up: false, cls: 'mc-amber',  icon: <ArrowDownOutlined /> },
          { label: 'Net Revenue',         value: 'MUR 5.1M', change: '+12% vs March', up: true,  cls: 'mc-purple', icon: <ArrowUpOutlined /> },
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
      <div className="chart-grid" style={{ marginBottom: 20 }}>
        <div className="section-card">
          <div className="sc-header">
            <div>
              <div className="sc-title">Premium Collections vs Claims Paid</div>
              <div className="sc-subtitle">Last 6 months (MUR)</div>
            </div>
          </div>
          <div className="sc-body">
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={monthlyData}>
                <defs>
                  <linearGradient id="collGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#059669" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={v => `${(v/1000000).toFixed(1)}M`} tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} width={42} />
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                <Tooltip formatter={(v: any, n: any) => [typeof v === 'number' ? `MUR ${v.toLocaleString()}` : `${v}`, n === 'collected' ? 'Collected' : 'Outstanding']} contentStyle={{ borderRadius: 10, fontSize: 12 }} />
                <Area type="monotone" dataKey="collected"    stroke="#059669" strokeWidth={2.5} fill="url(#collGrad)" dot={false} />
                <Area type="monotone" dataKey="outstanding"  stroke="#D97706" strokeWidth={2}   fill="transparent"    dot={false} strokeDasharray="4 3" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="section-card">
          <div className="sc-header">
            <div className="sc-title">Payment Methods</div>
          </div>
          <div className="sc-body">
            {[
              { label: 'Bank Transfer',   pct: 58, color: '#2563EB' },
              { label: 'Direct Debit',    pct: 22, color: '#059669' },
              { label: 'Online Banking',  pct: 12, color: '#7C3AED' },
              { label: 'Cash / Cheque',   pct: 8,  color: '#D97706' },
            ].map(p => (
              <div key={p.label} style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 5 }}>
                  <span style={{ fontWeight: 500, color: 'var(--c-text-2)' }}>{p.label}</span>
                  <span style={{ fontWeight: 700, color: 'var(--c-text-1)' }}>{p.pct}%</span>
                </div>
                <div style={{ height: 7, background: 'var(--c-bg)', borderRadius: 99, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${p.pct}%`, background: p.color, borderRadius: 99 }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Transactions table */}
      <div className="table-card">
        <div className="table-card-header">
          <div>
            <div className="tch-title">Transaction History</div>
            <div style={{ fontSize: 12, color: 'var(--c-text-3)', marginTop: 2 }}>All premium payments and claim settlements</div>
          </div>
          <Button icon={<DownloadOutlined />} size="small" style={{ borderRadius: 8 }}>CSV Export</Button>
        </div>
        <Table
          dataSource={transactions}
          columns={columns}
          rowKey="key"
          pagination={{ pageSize: 8, showSizeChanger: false }}
          size="small"
          scroll={{ x: 1000 }}
        />
      </div>
    </>
  );
};

export default PaymentDashboard;
