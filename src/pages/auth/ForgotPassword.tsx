import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Form, Input, message } from 'antd';
import { MailOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { sendOtp, verifyOtp } from '../../api';
import type { OtpPurpose } from '../../api/types';

export const ForgotPassword: React.FC = () => {
  const navigate  = useNavigate();
  const [sent, setSent]       = useState(false);
  const [loading, setLoading] = useState(false);

  const onFinish = () => {
    setLoading(true);
    setTimeout(() => { setLoading(false); setSent(true); }, 1200);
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
          <h1>Forgot your password?<br />No worries.</h1>
          <p>We'll send a secure reset link to your registered email address.</p>
        </div>
      </div>

      <div className="auth-right">
        <button
          onClick={() => navigate('/login')}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--c-text-3)', display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, marginBottom: 32, padding: 0, fontFamily: 'inherit' }}
        >
          <ArrowLeftOutlined /> Back to Sign In
        </button>

        {!sent ? (
          <>
            <div className="auth-form-title">Reset your password</div>
            <div className="auth-form-sub">Enter your email and we'll send you a reset link.</div>

            <Form layout="vertical" onFinish={onFinish} requiredMark={false} size="large" style={{ marginTop: 32 }}>
              <Form.Item label="Email address" name="email" rules={[{ required: true, type: 'email' }]}>
                <Input prefix={<MailOutlined style={{ color: '#94A3B8' }} />} placeholder="admin@zerorisk.mu" />
              </Form.Item>
              <Form.Item>
                <Button type="primary" htmlType="submit" loading={loading} block style={{ height: 44, borderRadius: 10, fontSize: 15 }}>
                  Send Reset Link
                </Button>
              </Form.Item>
            </Form>
          </>
        ) : (
          <div style={{ textAlign: 'center', paddingTop: 40 }}>
            <div style={{ fontSize: 56, marginBottom: 16 }}>📬</div>
            <div className="auth-form-title">Check your inbox</div>
            <div className="auth-form-sub" style={{ marginBottom: 32 }}>
              We've sent a password reset link. Check your email and follow the instructions.
              The link expires in 30 minutes.
            </div>
            <Button type="primary" block style={{ height: 44, borderRadius: 10 }} onClick={() => navigate('/verify-otp')}>
              Enter OTP Code Instead
            </Button>
            <div className="auth-link">
              Didn't receive it? <a onClick={onFinish}>Resend email</a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const OTPVerification: React.FC = () => {
  const navigate  = useNavigate();
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);
  const [otp, setOtp]         = useState(['', '', '', '', '', '']);
  const [context, setContext] = useState<{ purpose: OtpPurpose; email?: string; phone?: string } | null>(null);
  const inputs                = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    const raw = sessionStorage.getItem('otp_context');
    if (!raw) return;

    try {
      const parsed = JSON.parse(raw) as { purpose: OtpPurpose; email?: string; phone?: string };
      setContext(parsed);
    } catch {
      setContext(null);
    }
  }, []);

  useEffect(() => {
    if (resendCountdown <= 0) return;

    const timer = window.setTimeout(() => {
      setResendCountdown((prev) => prev - 1);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [resendCountdown]);

  const handleChange = (val: string, idx: number) => {
    if (!/^\d?$/.test(val)) return;
    const next = [...otp];
    next[idx] = val;
    setOtp(next);
    if (val && idx < 5) inputs.current[idx + 1]?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'Backspace' && !otp[idx] && idx > 0) inputs.current[idx - 1]?.focus();
  };

  const verify = async () => {
    if (!context) {
      message.error('No OTP verification context found. Please register again.');
      navigate('/signup');
      return;
    }

    setLoading(true);
    try {
      await verifyOtp({
        purpose: context.purpose,
        code: otp.join(''),
        email: context.email,
        phone: context.phone,
      });

      sessionStorage.removeItem('otp_context');
      message.success('OTP verified successfully');
      navigate('/dashboard');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'OTP verification failed';
      message.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const resendOtp = async () => {
    if (!context || resendCountdown > 0) return;

    setResending(true);
    try {
      await sendOtp({
        purpose: context.purpose,
        email: context.email,
        phone: context.phone,
      });
      setResendCountdown(30);
      message.success('OTP resent successfully');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to resend OTP';
      message.error(errorMessage);
    } finally {
      setResending(false);
    }
  };

  const destination = context?.phone || context?.email || '+230 5••• ••67';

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
          <h1>Two-factor<br />authentication</h1>
          <p>Your security is our priority. Enter the 6-digit code sent to your phone or email.</p>
        </div>
      </div>

      <div className="auth-right" style={{ textAlign: 'center' }}>
        <div style={{ marginBottom: 8 }}>
          <div style={{ fontSize: 48 }}>🔐</div>
        </div>
        <div className="auth-form-title">Enter verification code</div>
        <div className="auth-form-sub">
          We sent a 6-digit code to <strong>{destination}</strong>
        </div>

        <div className="otp-inputs">
          {otp.map((v, i) => (
            <input
              key={i}
              ref={el => { inputs.current[i] = el; }}
              className="otp-input"
              maxLength={1}
              value={v}
              onChange={e => handleChange(e.target.value, i)}
              onKeyDown={e => handleKeyDown(e, i)}
              inputMode="numeric"
            />
          ))}
        </div>

        <Button
          type="primary"
          loading={loading}
          onClick={verify}
          disabled={otp.some(d => !d)}
          style={{ width: '100%', height: 44, borderRadius: 10, fontSize: 15, fontWeight: 600 }}
        >
          Verify & Continue
        </Button>

        <div className="auth-link">
          Didn't receive a code?{' '}
          <a onClick={resendOtp} style={{ pointerEvents: resendCountdown > 0 ? 'none' : 'auto', opacity: resendCountdown > 0 ? 0.6 : 1 }}>
            {resending ? 'Sending...' : resendCountdown > 0 ? `Resend in ${resendCountdown}s` : 'Resend'}
          </a>
        </div>

        <button
          onClick={() => navigate('/login')}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--c-text-4)', marginTop: 16, fontSize: 13, fontFamily: 'inherit' }}
        >
          ← Back to login
        </button>
      </div>
    </div>
  );
};
