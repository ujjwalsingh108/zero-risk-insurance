import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Table, Button, Input, Tag, Tabs } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  PlusOutlined, SearchOutlined, EllipsisOutlined,
  FileTextOutlined,
} from '@ant-design/icons';

interface Claim {
  key: string;
  id: string;
  policy: string;
  client: string;
  type: string;
  incident: string;
  reported: string;
  amount: number;
  status: 'submitted' | 'under-review' | 'approved' | 'settled' | 'rejected';
  handler: string;
}

const claims: Claim[] = [
  { key: '1', id: 'CLM-0412', policy: 'POL-2847', client: 'Rajesh Patel',           type: 'Motor',    incident: 'Rear-end collision at Curepipe Rd',       reported: '10 Apr 2026', amount: 85000,  status: 'approved',      handler: 'S. Mootien' },
  { key: '2', id: 'CLM-0411', policy: 'NM-4401',  client: 'Marie Dupont',           type: 'Property', incident: 'Cyclone damage — roof & windows',         reported: '02 Apr 2026', amount: 320000, status: 'under-review',  handler: 'A. Ramgopal' },
  { key: '3', id: 'CLM-0410', policy: 'NM-4403',  client: 'Priya Ramkhelawon',      type: 'Health',   incident: 'Hospitalisation — appendectomy',          reported: '28 Mar 2026', amount: 45000,  status: 'settled',       handler: 'S. Mootien' },
  { key: '4', id: 'CLM-0409', policy: 'MOT-1022', client: 'Dev Boodhun',            type: 'Motor',    incident: 'Windscreen crack on motorway',            reported: '20 Mar 2026', amount: 12500,  status: 'settled',       handler: 'A. Ramgopal' },
  { key: '5', id: 'CLM-0408', policy: 'NM-4406',  client: 'Jean-Claude Rivet',      type: 'Marine',   incident: 'Water damage during port transit',        reported: '05 Mar 2026', amount: 580000, status: 'rejected',      handler: 'S. Mootien' },
  { key: '6', id: 'CLM-0407', policy: 'POL-2841', client: 'Asha Seewoodharry',      type: 'Motor',    incident: 'Side-swipe accident in parking',          reported: '18 Feb 2026', amount: 28000,  status: 'submitted',     handler: 'A. Ramgopal' },
];

const statusConfig = {
  'submitted':     { cls: 'badge-processing', label: 'Submitted' },
  'under-review':  { cls: 'badge-pending',    label: 'Under Review' },
  'approved':      { cls: 'badge-active',     label: 'Approved' },
  'settled':       { cls: 'badge-active',     label: 'Settled' },
  'rejected':      { cls: 'badge-expired',    label: 'Rejected' },
};

const statusBadge = (s: Claim['status']) => {
  const { cls, label } = statusConfig[s];
  return <span className={`badge ${cls}`}>{label}</span>;
};

const typeColors: Record<string, string> = { Motor: 'blue', Property: 'green', Health: 'purple', Marine: 'orange', Travel: 'cyan' };

const columns: ColumnsType<Claim> = [
  { title: 'Claim ID', dataIndex: 'id', key: 'id', render: v => <span style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--c-primary)', fontSize: 13 }}>{v}</span> },
  { title: 'Policy',   dataIndex: 'policy',  key: 'policy', render: v => <span style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--c-text-3)' }}>{v}</span> },
  { title: 'Client',   dataIndex: 'client',  key: 'client', render: v => <span style={{ fontWeight: 500 }}>{v}</span> },
  { title: 'Type',     dataIndex: 'type',    key: 'type',   render: v => <Tag color={typeColors[v]} style={{ borderRadius: 99, fontWeight: 600 }}>{v}</Tag> },
  { title: 'Incident', dataIndex: 'incident',key: 'incident',render: v => <span style={{ fontSize: 13, color: 'var(--c-text-2)', maxWidth: 200, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{v}</span> },
  { title: 'Amount (MUR)', dataIndex: 'amount', key: 'amount', align: 'right', render: v => <span style={{ fontWeight: 700 }}>MUR {v.toLocaleString()}</span> },
  { title: 'Status',   dataIndex: 'status',  key: 'status', render: statusBadge },
  { title: 'Reported', dataIndex: 'reported',key: 'reported',render: v => <span style={{ fontSize: 13, color: 'var(--c-text-3)' }}>{v}</span> },
  { title: 'Handler',  dataIndex: 'handler', key: 'handler', render: v => <span style={{ fontSize: 13, color: 'var(--c-text-3)' }}>{v}</span> },
  { title: '', key: 'actions', render: () => <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--c-text-3)' }}><EllipsisOutlined style={{ fontSize: 18 }} /></button> },
];

const tabs = [
  { key: 'all',          label: `All (${claims.length})` },
  { key: 'submitted',    label: 'Submitted' },
  { key: 'under-review', label: 'Under Review' },
  { key: 'approved',     label: 'Approved' },
  { key: 'settled',      label: 'Settled' },
  { key: 'rejected',     label: 'Rejected' },
];

const ClaimsList: React.FC = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [tab, setTab]       = useState('all');

  const filtered = claims.filter(c => {
    const matchTab  = tab === 'all' || c.status === tab;
    const matchSrch = !search || c.client.toLowerCase().includes(search.toLowerCase()) || c.id.includes(search);
    return matchTab && matchSrch;
  });

  return (
    <>
      <div className="page-header-row">
        <div>
          <div className="page-title">Claims Management</div>
          <div className="page-subtitle">Track, review and settle insurance claims</div>
        </div>
        <div className="page-actions">
          <Button icon={<FileTextOutlined />} onClick={() => navigate('/claims/track')} style={{ borderRadius: 8 }}>Track Claims</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/claims/file')} style={{ borderRadius: 8 }}>
            File New Claim
          </Button>
        </div>
      </div>

      {/* Summary strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 20 }}>
        {[
          { label: 'Total Claims',     value: claims.length,                                        color: '#2563EB' },
          { label: 'Under Review',     value: claims.filter(c => c.status === 'under-review').length, color: '#D97706' },
          { label: 'Approved / Settled',value: claims.filter(c => ['approved','settled'].includes(c.status)).length, color: '#059669' },
          { label: 'Total Exposure',   value: `MUR ${(claims.reduce((s,c) => s+c.amount,0)/1000000).toFixed(2)}M`, color: '#7C3AED' },
        ].map(k => (
          <div key={k.label} className="section-card" style={{ padding: '16px 20px' }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--c-text-3)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>{k.label}</div>
            <div style={{ fontSize: 26, fontWeight: 800, color: k.color }}>{k.value}</div>
          </div>
        ))}
      </div>

      <div className="table-card">
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--c-border)', display: 'flex', gap: 12, alignItems: 'center' }}>
          <Input
            prefix={<SearchOutlined style={{ color: '#94A3B8' }} />}
            placeholder="Search by claim ID, client…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ width: 260, borderRadius: 8 }}
          />
          <div style={{ marginLeft: 'auto', fontSize: 13, color: 'var(--c-text-3)' }}>{filtered.length} claims</div>
        </div>
        <Tabs activeKey={tab} onChange={setTab} style={{ padding: '0 20px' }} size="small" items={tabs.map(t => ({ key: t.key, label: t.label }))} />
        <Table dataSource={filtered} columns={columns} rowKey="key" pagination={{ pageSize: 8, showSizeChanger: false }} size="small" scroll={{ x: 1100 }} />
      </div>
    </>
  );
};

export default ClaimsList;
