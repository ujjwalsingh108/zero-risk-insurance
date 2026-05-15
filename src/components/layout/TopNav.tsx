import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  SearchOutlined, BellOutlined, QuestionCircleOutlined,
  SettingOutlined, UserOutlined, LogoutOutlined, PlusOutlined,
  MenuOutlined,
} from '@ant-design/icons';
import { Badge, Dropdown, Button } from 'antd';
import type { MenuProps } from 'antd';
import { useAuth } from '../../auth/AuthContext';

const breadcrumbMap: Record<string, string[]> = {
  '/dashboard':    ['Zero-Risk Insurance', 'Dashboard'],
  '/users':        ['Zero-Risk Insurance', 'Users'],
  '/crm':          ['Zero-Risk Insurance', 'CRM'],
  '/policies':     ['Underwriting', 'Policies'],
  '/policies/new': ['Underwriting', 'Policies', 'New Policy'],
  '/motor':        ['Underwriting', 'Motor Insurance'],
  '/motor/quote':  ['Underwriting', 'Motor Insurance', 'New Quote'],
  '/non-motor':    ['Underwriting', 'Non-Motor Insurance'],
  '/non-motor/quote': ['Underwriting', 'Non-Motor', 'New Quote'],
  '/claims':       ['Operations', 'Claims'],
  '/claims/file':  ['Operations', 'Claims', 'File a Claim'],
  '/claims/track': ['Operations', 'Claims', 'Track Claims'],
  '/payments':     ['Operations', 'Payments'],
  '/intermediaries': ['Distribution', 'Intermediaries'],
  '/intermediaries/transfers': ['Distribution', 'Intermediaries', 'Transfers'],
  '/rbac':         ['Account', 'Access Control'],
  '/settings':     ['Account', 'Settings'],
};

const quickActions: MenuProps['items'] = [
  { key: 'policy',  label: 'New Policy',    icon: <UserOutlined /> },
  { key: 'claim',   label: 'File a Claim',  icon: <BellOutlined /> },
  { key: 'quote',   label: 'Generate Quote' },
];

const notifItems: MenuProps['items'] = [
  {
    key: 'n1',
    label: (
      <div style={{ padding: '4px 0', width: 280 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: '#0F172A' }}>Policy POL-2847 expiring</div>
        <div style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>Renewal due in 7 days — Motor Policy</div>
        <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 4 }}>2 hours ago</div>
      </div>
    ),
  },
  {
    key: 'n2',
    label: (
      <div style={{ padding: '4px 0', width: 280 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: '#0F172A' }}>Claim CLM-0412 approved</div>
        <div style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>MUR 85,000 approved for settlement</div>
        <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 4 }}>5 hours ago</div>
      </div>
    ),
  },
  {
    key: 'n3',
    label: (
      <div style={{ padding: '4px 0', width: 280 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: '#0F172A' }}>New client registered</div>
        <div style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>Rajesh Patel completed onboarding</div>
        <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 4 }}>1 day ago</div>
      </div>
    ),
  },
];

const profileItems: MenuProps['items'] = [
  { key: 'profile',  label: 'My Profile',  icon: <UserOutlined /> },
  { key: 'settings', label: 'Settings',    icon: <SettingOutlined /> },
  { type: 'divider' },
  { key: 'logout',   label: 'Sign Out',    icon: <LogoutOutlined />, danger: true },
];

const TopNav: React.FC<{ onMenuToggle: () => void }> = ({ onMenuToggle }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const [search, setSearch] = useState('');

  const crumbs = breadcrumbMap[location.pathname] ?? ['Zero-Risk Insurance'];

  const handleProfileAction: MenuProps['onClick'] = ({ key }) => {
    if (key === 'logout') {
      void signOut().then(() => navigate('/login'));
    }
    if (key === 'settings') navigate('/settings');
    if (key === 'profile')  navigate('/settings');
  };

  return (
    <header className="topnav">
      <div className="topnav-left">
        {/* Hamburger — only visible on mobile via CSS */}
        <button
          className="topnav-hamburger topnav-icon-btn"
          onClick={onMenuToggle}
          aria-label="Toggle menu"
        >
          <MenuOutlined style={{ fontSize: 18 }} />
        </button>

        {/* Breadcrumb */}
        <nav className="topnav-breadcrumb">
          {crumbs.map((crumb, idx) => (
            <React.Fragment key={idx}>
              {idx > 0 && <span className="tb-sep">/</span>}
              <span className={idx === crumbs.length - 1 ? 'tb-current' : ''}>{crumb}</span>
            </React.Fragment>
          ))}
        </nav>

        {/* Search */}
        <div className="topnav-search">
          <SearchOutlined className="ts-icon" />
          <input
            placeholder="Search policies, clients, claims…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="topnav-right">
        {/* Quick Add */}
        <Dropdown menu={{ items: quickActions }} trigger={['click']}>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            size="small"
            style={{ borderRadius: 8, fontWeight: 600, height: 34 }}
          >
            New
          </Button>
        </Dropdown>

        {/* Help */}
        <button className="topnav-icon-btn">
          <QuestionCircleOutlined style={{ fontSize: 17 }} />
        </button>

        {/* Notifications */}
        <Dropdown
          menu={{ items: notifItems }}
          trigger={['click']}
          placement="bottomRight"
          overlayStyle={{ boxShadow: '0 10px 40px rgba(0,0,0,0.12)', borderRadius: 12 }}
        >
          <button className="topnav-icon-btn">
            <Badge dot offset={[-2, 2]}>
              <BellOutlined style={{ fontSize: 17 }} />
            </Badge>
          </button>
        </Dropdown>

        {/* Avatar */}
        <Dropdown
          menu={{ items: profileItems, onClick: handleProfileAction }}
          trigger={['click']}
          placement="bottomRight"
        >
          <div className="topnav-avatar">A</div>
        </Dropdown>
      </div>
    </header>
  );
};

export default TopNav;
