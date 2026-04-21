import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Table, Input, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  PlusOutlined, SearchOutlined, CarOutlined,
  ArrowUpOutlined, EllipsisOutlined, DownloadOutlined,
} from '@ant-design/icons';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const fleetData = [
  { month: 'Oct', vehicles: 48 }, { month: 'Nov', vehicles: 52 },
  { month: 'Dec', vehicles: 58 }, { month: 'Jan', vehicles: 63 },
  { month: 'Feb', vehicles: 67 }, { month: 'Mar', vehicles: 72 },
];

interface Vehicle {
  key: string;
  policyId: string;
  client: string;
  regNo: string;
  make: string;
  year: number;
  cover: string;
  premium: number;
  status: 'active' | 'pending' | 'expired';
  expiry: string;
}

const vehicles: Vehicle[] = [
  { key: '1', policyId: 'MOT-1021', client: 'Rajesh Patel',        regNo: 'MX-1234-A', make: 'Toyota Hilux 2.8',  year: 2022, cover: 'Comprehensive', premium: 28500,  status: 'active',  expiry: '31 Dec 2026' },
  { key: '2', policyId: 'MOT-1022', client: 'Dev Boodhun',          regNo: 'MX-5678-B', make: 'Nissan X-Trail',    year: 2021, cover: 'Comprehensive', premium: 34200,  status: 'active',  expiry: '31 Jan 2027' },
  { key: '3', policyId: 'MOT-1023', client: 'Anish Goorah',         regNo: 'MX-2345-C', make: 'Honda Civic',       year: 2020, cover: 'Third Party',    premium: 9800,   status: 'pending', expiry: '14 Mar 2027' },
  { key: '4', policyId: 'MOT-1024', client: 'Asha Seewoodharry',    regNo: 'MX-3456-D', make: 'Suzuki Swift',      year: 2019, cover: 'Third Party',    premium: 8500,   status: 'active',  expiry: '14 Oct 2026' },
  { key: '5', policyId: 'MOT-1025', client: 'Jean-Paul Mauricette', regNo: 'MX-4567-E', make: 'Hyundai Tucson',    year: 2023, cover: 'Comprehensive', premium: 41000,  status: 'active',  expiry: '15 Apr 2027' },
];

const statusBadge = (s: Vehicle['status']) => {
  const m = { active: 'badge-active', pending: 'badge-pending', expired: 'badge-expired' };
  const l = { active: 'Active', pending: 'Pending', expired: 'Expired' };
  return <span className={`badge ${m[s]}`}>{l[s]}</span>;
};

const columns: ColumnsType<Vehicle> = [
  { title: 'Policy ID',  dataIndex: 'policyId', key: 'policyId', render: v => <span style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--c-primary)', fontSize: 13 }}>{v}</span> },
  { title: 'Reg. No.',   dataIndex: 'regNo',    key: 'regNo',    render: v => <code style={{ background: '#F1F5F9', padding: '2px 8px', borderRadius: 6, fontWeight: 700 }}>{v}</code> },
  { title: 'Make & Model', key: 'make', render: (_, r) => <span style={{ fontWeight: 500 }}>{r.make} ({r.year})</span> },
  { title: 'Client',     dataIndex: 'client',   key: 'client',   render: v => <span style={{ fontWeight: 500 }}>{v}</span> },
  { title: 'Cover',      dataIndex: 'cover',    key: 'cover',    render: v => <Tag color={v === 'Comprehensive' ? 'blue' : 'default'} style={{ borderRadius: 99 }}>{v}</Tag> },
  { title: 'Premium (MUR)', dataIndex: 'premium', key: 'premium', align: 'right', render: v => <span style={{ fontWeight: 700 }}>MUR {v.toLocaleString()}</span> },
  { title: 'Status',     dataIndex: 'status',   key: 'status',   render: statusBadge },
  { title: 'Expiry',     dataIndex: 'expiry',   key: 'expiry',   render: v => <span style={{ color: 'var(--c-text-3)', fontSize: 13 }}>{v}</span> },
  { title: '', key: 'action', render: () => <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--c-text-3)' }}><EllipsisOutlined style={{ fontSize: 18 }} /></button> },
];

const MotorInsurance: React.FC = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');

  const filtered = vehicles.filter(v =>
    !search ||
    v.client.toLowerCase().includes(search.toLowerCase()) ||
    v.regNo.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <>
      <div className="page-header-row">
        <div>
          <div className="page-title">Motor Insurance</div>
          <div className="page-subtitle">Fleet management and individual motor policies</div>
        </div>
        <div className="page-actions">
          <Button icon={<DownloadOutlined />} style={{ borderRadius: 8 }}>Export</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/motor/quote')} style={{ borderRadius: 8 }}>
            New Motor Quote
          </Button>
        </div>
      </div>

      {/* KPI strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 20 }}>
        {[
          { title: 'Total Vehicles',    value: 72,        prefix: <CarOutlined style={{ color: '#2563EB' }} />, suffix: '' },
          { title: 'Comprehensive',     value: 54,        suffix: 'vehicles' },
          { title: 'Third Party Only',  value: 18,        suffix: 'vehicles' },
          { title: 'Expiring (30 days)',value: 8,         suffix: 'policies' },
        ].map(k => (
          <div key={k.title} className="section-card" style={{ padding: '18px 20px' }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--c-text-3)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>{k.title}</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
              <span style={{ fontSize: 28, fontWeight: 800, color: 'var(--c-text-1)' }}>{k.value}</span>
              {k.suffix && <span style={{ fontSize: 12, color: 'var(--c-text-3)' }}>{k.suffix}</span>}
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16, marginBottom: 20 }}>
        {/* Fleet growth chart */}
        <div className="section-card">
          <div className="sc-header">
            <div>
              <div className="sc-title">Fleet Growth</div>
              <div className="sc-subtitle">Vehicles insured over last 6 months</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 13, fontWeight: 600, color: 'var(--c-emerald)' }}>
              <ArrowUpOutlined /> +50% YoY
            </div>
          </div>
          <div className="sc-body">
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={fleetData} barSize={28}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12 }} />
                <Bar dataKey="vehicles" fill="#2563EB" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Cover breakdown */}
        <div className="section-card">
          <div className="sc-header">
            <div className="sc-title">Cover Split</div>
          </div>
          <div className="sc-body">
            {[
              { label: 'Comprehensive',   pct: 75, color: '#2563EB' },
              { label: 'Third Party',     pct: 25, color: '#059669' },
            ].map(c => (
              <div key={c.label} style={{ marginBottom: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 13 }}>
                  <span style={{ fontWeight: 500, color: 'var(--c-text-2)' }}>{c.label}</span>
                  <span style={{ fontWeight: 700, color: 'var(--c-text-1)' }}>{c.pct}%</span>
                </div>
                <div style={{ height: 8, background: 'var(--c-bg)', borderRadius: 99, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${c.pct}%`, background: c.color, borderRadius: 99, transition: 'width 1s ease' }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Vehicle table */}
      <div className="table-card">
        <div className="table-card-header">
          <div className="tch-title">All Motor Policies</div>
          <Input
            prefix={<SearchOutlined style={{ color: '#94A3B8' }} />}
            placeholder="Search client or reg. no."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ width: 240, borderRadius: 8 }}
          />
        </div>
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

export default MotorInsurance;
