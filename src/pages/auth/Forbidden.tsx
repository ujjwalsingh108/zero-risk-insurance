import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button, Result } from 'antd';

const Forbidden: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  return (
    <div style={{ minHeight: '70vh', display: 'grid', placeItems: 'center' }}>
      <Result
        status="403"
        title="403"
        subTitle="You do not have permission to access this page."
        extra={[
          <Button key="back" onClick={() => navigate(from || '/dashboard')}>
            Go Back
          </Button>,
          <Button key="home" type="primary" onClick={() => navigate('/dashboard')}>
            Go to Dashboard
          </Button>,
        ]}
      />
    </div>
  );
};

export default Forbidden;
