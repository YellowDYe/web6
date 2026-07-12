import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { CustomerAuthProvider } from './contexts/CustomerAuthContext';
import { HomePage } from './pages/HomePage';
import { AdminDashboard } from './pages/AdminDashboard';
import { LoginPage } from './pages/LoginPage';
import { SignUpPage } from './pages/SignUpPage';
import { VerifyEmailNotice } from './pages/VerifyEmailNotice';
import { AccountPage } from './pages/AccountPage';

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <CustomerAuthProvider>
        <div className="min-h-screen bg-white mx-2.5">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignUpPage />} />
            <Route path="/verify-email-notice" element={<VerifyEmailNotice />} />
            <Route path="/account" element={<AccountPage />} />
            <Route path="/admin/*" element={<AdminDashboard />} />
            <Route path="/about" element={<div>About Page</div>} />
            <Route path="/contact" element={<div>Contact Page</div>} />
          </Routes>
        </div>
      </CustomerAuthProvider>
    </AuthProvider>
  );
};