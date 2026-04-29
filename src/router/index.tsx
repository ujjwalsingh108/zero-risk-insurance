import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

import AppLayout from '../components/layout/AppLayout';
import Login from '../pages/auth/Login';
// import Signup from '../pages/auth/Signup'; // Signup disabled - admin invitation based user creation
import { ForgotPassword, OTPVerification } from '../pages/auth/ForgotPassword';
import Dashboard from '../pages/dashboard/Dashboard';
import PolicyList from '../pages/policies/PolicyList';
import PolicyDetail from '../pages/policies/PolicyDetail';
import MotorInsurance from '../pages/motor/MotorInsurance';
import QuoteFlow from '../pages/motor/QuoteFlow';
import NonMotorInsurance from '../pages/nonmotor/NonMotorInsurance';
import ClaimsList from '../pages/claims/ClaimsList';
import FileClaim from '../pages/claims/FileClaim';
import ClaimTracking from '../pages/claims/ClaimTracking';
import PaymentDashboard from '../pages/payments/PaymentDashboard';
import Settings from '../pages/settings/Settings';
import CRM from '../pages/crm/CRM';
import RBAC from '../pages/rbac/RBAC';

const AppRouter: React.FC = () => (
  <Routes>
    {/* Default redirect */}
    <Route path="/" element={<Navigate to="/login" replace />} />

    {/* Auth routes */}
    <Route path="/login" element={<Login />} />
    {/* <Route path="/signup" element={<Signup />} /> */} {/* Signup disabled - admin invitation based user creation */}
    <Route path="/forgot-password" element={<ForgotPassword />} />
    <Route path="/verify-otp" element={<OTPVerification />} />

    {/* Authenticated app routes */}
    <Route element={<AppLayout />}>
      <Route path="/dashboard" element={<Dashboard />} />

      {/* Policies */}
      <Route path="/policies" element={<PolicyList />} />
      <Route path="/policies/:id" element={<PolicyDetail />} />

      {/* Motor */}
      <Route path="/motor" element={<MotorInsurance />} />
      <Route path="/motor/quote" element={<QuoteFlow />} />

      {/* Non-Motor */}
      <Route path="/non-motor" element={<NonMotorInsurance />} />

      {/* Claims */}
      <Route path="/claims" element={<ClaimsList />} />
      <Route path="/claims/file" element={<FileClaim />} />
      <Route path="/claims/track" element={<ClaimTracking />} />

      {/* Payments */}
      <Route path="/payments" element={<PaymentDashboard />} />

      {/* Settings */}
      <Route path="/settings" element={<Settings />} />

      {/* CRM & RBAC */}
      <Route path="/crm" element={<CRM />} />
      <Route path="/rbac" element={<RBAC />} />
    </Route>

    {/* Catch-all */}
    <Route path="*" element={<Navigate to="/dashboard" replace />} />
  </Routes>
);

export default AppRouter;
