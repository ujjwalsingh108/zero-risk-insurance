import React from 'react';
import { Tooltip } from 'antd';
import type { Action, Resource } from '../api/types';
import { useAuth } from './AuthContext';
import type { PermissionRequirement } from './permissions';

interface ProtectedActionProps {
  resource?: Resource;
  action?: Action;
  any?: PermissionRequirement[];
  mode?: 'hide' | 'disable';
  disabledReason?: string;
  children: React.ReactElement;
}

const ProtectedAction: React.FC<ProtectedActionProps> = ({
  resource,
  action,
  any,
  mode = 'hide',
  disabledReason = 'You do not have permission for this action',
  children,
}) => {
  const { can, hasAny } = useAuth();

  const allowed = any && any.length > 0
    ? hasAny(any)
    : resource && action
      ? can(resource, action)
      : true;

  if (allowed) return children;
  if (mode === 'hide') return null;

  const disabledChild = React.cloneElement(children, {
    disabled: true,
    onClick: undefined,
  } as Record<string, unknown>);

  return (
    <Tooltip title={disabledReason}>
      <span style={{ display: 'inline-flex' }}>{disabledChild}</span>
    </Tooltip>
  );
};

export default ProtectedAction;
