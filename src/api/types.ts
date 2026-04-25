export type UserRole = 'ADMIN' | 'AGENT' | 'CUSTOMER';

export type PolicyStatus = 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | 'PENDING';
export type PolicyType = 'AUTO' | 'HOME' | 'LIFE' | 'HEALTH' | 'COMMERCIAL';

export type ClientType = 'INDIVIDUAL' | 'CORPORATE';
export type RiskRating = 'LOW' | 'MEDIUM' | 'HIGH';
export type KycStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  user: User;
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

export interface Client {
  id: string;
  clientType: ClientType;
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
}
