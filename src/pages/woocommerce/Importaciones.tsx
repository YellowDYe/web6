import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ClipboardList, Settings } from 'lucide-react';
import WooCommerceImports from '../../components/admin/WooCommerceImports';

const WooCommerceLogo = () => (
  <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-6 h-6">
    <rect width="48" height="48" rx="10" fill="#7F54B3" />
    <path d="M6 14C6 12.3431 7.34315 11 9 11H39C40.6569 11 42 12.3431 42 14V30C42 31.6569 40.6569 33 39 33H30L24 39L18 33H9C7.34315 33 6 31.6569 6 30V14Z" fill="white" opacity="0.15" />
    <path d="M6 14C6 12.3431 7.34315 11 9 11H39C40.6569 11 42 12.3431 42 14V30C42 31.6569 40.6569 33 39 33H30L24 39L18 33H9C7.34315 33 6 31.6569 6 30V14Z" stroke="white" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M10 18L14 27L17.5 20L21 27L25 18" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M28 18V27M28 18H33C34.1046 18 35 18.8954 35 20V20C35 21.1046 34.1046 22 33 22H28M28 22H33C34.1046 22 35 22.8954 35 24V24C35 25.1046 34.1046 26 33 26H28" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const SubNav: React.FC = () => {
  const location = useLocation();

  const tabs = [
    { path: '/woocommerce/importaciones', label: 'Importaciones', icon: <ClipboardList className="w-4 h-4" /> },
    { path: '/woocommerce/configuracion', label: 'Configuración', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="flex gap-1 border-b border-gray-200 mb-6">
      {tabs.map(tab => {
        const isActive = location.pathname === tab.path;
        return (
          <NavLink
            key={tab.path}
            to={tab.path}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
              isActive
                ? 'border-gray-900 text-gray-900'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            {tab.icon}
            {tab.label}
          </NavLink>
        );
      })}
    </div>
  );
};

const Importaciones: React.FC = () => {
  return (
    <div className="min-h-full bg-gray-50">
      {/* Page header */}
      <div className="bg-white shadow-sm border-b border-gray-200 mb-8">
        <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
          <div className="flex items-center space-x-3">
            <div className="bg-violet-100 p-2 rounded-lg">
              <WooCommerceLogo />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 font-poppins">
                WooCommerce
              </h1>
              <p className="text-sm sm:text-base text-gray-600 mt-1">
                Importa pedidos desde tu tienda WooCommerce y crea clientes automáticamente
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="px-4 sm:px-6 lg:px-8 pb-8">
        <div className="max-w-4xl">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <SubNav />
            <WooCommerceImports />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Importaciones;
