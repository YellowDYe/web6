import React from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { CustomerAuthProvider } from '../customer/contexts/CustomerAuthContext';
import { LoginPage } from '../customer/pages/LoginPage';
import { SignUpPage } from '../customer/pages/SignUpPage';
import { AccountPage } from '../customer/pages/AccountPage';
import { CMSPreviewPage } from './CMSPreviewPage';

const PreviewBanner: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="sticky top-0 z-50 bg-gradient-to-r from-yellow-100 to-yellow-50 border-b-2 border-yellow-400 shadow-md">
      <div className="max-w-7xl mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          <button
            onClick={() => navigate('/website')}
            className="flex items-center space-x-2 text-yellow-900 hover:text-yellow-950 font-medium transition-colors group"
          >
            <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
            <span>Volver al Admin</span>
          </button>

          <div className="flex items-center space-x-2 text-yellow-800">
            <Sparkles className="w-5 h-5" />
            <span className="text-sm font-medium">
              Modo Preview - Fully Functional (Auth + CMS)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

const PublicPreview: React.FC = () => {
  return (
    <CustomerAuthProvider>
      <div className="bg-white min-h-screen">
        <PreviewBanner />

        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignUpPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="*" element={<CMSPreviewPage />} />
        </Routes>
      </div>
    </CustomerAuthProvider>
  );
};

export default PublicPreview;
