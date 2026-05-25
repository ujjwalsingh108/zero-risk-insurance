export type UserRole = 'ADMIN' | 'AGENT' | 'CUSTOMER';
export type Role = UserRole;

export type Resource =
  | 'USERS'
  | 'CLIENTS'
  | 'CLIENT_KYC'
  | 'CLIENT_DOCUMENTS'
  | 'CLIENT_WORKFLOW'
  | 'CLIENT_RISK'
  | 'POLICIES'
  | 'RISK_FACTORS'
  | 'DOCUMENT_TYPES'
  | 'COUNTRY_CODES'
  | 'PERMISSIONS'
  | 'INTERMEDIARIES'
  | 'COMMISSIONS'
  | 'PORTFOLIO_TRANSFERS'
  | 'REPORTS';

export type Action = 'CREATE' | 'READ' | 'UPDATE' | 'DELETE' | 'MANAGE';

export type PolicyStatus = 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | 'PENDING';
export type PolicyType = 'AUTO' | 'HOME' | 'LIFE' | 'HEALTH' | 'COMMERCIAL';

export type IntermediaryType = 'BROKER' | 'AGENT';
export type IntermediaryStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'PENDING_APPROVAL';
export type InsuranceBusinessClass =
  | 'MOTOR'
  | 'FIRE'
  | 'ENGINEERING'
  | 'MARINE'
  | 'HEALTH'
  | 'TRAVEL'
  | 'PROPERTY'
  | 'COMMERCIAL';
export type TransferScope = 'POLICY_ONLY' | 'CLIENT_AND_POLICY';

export interface Intermediary {
  id: string;
  code: string;
  type: IntermediaryType;
  status: IntermediaryStatus;
  legalName: string;
  displayName: string | null;
  fscNumber: string | null;
  registrationNumber: string | null;
  taxId: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  region: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  country: string | null;
  userId?: string | null;
  user?: {
    id: string;
    firstName?: string;
    lastName?: string;
    email?: string;
    role?: UserRole;
  } | null;
  licensesCount?: number;
  policiesCount?: number;
  commissionRatesCount?: number;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateIntermediaryPayload {
  code: string;
  type: IntermediaryType;
  status?: IntermediaryStatus;
  legalName: string;
  displayName?: string;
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
  metadata?: Record<string, unknown>;
}

export type UpdateIntermediaryPayload = Partial<CreateIntermediaryPayload>;

export interface UpdateIntermediaryStatusPayload {
  status: IntermediaryStatus;
  reason?: string;
}

export interface IntermediaryLicense {
  id: string;
  intermediaryId: string;
  documentName: string;
  documentType: string;
  fileUrl: string;
  issueDate: string | null;
  expiryDate: string | null;
  isVerified: boolean;
  uploadedBy?: {
    id: string;
    firstName?: string;
    lastName?: string;
    email?: string;
  } | null;
  createdAt: string;
}

export interface CreateIntermediaryLicensePayload {
  documentName: string;
  documentType: string;
  fileUrl: string;
  issueDate?: string;
  expiryDate?: string;
  isVerified?: boolean;
}

export interface IntermediaryCommissionRate {
  id: string;
  intermediaryId: string;
  businessClass: InsuranceBusinessClass;
  commissionPercent: number;
  effectiveDate: string;
  isActive: boolean;
  deactivatedAt?: string | null;
  deactivatedReason?: string | null;
  createdAt: string;
}

export interface CreateIntermediaryCommissionPayload {
  businessClass: InsuranceBusinessClass;
  commissionPercent: number;
  effectiveDate: string;
  deactivatedReason?: string;
}

export interface IntermediaryPortfolioSummary {
  totalPolicies: number;
  totalGwp: number;
  totalExposure: number;
  statusBreakdown: Array<{ status: PolicyStatus; count: number }>;
}

export interface IntermediaryPortfolioPolicy {
  id: string;
  policyNumber: string;
  policyType?: string;
  businessClass?: InsuranceBusinessClass;
  status: PolicyStatus;
  premiumAmount: number | string;
  coverageAmount: number | string;
  holder: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
}

export interface IntermediaryCommissionStatementRow {
  policyId: string;
  policyNumber: string;
  policyType?: string;
  businessClass: InsuranceBusinessClass;
  premiumAmount: number;
  commissionPercent?: number;
  appliedRatePercent?: number;
  estimatedCommission?: number;
  estimatedCommissionAmount?: number;
  status?: PolicyStatus;
  statementDate: string;
}

export interface IntermediaryCommissionStatement {
  rows: IntermediaryCommissionStatementRow[];
  totalEstimatedCommission: number;
}

export interface CreatePortfolioTransferPayload {
  sourceIntermediaryId: string;
  targetIntermediaryId: string;
  transferScope: TransferScope;
  policyIds: string[];
  clientReferences?: Record<string, string>;
  notes?: string;
}

export interface PortfolioTransferRecord {
  id: string;
  sourceIntermediaryId: string;
  targetIntermediaryId: string;
  sourceIntermediary?: Pick<Intermediary, 'id' | 'code' | 'legalName' | 'displayName'>;
  targetIntermediary?: Pick<Intermediary, 'id' | 'code' | 'legalName' | 'displayName'>;
  transferScope: TransferScope;
  policyIds: string[];
  itemsTransferred?: number;
  transferredPolicies?: Array<{
    id: string;
    policyNumber?: string;
  }>;
  clientReferences?: Record<string, string>;
  notes?: string;
  requestedBy?: {
    id: string;
    firstName?: string;
    lastName?: string;
    email?: string;
  };
  executedAt?: string;
  createdAt: string;
  createdById?: string;
}

export interface PortfolioTransferResponse {
  transfer: PortfolioTransferRecord;
  itemsTransferred: number;
}

export type ClientType = 'INDIVIDUAL' | 'CORPORATE';
export type RiskRating = 'LOW' | 'MEDIUM' | 'HIGH';
export type KycStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';
export type ClientStatus = 'ACTIVE' | 'INACTIVE' | 'BLACKLISTED';
export type RiskFlag = 'NORMAL' | 'SUSPICIOUS';
export type DocumentReviewStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';

export interface User {
  id: string;
  email: string;
  phone: string | null;
  firstName: string;
  lastName: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateUserPayload {
  email: string;
  phone?: string;
  password: string;
  firstName: string;
  lastName: string;
  role?: UserRole;
}

export type UpdateUserPayload = Partial<Pick<User, 'firstName' | 'lastName' | 'phone' | 'role' | 'isActive'>>;

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  user: User;
}

export interface Permission {
  id: string;
  resource: Resource;
  action: Action;
  description: string;
}

export interface PermissionGrantedBy {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}

export interface RolePermission {
  id: string;
  role: Role;
  permissionId: string;
  grantedById: string | null;
  grantedAt: string;
  permission: Permission;
  grantedBy?: PermissionGrantedBy | null;
}

export interface UserPermissionOverride {
  id: string;
  userId: string;
  permissionId: string;
  granted: boolean;
  grantedById: string | null;
  grantedAt: string;
  expiresAt: string | null;
  permission: {
    id: string;
    resource: Resource;
    action: Action;
  };
}

export interface EffectivePermissionItem {
  resource: Resource;
  action: Action;
  granted: boolean;
  source: 'role' | 'user-override';
}

export interface EffectivePermissionsResponse {
  user: Pick<User, 'id' | 'email' | 'firstName' | 'lastName' | 'role'>;
  effectivePermissions: EffectivePermissionItem[];
}

export interface BootstrapPermissionsResponse {
  message: string;
  grantedCount: number;
  roles: Role[];
}

export interface CountryCode {
  id: string;
  label: string;
  value: string;
  createdAt: string;
  updatedAt: string;
}

export type OtpPurpose = 'SIGNUP' | 'PASSWORD_RESET' | 'LOGIN_2FA';

export interface SendOtpPayload {
  purpose: OtpPurpose;
  email?: string;
  phone?: string;
}

export interface VerifyOtpPayload {
  purpose: OtpPurpose;
  code: string;
  email?: string;
  phone?: string;
}

export interface Policy {
  id: string;
  policyNumber: string;
  type: PolicyType;
  status: PolicyStatus;
  premiumAmount: number | string;
  coverageAmount: number | string;
  startDate: string;
  endDate: string;
  notes: string | null;
  holderId: string;
  createdAt: string;
  updatedAt: string;
  holder: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
  };
}

export interface CreatePolicyPayload {
  policyNumber: string;
  type: PolicyType;
  premiumAmount: number;
  coverageAmount: number;
  startDate: string;
  endDate: string;
  holderId: string;
  notes?: string;
}

export interface UpdatePolicyPayload {
  policyNumber?: string;
  type?: PolicyType;
  status?: PolicyStatus;
  premiumAmount?: number;
  coverageAmount?: number;
  startDate?: string;
  endDate?: string;
  holderId?: string;
  notes?: string;
}

export interface Client {
  id: string;
  clientType: ClientType;
  status?: ClientStatus;
  source?: string | null;
  organizationId?: string | null;
  assignedAgentId?: string | null;
  riskLevel?: RiskRating | null;
  riskScore?: number | null;
  firstName: string | null;
  lastName: string | null;
  companyName: string | null;
  nicNo: string | null;
  passportNo: string | null;
  businessRegistrationNo: string | null;
  businessRegistrationCountry: string | null;
  businessRegistrationVerified: boolean;
  businessRegistrationVerifiedAt: string | null;
  vatNo: string | null;
  email: string | null;
  phone: string | null;
  alternatePhone: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  postalCode: string | null;
  occupation: string | null;
  businessType: string | null;
  industry: string | null;
  accountName: string | null;
  subAccountName: string | null;
  isBlacklisted: boolean;
  riskRating: RiskRating | null;
  kycStatus: KycStatus;
  createdAt: string;
  updatedAt: string;
  createdBy: string | null;
  isActive: boolean;
  individualDetails?: ClientIndividualDetails | null;
  corporateDetails?: ClientCorporateDetails | null;
  addresses?: ClientAddress[];
  contacts?: ClientContact[];
  relationships?: ClientRelationship[];
  agentAssignments?: ClientAgentAssignment[];
  kycRecords?: ClientKycRecord[];
  riskAssessments?: ClientRiskAssessment[];
  riskFactorValues?: ClientRiskFactorValue[];
  documents?: ClientDocument[];
}

export interface ClientIndividualDetails {
  firstName?: string;
  middleName?: string;
  lastName?: string;
  dob?: string;
  gender?: string;
  maritalStatus?: string;
  nationality?: string;
  occupation?: string;
  employerName?: string;
  annualIncome?: number;
  nicNumber?: string;
  passportNumber?: string;
  licenseNumber?: string;
  licenseExpiry?: string;
}

export interface ClientCorporateDetails {
  corporateName?: string;
  tradeName?: string;
  brn?: string;
  vatNumber?: string;
  incorporationDate?: string;
  legalStructure?: string;
  industry?: string;
  productsServices?: string;
}

export interface ClientAddress {
  addressType?: string;
  line1?: string;
  line2?: string;
  line3?: string;
  city?: string;
  postalCode?: string;
  country?: string;
}

export interface ClientContact {
  email?: string;
  phone?: string;
  whatsapp?: string;
  alternatePhone?: string;
  website?: string;
  isPrimary?: boolean;
}

export interface ClientRelationship {
  type?: string;
  name?: string;
  relationship?: string;
  address?: string;
  phone?: string;
  email?: string;
}

export interface ClientAgentAssignment {
  agentId?: string;
  assignedAt?: string;
  isActive?: boolean;
}

export interface ClientKycDocument {
  documentType?: string;
  documentUrl?: string;
  status?: DocumentReviewStatus;
  uploadedAt?: string;
}

export interface ClientKycRecord {
  id?: string;
  status?: KycStatus;
  riskFlag?: RiskFlag;
  remarks?: string;
  documents?: ClientKycDocument[];
}

export interface ClientRiskAssessment {
  score?: number;
  riskLevel?: RiskRating;
  assessedAt?: string;
  assessedBy?: string;
}

export interface ClientRiskFactorValue {
  riskFactorId?: string;
  value?: string;
  score?: number;
}

export interface ClientDocumentVerification {
  status?: DocumentReviewStatus;
  remarks?: string;
}

export interface ClientDocumentAlert {
  id?: string;
  alertType?: string;
  alertDate?: string;
  isResolved?: boolean;
}

export interface ClientDocument {
  id?: string;
  documentType?: string;
  category?: string;
  fileName?: string;
  fileUrl?: string;
  mimeType?: string;
  fileSize?: number;
  issueDate?: string;
  expiryDate?: string;
  status?: DocumentReviewStatus;
  isVerified?: boolean;
  uploadedBy?: string;
  verifications?: ClientDocumentVerification[];
  alerts?: ClientDocumentAlert[];
}

export interface RiskFactor {
  id: string;
  name: string;
  code?: string;
  category?: string;
  description?: string;
  weight?: number;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateRiskFactorPayload {
  name: string;
  code?: string;
  category?: string;
  description?: string;
  weight?: number;
  isActive?: boolean;
}

export type UpdateRiskFactorPayload = Partial<CreateRiskFactorPayload>;

export interface DocumentType {
  id: string;
  name: string;
  code?: string;
  category?: string;
  description?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateDocumentTypePayload {
  name: string;
  code?: string;
  category?: string;
  description?: string;
  isActive?: boolean;
}

export type UpdateDocumentTypePayload = Partial<CreateDocumentTypePayload>;

export interface CreateClientKycRecordPayload {
  status?: KycStatus;
  riskFlag?: RiskFlag;
  remarks?: string;
  verifiedBy?: string;
  verifiedAt?: string;
}

export type UpdateClientKycRecordPayload = Partial<CreateClientKycRecordPayload>;

export interface CreateClientDocumentPayload {
  documentType?: string;
  category?: string;
  fileName?: string;
  fileUrl?: string;
  mimeType?: string;
  fileSize?: number;
  issueDate?: string;
  expiryDate?: string;
  status?: DocumentReviewStatus;
  isVerified?: boolean;
  uploadedBy?: string;
}

export type UpdateClientDocumentPayload = Partial<CreateClientDocumentPayload>;

export interface CreateDocumentVerificationPayload {
  status?: DocumentReviewStatus;
  remarks?: string;
}

export interface CreateDocumentAlertPayload {
  alertType?: string;
  alertDate?: string;
  isResolved?: boolean;
}

export type UpdateDocumentAlertPayload = Partial<CreateDocumentAlertPayload>;

export interface CreateClientPayload {
  clientType: ClientType;
  organizationId?: string;
  source?: string;
  status?: ClientStatus;
  riskLevel?: RiskRating;
  riskScore?: number;
  assignedAgentId?: string;
  individualDetails?: ClientIndividualDetails;
  corporateDetails?: ClientCorporateDetails;
  addresses?: ClientAddress[];
  contacts?: ClientContact[];
  relationships?: ClientRelationship[];
  agentAssignments?: ClientAgentAssignment[];
  kycRecords?: ClientKycRecord[];
  riskAssessments?: ClientRiskAssessment[];
  riskFactorValues?: ClientRiskFactorValue[];
  documents?: ClientDocument[];
}

export type UpdateClientPayload = Partial<CreateClientPayload>;

export interface WorkflowPayload {
  status?: ClientStatus;
  source?: string;
  organizationId?: string;
  assignedAgentId?: string;
  riskScore?: number;
  riskLevel?: RiskRating;
  riskFactorValues?: ClientRiskFactorValue[];
  riskAssessments?: ClientRiskAssessment[];
  agentAssignments?: ClientAgentAssignment[];
}

export interface KycActionDocument {
  documentType?: string;
  category?: string;
  fileName?: string;
  fileUrl: string;
  mimeType?: string;
  fileSize?: number;
  issueDate?: string;
  expiryDate?: string;
  uploadedBy?: string;
  status?: DocumentReviewStatus;
  isVerified?: boolean;
  verifications?: ClientDocumentVerification[];
}

export interface KycActionPayload {
  status: KycStatus;
  riskFlag?: RiskFlag;
  remarks?: string;
  documents?: KycActionDocument[];
}

export interface KycActionResponse {
  kycRecord: ClientKycRecord;
  documentsCreated: number;
  client: Client;
}
