import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  DashboardOutlined, TeamOutlined, SafetyCertificateOutlined,
  FileTextOutlined, CarOutlined, HomeOutlined, AlertOutlined,
  CreditCardOutlined, SettingOutlined, RightOutlined,
  LogoutOutlined, UserOutlined, MenuFoldOutlined, MenuUnfoldOutlined, ApartmentOutlined, SwapOutlined,
} from '@ant-design/icons';
import { Avatar, Tooltip, Dropdown } from 'antd';
import type { MenuProps } from 'antd';
import { useAuth } from '../../auth/AuthContext';

interface NavChild {
  key: string;
  label: string;
  path: string;
}

interface NavItem {
  key: string;
  label: string;
  icon: React.ReactNode;
  path?: string;
  badge?: string | number;
  children?: NavChild[];
}

interface NavSection {
  section: string;
  items: NavItem[];
}

const navConfig: NavSection[] = [
  {
    section: 'Overview',
    items: [
      { key: 'dashboard', label: 'Dashboard', icon: <DashboardOutlined />, path: '/dashboard' },
      { key: 'users', label: 'Users', icon: <UserOutlined />, path: '/users' },
      { key: 'crm', label: 'CRM', icon: <TeamOutlined />, path: '/crm' },
    ],
  },
  {
    section: 'Underwriting',
    items: [
      {
        key: 'policies',
        label: 'Policies',
        icon: <FileTextOutlined />,
        children: [
          { key: 'policy-list',   label: 'All Policies',  path: '/policies' },
          { key: 'policy-detail', label: 'New Policy',    path: '/policies/new' },
        ],
      },
      {
        key: 'motor',
        label: 'Motor Insurance',
        icon: <CarOutlined />,
        children: [
          { key: 'motor-list',  label: 'Fleet Overview',    path: '/motor' },
          { key: 'motor-quote', label: 'New Motor Quote',   path: '/motor/quote' },
        ],
      },
      {
        key: 'nonmotor',
        label: 'Non-Motor',
        icon: <HomeOutlined />,
        children: [
          { key: 'nm-list',  label: 'All Products',    path: '/non-motor' },
          { key: 'nm-quote', label: 'New NM Quote',    path: '/non-motor/quote' },
        ],
      },
      {
        key: 'intermediaries',
        label: 'Intermediaries',
        icon: <ApartmentOutlined />,
        children: [
          { key: 'intermediaries-directory', label: 'Directory', path: '/intermediaries' },
          { key: 'intermediaries-transfer', label: 'Transfers', path: '/intermediaries/transfers' },
        ],
      },
    ],
  },
  {
    section: 'Operations',
    items: [
      {
        key: 'claims',
        label: 'Claims',
        icon: <AlertOutlined />,
        badge: 3,
        children: [
          { key: 'claims-list',  label: 'All Claims',    path: '/claims' },
          { key: 'claims-file',  label: 'File a Claim',  path: '/claims/file' },
          { key: 'claims-track', label: 'Track Claims',  path: '/claims/track' },
        ],
      },
      { key: 'transfers-audit', label: 'Transfer Audits', icon: <SwapOutlined />, path: '/intermediaries/transfers' },
      { key: 'payments', label: 'Payments',       icon: <CreditCardOutlined />, path: '/payments' },
      { key: 'rbac',     label: 'Access Control', icon: <SafetyCertificateOutlined />, path: '/rbac' },
    ],
  },
  {
    section: 'Account',
    items: [
      { key: 'settings', label: 'Settings', icon: <SettingOutlined />, path: '/settings' },
    ],
  },
];

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen?: boolean;
  isMobile?: boolean;
}

const Sidebar: React.FC<SidebarProps> = ({ collapsed, onToggle, mobileOpen = false, isMobile = false }) => {
  const navigate  = useNavigate();
  const location  = useLocation();
  const { signOut, user, can } = useAuth();
  const [openMenus, setOpenMenus] = useState<Set<string>>(new Set(['policies', 'claims', 'intermediaries']));

  const isActive = (path?: string) => path ? location.pathname === path : false;
  const isChildActive = (children?: NavChild[]) =>
    children?.some(c => location.pathname.startsWith(c.path)) ?? false;

  const toggleMenu = (key: string) => {
    setOpenMenus(prev => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const userMenuItems: MenuProps['items'] = [
    { key: 'profile',  label: 'My Profile',  icon: <UserOutlined /> },
    { key: 'settings', label: 'Settings',    icon: <SettingOutlined /> },
    { type: 'divider' },
    { key: 'logout',   label: 'Sign Out',    icon: <LogoutOutlined />, danger: true },
  ];

  const handleUserMenuAction: MenuProps['onClick'] = ({ key }) => {
    if (key === 'logout') {
      void signOut().then(() => navigate('/login'));
      return;
    }

    if (key === 'settings' || key === 'profile') {
      navigate('/settings');
    }
  };

  return (
    <aside className={[
      'sidebar',
      !isMobile && collapsed ? 'collapsed' : '',
      isMobile && mobileOpen  ? 'mobile-open' : '',
    ].filter(Boolean).join(' ')}>
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">IO</div>
        {!collapsed && (
          <div className="sidebar-logo-text">
            <span className="sidebar-logo-name">Zero-Risk Insurance</span>
            <span className="sidebar-logo-sub">Indian Ocean Gen. Assurance</span>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="sidebar-nav">
        {navConfig.map(section => (
          <div key={section.section}>
            {!collapsed && (
              <div className="sidebar-section-label">{section.section}</div>
            )}
            {section.items.map(item => {
              if (item.key === 'rbac' && !can('PERMISSIONS', 'READ')) return null;
              if (item.key === 'crm' && !can('CLIENTS', 'READ')) return null;
              if (item.key === 'users' && !can('USERS', 'READ')) return null;
              if (item.key === 'intermediaries' && !can('INTERMEDIARIES', 'READ')) return null;
              if (item.key === 'transfers-audit' && !(can('PORTFOLIO_TRANSFERS', 'READ') || can('PORTFOLIO_TRANSFERS', 'MANAGE'))) return null;
              return (
              <div key={item.key}>
                {item.children ? (
                  <>
                    <Tooltip title={collapsed ? item.label : ''} placement="right">
                      <div
                        className={`sidebar-item${isChildActive(item.children) ? ' active' : ''}`}
                        onClick={() => !collapsed && toggleMenu(item.key)}
                      >
                        <span className="si-icon">{item.icon}</span>
                        {!collapsed && (
                          <>
                            <span className="si-label">{item.label}</span>
                            {item.badge && (
                              <span className="si-badge">{item.badge}</span>
                            )}
                            <RightOutlined
                              className={`si-arrow${openMenus.has(item.key) ? ' open' : ''}`}
                            />
                          </>
                        )}
                      </div>
                    </Tooltip>
                    {!collapsed && openMenus.has(item.key) && (
                      <div
                        className="sidebar-children"
                        style={{ maxHeight: `${item.children.length * 40}px` }}
                      >
                        {item.children.map(child => (
                          <Tooltip key={child.key} title="" placement="right">
                            <div
                              className={`sidebar-child${isActive(child.path) ? ' active' : ''}`}
                              onClick={() => navigate(child.path)}
                            >
                              <span className="sc-dot" />
                              <span className="sc-label">{child.label}</span>
                            </div>
                          </Tooltip>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <Tooltip title={collapsed ? item.label : ''} placement="right">
                    <div
                      className={`sidebar-item${isActive(item.path) ? ' active' : ''}`}
                      onClick={() => item.path && navigate(item.path)}
                    >
                      <span className="si-icon">{item.icon}</span>
                      {!collapsed && (
                        <>
                          <span className="si-label">{item.label}</span>
                          {item.badge && (
                            <span className="si-badge">{item.badge}</span>
                          )}
                        </>
                      )}
                    </div>
                  </Tooltip>
                )}
              </div>
            );
            })}
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="sidebar-footer">
        <div className="sidebar-user">
          <Dropdown menu={{ items: userMenuItems, onClick: handleUserMenuAction }} trigger={['click']} placement="topLeft">
            <Avatar
              size={32}
              style={{ background: 'linear-gradient(135deg,#2563EB,#7C3AED)', flexShrink: 0, cursor: 'pointer' }}
            >
              A
            </Avatar>
          </Dropdown>
          {!collapsed && (
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">{user ? `${user.firstName} ${user.lastName}`.trim() : 'User'}</div>
              <div className="sidebar-user-role">{user?.role ?? 'Unknown role'}</div>
            </div>
          )}
          {!collapsed && (
            <div className="sidebar-collapse-btn" onClick={onToggle}>
              <MenuFoldOutlined style={{ fontSize: 13 }} />
            </div>
          )}
        </div>
        {collapsed && (
          <div
            className="sidebar-collapse-btn"
            style={{ margin: '8px auto 0', display: 'flex' }}
            onClick={onToggle}
          >
            <MenuUnfoldOutlined style={{ fontSize: 13 }} />
          </div>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;
