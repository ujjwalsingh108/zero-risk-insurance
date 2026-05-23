import React from 'react';
import { Tag } from 'antd';

interface StatusBadgeProps {
  isActive: boolean;
}

const StatusBadge: React.FC<StatusBadgeProps> = ({ isActive }) => (
  <Tag color={isActive ? 'green' : 'default'}>
    {isActive ? 'Active' : 'Inactive'}
  </Tag>
);

export default StatusBadge;
