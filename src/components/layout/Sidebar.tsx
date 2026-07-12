import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Chrome as Home, ShoppingCart, Users, UtensilsCrossed, ChefHat, Truck, Calendar, CreditCard, ChartBar as BarChart3, Calculator, Shield, Globe, ShoppingBag, Banknote, Megaphone } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

interface NavigationItem {
  id: string;
  label: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  permission?: string;
}

const navigationItems: NavigationItem[] = [
  { id: 'dashboard', label: 'Dashboard', path: '/', icon: Home, permission: 'dashboard_view' },
  { id: 'pedidos', label: 'Pedidos', path: '/pedidos', icon: ShoppingCart, permission: 'orders_view' },
  { id: 'clientes', label: 'Clientes', path: '/clientes', icon: Users, permission: 'customers_view' },
  { id: 'menus', label: 'Recetas y Menús', path: '/menus', icon: UtensilsCrossed, permission: 'menus_view' },
  { id: 'cocina', label: 'Cocina', path: '/cocina', icon: ChefHat, permission: 'kitchen_view' },
  { id: 'envios', label: 'Envíos', path: '/envios', icon: Truck, permission: 'delivery_view' },
  { id: 'semana', label: 'Semana', path: '/semana', icon: Calendar, permission: 'weeks_view' },
  { id: 'planes', label: 'Productos', path: '/planes', icon: CreditCard, permission: 'products_view' },
  { id: 'website', label: 'Sitio Web', path: '/website', icon: Globe, permission: 'website_view' },
  { id: 'crm', label: 'CRM', path: '/crm', icon: Megaphone, permission: 'crm_view' },
  { id: 'woocommerce', label: 'WooCommerce', path: '/woocommerce', icon: ShoppingBag, permission: 'admin_users' },
  { id: 'contabilidad', label: 'Contabilidad', path: '/contabilidad', icon: Calculator, permission: 'accounting_view' },
  { id: 'nomina', label: 'Nómina', path: '/nomina', icon: Banknote, permission: 'payroll_manage' },
  { id: 'admin', label: 'Admin', path: '/admin', icon: Shield, permission: 'admin_users' },
];

const Sidebar: React.FC = () => {
  const location = useLocation();
  const { hasPermission } = useAuth();

  return (
    <aside className="app-sidebar bg-white w-64 min-h-screen shadow-lg border-r border-gray-200 no-print">
      <nav className="p-6">
        <ul className="space-y-2">
          {navigationItems.map((item) => {
            // Check permission if required
            if (item.permission && !hasPermission(item.permission)) {
              return null;
            }

            const Icon = item.icon;
            const isActive = item.path === '/'
              ? location.pathname === '/'
              : location.pathname.startsWith(item.path);

            return (
              <li key={item.id}>
                <NavLink
                  to={item.path}
                  className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-primary-500 text-white shadow-lg transform scale-105'
                      : 'text-gray-600 hover:bg-gray-100 hover:text-primary-600 hover:transform hover:scale-102'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-gray-500'}`} />
                  <span>{item.label}</span>
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
};

export default Sidebar;