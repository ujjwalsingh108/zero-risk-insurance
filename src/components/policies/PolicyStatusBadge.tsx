import React from 'react';
import { Tag } from 'antd';
import type { PolicyStatus } from '../../api/types';

interface PolicyStatusBadgeProps {
  status: PolicyStatus;
}

const statusColorMap: Record<PolicyStatus, string> = {
  ACTIVE: 'success',
  EXPIRED: 'default',
  CANCELLED: 'error',
  PENDING: 'warning',
};

const PolicyStatusBadge: React.FC<PolicyStatusBadgeProps> = ({ status }) => (
  <Tag color={statusColorMap[status]}>{status}</Tag>
);

export default PolicyStatusBadge;
