import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Form, Input, Button, Checkbox, Divider } from 'antd';
import {
  LockOutlined, MailOutlined, EyeOutlined, EyeInvisibleOutlined,
  SafetyCertificateOutlined, FileTextOutlined, TeamOutlined,
} from '@ant-design/icons';

const Login: React.FC = () => {
  const navigate  = useNavigate();
  const [loading, setLoading] = useState(false);

  const onFinish = () => {
    setLoading(true);
    setTimeout(() => { setLoading(false); navigate('/dashboard'); }, 1200);
  };

  return (
    <div className="auth-shell">
      {/* Left – branded panel */}
      <div className="auth-left">
        <div className="auth-logo-wrap">
          <div className="auth-logo-icon">IO</div>
          <div>
            <div className="auth-logo-name">IOGA</div>
            <div className="auth-logo-sub">Indian Ocean General Assurance Ltd.</div>
          </div>
        </div>

        <div className="auth-tagline">
          <h1>Insurance made<br />simple for Mauritius</h1>
          <p>
            A modern, end-to-end insurance platform covering Motor, Non-Motor, Claims
            and Policy management — built for the Indian Ocean region.
          </p>
        </div>

        <div className="auth-features">
          {[
            { icon: <FileTextOutlined />,          text: 'Policies & Endorsements in minutes' },
            { icon: <SafetyCertificateOutlined />, text: 'Compliant with MRA & FSC standards' },
            { icon: <TeamOutlined />,              text: 'Multi-user with role-based access' },
          ].map((f, i) => (
            <div className="auth-feature" key={i}>
              <div className="auth-feature-icon">{f.icon}</div>
              <span className="auth-feature-text">{f.text}</span>
            </div>
          ))}
        </div>

        {/* Decorative circles */}
        <div style={{
          position: 'absolute', bottom: -60, left: -60,
          width: 280, height: 280, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(37,99,235,0.18), transparent)',
          pointerEvents: 'none',
        }} />
        <div style={{
          position: 'absolute', top: -40, right: -40,
          width: 200, height: 200, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(124,58,237,0.14), transparent)',
          pointerEvents: 'none',
        }} />
      </div>

      {/* Right – form */}
      <div className="auth-right">
        <div className="auth-form-title">Welcome back 👋</div>
        <div className="auth-form-sub">Sign in to your IOGA account to continue</div>

        <Form layout="vertical" onFinish={onFinish} requiredMark={false} size="large">
          <Form.Item
            label="Email address"
            name="email"
            rules={[{ required: true, type: 'email', message: 'Enter a valid email' }]}
          >
            <Input prefix={<MailOutlined style={{ color: '#94A3B8' }} />} placeholder="admin@ioga.mu" />
          </Form.Item>

          <Form.Item
            label="Password"
            name="password"
            rules={[{ required: true, message: 'Password is required' }]}
          >
            <Input.Password
              prefix={<LockOutlined style={{ color: '#94A3B8' }} />}
              placeholder="••••••••"
              iconRender={v => v ? <EyeOutlined /> : <EyeInvisibleOutlined />}
            />
          </Form.Item>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 24, marginTop: -8 }}>
            <Checkbox style={{ fontSize: 13 }}>Remember me</Checkbox>
            <a
              onClick={() => navigate('/forgot-password')}
              style={{ fontSize: 13, color: 'var(--c-primary)', fontWeight: 600, cursor: 'pointer' }}
            >
              Forgot password?
            </a>
          </div>

          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              block
              style={{ height: 44, fontSize: 15, borderRadius: 10 }}
            >
              Sign In
            </Button>
          </Form.Item>
        </Form>

        <Divider style={{ color: '#94A3B8', fontSize: 12 }}>or continue with demo</Divider>

        <Button
          block
          onClick={onFinish}
          style={{
            height: 44, borderRadius: 10, borderColor: 'var(--c-border)',
            fontSize: 14, fontWeight: 600, color: 'var(--c-text-2)',
          }}
        >
          🧪 Use Demo Account
        </Button>

        <div className="auth-link" style={{ marginTop: 28 }}>
          Don't have an account?{' '}
          <a onClick={() => navigate('/signup')}>Create one</a>
        </div>

        <div style={{ marginTop: 40, paddingTop: 24, borderTop: '1px solid var(--c-border)', textAlign: 'center' }}>
          <p style={{ fontSize: 12, color: 'var(--c-text-4)', lineHeight: 1.8 }}>
            By signing in you agree to IOGA's{' '}
            <a href="#" style={{ color: 'var(--c-primary)' }}>Terms of Service</a>{' '}
            and{' '}
            <a href="#" style={{ color: 'var(--c-primary)' }}>Privacy Policy</a>.
            <br />Protected under the laws of the Republic of Mauritius.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
