import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Form, Input, Button, Select, Steps, message } from 'antd';
import { UserOutlined, MailOutlined, LockOutlined, PhoneOutlined } from '@ant-design/icons';
import { fetchCountryCodes, register, sendOtp, setAuthSession } from '../../api';
import type { CountryCode } from '../../api/types';

const { Option } = Select;

interface SignupValues {
  firstName: string;
  lastName: string;
  email: string;
  countryCode: string;
  phone: string;
  company?: string;
  role?: string;
  brn?: string;
  fsc?: string;
  password: string;
  confirmPassword: string;
}

const Signup: React.FC = () => {
  const navigate = useNavigate();
  const [step, setStep]       = useState(0);
  const [loading, setLoading] = useState(false);
  const [countryCodes, setCountryCodes] = useState<CountryCode[]>([]);
  const [countryCodesLoading, setCountryCodesLoading] = useState(false);
  const [form]                = Form.useForm();

  useEffect(() => {
    const loadCountryCodes = async () => {
      setCountryCodesLoading(true);

      try {
        const codes = await fetchCountryCodes();
        const dedupedCodes = Array.from(
          new Map(
            codes
              .filter((code) => code?.label && code?.value)
              .map((code) => [code.label.trim().toLowerCase(), { ...code, label: code.label.trim(), value: code.value.trim() }]),
          ).values(),
        );

        setCountryCodes(dedupedCodes);

        const currentValue = form.getFieldValue('countryCode') as string | undefined;
        const mauritius = dedupedCodes.find((code) => code.value === '+230');
        const fallback = mauritius?.label ?? dedupedCodes[0]?.label;

        if (!currentValue && fallback) {
          form.setFieldValue('countryCode', fallback);
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unable to load country codes';
        message.error(errorMessage);
      } finally {
        setCountryCodesLoading(false);
      }
    };

    void loadCountryCodes();
  }, [form]);

  const nextStep = async () => {
    try {
      await form.validateFields();
      if (step < 2) {
        setStep(s => s + 1);
      } else {
        setLoading(true);

        try {
          const values = form.getFieldsValue(true) as SignupValues;
          const normalizedPhone = values.phone.replace(/\s+/g, ' ').trim();
          const selectedCountry = countryCodes.find((code) => code.label === values.countryCode);

          if (!selectedCountry) {
            message.error('Please select a valid country code');
            setLoading(false);
            return;
          }

          const response = await register({
            email: values.email,
            password: values.password,
            firstName: values.firstName,
            lastName: values.lastName,
            phone: `${selectedCountry.value} ${normalizedPhone}`,
          });

          const fullPhone = `${selectedCountry.value} ${normalizedPhone}`;

          await sendOtp({
            purpose: 'SIGNUP',
            email: values.email,
            phone: fullPhone,
          });

          sessionStorage.setItem('otp_context', JSON.stringify({
            purpose: 'SIGNUP',
            email: values.email,
            phone: fullPhone,
          }));

          setAuthSession(response);
          message.success('Account created. OTP sent for verification.');
          navigate('/verify-otp');
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unable to create account';
          message.error(errorMessage);
        } finally {
          setLoading(false);
        }
      }
    } catch { /* validation failed */ }
  };

  return (
    <div className="auth-shell">
      <div className="auth-left">
        <div className="auth-logo-wrap">
          <div className="auth-logo-icon">ZR</div>
          <div>
            <div className="auth-logo-name">Zero-Risk Insurance</div>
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
                <Input prefix={<MailOutlined style={{ color: '#94A3B8' }} />} placeholder="priya@zerorisk.mu" />
              </Form.Item>
              <Form.Item label="Phone number" name="phone" rules={[{ required: true }]}>
                <Input
                  prefix={<PhoneOutlined style={{ color: '#94A3B8' }} />}
                  addonBefore={(
                    <Form.Item name="countryCode" noStyle rules={[{ required: true, message: 'Select a country code' }]}>
                      <Select
                        style={{ width: 160 }}
                        popupMatchSelectWidth={240}
                        loading={countryCodesLoading}
                        showSearch
                        optionFilterProp="label"
                        listHeight={320}
                        filterSort={(optionA, optionB) =>
                          String(optionA?.label ?? '').localeCompare(String(optionB?.label ?? ''))
                        }
                        options={countryCodes.map((code) => ({
                          label: code.label,
                          value: code.label,
                        }))}
                      />
                    </Form.Item>
                  )}
                  placeholder="5 123 4567"
                />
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
