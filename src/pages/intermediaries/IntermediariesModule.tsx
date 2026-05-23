import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  Divider,
  Form,
  Input,
  InputNumber,
  Popconfirm,
  Row,
  Select,
  Space,
  Steps,
  Statistic,
  Table,
  Tabs,
  Tag,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  ApartmentOutlined,
  BarChartOutlined,
  ReloadOutlined,
  RetweetOutlined,
  SaveOutlined,
  UserSwitchOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { ApiError } from '../../api/client';
import {
  createIntermediary,
  createIntermediaryCommission,
  createIntermediaryLicense,
  createIntermediaryTransfer,
  fetchIntermediaries,
  fetchIntermediaryActiveCommissions,
  fetchIntermediaryCommissionHistory,
  fetchIntermediaryCommissionReport,
  fetchIntermediaryLicenses,
  fetchIntermediaryPortfolioPolicies,
  fetchIntermediaryPortfolioSummary,
  fetchIntermediaryTransfers,
  updateIntermediary,
  updateIntermediaryStatus,
} from '../../api/intermediaries';
import type {
  CreateIntermediaryPayload,
  CreateIntermediaryCommissionPayload,
  CreateIntermediaryLicensePayload,
  CreatePortfolioTransferPayload,
  InsuranceBusinessClass,
  Intermediary,
  IntermediaryCommissionRate,
  IntermediaryCommissionStatementRow,
  IntermediaryLicense,
  IntermediaryPortfolioPolicy,
  IntermediaryPortfolioSummary,
  IntermediaryStatus,
  IntermediaryType,
  PolicyStatus,
  PortfolioTransferRecord,
  TransferScope,
} from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import ProtectedAction from '../../auth/ProtectedAction';

const { Text, Title } = Typography;

const intermediaryTypeOptions: IntermediaryType[] = ['BROKER', 'AGENT'];
const intermediaryStatusOptions: IntermediaryStatus[] = ['ACTIVE', 'INACTIVE', 'SUSPENDED', 'PENDING_APPROVAL'];
const businessClassOptions: InsuranceBusinessClass[] = [
  'MOTOR',
  'FIRE',
  'ENGINEERING',
  'MARINE',
  'HEALTH',
  'TRAVEL',
  'PROPERTY',
  'COMMERCIAL',
];
const transferScopeOptions: TransferScope[] = ['POLICY_ONLY', 'CLIENT_AND_POLICY'];
const policyStatusFilters: Array<'ALL' | PolicyStatus> = ['ALL', 'ACTIVE', 'EXPIRED', 'CANCELLED', 'PENDING'];

const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

interface OnboardingFormValues {
  code: string;
  type: IntermediaryType;
  status: IntermediaryStatus;
  legalName: string;
  displayName: string;
  fscNumber?: string;
  registrationNumber?: string;
  taxId?: string;
  contactEmail?: string;
  contactPhone?: string;
  region?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  country?: string;
  userId?: string;
  metadataJson?: string;
}

interface TransferFormValues {
  sourceIntermediaryId: string;
  targetIntermediaryId: string;
  transferScope: TransferScope;
  policyIds: string[];
  clientReferencesJson?: string;
  notes?: string;
}

interface IntermediariesModuleProps {
  defaultTab?: string;
}

const toNumber = (value: number | string) => {
  if (typeof value === 'number') return value;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? 0 : parsed;
};

function toCsv(rows: Array<Record<string, unknown>>) {
  if (rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const escaped = (value: unknown) => {
    const text = String(value ?? '');
    if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
    return text;
  };
  const lines = [headers.join(',')];
  for (const row of rows) {
    lines.push(headers.map((header) => escaped(row[header])).join(','));
  }
  return lines.join('\n');
}

function downloadCsv(filename: string, rows: Array<Record<string, unknown>>) {
  const csv = toCsv(rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

const IntermediariesModule: React.FC<IntermediariesModuleProps> = ({ defaultTab = 'directory' }) => {
  const navigate = useNavigate();
  const { can } = useAuth();

  const [activeTab, setActiveTab] = useState(defaultTab);
  const [onboardingStep, setOnboardingStep] = useState(0);
  const [directoryLoading, setDirectoryLoading] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [directory, setDirectory] = useState<Intermediary[]>([]);
  const [selectedIntermediaryId, setSelectedIntermediaryId] = useState<string>();
  const [editingIntermediaryId, setEditingIntermediaryId] = useState<string>();
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [directorySearch, setDirectorySearch] = useState('');
  const [directoryTypeFilter, setDirectoryTypeFilter] = useState<IntermediaryType | undefined>();
  const [directoryStatusFilter, setDirectoryStatusFilter] = useState<IntermediaryStatus | undefined>();
  const [directoryRegionFilter, setDirectoryRegionFilter] = useState('');

  const [licenses, setLicenses] = useState<IntermediaryLicense[]>([]);
  const [activeCommissions, setActiveCommissions] = useState<IntermediaryCommissionRate[]>([]);
  const [commissionHistory, setCommissionHistory] = useState<IntermediaryCommissionRate[]>([]);
  const [portfolioSummary, setPortfolioSummary] = useState<IntermediaryPortfolioSummary | null>(null);
  const [portfolioPolicies, setPortfolioPolicies] = useState<IntermediaryPortfolioPolicy[]>([]);
  const [commissionStatementRows, setCommissionStatementRows] = useState<IntermediaryCommissionStatementRow[]>([]);
  const [commissionStatementTotal, setCommissionStatementTotal] = useState(0);
  const [transfers, setTransfers] = useState<PortfolioTransferRecord[]>([]);

  const [portfolioPolicyStatus, setPortfolioPolicyStatus] = useState<'ALL' | PolicyStatus>('ALL');
  const [portfolioPolicySearch, setPortfolioPolicySearch] = useState('');
  const [commissionHistoryClass, setCommissionHistoryClass] = useState<InsuranceBusinessClass | undefined>();

  const [onboardingForm] = Form.useForm<OnboardingFormValues>();
  const [licenseForm] = Form.useForm<CreateIntermediaryLicensePayload>();
  const [commissionForm] = Form.useForm<CreateIntermediaryCommissionPayload>();
  const [transferForm] = Form.useForm<TransferFormValues>();

  const selectedIntermediary = useMemo(
    () => directory.find((item) => item.id === selectedIntermediaryId),
    [directory, selectedIntermediaryId],
  );

  const hasModuleAccess = can('INTERMEDIARIES', 'READ')
    || can('COMMISSIONS', 'READ')
    || can('REPORTS', 'READ')
    || can('PORTFOLIO_TRANSFERS', 'READ')
    || can('PORTFOLIO_TRANSFERS', 'MANAGE');

  const handleApiError = (error: unknown, fallback = 'Request failed') => {
    if (error instanceof ApiError) {
      if (error.status === 401) {
        navigate('/login');
        return;
      }

      if (error.status === 404) {
        message.warning('Entity not found');
        return;
      }

      if (error.status === 409) {
        message.error('Duplicate intermediary code detected');
        return;
      }

      if (error.status === 403) {
        message.error(error.message || 'Permission denied');
        return;
      }

      message.error(error.message || fallback);
      return;
    }

    message.error(fallback);
  };

  const loadDirectory = async () => {
    if (!can('INTERMEDIARIES', 'READ')) return;
    setDirectoryLoading(true);
    setGlobalError(null);
    try {
      const list = await fetchIntermediaries({
        search: directorySearch || undefined,
        type: directoryTypeFilter,
        status: directoryStatusFilter,
        region: directoryRegionFilter || undefined,
      });
      setDirectory(list);
      setSelectedIntermediaryId((prev) => prev ?? list[0]?.id);
    } catch (error) {
      setGlobalError(error instanceof Error ? error.message : 'Unable to load intermediaries');
      handleApiError(error, 'Unable to load intermediaries');
    } finally {
      setDirectoryLoading(false);
    }
  };

  const loadTransfers = async () => {
    if (!can('PORTFOLIO_TRANSFERS', 'READ')) return;
    try {
      const rows = await fetchIntermediaryTransfers({
        sourceIntermediaryId: selectedIntermediaryId,
      });
      setTransfers(rows);
    } catch (error) {
      handleApiError(error, 'Unable to load transfer audits');
    }
  };

  const loadIntermediaryDetails = async (intermediaryId: string) => {
    setDetailsLoading(true);
    try {
      const tasks: Array<Promise<unknown>> = [];

      if (can('INTERMEDIARIES', 'READ')) {
        tasks.push(fetchIntermediaryLicenses(intermediaryId).then(setLicenses));
      }

      if (can('COMMISSIONS', 'READ')) {
        tasks.push(fetchIntermediaryActiveCommissions(intermediaryId).then(setActiveCommissions));
        tasks.push(fetchIntermediaryCommissionHistory(intermediaryId, commissionHistoryClass).then(setCommissionHistory));
      }

      if (can('REPORTS', 'READ')) {
        tasks.push(fetchIntermediaryPortfolioSummary(intermediaryId).then(setPortfolioSummary));
        tasks.push(fetchIntermediaryPortfolioPolicies(intermediaryId, {
          status: portfolioPolicyStatus === 'ALL' ? undefined : portfolioPolicyStatus,
          search: portfolioPolicySearch || undefined,
        }).then(setPortfolioPolicies));
        tasks.push(
          fetchIntermediaryCommissionReport(intermediaryId).then((report) => {
            setCommissionStatementRows(report.rows);
            setCommissionStatementTotal(report.totalEstimatedCommission);
          }),
        );
      }

      await Promise.all(tasks);
    } catch (error) {
      handleApiError(error, 'Unable to load intermediary details');
    } finally {
      setDetailsLoading(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadDirectory();
      void loadTransfers();
    }, 0);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedIntermediaryId) return;

    const timer = window.setTimeout(() => {
      void loadIntermediaryDetails(selectedIntermediaryId);
    }, 0);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedIntermediaryId, commissionHistoryClass, portfolioPolicyStatus]);

  const onSearchDirectory = () => {
    void loadDirectory();
  };

  const parseMetadata = (metadataJson?: string) => {
    if (!metadataJson?.trim()) return undefined;
    return JSON.parse(metadataJson) as Record<string, unknown>;
  };

  const onCreateOrUpdateIntermediary = async (saveAsDraft: boolean) => {
    try {
      const values = await onboardingForm.validateFields();
      const payload: CreateIntermediaryPayload = {
        ...values,
        status: saveAsDraft ? 'PENDING_APPROVAL' : values.status,
        metadata: parseMetadata(values.metadataJson),
      };

      if (editingIntermediaryId) {
        await updateIntermediary(editingIntermediaryId, payload);
        message.success(saveAsDraft ? 'Draft saved' : 'Intermediary updated');
      } else {
        const created = await createIntermediary(payload);
        setEditingIntermediaryId(created.id);
        setSelectedIntermediaryId(created.id);
        message.success(saveAsDraft ? 'Draft saved as new intermediary' : 'Intermediary created');
      }

      await loadDirectory();
    } catch (error) {
      if (error instanceof SyntaxError) {
        message.error('metadata must be valid JSON');
        return;
      }
      handleApiError(error, saveAsDraft ? 'Unable to save draft' : 'Unable to save intermediary');
    }
  };

  const onEditFromDirectory = (item: Intermediary) => {
    setOnboardingStep(0);
    setEditingIntermediaryId(item.id);
    setSelectedIntermediaryId(item.id);
    onboardingForm.setFieldsValue({
      code: item.code,
      type: item.type,
      status: item.status,
      legalName: item.legalName,
      displayName: item.displayName,
      fscNumber: item.fscNumber ?? undefined,
      registrationNumber: item.registrationNumber ?? undefined,
      taxId: item.taxId ?? undefined,
      contactEmail: item.contactEmail ?? undefined,
      contactPhone: item.contactPhone ?? undefined,
      region: item.region ?? undefined,
      addressLine1: item.addressLine1 ?? undefined,
      addressLine2: item.addressLine2 ?? undefined,
      city: item.city ?? undefined,
      country: item.country ?? undefined,
      userId: item.userId ?? undefined,
      metadataJson: item.metadata ? JSON.stringify(item.metadata, null, 2) : undefined,
    });
    setActiveTab('onboarding');
  };

  const nextOnboardingStep = async () => {
    if (onboardingStep === 0) {
      try {
        await onboardingForm.validateFields([
          'code',
          'type',
          'legalName',
          'displayName',
          'contactEmail',
          'userId',
        ]);
      } catch {
        return;
      }
    }

    setOnboardingStep((prev) => Math.min(prev + 1, 2));
  };

  const prevOnboardingStep = () => {
    setOnboardingStep((prev) => Math.max(prev - 1, 0));
  };

  const onStatusChange = async (item: Intermediary, status: IntermediaryStatus) => {
    try {
      await updateIntermediaryStatus(item.id, {
        status,
        reason: `Status changed from UI to ${status}`,
      });
      message.success(`Status updated to ${status}`);
      await loadDirectory();
    } catch (error) {
      handleApiError(error, 'Unable to update status');
    }
  };

  const onCreateLicense = async () => {
    if (!selectedIntermediaryId) {
      message.warning('Select an intermediary first');
      return;
    }

    try {
      const values = await licenseForm.validateFields();
      await createIntermediaryLicense(selectedIntermediaryId, values);
      message.success('License added');
      licenseForm.resetFields();
      await loadIntermediaryDetails(selectedIntermediaryId);
    } catch (error) {
      handleApiError(error, 'Unable to add license');
    }
  };

  const onCreateCommission = async () => {
    if (!selectedIntermediaryId) {
      message.warning('Select an intermediary first');
      return;
    }

    try {
      const values = await commissionForm.validateFields();
      await createIntermediaryCommission(selectedIntermediaryId, values);
      message.success('Commission rate added');
      commissionForm.resetFields();
      await loadIntermediaryDetails(selectedIntermediaryId);
    } catch (error) {
      handleApiError(error, 'Unable to add commission');
    }
  };

  const onCreateTransfer = async () => {
    try {
      const values = await transferForm.validateFields();
      const payload: CreatePortfolioTransferPayload = {
        sourceIntermediaryId: values.sourceIntermediaryId,
        targetIntermediaryId: values.targetIntermediaryId,
        transferScope: values.transferScope,
        policyIds: values.policyIds,
        clientReferences: values.clientReferencesJson?.trim()
          ? JSON.parse(values.clientReferencesJson)
          : undefined,
        notes: values.notes,
      };

      const result = await createIntermediaryTransfer(payload);
      message.success(`Transfer executed. ${result.itemsTransferred} items transferred.`);
      transferForm.resetFields();
      await loadTransfers();
    } catch (error) {
      if (error instanceof SyntaxError) {
        message.error('clientReferences must be valid JSON');
        return;
      }
      handleApiError(error, 'Unable to transfer portfolio');
    }
  };

  const directoryColumns: ColumnsType<Intermediary> = [
    {
      title: 'Code',
      dataIndex: 'code',
      key: 'code',
      render: (_, row) => (
        <Button type="link" onClick={() => setSelectedIntermediaryId(row.id)}>
          {row.code}
        </Button>
      ),
    },
    { title: 'Display Name', dataIndex: 'displayName', key: 'displayName' },
    { title: 'Type', dataIndex: 'type', key: 'type', render: (value: IntermediaryType) => <Tag>{value}</Tag> },
    { title: 'Region', dataIndex: 'region', key: 'region', render: (value?: string) => value || '-' },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (value: IntermediaryStatus) => (
        <Tag color={value === 'ACTIVE' ? 'green' : value === 'PENDING_APPROVAL' ? 'orange' : 'default'}>{value}</Tag>
      ),
    },
    {
      title: 'Quick Actions',
      key: 'actions',
      render: (_, row) => (
        <Space wrap>
          <Button size="small" onClick={() => { setSelectedIntermediaryId(row.id); setActiveTab('portfolio'); }}>
            View
          </Button>
          <ProtectedAction resource="INTERMEDIARIES" action="UPDATE" mode="disable">
            <Button size="small" onClick={() => onEditFromDirectory(row)}>Edit</Button>
          </ProtectedAction>
          <ProtectedAction resource="INTERMEDIARIES" action="UPDATE" mode="hide">
            <Popconfirm
              title="Set intermediary ACTIVE?"
              onConfirm={() => void onStatusChange(row, 'ACTIVE')}
            >
              <Button size="small">Activate</Button>
            </Popconfirm>
          </ProtectedAction>
          <ProtectedAction resource="INTERMEDIARIES" action="UPDATE" mode="hide">
            <Popconfirm
              title="Set intermediary SUSPENDED?"
              onConfirm={() => void onStatusChange(row, 'SUSPENDED')}
            >
              <Button size="small" danger>Suspend</Button>
            </Popconfirm>
          </ProtectedAction>
        </Space>
      ),
    },
  ];

  const licensesColumns: ColumnsType<IntermediaryLicense> = [
    { title: 'Document', dataIndex: 'documentName', key: 'documentName' },
    { title: 'Type', dataIndex: 'documentType', key: 'documentType' },
    { title: 'Issue Date', dataIndex: 'issueDate', key: 'issueDate' },
    { title: 'Expiry Date', dataIndex: 'expiryDate', key: 'expiryDate' },
    {
      title: 'Verified',
      dataIndex: 'isVerified',
      key: 'isVerified',
      render: (value: boolean) => <Tag color={value ? 'green' : 'default'}>{value ? 'YES' : 'NO'}</Tag>,
    },
  ];

  const commissionColumns: ColumnsType<IntermediaryCommissionRate> = [
    { title: 'Business Class', dataIndex: 'businessClass', key: 'businessClass' },
    { title: 'Commission %', dataIndex: 'commissionPercent', key: 'commissionPercent' },
    { title: 'Effective Date', dataIndex: 'effectiveDate', key: 'effectiveDate' },
    {
      title: 'Active',
      dataIndex: 'isActive',
      key: 'isActive',
      render: (value: boolean) => <Tag color={value ? 'green' : 'default'}>{value ? 'ACTIVE' : 'INACTIVE'}</Tag>,
    },
  ];

  const portfolioPolicyColumns: ColumnsType<IntermediaryPortfolioPolicy> = [
    { title: 'Policy Number', dataIndex: 'policyNumber', key: 'policyNumber' },
    {
      title: 'Holder',
      key: 'holder',
      render: (_, row) => `${row.holder.firstName} ${row.holder.lastName}`,
    },
    {
      title: 'Premium',
      dataIndex: 'premiumAmount',
      key: 'premiumAmount',
      render: (value: number | string) => toNumber(value).toLocaleString('en-US', { style: 'currency', currency: 'MUR' }),
    },
    {
      title: 'Exposure',
      dataIndex: 'coverageAmount',
      key: 'coverageAmount',
      render: (value: number | string) => toNumber(value).toLocaleString('en-US', { style: 'currency', currency: 'MUR' }),
    },
    { title: 'Status', dataIndex: 'status', key: 'status', render: (value: PolicyStatus) => <Tag>{value}</Tag> },
  ];

  const commissionStatementColumns: ColumnsType<IntermediaryCommissionStatementRow> = [
    { title: 'Policy', dataIndex: 'policyNumber', key: 'policyNumber' },
    { title: 'Class', dataIndex: 'businessClass', key: 'businessClass' },
    {
      title: 'Premium',
      dataIndex: 'premiumAmount',
      key: 'premiumAmount',
      render: (value: number) => value.toLocaleString('en-US', { style: 'currency', currency: 'MUR' }),
    },
    {
      title: 'Rate %',
      dataIndex: 'commissionPercent',
      key: 'commissionPercent',
    },
    {
      title: 'Estimated Commission',
      dataIndex: 'estimatedCommission',
      key: 'estimatedCommission',
      render: (value: number) => value.toLocaleString('en-US', { style: 'currency', currency: 'MUR' }),
    },
    { title: 'Statement Date', dataIndex: 'statementDate', key: 'statementDate' },
  ];

  const transferColumns: ColumnsType<PortfolioTransferRecord> = [
    { title: 'Transfer ID', dataIndex: 'id', key: 'id' },
    { title: 'Source', dataIndex: 'sourceIntermediaryId', key: 'sourceIntermediaryId' },
    { title: 'Target', dataIndex: 'targetIntermediaryId', key: 'targetIntermediaryId' },
    { title: 'Scope', dataIndex: 'transferScope', key: 'transferScope' },
    {
      title: 'Items',
      key: 'items',
      render: (_, row) => row.policyIds.length,
    },
    { title: 'Created At', dataIndex: 'createdAt', key: 'createdAt' },
  ];

  if (!hasModuleAccess) {
    return (
      <Alert
        type="warning"
        showIcon
        message="You do not have permission to access Insurance Intermediaries module"
      />
    );
  }

  return (
    <div className="intermediaries-page">
      <div className="page-header-row">
        <div>
          <Title level={3} style={{ marginBottom: 2 }}>
            <ApartmentOutlined /> Insurance Intermediaries
          </Title>
          <div className="page-subtitle">
            Onboarding, directory, commissions, portfolio, transfers, reports, and audit views
          </div>
          {selectedIntermediary && (
            <Text type="secondary">
              Selected intermediary: {selectedIntermediary.displayName} ({selectedIntermediary.code})
            </Text>
          )}
        </div>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={() => { void loadDirectory(); void loadTransfers(); }}>
            Refresh
          </Button>
        </Space>
      </div>

      {globalError && <Alert type="error" showIcon style={{ marginBottom: 12 }} message={globalError} />}

      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={[
          {
            key: 'directory',
            label: 'Directory',
            children: (
              <Space direction="vertical" size={14} style={{ width: '100%' }}>
                <Card className="section-card">
                  <Row gutter={12}>
                    <Col xs={24} md={8}>
                      <Input
                        placeholder="Search by name/code"
                        value={directorySearch}
                        onChange={(event) => setDirectorySearch(event.target.value)}
                      />
                    </Col>
                    <Col xs={24} md={5}>
                      <Select
                        allowClear
                        placeholder="Type"
                        value={directoryTypeFilter}
                        onChange={setDirectoryTypeFilter}
                        style={{ width: '100%' }}
                        options={intermediaryTypeOptions.map((item) => ({ label: item, value: item }))}
                      />
                    </Col>
                    <Col xs={24} md={5}>
                      <Select
                        allowClear
                        placeholder="Status"
                        value={directoryStatusFilter}
                        onChange={setDirectoryStatusFilter}
                        style={{ width: '100%' }}
                        options={intermediaryStatusOptions.map((item) => ({ label: item, value: item }))}
                      />
                    </Col>
                    <Col xs={24} md={4}>
                      <Input
                        placeholder="Region"
                        value={directoryRegionFilter}
                        onChange={(event) => setDirectoryRegionFilter(event.target.value)}
                      />
                    </Col>
                    <Col xs={24} md={2}>
                      <Button type="primary" block onClick={onSearchDirectory}>Search</Button>
                    </Col>
                  </Row>
                </Card>

                <Card className="section-card" styles={{ body: { padding: 0 } }}>
                  <Table
                    rowKey="id"
                    loading={directoryLoading}
                    dataSource={directory}
                    columns={directoryColumns}
                    scroll={{ x: 'max-content' }}
                  />
                </Card>
              </Space>
            ),
          },
          {
            key: 'onboarding',
            label: 'Identity & Registration',
            children: (
              <Space direction="vertical" size={14} style={{ width: '100%' }}>
                <Card className="section-card">
                  <Steps
                    current={onboardingStep}
                    items={[
                      { title: 'Identity & Registration', description: 'Core identity and contact profile' },
                      { title: 'Licensing Docs', description: 'Attach and verify license documents' },
                      { title: 'Operational Status', description: 'Set operational state and save' },
                    ]}
                  />

                  <Divider style={{ marginTop: 16 }} />

                  <Form<OnboardingFormValues> layout="vertical" form={onboardingForm}>
                    {onboardingStep === 0 && (
                      <>
                        <Row gutter={12}>
                          <Col xs={24} md={6}>
                            <Form.Item name="code" label="Code" rules={[{ required: true, message: 'Code is required' }]}>
                              <Input placeholder="BRK-0001" />
                            </Form.Item>
                          </Col>
                          <Col xs={24} md={6}>
                            <Form.Item name="type" label="Type" rules={[{ required: true, message: 'Type is required' }]}>
                              <Select options={intermediaryTypeOptions.map((item) => ({ label: item, value: item }))} />
                            </Form.Item>
                          </Col>
                          <Col xs={24} md={6}>
                            <Form.Item
                              name="userId"
                              label="Linked User ID"
                              rules={[{ pattern: uuidRegex, message: 'Must be a UUID' }]}
                            >
                              <Input placeholder="optional-user-uuid" />
                            </Form.Item>
                          </Col>
                          <Col xs={24} md={6}>
                            <Form.Item name="fscNumber" label="FSC Number">
                              <Input placeholder="FSC-88922" />
                            </Form.Item>
                          </Col>
                        </Row>

                        <Row gutter={12}>
                          <Col xs={24} md={8}>
                            <Form.Item name="legalName" label="Legal Name" rules={[{ required: true, message: 'Legal name is required' }]}>
                              <Input placeholder="Oceanic Brokers Ltd" />
                            </Form.Item>
                          </Col>
                          <Col xs={24} md={8}>
                            <Form.Item name="displayName" label="Display Name" rules={[{ required: true, message: 'Display name is required' }]}>
                              <Input placeholder="Oceanic Brokers" />
                            </Form.Item>
                          </Col>
                          <Col xs={24} md={8}>
                            <Form.Item name="registrationNumber" label="Registration Number">
                              <Input />
                            </Form.Item>
                          </Col>
                        </Row>

                        <Row gutter={12}>
                          <Col xs={24} md={6}>
                            <Form.Item name="taxId" label="Tax ID">
                              <Input />
                            </Form.Item>
                          </Col>
                          <Col xs={24} md={6}>
                            <Form.Item name="contactEmail" label="Contact Email" rules={[{ type: 'email', message: 'Invalid email format' }]}>
                              <Input />
                            </Form.Item>
                          </Col>
                          <Col xs={24} md={6}>
                            <Form.Item name="contactPhone" label="Contact Phone">
                              <Input />
                            </Form.Item>
                          </Col>
                          <Col xs={24} md={6}>
                            <Form.Item name="region" label="Region"><Input /></Form.Item>
                          </Col>
                        </Row>

                        <Row gutter={12}>
                          <Col xs={24} md={6}>
                            <Form.Item name="city" label="City"><Input /></Form.Item>
                          </Col>
                          <Col xs={24} md={6}>
                            <Form.Item name="country" label="Country"><Input /></Form.Item>
                          </Col>
                          <Col xs={24} md={6}>
                            <Form.Item name="addressLine1" label="Address Line 1"><Input /></Form.Item>
                          </Col>
                          <Col xs={24} md={6}>
                            <Form.Item name="addressLine2" label="Address Line 2"><Input /></Form.Item>
                          </Col>
                        </Row>

                        <Space wrap>
                          <ProtectedAction resource="INTERMEDIARIES" action="UPDATE" mode="disable">
                            <Button icon={<SaveOutlined />} onClick={() => void onCreateOrUpdateIntermediary(true)}>
                              Save Draft
                            </Button>
                          </ProtectedAction>
                          <Button type="primary" onClick={() => void nextOnboardingStep()}>
                            Next: Licensing Docs
                          </Button>
                        </Space>
                      </>
                    )}

                    {onboardingStep === 1 && (
                      <>
                        <Alert
                          type="info"
                          showIcon
                          style={{ marginBottom: 12 }}
                          message="Add one or more license records. You can continue without adding documents and return later."
                        />

                        <Form<CreateIntermediaryLicensePayload> layout="vertical" form={licenseForm} component={false}>
                          <Row gutter={12}>
                            <Col xs={24} md={6}>
                              <Form.Item name="documentName" label="Document Name" rules={[{ required: true }]}>
                                <Input />
                              </Form.Item>
                            </Col>
                            <Col xs={24} md={4}>
                              <Form.Item name="documentType" label="Document Type" rules={[{ required: true }]}>
                                <Input placeholder="FSC_LICENSE" />
                              </Form.Item>
                            </Col>
                            <Col xs={24} md={6}>
                              <Form.Item name="fileUrl" label="File URL" rules={[{ required: true, type: 'url' }]}>
                                <Input />
                              </Form.Item>
                            </Col>
                            <Col xs={24} md={3}>
                              <Form.Item name="issueDate" label="Issue Date" rules={[{ required: true }]}>
                                <Input type="date" />
                              </Form.Item>
                            </Col>
                            <Col xs={24} md={3}>
                              <Form.Item name="expiryDate" label="Expiry Date" rules={[{ required: true }]}>
                                <Input type="date" />
                              </Form.Item>
                            </Col>
                            <Col xs={24} md={2}>
                              <Form.Item name="isVerified" label="Verified" initialValue={false}>
                                <Select options={[{ label: 'Yes', value: true }, { label: 'No', value: false }]} />
                              </Form.Item>
                            </Col>
                          </Row>
                          <ProtectedAction resource="INTERMEDIARIES" action="UPDATE" mode="disable">
                            <Button onClick={() => void onCreateLicense()} icon={<UserSwitchOutlined />}>Add License</Button>
                          </ProtectedAction>
                        </Form>

                        <Divider />

                        <Table
                          rowKey="id"
                          dataSource={licenses}
                          columns={licensesColumns}
                          loading={detailsLoading}
                          scroll={{ x: 'max-content' }}
                        />

                        <Space wrap style={{ marginTop: 12 }}>
                          <Button onClick={prevOnboardingStep}>Back</Button>
                          <Button type="primary" onClick={() => void nextOnboardingStep()}>
                            Next: Operational Status
                          </Button>
                        </Space>
                      </>
                    )}

                    {onboardingStep === 2 && (
                      <>
                        <Row gutter={12}>
                          <Col xs={24} md={8}>
                            <Form.Item name="status" label="Operational Status" rules={[{ required: true, message: 'Status is required' }]}>
                              <Select options={intermediaryStatusOptions.map((item) => ({ label: item, value: item }))} />
                            </Form.Item>
                          </Col>
                          <Col xs={24} md={16}>
                            <Form.Item name="metadataJson" label="Metadata JSON">
                              <Input.TextArea rows={3} placeholder='{"channel":"direct","notes":"priority partner"}' />
                            </Form.Item>
                          </Col>
                        </Row>

                        <Space wrap>
                          <Button onClick={prevOnboardingStep}>Back</Button>
                          <ProtectedAction resource="INTERMEDIARIES" action="CREATE" mode="disable">
                            <Button type="primary" onClick={() => void onCreateOrUpdateIntermediary(false)}>
                              {editingIntermediaryId ? 'Update Intermediary' : 'Create Intermediary'}
                            </Button>
                          </ProtectedAction>
                          <ProtectedAction resource="INTERMEDIARIES" action="UPDATE" mode="disable">
                            <Button icon={<SaveOutlined />} onClick={() => void onCreateOrUpdateIntermediary(true)}>
                              Save Draft (PATCH)
                            </Button>
                          </ProtectedAction>
                        </Space>
                      </>
                    )}
                  </Form>
                </Card>
              </Space>
            ),
          },
          {
            key: 'commissions',
            label: 'Commissions',
            children: (
              <Space direction="vertical" size={14} style={{ width: '100%' }}>
                <Card className="section-card" title="Commission Configuration">
                  <Form<CreateIntermediaryCommissionPayload> layout="vertical" form={commissionForm}>
                    <Row gutter={12}>
                      <Col xs={24} md={6}>
                        <Form.Item name="businessClass" label="Business Class" rules={[{ required: true }]}>
                          <Select options={businessClassOptions.map((item) => ({ label: item, value: item }))} />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={4}>
                        <Form.Item
                          name="commissionPercent"
                          label="Commission %"
                          rules={[
                            { required: true, message: 'commissionPercent is required' },
                            {
                              validator: (_, value) => {
                                if (value === undefined || value === null || (value >= 0 && value <= 100)) {
                                  return Promise.resolve();
                                }
                                return Promise.reject(new Error('commissionPercent must be between 0 and 100'));
                              },
                            },
                          ]}
                        >
                          <InputNumber min={0} max={100} step={0.1} style={{ width: '100%' }} />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={4}>
                        <Form.Item name="effectiveDate" label="Effective Date" rules={[{ required: true }]}>
                          <Input type="date" />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={6}>
                        <Form.Item name="deactivatedReason" label="Deactivation Reason">
                          <Input placeholder="Annual revision" />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={4}>
                        <Form.Item label=" ">
                          <ProtectedAction resource="COMMISSIONS" action="CREATE" mode="disable">
                            <Button type="primary" block onClick={() => void onCreateCommission()}>Add Rate</Button>
                          </ProtectedAction>
                        </Form.Item>
                      </Col>
                    </Row>
                  </Form>
                </Card>

                <Card className="section-card" title="Active Commission Rates" styles={{ body: { padding: 0 } }}>
                  <Table
                    rowKey="id"
                    dataSource={activeCommissions}
                    columns={commissionColumns}
                    loading={detailsLoading}
                    scroll={{ x: 'max-content' }}
                  />
                </Card>

                <Card className="section-card" title="Commission Version History" extra={(
                  <Select
                    allowClear
                    placeholder="Filter class"
                    value={commissionHistoryClass}
                    onChange={setCommissionHistoryClass}
                    style={{ width: 180 }}
                    options={businessClassOptions.map((item) => ({ label: item, value: item }))}
                  />
                )} styles={{ body: { padding: 0 } }}>
                  <Table
                    rowKey="id"
                    dataSource={commissionHistory}
                    columns={commissionColumns}
                    loading={detailsLoading}
                    scroll={{ x: 'max-content' }}
                  />
                </Card>
              </Space>
            ),
          },
          {
            key: 'portfolio',
            label: 'Portfolio Dashboard',
            children: (
              <Space direction="vertical" size={14} style={{ width: '100%' }}>
                <Row gutter={12}>
                  <Col xs={24} md={8}>
                    <Card className="section-card"><Statistic title="Total Policies" value={portfolioSummary?.totalPolicies ?? 0} /></Card>
                  </Col>
                  <Col xs={24} md={8}>
                    <Card className="section-card"><Statistic title="Total GWP" value={portfolioSummary?.totalGwp ?? 0} precision={2} prefix="MUR" /></Card>
                  </Col>
                  <Col xs={24} md={8}>
                    <Card className="section-card"><Statistic title="Total Exposure" value={portfolioSummary?.totalExposure ?? 0} precision={2} prefix="MUR" /></Card>
                  </Col>
                </Row>

                <Card
                  className="section-card"
                  title="Portfolio Policies"
                  extra={(
                    <Space wrap>
                      <Select
                        value={portfolioPolicyStatus}
                        onChange={setPortfolioPolicyStatus}
                        style={{ width: 150 }}
                        options={policyStatusFilters.map((status) => ({ label: status, value: status }))}
                      />
                      <Input.Search
                        placeholder="Search policy number"
                        allowClear
                        value={portfolioPolicySearch}
                        onChange={(event) => setPortfolioPolicySearch(event.target.value)}
                        onSearch={() => selectedIntermediaryId && void loadIntermediaryDetails(selectedIntermediaryId)}
                        style={{ width: 220 }}
                      />
                    </Space>
                  )}
                  styles={{ body: { padding: 0 } }}
                >
                  <Table
                    rowKey="id"
                    dataSource={portfolioPolicies}
                    columns={portfolioPolicyColumns}
                    loading={detailsLoading}
                    scroll={{ x: 'max-content' }}
                  />
                </Card>
              </Space>
            ),
          },
          {
            key: 'transfers',
            label: 'Portfolio Transfers',
            children: (
              <Space direction="vertical" size={14} style={{ width: '100%' }}>
                <Card className="section-card" title="Transfer Tool">
                  <Form<TransferFormValues> layout="vertical" form={transferForm}>
                    <Row gutter={12}>
                      <Col xs={24} md={6}>
                        <Form.Item name="sourceIntermediaryId" label="Source Intermediary" rules={[{ required: true, message: 'Source is required' }, { pattern: uuidRegex, message: 'Must be UUID' }]}>
                          <Select
                            placeholder="Select source"
                            options={directory.map((item) => ({ value: item.id, label: `${item.code} - ${item.displayName}` }))}
                          />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={6}>
                        <Form.Item
                          name="targetIntermediaryId"
                          label="Target Intermediary"
                          dependencies={['sourceIntermediaryId']}
                          rules={[
                            { required: true, message: 'Target is required' },
                            { pattern: uuidRegex, message: 'Must be UUID' },
                            ({ getFieldValue }) => ({
                              validator: (_, value) => {
                                if (!value || value !== getFieldValue('sourceIntermediaryId')) {
                                  return Promise.resolve();
                                }
                                return Promise.reject(new Error('Source and target cannot be same'));
                              },
                            }),
                          ]}
                        >
                          <Select
                            placeholder="Select target"
                            options={directory.map((item) => ({ value: item.id, label: `${item.code} - ${item.displayName}` }))}
                          />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={4}>
                        <Form.Item name="transferScope" label="Scope" rules={[{ required: true }]}>
                          <Select options={transferScopeOptions.map((item) => ({ label: item, value: item }))} />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={8}>
                        <Form.Item
                          name="policyIds"
                          label="Policy IDs"
                          rules={[
                            { required: true, message: 'At least one policyId is required' },
                            {
                              validator: (_, value: string[]) => {
                                if (!Array.isArray(value) || value.length === 0) {
                                  return Promise.reject(new Error('At least one policyId is required'));
                                }
                                if (value.every((item) => uuidRegex.test(item))) {
                                  return Promise.resolve();
                                }
                                return Promise.reject(new Error('All policyIds must be valid UUIDs'));
                              },
                            },
                          ]}
                        >
                          <Select mode="tags" tokenSeparators={[',']} placeholder="Paste policy UUIDs" />
                        </Form.Item>
                      </Col>
                    </Row>
                    <Row gutter={12}>
                      <Col xs={24} md={12}>
                        <Form.Item name="clientReferencesJson" label="Client References (JSON)">
                          <Input.TextArea rows={3} placeholder='{"policy-uuid-1":"CLI-00091"}' />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={8}>
                        <Form.Item name="notes" label="Notes">
                          <Input.TextArea rows={3} placeholder="Portfolio restructuring Q2" />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={4}>
                        <Form.Item label=" ">
                          <ProtectedAction resource="PORTFOLIO_TRANSFERS" action="MANAGE" mode="disable">
                            <Button type="primary" icon={<RetweetOutlined />} block onClick={() => void onCreateTransfer()}>
                              Execute Transfer
                            </Button>
                          </ProtectedAction>
                        </Form.Item>
                      </Col>
                    </Row>
                  </Form>
                </Card>

                <Card
                  className="section-card"
                  title="Transfer Audit Logs"
                  extra={(
                    <Button
                      icon={<BarChartOutlined />}
                      onClick={() => downloadCsv('transfer-audits.csv', transfers.map((item) => ({
                        id: item.id,
                        sourceIntermediaryId: item.sourceIntermediaryId,
                        targetIntermediaryId: item.targetIntermediaryId,
                        transferScope: item.transferScope,
                        itemsTransferred: item.policyIds.length,
                        createdAt: item.createdAt,
                      })))}
                    >
                      Export CSV
                    </Button>
                  )}
                  styles={{ body: { padding: 0 } }}
                >
                  <Table
                    rowKey="id"
                    dataSource={transfers}
                    columns={transferColumns}
                    loading={detailsLoading}
                    scroll={{ x: 'max-content' }}
                  />
                </Card>
              </Space>
            ),
          },
          {
            key: 'reports',
            label: 'Reports & Audits',
            children: (
              <Space direction="vertical" size={14} style={{ width: '100%' }}>
                <Card
                  className="section-card"
                  title={`Commission Statement (${selectedIntermediary?.displayName || 'No intermediary selected'})`}
                  extra={(
                    <Button
                      icon={<BarChartOutlined />}
                      onClick={() => downloadCsv('commission-statement.csv', commissionStatementRows.map((item) => ({
                        policyNumber: item.policyNumber,
                        businessClass: item.businessClass,
                        premiumAmount: item.premiumAmount,
                        commissionPercent: item.commissionPercent,
                        estimatedCommission: item.estimatedCommission,
                        statementDate: item.statementDate,
                      })))}
                    >
                      Export CSV
                    </Button>
                  )}
                  styles={{ body: { padding: 0 } }}
                >
                  <Table
                    rowKey={(row) => `${row.policyId}:${row.statementDate}`}
                    dataSource={commissionStatementRows}
                    columns={commissionStatementColumns}
                    loading={detailsLoading}
                    scroll={{ x: 'max-content' }}
                    footer={() => (
                      <div style={{ fontWeight: 700 }}>
                        Total Estimated Commission: {commissionStatementTotal.toLocaleString('en-US', { style: 'currency', currency: 'MUR' })}
                      </div>
                    )}
                  />
                </Card>

                <Card className="section-card" title="Transfer Audits" styles={{ body: { padding: 0 } }}>
                  <Table
                    rowKey="id"
                    dataSource={transfers}
                    columns={transferColumns}
                    loading={detailsLoading}
                    scroll={{ x: 'max-content' }}
                  />
                </Card>
              </Space>
            ),
          },
        ].filter((item) => {
          if (item.key === 'directory' || item.key === 'onboarding') return can('INTERMEDIARIES', 'READ');
          if (item.key === 'commissions') return can('COMMISSIONS', 'READ') || can('COMMISSIONS', 'CREATE');
          if (item.key === 'portfolio' || item.key === 'reports') return can('REPORTS', 'READ');
          if (item.key === 'transfers') return can('PORTFOLIO_TRANSFERS', 'READ') || can('PORTFOLIO_TRANSFERS', 'MANAGE');
          return true;
        })}
      />
    </div>
  );
};

export default IntermediariesModule;
