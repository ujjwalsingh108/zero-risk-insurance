import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Input, Button, Progress } from 'antd';
import { SearchOutlined, ArrowLeftOutlined } from '@ant-design/icons';

const claimsData = [
  {
    id: 'CLM-0412',
    client: 'Rajesh Patel',
    policy: 'POL-2847 — Motor Comprehensive',
    type: 'Vehicle Accident',
    amount: 85000,
    status: 'approved',
    statusPct: 80,
    handler: 'S. Mootien · +230 5 234 5678',
    timeline: [
      { label: 'Claim Submitted',    date: '10 Apr 2026 · 09:15',  status: 'done',    desc: 'Online submission by Rajesh Patel' },
      { label: 'Assigned to Handler',date: '10 Apr 2026 · 11:00',  status: 'done',    desc: 'Assigned to S. Mootien — Claims Dept.' },
      { label: 'Documents Reviewed', date: '12 Apr 2026 · 14:30',  status: 'done',    desc: 'All 6 supporting documents verified' },
      { label: 'Assessment Done',    date: '15 Apr 2026 · 16:00',  status: 'done',    desc: 'Vehicle inspected — damage assessed at MUR 85,000' },
      { label: 'Claim Approved',     date: '17 Apr 2026 · 10:45',  status: 'active',  desc: 'Approved by Senior Claims Manager' },
      { label: 'Payment Processing', date: 'Pending',               status: 'pending', desc: 'EFT of MUR 85,000 to designated account' },
      { label: 'Claim Settled',      date: 'Pending',               status: 'pending', desc: 'Final settlement and case closure' },
    ],
  },
  {
    id: 'CLM-0411',
    client: 'Marie Dupont',
    policy: 'NM-4401 — Property Building & Contents',
    type: 'Cyclone Damage',
    amount: 320000,
    status: 'under-review',
    statusPct: 35,
    handler: 'A. Ramgopal · +230 5 876 5432',
    timeline: [
      { label: 'Claim Submitted',    date: '02 Apr 2026 · 08:00',  status: 'done',    desc: 'Filed via Zero-Risk Insurance portal' },
      { label: 'Assigned to Handler',date: '02 Apr 2026 · 09:30',  status: 'done',    desc: 'Assigned to A. Ramgopal — Property Claims' },
      { label: 'Site Inspection',    date: '08 Apr 2026 · 11:00',  status: 'active',  desc: 'Scheduled for on-site assessment' },
      { label: 'Assessment Done',    date: 'Pending',               status: 'pending', desc: 'Awaiting surveyor report' },
      { label: 'Approval',           date: 'Pending',               status: 'pending', desc: '' },
      { label: 'Settlement',         date: 'Pending',               status: 'pending', desc: '' },
    ],
  },
];

const ClaimTracking: React.FC = () => {
  const navigate = useNavigate();
  const [search, setSearch]   = useState('');
  const [selected, setSelected] = useState(claimsData[0]);

  const filtered = claimsData.filter(c =>
    !search || c.id.toLowerCase().includes(search.toLowerCase()) || c.client.toLowerCase().includes(search.toLowerCase())
  );

  const statusColor = (s: string) => ({
    approved:      '#059669',
    'under-review':'#D97706',
    settled:       '#059669',
    rejected:      '#DC2626',
    submitted:     '#2563EB',
  }[s] || '#64748B');

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/claims')} style={{ borderRadius: 8 }}>Back</Button>
        <div>
          <div className="page-title">Claim Tracking</div>
          <div className="page-subtitle">Real-time status of all active claims</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: 16 }}>
        {/* Claims list panel */}
        <div>
          <div style={{ marginBottom: 12 }}>
            <Input
              prefix={<SearchOutlined style={{ color: '#94A3B8' }} />}
              placeholder="Search claim ID or client…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ borderRadius: 8 }}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {filtered.map(c => (
              <div
                key={c.id}
                onClick={() => setSelected(c)}
                style={{
                  background: selected.id === c.id ? 'var(--c-primary-50)' : 'var(--c-surface)',
                  border: `1px solid ${selected.id === c.id ? 'var(--c-primary-200)' : 'var(--c-border)'}`,
                  borderRadius: 'var(--r-lg)',
                  padding: '14px 16px',
                  cursor: 'pointer',
                  transition: 'border-color 0.15s, background 0.15s',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--c-primary)', fontSize: 13 }}>{c.id}</span>
                  <span
                    className={`badge ${c.status === 'approved' ? 'badge-active' : c.status === 'under-review' ? 'badge-pending' : 'badge-processing'}`}
                    style={{ fontSize: 11 }}
                  >
                    {c.status.replace('-', ' ')}
                  </span>
                </div>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--c-text-1)', marginBottom: 2 }}>{c.client}</div>
                <div style={{ fontSize: 12, color: 'var(--c-text-3)', marginBottom: 8 }}>{c.type}</div>
                <Progress
                  percent={c.statusPct}
                  size="small"
                  strokeColor={statusColor(c.status)}
                  trailColor="#F1F5F9"
                  showInfo={false}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, fontSize: 11, color: 'var(--c-text-4)' }}>
                  <span>{c.statusPct}% complete</span>
                  <span style={{ fontWeight: 600, color: 'var(--c-text-2)' }}>MUR {c.amount.toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Detail panel */}
        <div className="section-card" style={{ height: 'fit-content' }}>
          <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--c-border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                  <span style={{ fontFamily: 'monospace', fontSize: 20, fontWeight: 800, color: 'var(--c-primary)' }}>{selected.id}</span>
                  <span className={`badge ${selected.status === 'approved' ? 'badge-active' : 'badge-pending'}`}>{selected.status.replace('-', ' ')}</span>
                </div>
                <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--c-text-2)' }}>{selected.client}</div>
                <div style={{ fontSize: 12, color: 'var(--c-text-3)', marginTop: 2 }}>{selected.policy}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 11, color: 'var(--c-text-4)', marginBottom: 2 }}>Claim Amount</div>
                <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--c-text-1)' }}>MUR {selected.amount.toLocaleString()}</div>
              </div>
            </div>
            <div style={{ marginTop: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 12, color: 'var(--c-text-3)' }}>
                <span>Claims Progress</span>
                <span style={{ fontWeight: 600 }}>{selected.statusPct}%</span>
              </div>
              <Progress percent={selected.statusPct} strokeColor={statusColor(selected.status)} trailColor="#F1F5F9" strokeWidth={8} style={{ borderRadius: 99 }} />
            </div>
            <div style={{ marginTop: 12, fontSize: 12, color: 'var(--c-text-3)' }}>
              Handler: <strong style={{ color: 'var(--c-text-2)' }}>{selected.handler}</strong>
            </div>
          </div>

          <div style={{ padding: '24px' }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--c-text-1)', marginBottom: 20 }}>Claims Timeline</div>
            <div className="claim-timeline">
              {selected.timeline.map((t, i) => (
                <div key={i} className={`ct-item ${t.status}`}>
                  <div className="ct-date">{t.date}</div>
                  <div className="ct-title">{t.label}</div>
                  {t.desc && <div className="ct-desc">{t.desc}</div>}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default ClaimTracking;
