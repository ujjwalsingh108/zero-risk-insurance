import React, { useEffect } from 'react';
import {
  Alert,
  Button,
  Drawer,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Typography,
} from 'antd';
import type { CreateUserPayload, UpdateUserPayload, User, UserRole } from '../../api/types';

export type UserFormMode = 'create' | 'edit';

interface UserFormProps {
  open: boolean;
  mobile: boolean;
  mode: UserFormMode;
  loading?: boolean;
  initialUser?: User | null;
  formError?: string | null;
  fieldErrors?: Record<string, string[]>;
  onCancel: () => void;
  onSubmit: (payload: CreateUserPayload | UpdateUserPayload) => void;
  onNoChanges?: () => void;
}

interface UserFormValues {
  email?: string;
  phone?: string;
  password?: string;
  firstName: string;
  lastName: string;
  role?: UserRole;
}

const roleOptions: Array<{ label: string; value: UserRole }> = [
  { label: 'Admin', value: 'ADMIN' },
  { label: 'Agent', value: 'AGENT' },
  { label: 'Customer', value: 'CUSTOMER' },
];

function normalizePhone(value?: string): string | null {
  const normalized = (value ?? '').trim();
  return normalized ? normalized : null;
}

const UserForm: React.FC<UserFormProps> = ({
  open,
  mobile,
  mode,
  loading = false,
  initialUser,
  formError,
  fieldErrors,
  onCancel,
  onSubmit,
  onNoChanges,
}) => {
  const [form] = Form.useForm<UserFormValues>();

  useEffect(() => {
    if (!open) return;

    if (mode === 'edit' && initialUser) {
      form.setFieldsValue({
        email: initialUser.email,
        firstName: initialUser.firstName,
        lastName: initialUser.lastName,
        phone: initialUser.phone ?? undefined,
        role: initialUser.role,
      });
      return;
    }

    form.resetFields();
  }, [form, initialUser, mode, open]);

  useEffect(() => {
    if (!fieldErrors) return;

    const entries = Object.entries(fieldErrors);
    if (!entries.length) return;

    form.setFields(
      entries.map(([name, errors]) => ({
        name: name as keyof UserFormValues,
        errors,
      })),
    );
  }, [fieldErrors, form]);

  const handleFinish = (values: UserFormValues) => {
    if (mode === 'create') {
      const payload: CreateUserPayload = {
        email: values.email!.trim(),
        password: values.password!,
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        role: values.role,
      };

      const phone = normalizePhone(values.phone);
      if (phone) payload.phone = phone;

      onSubmit(payload);
      return;
    }

    if (!initialUser) return;

    const payload: UpdateUserPayload = {};
    const firstName = values.firstName.trim();
    const lastName = values.lastName.trim();
    const phone = normalizePhone(values.phone);

    if (firstName !== initialUser.firstName) payload.firstName = firstName;
    if (lastName !== initialUser.lastName) payload.lastName = lastName;
    if (phone !== initialUser.phone) payload.phone = phone;
    if (values.role && values.role !== initialUser.role) payload.role = values.role;

    if (!Object.keys(payload).length) {
      onNoChanges?.();
      return;
    }

    onSubmit(payload);
  };

  const body = (
    <div>
      {formError && (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 16 }}
          message="Could not submit user form"
          description={formError}
        />
      )}

      <Form
        form={form}
        layout="vertical"
        onFinish={handleFinish}
        disabled={loading}
        requiredMark
      >
        <Form.Item<UserFormValues>
          label="First name"
          name="firstName"
          rules={[
            { required: true, whitespace: true, message: 'First name is required' },
            { min: 1, max: 100, message: 'First name must be between 1 and 100 characters' },
          ]}
          extra="Use legal first name."
        >
          <Input placeholder="Riya" maxLength={100} />
        </Form.Item>

        <Form.Item<UserFormValues>
          label="Last name"
          name="lastName"
          rules={[
            { required: true, whitespace: true, message: 'Last name is required' },
            { min: 1, max: 100, message: 'Last name must be between 1 and 100 characters' },
          ]}
          extra="Use legal last name."
        >
          <Input placeholder="Sharma" maxLength={100} />
        </Form.Item>

        <Form.Item<UserFormValues>
          label="Email"
          name="email"
          rules={mode === 'create'
            ? [
              { required: true, message: 'Email is required' },
              { type: 'email', message: 'Enter a valid email address' },
            ]
            : undefined}
          extra={mode === 'create' ? 'Primary login identifier for the user.' : 'Email cannot be changed from this form.'}
        >
          <Input type="email" placeholder="agent1@example.com" disabled={mode === 'edit'} />
        </Form.Item>

        {mode === 'create' && (
          <Form.Item<UserFormValues>
            label="Password"
            name="password"
            rules={[
              { required: true, message: 'Password is required' },
              { min: 8, max: 72, message: 'Password must be between 8 and 72 characters' },
            ]}
            extra="Minimum 8 characters."
          >
            <Input.Password placeholder="StrongPass@123" maxLength={72} />
          </Form.Item>
        )}

        <Form.Item<UserFormValues>
          label="Phone"
          name="phone"
          rules={[
            {
              validator: (_, value: string | undefined) => {
                const size = (value ?? '').trim().length;
                if (!size) return Promise.resolve();
                if (size < 8 || size > 20) {
                  return Promise.reject(new Error('Phone number must be between 8 and 20 characters'));
                }
                return Promise.resolve();
              },
            },
          ]}
          extra="Optional. Include country code if needed."
        >
          <Input placeholder="23051234567" maxLength={20} />
        </Form.Item>

        <Form.Item<UserFormValues>
          label="Role"
          name="role"
          extra="Optional. Defaults to backend role policy if not selected."
        >
          <Select allowClear options={roleOptions} placeholder="Select role" />
        </Form.Item>

        {!mobile && (
          <Form.Item style={{ marginBottom: 0 }}>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={onCancel}>Cancel</Button>
              <Button type="primary" htmlType="submit" loading={loading}>
                {mode === 'create' ? 'Create user' : 'Save changes'}
              </Button>
            </Space>
          </Form.Item>
        )}
      </Form>
    </div>
  );

  const title = mode === 'create' ? 'Create User' : 'Edit User';
  const actionText = mode === 'create' ? 'Create user' : 'Save changes';

  if (mobile) {
    return (
      <Drawer
        open={open}
        title={title}
        placement="right"
        width="100%"
        destroyOnClose
        onClose={onCancel}
        extra={<Typography.Text type="secondary">Admin onboarding flow</Typography.Text>}
        footer={(
          <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
            <Button onClick={onCancel}>Cancel</Button>
            <Button type="primary" loading={loading} onClick={() => form.submit()}>
              {actionText}
            </Button>
          </Space>
        )}
      >
        {body}
      </Drawer>
    );
  }

  return (
    <Modal
      open={open}
      title={title}
      onCancel={onCancel}
      footer={null}
      destroyOnHidden
      width={640}
      maskClosable={!loading}
    >
      {body}
    </Modal>
  );
};

export default UserForm;
