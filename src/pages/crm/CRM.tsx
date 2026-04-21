import React from 'react';
import { Button } from 'antd';
import { PlusOutlined, MailOutlined, PhoneOutlined } from '@ant-design/icons';

const contacts = [
  { name: 'Rajesh Patel',       company: 'Patel Holdings Ltd',      email: 'r.patel@email.mu',    phone: '+230 5 123 4567', type: 'Corporate', policies: 4, value: 'MUR 240K' },
  { name: 'Marie Dupont',       company: '—',                        email: 'm.dupont@email.mu',   phone: '+230 5 765 4321', type: 'Individual',policies: 2, value: 'MUR 88K'  },
  { name: 'Dev Boodhun',        company: 'Boodhun Shipping',         email: 'd.boodhun@ship.mu',   phone: '+230 5 234 5678', type: 'Corporate', policies: 6, value: 'MUR 520K' },
  { name: 'Leela Narrainen',    company: '—',                        email: 'l.nar@email.mu',      phone: '+230 5 876 5432', type: 'Individual',policies: 1, value: 'MUR 67K'  },
  { name: 'Anish Goorah',       company: 'Goorah Transport Ltd',     email: 'a.goorah@gtp.mu',     phone: '+230 5 345 6789', type: 'Corporate', policies: 8, value: 'MUR 890K' },
  { name: 'François Lagesse',   company: 'Lagesse & Associés',       email: 'fl@lagesse.mu',       phone: '+230 5 456 7890', type: 'Corporate', policies: 3, value: 'MUR 145K' },
];

const CRM: React.FC = () => (
  <>
    <div className="page-header-row">
      <div>
        <div className="page-title">CRM — Clients &amp; Contacts</div>
        <div className="page-subtitle">Manage policyholder relationships and contact information</div>
      </div>
      <Button type="primary" icon={<PlusOutlined />} style={{ borderRadius: 8, height: 40 }}>Add Contact</Button>
    </div>

    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
      {contacts.map(c => (
        <div key={c.name} className="section-card" style={{ padding: '18px 20px', cursor: 'pointer' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
            <div style={{
              width: 44, height: 44, borderRadius: '50%',
              background: 'linear-gradient(135deg,#2563EB,#7C3AED)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#fff', fontWeight: 700, fontSize: 16, flexShrink: 0,
            }}>
              {c.name[0]}
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--c-text-1)' }}>{c.name}</div>
              <div style={{ fontSize: 12, color: 'var(--c-text-3)' }}>{c.company}</div>
            </div>
            <span className={`badge ${c.type === 'Corporate' ? 'badge-processing' : 'badge-active'}`} style={{ marginLeft: 'auto', fontSize: 11 }}>
              {c.type}
            </span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--c-text-3)' }}>
              <MailOutlined />  {c.email}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--c-text-3)' }}>
              <PhoneOutlined /> {c.phone}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 0, borderTop: '1px solid var(--c-border)', paddingTop: 12 }}>
            <div style={{ flex: 1, textAlign: 'center' }}>
              <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--c-primary)' }}>{c.policies}</div>
              <div style={{ fontSize: 11, color: 'var(--c-text-4)' }}>Policies</div>
            </div>
            <div style={{ flex: 1, textAlign: 'center', borderLeft: '1px solid var(--c-border)' }}>
              <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--c-emerald)' }}>{c.value}</div>
              <div style={{ fontSize: 11, color: 'var(--c-text-4)' }}>Total Value</div>
            </div>
          </div>
        </div>
      ))}
    </div>
  </>
);

export default CRM;
