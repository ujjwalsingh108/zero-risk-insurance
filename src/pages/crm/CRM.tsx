import React, { useEffect, useMemo, useState } from 'react';
import { Button, Alert, Spin } from 'antd';
import { PlusOutlined, MailOutlined, PhoneOutlined } from '@ant-design/icons';
import { fetchClients } from '../../api';
import type { Client } from '../../api/types';

interface ContactCard {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  type: 'Corporate' | 'Individual';
  kycStatus: Client['kycStatus'];
  isActive: boolean;
}

const toContactCard = (client: Client): ContactCard => {
  const firstName = client.firstName ?? '';
  const lastName = client.lastName ?? '';
  const fallbackName = `${firstName} ${lastName}`.trim() || client.email || 'Unknown Client';

  return {
    id: client.id,
    name: fallbackName,
    company: client.companyName || '—',
    email: client.email || '—',
    phone: client.phone || '—',
    type: client.clientType === 'CORPORATE' ? 'Corporate' : 'Individual',
    kycStatus: client.kycStatus,
    isActive: client.isActive,
  };
};

const CRM: React.FC = () => {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadClients = async () => {
      setLoading(true);
      setError(null);

      try {
        const data = await fetchClients();
        setClients(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load clients');
      } finally {
        setLoading(false);
      }
    };

    void loadClients();
  }, []);

  const contacts = useMemo(() => clients.map(toContactCard), [clients]);

  return (
    <>
      <div className="page-header-row">
        <div>
          <div className="page-title">CRM — Clients &amp; Contacts</div>
          <div className="page-subtitle">Manage policyholder relationships and contact information</div>
        </div>
        <Button type="primary" icon={<PlusOutlined />} style={{ borderRadius: 8, height: 40 }}>Add Contact</Button>
      </div>

      {error && (
        <div style={{ marginBottom: 12 }}>
          <Alert type="error" showIcon message="Failed to load clients" description={error} />
        </div>
      )}

      {loading ? (
        <div className="section-card" style={{ padding: 36, textAlign: 'center' }}>
          <Spin size="large" />
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
          {contacts.map(c => (
            <div key={c.id} className="section-card" style={{ padding: '18px 20px', cursor: 'pointer' }}>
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
                  <MailOutlined /> {c.email}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--c-text-3)' }}>
                  <PhoneOutlined /> {c.phone}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 0, borderTop: '1px solid var(--c-border)', paddingTop: 12 }}>
                <div style={{ flex: 1, textAlign: 'center' }}>
                  <div style={{ fontSize: 12, color: 'var(--c-text-4)' }}>KYC Status</div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--c-primary)' }}>{c.kycStatus}</div>
                </div>
                <div style={{ flex: 1, textAlign: 'center', borderLeft: '1px solid var(--c-border)' }}>
                  <div style={{ fontSize: 12, color: 'var(--c-text-4)' }}>Account</div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: c.isActive ? 'var(--c-emerald)' : '#DC2626' }}>
                    {c.isActive ? 'Active' : 'Inactive'}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
};

export default CRM;
