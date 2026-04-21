import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Steps, Button, Form, Input, Select, InputNumber, Divider, Alert } from 'antd';
import {
  CarOutlined, SafetyCertificateOutlined, CheckCircleFilled,
  ArrowLeftOutlined, ArrowRightOutlined,
} from '@ant-design/icons';

const { Option } = Select;

const coverOptions = [
  {
    id: 'tp',
    name: 'Third Party Only',
    desc: 'Covers damage or injury you cause to others. Minimum legal requirement in Mauritius.',
    price: 8500,
    color: '#059669',
    bg: '#D1FAE5',
    features: ['Third party bodily injury', 'Third party property damage', 'Passenger liability'],
  },
  {
    id: 'tpft',
    name: 'Third Party, Fire & Theft',
    desc: 'Third party cover plus protection against fire damage and vehicle theft.',
    price: 14200,
    color: '#D97706',
    bg: '#FEF3C7',
    features: ['All TP Only benefits', 'Fire damage', 'Vehicle theft', 'Attempted theft damage'],
  },
  {
    id: 'comp',
    name: 'Comprehensive',
    desc: 'Full protection for your vehicle including own damage, regardless of fault.',
    price: 28500,
    color: '#2563EB',
    bg: '#DBEAFE',
    features: ['All TPFT benefits', 'Own damage cover', 'Windscreen', 'Roadside assistance', 'Personal accident'],
  },
];

interface StepProps { onNext: () => void; onBack: () => void; }

const Step1: React.FC<{ onNext: () => void }> = ({ onNext }) => (
  <div>
    <div style={{ marginBottom: 24 }}>
      <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--c-text-1)', marginBottom: 4 }}>Vehicle Details</div>
      <div style={{ fontSize: 13, color: 'var(--c-text-3)' }}>Enter the vehicle information for the motor policy</div>
    </div>
    <Form layout="vertical" requiredMark={false} size="large">
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <Form.Item label="Registration Number" name="regNo" rules={[{ required: true }]}>
          <Input placeholder="MX-1234-A" style={{ textTransform: 'uppercase' }} />
        </Form.Item>
        <Form.Item label="Year of Manufacture" name="year" rules={[{ required: true }]}>
          <Select placeholder="Select year">
            {Array.from({ length: 20 }, (_, i) => 2025 - i).map(y => (
              <Option key={y} value={y}>{y}</Option>
            ))}
          </Select>
        </Form.Item>
        <Form.Item label="Make" name="make" rules={[{ required: true }]}>
          <Select placeholder="Select make">
            {['Toyota', 'Nissan', 'Honda', 'Hyundai', 'Suzuki', 'Mitsubishi', 'BMW', 'Mercedes-Benz', 'Other'].map(m => (
              <Option key={m} value={m}>{m}</Option>
            ))}
          </Select>
        </Form.Item>
        <Form.Item label="Model" name="model" rules={[{ required: true }]}>
          <Input placeholder="Hilux 2.8 GD-6" />
        </Form.Item>
        <Form.Item label="Engine Capacity (cc)" name="engine" rules={[{ required: true }]}>
          <InputNumber min={500} max={6000} style={{ width: '100%' }} placeholder="2800" />
        </Form.Item>
        <Form.Item label="Market Value (MUR)" name="value" rules={[{ required: true }]}>
          <InputNumber min={50000} style={{ width: '100%' }} placeholder="850000" formatter={v => `MUR ${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} />
        </Form.Item>
        <Form.Item label="Vehicle Use" name="use" rules={[{ required: true }]}>
          <Select placeholder="Select use">
            <Option value="private">Private</Option>
            <Option value="commercial">Commercial</Option>
            <Option value="taxi">Taxi / Hire</Option>
          </Select>
        </Form.Item>
        <Form.Item label="Color" name="color">
          <Input placeholder="e.g., Silver" />
        </Form.Item>
      </div>
      <Form.Item label="Driver's NIC" name="nic" rules={[{ required: true }]}>
        <Input placeholder="A123456789012C" />
      </Form.Item>
    </Form>
    <div className="quote-nav">
      <Button type="primary" icon={<ArrowRightOutlined />} iconPosition="end" onClick={onNext} style={{ borderRadius: 8, height: 40 }}>
        Continue to Coverage
      </Button>
    </div>
  </div>
);

const Step2: React.FC<StepProps & { selected: string; onSelect: (id: string) => void }> = ({ onNext, onBack, selected, onSelect }) => (
  <div>
    <div style={{ marginBottom: 24 }}>
      <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--c-text-1)', marginBottom: 4 }}>Choose Coverage</div>
      <div style={{ fontSize: 13, color: 'var(--c-text-3)' }}>Select the level of protection that suits you</div>
    </div>
    <div className="coverage-grid">
      {coverOptions.map(opt => (
        <div
          key={opt.id}
          className={`coverage-card${selected === opt.id ? ' selected' : ''}`}
          onClick={() => onSelect(opt.id)}
        >
          <div className="coverage-check">✓</div>
          <div className="coverage-card-icon" style={{ background: opt.bg, color: opt.color }}>
            <SafetyCertificateOutlined />
          </div>
          <div className="coverage-card-name">{opt.name}</div>
          <div className="coverage-card-desc">{opt.desc}</div>
          <Divider style={{ margin: '10px 0' }} />
          {opt.features.map(f => (
            <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 5 }}>
              <CheckCircleFilled style={{ color: opt.color, fontSize: 12 }} />
              <span style={{ fontSize: 12, color: 'var(--c-text-2)' }}>{f}</span>
            </div>
          ))}
          <div className="coverage-card-price" style={{ marginTop: 14 }}>
            MUR {opt.price.toLocaleString()} <span>/ year</span>
          </div>
        </div>
      ))}
    </div>
    <div className="quote-nav">
      <Button onClick={onBack} icon={<ArrowLeftOutlined />} style={{ borderRadius: 8, height: 40 }}>Back</Button>
      <Button type="primary" onClick={onNext} disabled={!selected} icon={<ArrowRightOutlined />} iconPosition="end" style={{ borderRadius: 8, height: 40 }}>
        Review Quote
      </Button>
    </div>
  </div>
);

const Step3: React.FC<StepProps & { coverageId: string }> = ({ onNext, onBack, coverageId }) => {
  const cover = coverOptions.find(c => c.id === coverageId);
  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--c-text-1)', marginBottom: 4 }}>Review & Confirm</div>
        <div style={{ fontSize: 13, color: 'var(--c-text-3)' }}>Verify all details before issuing the policy</div>
      </div>
      <div style={{ background: 'var(--c-bg)', borderRadius: 'var(--r-lg)', padding: '20px 24px', marginBottom: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          {[
            ['Registration', 'MX-1234-A'], ['Make & Model', 'Toyota Hilux 2.8'],
            ['Year', '2022'], ['Engine', '2800 cc'],
            ['Coverage', cover?.name], ['Sum Insured', 'MUR 850,000'],
            ['Start Date', '01 May 2026'], ['End Date', '30 Apr 2027'],
          ].map(([label, val]) => (
            <div key={label as string}>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--c-text-4)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 3 }}>{label}</div>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--c-text-1)' }}>{val}</div>
            </div>
          ))}
        </div>
      </div>
      <div style={{ background: 'var(--c-primary-50)', border: '1px solid var(--c-primary-100)', borderRadius: 'var(--r-lg)', padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--c-primary)' }}>Annual Premium</span>
        <span style={{ fontSize: 26, fontWeight: 800, color: 'var(--c-primary)' }}>MUR {cover?.price.toLocaleString()}</span>
      </div>
      <Alert message="This quote is valid for 30 days. Taxes & levies may apply." type="info" showIcon style={{ borderRadius: 8, marginBottom: 16 }} />
      <div className="quote-nav">
        <Button onClick={onBack} icon={<ArrowLeftOutlined />} style={{ borderRadius: 8, height: 40 }}>Back</Button>
        <Button onClick={onNext} style={{ borderRadius: 8, height: 40 }}>Save as Draft</Button>
        <Button type="primary" onClick={onNext} style={{ borderRadius: 8, height: 40, background: 'var(--c-emerald)', borderColor: 'var(--c-emerald)' }}>
          Issue Policy
        </Button>
      </div>
    </div>
  );
};

const Step4: React.FC = () => {
  const navigate = useNavigate();
  return (
    <div style={{ textAlign: 'center', padding: '40px 0' }}>
      <div style={{ fontSize: 64, marginBottom: 16 }}>🎉</div>
      <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--c-text-1)', marginBottom: 8 }}>Policy Issued Successfully!</div>
      <div style={{ fontSize: 14, color: 'var(--c-text-3)', marginBottom: 8 }}>Policy ID: <span style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--c-primary)' }}>MOT-1026</span></div>
      <div style={{ fontSize: 13, color: 'var(--c-text-3)', marginBottom: 32 }}>A confirmation has been sent to the policyholder's email.</div>
      <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
        <Button style={{ borderRadius: 8 }}>Download Certificate</Button>
        <Button type="primary" onClick={() => navigate('/motor')} style={{ borderRadius: 8 }}>Back to Motor Policies</Button>
      </div>
    </div>
  );
};

const QuoteFlow: React.FC = () => {
  const [step, setStep]           = useState(0);
  const [coverage, setCoverage]   = useState('comp');

  const next = () => setStep(s => s + 1);
  const back = () => setStep(s => s - 1);

  return (
    <>
      <div className="page-header">
        <div className="page-title">New Motor Quote</div>
        <div className="page-subtitle">Generate a motor insurance quote in 4 simple steps</div>
      </div>

      <div className="quote-shell">
        <Steps
          current={step}
          style={{ marginBottom: 32 }}
          items={[
            { title: 'Vehicle Details', icon: <CarOutlined /> },
            { title: 'Coverage',        icon: <SafetyCertificateOutlined /> },
            { title: 'Review',          icon: <CheckCircleFilled /> },
            { title: 'Done',            icon: <CheckCircleFilled /> },
          ]}
        />
        <div className="quote-step-card">
          {step === 0 && <Step1 onNext={next} />}
          {step === 1 && <Step2 onNext={next} onBack={back} selected={coverage} onSelect={setCoverage} />}
          {step === 2 && <Step3 onNext={next} onBack={back} coverageId={coverage} />}
          {step === 3 && <Step4 />}
        </div>
      </div>
    </>
  );
};

export default QuoteFlow;
