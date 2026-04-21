import React, { useState } from 'react';
import {
  Form, Input, Button, Select, Switch, Upload, Avatar,
  Tabs, Divider, Alert,
} from 'antd';
import {
  UserOutlined, LockOutlined, BellOutlined, FileTextOutlined,
  UploadOutlined, SaveOutlined, PhoneOutlined, MailOutlined,
} from '@ant-design/icons';

const { Option } = Select;
const { TextArea } = Input;

const ProfileTab: React.FC = () => (
  <Form layout="vertical" requiredMark={false} size="large" style={{ maxWidth: 620 }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 28 }}>
      <Avatar
        size={80}
        style={{ background: 'linear-gradient(135deg,#2563EB,#7C3AED)', fontSize: 28, fontWeight: 700, flexShrink: 0 }}
      >
        A
      </Avatar>
      <div>
        <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--c-text-1)' }}>Admin User</div>
        <div style={{ fontSize: 13, color: 'var(--c-text-3)', marginBottom: 8 }}>admin@zerorisk.mu · Administrator</div>
        <Upload showUploadList={false}>
          <Button size="small" icon={<UploadOutlined />} style={{ borderRadius: 8 }}>Change Photo</Button>
        </Upload>
      </div>
    </div>

    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
      <Form.Item label="First Name" name="firstName" initialValue="Admin">
        <Input prefix={<UserOutlined style={{ color: '#94A3B8' }} />} />
      </Form.Item>
      <Form.Item label="Last Name" name="lastName" initialValue="User">
        <Input />
      </Form.Item>
    </div>
    <Form.Item label="Email Address" name="email" initialValue="admin@zerorisk.mu">
      <Input prefix={<MailOutlined style={{ color: '#94A3B8' }} />} />
    </Form.Item>
    <Form.Item label="Phone Number" name="phone" initialValue="+230 5 123 4567">
      <Input prefix={<PhoneOutlined style={{ color: '#94A3B8' }} />} />
    </Form.Item>
    <Form.Item label="Language / Locale" name="language" initialValue="en-MU">
      <Select>
        <Option value="en-MU">English (Mauritius)</Option>
        <Option value="fr-MU">Français (Maurice)</Option>
        <Option value="cr-MU">Kreol Morisyen</Option>
      </Select>
    </Form.Item>
    <Form.Item label="Timezone" name="timezone" initialValue="Indian/Mauritius">
      <Select>
        <Option value="Indian/Mauritius">Indian/Mauritius (UTC+4)</Option>
        <Option value="UTC">UTC</Option>
      </Select>
    </Form.Item>
    <Form.Item label="Bio / Notes" name="bio">
      <TextArea rows={3} placeholder="Brief description of your role and responsibilities…" style={{ borderRadius: 8 }} />
    </Form.Item>

    <Button type="primary" icon={<SaveOutlined />} style={{ borderRadius: 8, height: 40 }}>
      Save Profile
    </Button>
  </Form>
);

const SecurityTab: React.FC = () => {
  const [mfaEnabled, setMfa] = useState(true);

  return (
    <div style={{ maxWidth: 560 }}>
      <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 20 }}>Change Password</div>
      <Form layout="vertical" requiredMark={false} size="large">
        <Form.Item label="Current Password" name="currentPw" rules={[{ required: true }]}>
          <Input.Password prefix={<LockOutlined style={{ color: '#94A3B8' }} />} />
        </Form.Item>
        <Form.Item label="New Password" name="newPw" rules={[{ required: true, min: 8 }]}>
          <Input.Password prefix={<LockOutlined style={{ color: '#94A3B8' }} />} placeholder="Min. 8 characters" />
        </Form.Item>
        <Form.Item label="Confirm New Password" name="confirmPw" rules={[{ required: true }]}>
          <Input.Password prefix={<LockOutlined style={{ color: '#94A3B8' }} />} />
        </Form.Item>
        <Button type="primary" style={{ borderRadius: 8, height: 40 }}>Update Password</Button>
      </Form>

      <Divider />

      <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Two-Factor Authentication</div>
      <div style={{ background: 'var(--c-bg)', borderRadius: 'var(--r-lg)', padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--c-text-1)' }}>Authenticator App (TOTP)</div>
          <div style={{ fontSize: 13, color: 'var(--c-text-3)', marginTop: 2 }}>Use Google Authenticator or similar app</div>
        </div>
        <Switch checked={mfaEnabled} onChange={setMfa} />
      </div>
      {mfaEnabled && (
        <Alert
          message="2FA is active. Your account is protected."
          type="success"
          showIcon
          style={{ borderRadius: 10, marginTop: 12 }}
        />
      )}

      <Divider />

      <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Active Sessions</div>
      {[
        { device: 'Windows PC — Chrome 124', location: 'Port Louis, Mauritius', current: true, time: 'Active now' },
        { device: 'iPhone 15 — Safari', location: 'Curepipe, Mauritius', current: false, time: '2 hours ago' },
      ].map((s, i) => (
        <div key={i} style={{ background: 'var(--c-bg)', borderRadius: 'var(--r-lg)', padding: '14px 18px', marginBottom: 8, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--c-text-1)' }}>
              {s.device} {s.current && <span className="badge badge-active" style={{ marginLeft: 6, fontSize: 10 }}>Current</span>}
            </div>
            <div style={{ fontSize: 12, color: 'var(--c-text-3)' }}>{s.location} · {s.time}</div>
          </div>
          {!s.current && (
            <Button danger size="small" style={{ borderRadius: 8 }}>Revoke</Button>
          )}
        </div>
      ))}
    </div>
  );
};

const NotificationsTab: React.FC = () => {
  const items = [
    { label: 'Policy renewals due',         sub: 'Notify me 30 days before expiry',    def: true },
    { label: 'New claim submitted',         sub: 'When a claim is filed on my account', def: true },
    { label: 'Claim status updates',        sub: 'Approvals, rejections, settlements',  def: true },
    { label: 'Payment received',            sub: 'Successful premium payments',          def: false },
    { label: 'System alerts',              sub: 'Maintenance, downtime notifications',   def: true },
    { label: 'Marketing & product updates', sub: 'New products and promotions',          def: false },
  ];

  return (
    <div style={{ maxWidth: 560 }}>
      <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 20 }}>Notification Preferences</div>
      {items.map((item, i) => (
        <div
          key={i}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 0',
            borderBottom: i < items.length - 1 ? '1px solid var(--c-border)' : 'none',
          }}
        >
          <div>
            <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--c-text-1)' }}>{item.label}</div>
            <div style={{ fontSize: 12, color: 'var(--c-text-3)' }}>{item.sub}</div>
          </div>
          <div style={{ display: 'flex', gap: 16 }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 10, color: 'var(--c-text-4)', marginBottom: 4 }}>Email</div>
              <Switch defaultChecked={item.def} size="small" />
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 10, color: 'var(--c-text-4)', marginBottom: 4 }}>SMS</div>
              <Switch defaultChecked={false} size="small" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

const DocumentsTab: React.FC = () => {
  const docs = [
    { name: 'NIC Copy (Front)',           size: '245 KB', date: '01 Jan 2026', status: 'verified' },
    { name: 'NIC Copy (Back)',            size: '189 KB', date: '01 Jan 2026', status: 'verified' },
    { name: 'Driving Licence',            size: '312 KB', date: '01 Jan 2026', status: 'verified' },
    { name: 'FSC Licence Certificate',    size: '580 KB', date: '15 Feb 2026', status: 'pending'  },
  ];

  return (
    <div style={{ maxWidth: 600 }}>
      <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Uploaded Documents</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 24 }}>
        {docs.map(d => (
          <div key={d.name} style={{ display: 'flex', alignItems: 'center', gap: 14, background: 'var(--c-bg)', borderRadius: 'var(--r-lg)', padding: '12px 16px' }}>
            <div style={{ fontSize: 28 }}>📄</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--c-text-1)' }}>{d.name}</div>
              <div style={{ fontSize: 12, color: 'var(--c-text-3)' }}>{d.size} · Uploaded {d.date}</div>
            </div>
            <span className={`badge ${d.status === 'verified' ? 'badge-active' : 'badge-pending'}`}>
              {d.status === 'verified' ? 'Verified' : 'Pending Review'}
            </span>
          </div>
        ))}
      </div>
      <Upload multiple showUploadList={false}>
        <Button type="dashed" icon={<UploadOutlined />} style={{ borderRadius: 10, height: 42, width: '100%' }}>
          Upload New Document
        </Button>
      </Upload>
    </div>
  );
};

const Settings: React.FC = () => {
  return (
    <>
      <div className="page-header">
        <div className="page-title">Settings</div>
        <div className="page-subtitle">Manage your account, security, and preferences</div>
      </div>

      <div className="section-card" style={{ padding: 0 }}>
        <Tabs
          tabPosition="left"
          style={{ minHeight: 560 }}
          items={[
            {
              key: 'profile',
              label: (
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <UserOutlined /> Profile
                </span>
              ),
              children: <div style={{ padding: '24px 32px' }}><ProfileTab /></div>,
            },
            {
              key: 'security',
              label: (
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <LockOutlined /> Security
                </span>
              ),
              children: <div style={{ padding: '24px 32px' }}><SecurityTab /></div>,
            },
            {
              key: 'notifications',
              label: (
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <BellOutlined /> Notifications
                </span>
              ),
              children: <div style={{ padding: '24px 32px' }}><NotificationsTab /></div>,
            },
            {
              key: 'documents',
              label: (
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <FileTextOutlined /> Documents
                </span>
              ),
              children: <div style={{ padding: '24px 32px' }}><DocumentsTab /></div>,
            },
          ]}
        />
      </div>
    </>
  );
};

export default Settings;
