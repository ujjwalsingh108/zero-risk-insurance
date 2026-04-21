import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Tag, Tabs, Table, Timeline, Descriptions, Progress } from 'antd';
import {
  ArrowLeftOutlined, EditOutlined, PrinterOutlined, DownloadOutlined,
  CheckCircleOutlined, FileTextOutlined, HistoryOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';

const PolicyDetail: React.FC = () => {
  const navigate = useNavigate();
  useParams();

  const policy = {
    id: 'POL-2847',
    client: 'Rajesh Patel',
    clientNIC: 'A123456789012C',
    clientPhone: '+230 5 123 4567',
    clientEmail: 'rajesh.patel@email.mu',
    type: 'Motor',
    subtype: 'Comprehensive',
    status: 'active',
    premium: 28500,
    sumInsured: 850000,
    startDate: '01 January 2026',
    endDate: '31 December 2026',
    agent: 'Arun Kumar',
    vehicleReg: 'MX-1234-A',
    vehicleMake: 'Toyota Hilux',
    vehicleYear: 2022,
    engineCC: 2800,
    daysRemaining: 254,
  };

  const payments: { key: string; date: string; amount: number; method: string; ref: string; status: string }[] = [
    { key: '1', date: '01 Jan 2026', amount: 28500, method: 'Bank Transfer', ref: 'TXN-001234', status: 'Paid' },
  ];

  const payColumns: ColumnsType<typeof payments[0]> = [
    { title: 'Date',    dataIndex: 'date',   key: 'date' },
    { title: 'Amount',  dataIndex: 'amount', key: 'amount', render: v => `MUR ${v.toLocaleString()}` },
    { title: 'Method',  dataIndex: 'method', key: 'method' },
    { title: 'Ref',     dataIndex: 'ref',    key: 'ref',    render: v => <code style={{ fontSize: 12 }}>{v}</code> },
    { title: 'Status',  dataIndex: 'status', key: 'status', render: () => <span className="badge badge-active">Paid</span> },
  ];

  return (
    <>
      {/* Back + actions */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/policies')} style={{ borderRadius: 8 }}>
            Back
          </Button>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontFamily: 'monospace', fontSize: 20, fontWeight: 800, color: 'var(--c-primary)' }}>{policy.id}</span>
              <Tag color="blue" style={{ borderRadius: 99, fontWeight: 600 }}>{policy.type}</Tag>
              <span className="badge badge-active">Active</span>
            </div>
            <div style={{ fontSize: 13, color: 'var(--c-text-3)', marginTop: 2 }}>
              {policy.client} · {policy.vehicleMake} {policy.vehicleYear} · {policy.vehicleReg}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <Button icon={<PrinterOutlined />} style={{ borderRadius: 8 }}>Print</Button>
          <Button icon={<DownloadOutlined />} style={{ borderRadius: 8 }}>Download</Button>
          <Button type="primary" icon={<EditOutlined />} style={{ borderRadius: 8 }}>Edit Policy</Button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="section-card" style={{ marginBottom: 20 }}>
        <div style={{ padding: '20px 24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 13, color: 'var(--c-text-3)' }}>
            <span>Policy Period: {policy.startDate} → {policy.endDate}</span>
            <span style={{ fontWeight: 600, color: 'var(--c-emerald)' }}>{policy.daysRemaining} days remaining</span>
          </div>
          <Progress
            percent={Math.round(((365 - policy.daysRemaining) / 365) * 100)}
            strokeColor={{ '0%': '#2563EB', '100%': '#059669' }}
            trailColor="#F1F5F9"
            strokeWidth={10}
            style={{ borderRadius: 99 }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 11, color: 'var(--c-text-4)' }}>
            <span>Start</span>
            <span>Today (30%)</span>
            <span>Renewal</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="section-card">
        <Tabs
          defaultActiveKey="details"
          style={{ padding: '0 24px' }}
          items={[
            {
              key: 'details',
              label: (
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <FileTextOutlined /> Policy Details
                </span>
              ),
              children: (
                <div style={{ padding: '8px 0 24px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--c-text-3)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        Policyholder
                      </div>
                      <Descriptions column={1} size="small" bordered={false}
                        labelStyle={{ color: 'var(--c-text-3)', fontWeight: 500, fontSize: 13, width: 140 }}
                        contentStyle={{ color: 'var(--c-text-1)', fontWeight: 600, fontSize: 13 }}
                      >
                        <Descriptions.Item label="Full Name">{policy.client}</Descriptions.Item>
                        <Descriptions.Item label="NIC">{policy.clientNIC}</Descriptions.Item>
                        <Descriptions.Item label="Phone">{policy.clientPhone}</Descriptions.Item>
                        <Descriptions.Item label="Email">{policy.clientEmail}</Descriptions.Item>
                      </Descriptions>
                    </div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--c-text-3)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        Vehicle Details
                      </div>
                      <Descriptions column={1} size="small" bordered={false}
                        labelStyle={{ color: 'var(--c-text-3)', fontWeight: 500, fontSize: 13, width: 140 }}
                        contentStyle={{ color: 'var(--c-text-1)', fontWeight: 600, fontSize: 13 }}
                      >
                        <Descriptions.Item label="Registration">{policy.vehicleReg}</Descriptions.Item>
                        <Descriptions.Item label="Make & Model">{policy.vehicleMake}</Descriptions.Item>
                        <Descriptions.Item label="Year">{policy.vehicleYear}</Descriptions.Item>
                        <Descriptions.Item label="Engine (cc)">{policy.engineCC} cc</Descriptions.Item>
                      </Descriptions>
                    </div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--c-text-3)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        Coverage
                      </div>
                      <Descriptions column={1} size="small" bordered={false}
                        labelStyle={{ color: 'var(--c-text-3)', fontWeight: 500, fontSize: 13, width: 140 }}
                        contentStyle={{ color: 'var(--c-text-1)', fontWeight: 600, fontSize: 13 }}
                      >
                        <Descriptions.Item label="Cover Type">{policy.subtype}</Descriptions.Item>
                        <Descriptions.Item label="Sum Insured">MUR {policy.sumInsured.toLocaleString()}</Descriptions.Item>
                        <Descriptions.Item label="Annual Premium">MUR {policy.premium.toLocaleString()}</Descriptions.Item>
                        <Descriptions.Item label="Agent">{policy.agent}</Descriptions.Item>
                      </Descriptions>
                    </div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--c-text-3)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        Coverage Inclusions
                      </div>
                      {['Own Damage', 'Third Party Liability', 'Fire & Theft', 'Passenger Liability', 'Windscreen Cover', 'Roadside Assistance'].map(c => (
                        <div key={c} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                          <CheckCircleOutlined style={{ color: 'var(--c-emerald)', fontSize: 15 }} />
                          <span style={{ fontSize: 13, color: 'var(--c-text-2)' }}>{c}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ),
            },
            {
              key: 'payments',
              label: 'Payments',
              children: (
                <div style={{ paddingBottom: 24 }}>
                  <Table
                    dataSource={payments}
                    columns={payColumns}
                    pagination={false}
                    size="small"
                  />
                </div>
              ),
            },
            {
              key: 'history',
              label: (
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <HistoryOutlined /> History
                </span>
              ),
              children: (
                <div style={{ padding: '16px 0 24px' }}>
                  <Timeline
                    items={[
                      { color: 'green',  children: <><strong>Policy Issued</strong><div style={{ fontSize: 13, color: 'var(--c-text-3)' }}>01 Jan 2026 — Comprehensive cover activated by Arun Kumar</div></> },
                      { color: 'blue',   children: <><strong>Payment Received</strong><div style={{ fontSize: 13, color: 'var(--c-text-3)' }}>01 Jan 2026 — MUR 28,500 via Bank Transfer (TXN-001234)</div></> },
                      { color: 'blue',   children: <><strong>Documents Uploaded</strong><div style={{ fontSize: 13, color: 'var(--c-text-3)' }}>01 Jan 2026 — RC Book, NIC Copy, Fitness Certificate</div></> },
                      { color: 'gray',   children: <><strong>Quote Generated</strong><div style={{ fontSize: 13, color: 'var(--c-text-3)' }}>28 Dec 2025 — Initial quote created</div></> },
                    ]}
                  />
                </div>
              ),
            },
          ]}
        />
      </div>
    </>
  );
};

export default PolicyDetail;
