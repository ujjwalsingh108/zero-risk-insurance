import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Steps, Form, Input, Select, DatePicker, Button, Upload, Alert,
  InputNumber,
} from 'antd';
import {
  InboxOutlined, ArrowLeftOutlined, ArrowRightOutlined,
  CarOutlined, FileTextOutlined, UploadOutlined,
} from '@ant-design/icons';

const { Option } = Select;
const { TextArea } = Input;
const { Dragger } = Upload;

const FileClaim: React.FC = () => {
  const navigate = useNavigate();
  const [step, setStep]   = useState(0);
  const [loading, setLoading] = useState(false);

  const next = () => setStep(s => s + 1);
  const back = () => setStep(s => s - 1);

  const submit = () => {
    setLoading(true);
    setTimeout(() => { setLoading(false); setStep(3); }, 1500);
  };

  return (
    <>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/claims')} style={{ borderRadius: 8 }}>Back</Button>
          <div>
            <div className="page-title">File a New Claim</div>
            <div className="page-subtitle">Complete all steps to submit your insurance claim</div>
          </div>
        </div>
      </div>

      <div className="quote-shell">
        <Steps
          current={step}
          style={{ marginBottom: 32 }}
          items={[
            { title: 'Policy',    icon: <FileTextOutlined /> },
            { title: 'Incident',  icon: <CarOutlined /> },
            { title: 'Documents', icon: <UploadOutlined /> },
            { title: 'Submitted', icon: <FileTextOutlined /> },
          ]}
        />

        <div className="quote-step-card">
          {/* Step 0: Select Policy */}
          {step === 0 && (
            <div>
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>Select Policy</div>
                <div style={{ fontSize: 13, color: 'var(--c-text-3)' }}>Choose the policy against which you want to raise a claim</div>
              </div>
              <Form layout="vertical" requiredMark={false} size="large">
                <Form.Item label="Policy ID" name="policyId" rules={[{ required: true }]}>
                  <Select placeholder="Select or search your policy" showSearch>
                    <Option value="POL-2847">POL-2847 — Rajesh Patel — Motor Comprehensive</Option>
                    <Option value="NM-4401">NM-4401 — Marie Dupont — Property Building & Contents</Option>
                    <Option value="NM-4403">NM-4403 — Priya Ramkhelawon — Health Individual</Option>
                    <Option value="MOT-1022">MOT-1022 — Dev Boodhun — Motor Comprehensive</Option>
                  </Select>
                </Form.Item>
                <Form.Item label="Claim Type" name="claimType" rules={[{ required: true }]}>
                  <Select placeholder="What type of claim is this?">
                    <Option value="accident">Vehicle Accident</Option>
                    <Option value="theft">Theft / Attempted Theft</Option>
                    <Option value="fire">Fire Damage</Option>
                    <Option value="natural">Natural Disaster</Option>
                    <Option value="health">Medical / Hospitalisation</Option>
                    <Option value="property">Property Damage</Option>
                    <Option value="liability">Third Party Liability</Option>
                    <Option value="other">Other</Option>
                  </Select>
                </Form.Item>
              </Form>
              <div className="quote-nav">
                <Button type="primary" onClick={next} icon={<ArrowRightOutlined />} iconPosition="end" style={{ borderRadius: 8, height: 40 }}>
                  Continue
                </Button>
              </div>
            </div>
          )}

          {/* Step 1: Incident Details */}
          {step === 1 && (
            <div>
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>Incident Details</div>
                <div style={{ fontSize: 13, color: 'var(--c-text-3)' }}>Describe what happened and when</div>
              </div>
              <Form layout="vertical" requiredMark={false} size="large">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <Form.Item label="Date of Incident" name="incidentDate" rules={[{ required: true }]}>
                    <DatePicker style={{ width: '100%' }} />
                  </Form.Item>
                  <Form.Item label="Time of Incident" name="incidentTime">
                    <Input placeholder="e.g., 14:30" />
                  </Form.Item>
                </div>
                <Form.Item label="Location / Address" name="location" rules={[{ required: true }]}>
                  <Input placeholder="e.g., Curepipe Road, near Réduit roundabout" />
                </Form.Item>
                <Form.Item label="Description of Incident" name="description" rules={[{ required: true }]}>
                  <TextArea
                    rows={4}
                    placeholder="Please provide a detailed description of what happened, including all relevant circumstances…"
                    style={{ borderRadius: 8 }}
                  />
                </Form.Item>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <Form.Item label="Estimated Loss Amount (MUR)" name="estimatedLoss">
                    <InputNumber min={0} style={{ width: '100%' }} placeholder="85000" />
                  </Form.Item>
                  <Form.Item label="Police Report Number (if any)" name="policeRef">
                    <Input placeholder="e.g., PR/2026/04/12345" />
                  </Form.Item>
                </div>
                <Form.Item label="Third Party Involved?" name="thirdParty">
                  <Select defaultValue="no">
                    <Option value="no">No</Option>
                    <Option value="yes">Yes — provide details below</Option>
                  </Select>
                </Form.Item>
              </Form>
              <div className="quote-nav">
                <Button onClick={back} icon={<ArrowLeftOutlined />} style={{ borderRadius: 8, height: 40 }}>Back</Button>
                <Button type="primary" onClick={next} icon={<ArrowRightOutlined />} iconPosition="end" style={{ borderRadius: 8, height: 40 }}>
                  Continue
                </Button>
              </div>
            </div>
          )}

          {/* Step 2: Documents */}
          {step === 2 && (
            <div>
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>Supporting Documents</div>
                <div style={{ fontSize: 13, color: 'var(--c-text-3)' }}>Upload evidence and supporting materials for your claim</div>
              </div>
              <Alert
                message="Required documents for a Motor Accident claim"
                description="1. Completed claim form  2. Photos of damage  3. Police report (if applicable)  4. Repair estimate  5. NIC copy  6. Driving licence"
                type="info"
                showIcon
                style={{ borderRadius: 10, marginBottom: 20 }}
              />
              <Form layout="vertical" requiredMark={false}>
                <Form.Item>
                  <Dragger
                    multiple
                    accept=".pdf,.jpg,.jpeg,.png"
                    style={{ borderRadius: 12, borderColor: 'var(--c-border)' }}
                  >
                    <p style={{ fontSize: 32 }}><InboxOutlined style={{ color: 'var(--c-primary)' }} /></p>
                    <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--c-text-1)', marginBottom: 4 }}>Drop files here or click to upload</p>
                    <p style={{ fontSize: 12, color: 'var(--c-text-3)' }}>Accepts PDF, JPG, PNG · Max 10MB per file</p>
                  </Dragger>
                </Form.Item>
                <Form.Item label="Additional Notes" name="notes">
                  <Input.TextArea rows={3} placeholder="Any additional information…" style={{ borderRadius: 8 }} />
                </Form.Item>
              </Form>
              <div className="quote-nav">
                <Button onClick={back} icon={<ArrowLeftOutlined />} style={{ borderRadius: 8, height: 40 }}>Back</Button>
                <Button onClick={next} style={{ borderRadius: 8, height: 40 }}>Save Draft</Button>
                <Button
                  type="primary"
                  loading={loading}
                  onClick={submit}
                  style={{ borderRadius: 8, height: 40, background: 'var(--c-emerald)', borderColor: 'var(--c-emerald)' }}
                >
                  Submit Claim
                </Button>
              </div>
            </div>
          )}

          {/* Step 3: Success */}
          {step === 3 && (
            <div style={{ textAlign: 'center', padding: '40px 0' }}>
              <div style={{ fontSize: 60, marginBottom: 16 }}>✅</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--c-text-1)', marginBottom: 8 }}>Claim Submitted Successfully</div>
              <div style={{ fontSize: 14, color: 'var(--c-text-3)', marginBottom: 6 }}>
                Reference: <span style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--c-primary)' }}>CLM-0413</span>
              </div>
              <div style={{ fontSize: 13, color: 'var(--c-text-3)', marginBottom: 32, maxWidth: 400, margin: '8px auto 32px' }}>
                Your claim has been received and assigned to a claims handler. You'll receive an update via email within 2 business days.
              </div>
              <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
                <Button style={{ borderRadius: 8 }}>Download Claim Receipt</Button>
                <Button onClick={() => navigate('/claims/track')} style={{ borderRadius: 8 }}>Track Claim</Button>
                <Button type="primary" onClick={() => navigate('/claims')} style={{ borderRadius: 8 }}>All Claims</Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default FileClaim;
