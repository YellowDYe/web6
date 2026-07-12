import React from 'react';
import { useState, useEffect } from 'react';
import { Users, ShoppingCart, Plus, UserPlus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { dashboardService, DashboardStats, MonthlyOrderData } from '../services/dashboardService';
import MonthlyOrdersChart from '../components/dashboard/MonthlyOrdersChart';

const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats>({
    totalCustomers: 0,
    totalOrders: 0
  });
  const [monthlyOrderData, setMonthlyOrderData] = useState<MonthlyOrderData[]>([]);
  const [loading, setLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Load dashboard stats on component mount
  useEffect(() => {
    loadDashboardStats();
    loadMonthlyOrderData();
  }, []);

  const loadDashboardStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await dashboardService.getDashboardStats();
      setStats(data);
    } catch (err) {
      console.error('Error loading dashboard stats:', err);
      setError('Error al cargar las estadísticas');
    } finally {
      setLoading(false);
    }
  };

  const loadMonthlyOrderData = async () => {
    try {
      setChartLoading(true);
      const data = await dashboardService.getMonthlyOrderData();
      setMonthlyOrderData(data);
    } catch (err) {
      console.error('Error loading monthly order data:', err);
      // Don't set error here as it's not critical for the main dashboard
    } finally {
      setChartLoading(false);
    }
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('es-MX').format(num);
  };


  return (
    <div className="min-h-full bg-white">
      {/* Essential Metrics Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 mb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {/* Error Message */}
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center space-x-2">
              <span>{error}</span>
            </div>
          )}
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 lg:gap-8">
            {/* Total Orders */}
            <div className="text-center">
              <div className="bg-primary-100 w-12 h-12 sm:w-14 sm:h-14 lg:w-16 lg:h-16 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4">
                <ShoppingCart className="w-6 h-6 sm:w-7 sm:h-7 lg:w-8 lg:h-8 text-primary-600" />
              </div>
              <h3 className="text-xs sm:text-sm font-medium text-gray-600 uppercase tracking-wide mb-1 sm:mb-2">
                Total de Pedidos
              </h3>
              {loading ? (
                <div className="flex items-center justify-center">
                  <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : (
                <p className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 font-poppins">
                  {formatNumber(stats.totalOrders)}
                </p>
              )}
            </div>

            {/* Active Customers */}
            <div className="text-center">
              <div className="bg-secondary-100 w-12 h-12 sm:w-14 sm:h-14 lg:w-16 lg:h-16 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4">
                <Users className="w-6 h-6 sm:w-7 sm:h-7 lg:w-8 lg:h-8 text-secondary-600" />
              </div>
              <h3 className="text-xs sm:text-sm font-medium text-gray-600 uppercase tracking-wide mb-1 sm:mb-2">
                Clientes Activos
              </h3>
              {loading ? (
                <div className="flex items-center justify-center">
                  <div className="w-8 h-8 border-2 border-secondary-500 border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : (
                <p className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 font-poppins">
                  {formatNumber(stats.totalCustomers)}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Monthly Orders Chart Section */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-8 sm:mb-12">
        <MonthlyOrdersChart 
          data={monthlyOrderData}
          loading={chartLoading}
        />
      </div>

      {/* Quick Actions Section */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-8 sm:mb-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 lg:gap-8">
          {/* New Order Card */}
          <div 
            className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 lg:p-8 border border-gray-100 hover:shadow-xl transition-all duration-300 transform hover:scale-105 cursor-pointer"
            onClick={() => navigate('/pedidos/nuevo')}
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
              <div className="flex-1">
                <div className="bg-primary-500 w-12 h-12 sm:w-14 sm:h-14 lg:w-16 lg:h-16 rounded-2xl flex items-center justify-center mb-3 sm:mb-4">
                  <Plus className="w-6 h-6 sm:w-7 sm:h-7 lg:w-8 lg:h-8 text-white" />
                </div>
                <h3 className="text-lg sm:text-xl font-semibold text-gray-900 font-poppins mb-1 sm:mb-2">
                  New Order
                </h3>
                <p className="text-sm sm:text-base text-gray-600">
                  Create a new customer order
                </p>
              </div>
              <div className="bg-gray-100 hover:bg-primary-500 hover:text-white p-2 sm:p-3 rounded-full transition-all duration-300 mt-4 sm:mt-0 sm:ml-4 self-end sm:self-start">
                <ShoppingCart className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
            </div>
          </div>

          {/* New Customer Card */}
          <div 
            className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 lg:p-8 border border-gray-100 hover:shadow-xl transition-all duration-300 transform hover:scale-105 cursor-pointer"
            onClick={() => navigate('/clientes/nuevo')}
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
              <div className="flex-1">
                <div className="bg-secondary-500 w-12 h-12 sm:w-14 sm:h-14 lg:w-16 lg:h-16 rounded-2xl flex items-center justify-center mb-3 sm:mb-4">
                  <UserPlus className="w-6 h-6 sm:w-7 sm:h-7 lg:w-8 lg:h-8 text-white" />
                </div>
                <h3 className="text-lg sm:text-xl font-semibold text-gray-900 font-poppins mb-1 sm:mb-2">
                  New Customer
                </h3>
                <p className="text-sm sm:text-base text-gray-600">
                  Add a new customer profile
                </p>
              </div>
              <div className="bg-gray-100 hover:bg-secondary-500 hover:text-white p-2 sm:p-3 rounded-full transition-all duration-300 mt-4 sm:mt-0 sm:ml-4 self-end sm:self-start">
                <Users className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
};

export default LandingPage;