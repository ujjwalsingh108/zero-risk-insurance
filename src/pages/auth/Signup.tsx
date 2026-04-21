import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Form, Input, Button, Select, Steps } from 'antd';
import { UserOutlined, MailOutlined, LockOutlined, PhoneOutlined } from '@ant-design/icons';

const { Option } = Select;

const Signup: React.FC = () => {
  const navigate = useNavigate();
  const [step, setStep]       = useState(0);
  const [loading, setLoading] = useState(false);
  const [form]                = Form.useForm();

  const nextStep = async () => {
    try {
      await form.validateFields();
      if (step < 2) setStep(s => s + 1);
      else {
        setLoading(true);
        setTimeout(() => { setLoading(false); navigate('/verify-otp'); }, 1200);
      }
    } catch { /* validation failed */ }
  };

  return (
    <div className="auth-shell">
      <div className="auth-left">
        <div className="auth-logo-wrap">
          <div className="auth-logo-icon">IO</div>
          <div>
            <div className="auth-logo-name">IOGA</div>
            <div className="auth-logo-sub">Indian Ocean General Assurance Ltd.</div>
          </div>
        </div>
        <div className="auth-tagline">
          <h1>Join the future of<br />insurance in Mauritius</h1>
          <p>Get started in minutes. No paperwork. No hassle. Just great coverage.</p>
        </div>
      </div>

      <div className="auth-right" style={{ overflowY: 'auto' }}>
        <div className="auth-form-title">Create your account</div>
        <div className="auth-form-sub">Step {step + 1} of 3 — {['Personal Info', 'Company Details', 'Security'][step]}</div>

        <Steps
          current={step}
          size="small"
          style={{ marginBottom: 28 }}
          items={[
            { title: 'Personal' },
            { title: 'Company' },
            { title: 'Security' },
          ]}
        />

        <Form form={form} layout="vertical" requiredMark={false} size="large">
          {step === 0 && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <Form.Item label="First name" name="firstName" rules={[{ required: true }]}>
                  <Input prefix={<UserOutlined style={{ color: '#94A3B8' }} />} placeholder="Priya" />
                </Form.Item>
                <Form.Item label="Last name" name="lastName" rules={[{ required: true }]}>
                  <Input placeholder="Ramkhelawon" />
                </Form.Item>
              </div>
              <Form.Item label="Email" name="email" rules={[{ required: true, type: 'email' }]}>
                <Input prefix={<MailOutlined style={{ color: '#94A3B8' }} />} placeholder="priya@ioga.mu" />
              </Form.Item>
              <Form.Item label="Phone number" name="phone" rules={[{ required: true }]}>
                <Input prefix={<PhoneOutlined style={{ color: '#94A3B8' }} />} addonBefore="+230" placeholder="5 123 4567" />
              </Form.Item>
            </>
          )}

          {step === 1 && (
            <>
              <Form.Item label="Company / Organisation" name="company" rules={[{ required: true }]}>
                <Input placeholder="ABC Insurance Brokers Ltd" />
              </Form.Item>
              <Form.Item label="Role" name="role" rules={[{ required: true }]}>
                <Select placeholder="Select your role">
                  <Option value="broker">Insurance Broker</Option>
                  <Option value="agent">Insurance Agent</Option>
                  <Option value="underwriter">Underwriter</Option>
                  <Option value="claims">Claims Officer</Option>
                  <Option value="admin">Administrator</Option>
                </Select>
              </Form.Item>
              <Form.Item label="Business Registration No." name="brn">
                <Input placeholder="C12345678" />
              </Form.Item>
              <Form.Item label="FSC Licence No. (if applicable)" name="fsc">
                <Input placeholder="FSC/A/2024/001" />
              </Form.Item>
            </>
          )}

          {step === 2 && (
            <>
              <Form.Item label="Password" name="password" rules={[{ required: true, min: 8 }]}>
                <Input.Password prefix={<LockOutlined style={{ color: '#94A3B8' }} />} placeholder="Min. 8 characters" />
              </Form.Item>
              <Form.Item
                label="Confirm password"
                name="confirmPassword"
                dependencies={['password']}
                rules={[
                  { required: true },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || getFieldValue('password') === value) return Promise.resolve();
                      return Promise.reject('Passwords do not match');
                    },
                  }),
                ]}
              >
                <Input.Password prefix={<LockOutlined style={{ color: '#94A3B8' }} />} placeholder="Repeat password" />
              </Form.Item>
            </>
          )}
        </Form>

        <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
          {step > 0 && (
            <Button onClick={() => setStep(s => s - 1)} style={{ flex: 1, height: 44, borderRadius: 10 }}>
              Back
            </Button>
          )}
          <Button
            type="primary"
            onClick={nextStep}
            loading={loading}
            style={{ flex: 2, height: 44, borderRadius: 10, fontSize: 15 }}
          >
            {step < 2 ? 'Continue' : 'Create Account'}
          </Button>
        </div>

        <div className="auth-link">
          Already have an account? <a onClick={() => navigate('/login')}>Sign in</a>
        </div>
      </div>
    </div>
  );
};

export default Signup;
