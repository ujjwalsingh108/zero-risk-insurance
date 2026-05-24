import React from 'react';
import {
  Alert,
  Button,
  Col,
  Form,
  Input,
  Row,
  Select,
  Space,
} from 'antd';
import type { PolicyStatus, PolicyType, User } from '../../api/types';

export interface PolicyFormValues {
  policyNumber: string;
  type: PolicyType;
  status?: PolicyStatus;
  premiumAmount: number;
  coverageAmount: number;
  startDate: string;
  endDate: string;
  holderId: string;
  notes?: string;
}

interface PolicyFormProps {
  mode: 'create' | 'edit';
  loading: boolean;
  mobile: boolean;
  users: User[];
  initialValues?: Partial<PolicyFormValues>;
  error?: string | null;
  fieldErrors?: Record<string, string[]>;
  onCancel: () => void;
  onSubmit: (values: PolicyFormValues) => void;
}

const policyTypeOptions: PolicyType[] = ['AUTO', 'HOME', 'LIFE', 'HEALTH', 'COMMERCIAL'];
const policyStatusOptions: PolicyStatus[] = ['ACTIVE', 'EXPIRED', 'CANCELLED', 'PENDING'];
const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function parseDecimal(value: unknown): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    const parsed = Number(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

function decimalValidator(label: string) {
  return async (_: unknown, value: unknown) => {
    const num = parseDecimal(value);
    if (!(num > 0)) throw new Error(`${label} must be greater than 0`);
    if (!/^\d+(\.\d{1,2})?$/.test(String(value))) {
      throw new Error(`${label} must have at most 2 decimal places`);
    }
  };
}

const PolicyForm: React.FC<PolicyFormProps> = ({
  mode,
  loading,
  mobile,
  users,
  initialValues,
  error,
  fieldErrors = {},
  onCancel,
  onSubmit,
}) => {
  const [form] = Form.useForm<PolicyFormValues>();

  return (
    <Form<PolicyFormValues>
      form={form}
      layout="vertical"
      initialValues={{
        type: 'AUTO',
        status: 'PENDING',
        ...initialValues,
      }}
      onFinish={onSubmit}
    >
      {error && (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 12 }}
          message="Unable to save policy"
          description={error}
        />
      )}

      <Row gutter={[12, 0]}>
        <Col xs={24} md={12}>
          <Form.Item
            label="Policy Number"
            name="policyNumber"
            rules={[
              { required: true, message: 'Policy number is required' },
              { min: 6, message: 'Minimum 6 characters' },
              { max: 30, message: 'Maximum 30 characters' },
            ]}
            validateStatus={fieldErrors.policyNumber ? 'error' : undefined}
            help={fieldErrors.policyNumber?.[0]}
          >
            <Input placeholder="POL-2026-000123" maxLength={30} />
          </Form.Item>
        </Col>

        <Col xs={24} md={12}>
          <Form.Item label="Type" name="type" rules={[{ required: true, message: 'Policy type is required' }]}>
            <Select
              options={policyTypeOptions.map((item) => ({ label: item, value: item }))}
            />
          </Form.Item>
        </Col>

        {mode === 'edit' && (
          <Col xs={24} md={12}>
            <Form.Item label="Status" name="status" rules={[{ required: true, message: 'Status is required' }]}>
              <Select options={policyStatusOptions.map((item) => ({ label: item, value: item }))} />
            </Form.Item>
          </Col>
        )}

        <Col xs={24} md={12}>
          <Form.Item
            label="Premium Amount"
            name="premiumAmount"
            rules={[
              { required: true, message: 'Premium amount is required' },
              { validator: decimalValidator('Premium amount') },
            ]}
            validateStatus={fieldErrors.premiumAmount ? 'error' : undefined}
            help={fieldErrors.premiumAmount?.[0]}
          >
            <Input type="number" min={0} step="0.01" placeholder="1200.50" />
          </Form.Item>
        </Col>

        <Col xs={24} md={12}>
          <Form.Item
            label="Coverage Amount"
            name="coverageAmount"
            rules={[
              { required: true, message: 'Coverage amount is required' },
              { validator: decimalValidator('Coverage amount') },
            ]}
            validateStatus={fieldErrors.coverageAmount ? 'error' : undefined}
            help={fieldErrors.coverageAmount?.[0]}
          >
            <Input type="number" min={0} step="0.01" placeholder="500000.00" />
          </Form.Item>
        </Col>

        <Col xs={24} md={12}>
          <Form.Item
            label="Start Date"
            name="startDate"
            rules={[{ required: true, message: 'Start date is required' }]}
            validateStatus={fieldErrors.startDate ? 'error' : undefined}
            help={fieldErrors.startDate?.[0]}
          >
            <Input type="date" />
          </Form.Item>
        </Col>

        <Col xs={24} md={12}>
          <Form.Item
            label="End Date"
            name="endDate"
            dependencies={['startDate']}
            rules={[
              { required: true, message: 'End date is required' },
              ({ getFieldValue }) => ({
                validator: async (_rule, value) => {
                  const startDate = getFieldValue('startDate');
                  if (!value || !startDate) return;
                  if (new Date(value).getTime() < new Date(startDate).getTime()) {
                    throw new Error('End date must be on or after start date');
                  }
                },
              }),
            ]}
            validateStatus={fieldErrors.endDate ? 'error' : undefined}
            help={fieldErrors.endDate?.[0]}
          >
            <Input type="date" />
          </Form.Item>
        </Col>

        <Col xs={24}>
          <Form.Item
            label="Policy Holder"
            name="holderId"
            rules={[
              { required: true, message: 'Holder is required' },
              {
                validator: async (_rule, value?: string) => {
                  if (!value) return;
                  if (!uuidRegex.test(value.trim())) {
                    throw new Error('Holder ID must be a valid UUID');
                  }
                },
              },
            ]}
            validateStatus={fieldErrors.holderId ? 'error' : undefined}
            help={fieldErrors.holderId?.[0]}
          >
            <Select
              showSearch
              placeholder="Select holder"
              optionFilterProp="label"
              options={users.map((user) => ({
                value: user.id,
                label: `${user.firstName} ${user.lastName} (${user.email})`,
              }))}
            />
          </Form.Item>
        </Col>

        <Col xs={24}>
          <Form.Item
            label="Notes"
            name="notes"
            rules={[{ max: 500, message: 'Maximum 500 characters' }]}
            validateStatus={fieldErrors.notes ? 'error' : undefined}
            help={fieldErrors.notes?.[0]}
          >
            <Input.TextArea rows={4} maxLength={500} placeholder="Comprehensive auto policy" />
          </Form.Item>
        </Col>
      </Row>

      <Space style={{ width: '100%', justifyContent: 'flex-end' }} direction={mobile ? 'vertical' : 'horizontal'}>
        <Button onClick={onCancel} disabled={loading} style={mobile ? { width: '100%', minHeight: 44 } : undefined}>
          Cancel
        </Button>
        <Button
          type="primary"
          htmlType="submit"
          loading={loading}
          style={mobile ? { width: '100%', minHeight: 44 } : { minHeight: 44 }}
        >
          {mode === 'create' ? 'Create Policy' : 'Save Changes'}
        </Button>
      </Space>
    </Form>
  );
};

export default PolicyForm;
