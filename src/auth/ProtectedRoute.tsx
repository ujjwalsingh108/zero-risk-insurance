import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Result, Spin } from 'antd';
import type { Action, Resource } from '../api/types';
import { useAuth } from './AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  resource?: Resource;
  action?: Action;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, resource, action }) => {
  const location = useLocation();
  const { isLoading, isAuthenticated, can } = useAuth();

  if (isLoading) {
    return (
      <div style={{ minHeight: '45vh', display: 'grid', placeItems: 'center' }}>
        <Spin />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (resource && action && !can(resource, action)) {
    return <Navigate to="/forbidden" replace state={{ from: location.pathname }} />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;

export const InlineForbidden: React.FC<{ title?: string; subtitle?: string }> = ({
  title = 'Action not allowed',
  subtitle = 'You do not have permission to perform this action.',
}) => (
  <Result
    status="403"
    title={title}
    subTitle={subtitle}
  />
);
