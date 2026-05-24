import React from 'react';
import { Avatar, Button, Card, Dropdown, Empty, Space, Table } from 'antd';
import { DeleteOutlined, EditOutlined, EyeOutlined, MoreOutlined } from '@ant-design/icons';
import type { MenuProps } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { Policy } from '../../api/types';
import PolicyStatusBadge from './PolicyStatusBadge';

interface PoliciesTableProps {
  policies: Policy[];
  loading: boolean;
  mobile: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  onView: (policy: Policy) => void;
  onEdit: (policy: Policy) => void;
  onDelete: (policy: Policy) => void;
}

const currencyFormatter = new Intl.NumberFormat('en-MU', {
  style: 'currency',
  currency: 'MUR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

function toMoney(value: number | string): string {
  const parsed = Number(value);
  return currencyFormatter.format(Number.isNaN(parsed) ? 0 : parsed);
}

function toDate(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return dateFormatter.format(parsed);
}

function holderName(policy: Policy): string {
  return `${policy.holder?.firstName ?? ''} ${policy.holder?.lastName ?? ''}`.trim() || 'Unknown Holder';
}

function actionsMenu(policy: Policy, canUpdate: boolean, canDelete: boolean, onView: (policy: Policy) => void, onEdit: (policy: Policy) => void, onDelete: (policy: Policy) => void): MenuProps {
  return {
    items: [
      { key: 'view', label: 'View', icon: <EyeOutlined />, onClick: () => onView(policy) },
      { key: 'edit', label: 'Edit', icon: <EditOutlined />, onClick: () => onEdit(policy), disabled: !canUpdate },
      { key: 'delete', label: 'Delete', icon: <DeleteOutlined />, danger: true, onClick: () => onDelete(policy), disabled: !canDelete },
    ],
  };
}

const PoliciesTable: React.FC<PoliciesTableProps> = ({
  policies,
  loading,
  mobile,
  canUpdate,
  canDelete,
  onView,
  onEdit,
  onDelete,
}) => {
  if (mobile) {
    if (!loading && policies.length === 0) {
      return <Empty description="No policies found" style={{ padding: '24px 0' }} />;
    }

    return (
      <div className="policies-cards-grid">
        {policies.map((policy) => (
          <Card key={policy.id} className="policies-card" size="small">
            <div className="policies-card-head">
              <div>
                <div className="policies-card-number">{policy.policyNumber}</div>
                <div className="policies-card-holder">{holderName(policy)}</div>
              </div>
              <Dropdown
                menu={actionsMenu(policy, canUpdate, canDelete, onView, onEdit, onDelete)}
                trigger={['click']}
                placement="bottomRight"
              >
                <Button type="text" icon={<MoreOutlined />} aria-label={`Actions for ${policy.policyNumber}`} />
              </Dropdown>
            </div>

            <Space direction="vertical" size={6} style={{ width: '100%' }}>
              <div className="policies-card-meta-row">
                <span>Type</span>
                <strong>{policy.type}</strong>
              </div>
              <div className="policies-card-meta-row">
                <span>Status</span>
                <PolicyStatusBadge status={policy.status} />
              </div>
              <div className="policies-card-meta-row">
                <span>Premium</span>
                <strong>{toMoney(policy.premiumAmount)}</strong>
              </div>
              <div className="policies-card-meta-row">
                <span>Coverage</span>
                <strong>{toMoney(policy.coverageAmount)}</strong>
              </div>
              <div className="policies-card-meta-row">
                <span>Start</span>
                <strong>{toDate(policy.startDate)}</strong>
              </div>
              <div className="policies-card-meta-row">
                <span>End</span>
                <strong>{toDate(policy.endDate)}</strong>
              </div>
            </Space>
          </Card>
        ))}
      </div>
    );
  }

  const columns: ColumnsType<Policy> = [
    {
      title: 'Policy Number',
      dataIndex: 'policyNumber',
      key: 'policyNumber',
      sorter: (a, b) => a.policyNumber.localeCompare(b.policyNumber),
      render: (value: string) => <strong>{value}</strong>,
    },
    {
      title: 'Type',
      dataIndex: 'type',
      key: 'type',
      sorter: (a, b) => a.type.localeCompare(b.type),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      sorter: (a, b) => a.status.localeCompare(b.status),
      render: (value: Policy['status']) => <PolicyStatusBadge status={value} />,
    },
    {
      title: 'Premium',
      dataIndex: 'premiumAmount',
      key: 'premiumAmount',
      align: 'right',
      sorter: (a, b) => Number(a.premiumAmount) - Number(b.premiumAmount),
      render: (value: Policy['premiumAmount']) => toMoney(value),
    },
    {
      title: 'Coverage',
      dataIndex: 'coverageAmount',
      key: 'coverageAmount',
      align: 'right',
      sorter: (a, b) => Number(a.coverageAmount) - Number(b.coverageAmount),
      render: (value: Policy['coverageAmount']) => toMoney(value),
    },
    {
      title: 'Start Date',
      dataIndex: 'startDate',
      key: 'startDate',
      sorter: (a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime(),
      render: (value: string) => toDate(value),
    },
    {
      title: 'End Date',
      dataIndex: 'endDate',
      key: 'endDate',
      sorter: (a, b) => new Date(a.endDate).getTime() - new Date(b.endDate).getTime(),
      render: (value: string) => toDate(value),
    },
    {
      title: 'Holder',
      key: 'holder',
      render: (_value, policy) => (
        <div className="policies-holder-cell">
          <Avatar size={28}>{holderName(policy).charAt(0).toUpperCase()}</Avatar>
          <div>
            <div>{holderName(policy)}</div>
            <small>{policy.holder?.email ?? 'N/A'}</small>
          </div>
        </div>
      ),
    },
    {
      title: 'Created',
      dataIndex: 'createdAt',
      key: 'createdAt',
      defaultSortOrder: 'descend',
      sorter: (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      render: (value: string) => toDate(value),
    },
    {
      title: '',
      key: 'actions',
      width: 56,
      render: (_value, policy) => (
        <Dropdown
          menu={actionsMenu(policy, canUpdate, canDelete, onView, onEdit, onDelete)}
          trigger={['click']}
          placement="bottomRight"
        >
          <Button type="text" icon={<MoreOutlined />} aria-label={`Actions for ${policy.policyNumber}`} />
        </Dropdown>
      ),
    },
  ];

  return (
    <Table
      rowKey="id"
      loading={loading}
      dataSource={policies}
      columns={columns}
      pagination={{ pageSize: 10, showSizeChanger: false }}
      scroll={{ x: 1100 }}
      locale={{ emptyText: loading ? 'Loading policies...' : 'No policies found' }}
    />
  );
};

export default PoliciesTable;
