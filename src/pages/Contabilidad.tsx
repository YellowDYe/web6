import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calculator, TrendingUp, TrendingDown, DollarSign, CreditCard, ArrowRight, FileText, Calendar, Truck, Tag, Loader as Loader2, Building, ChartBar as BarChart2, Mail, CloudDownload, Wallet } from 'lucide-react';
import { financialService, FinancialStats } from '../services/financialService';
import { bankAccountService } from '../services/bankAccountService';
import { bankAccountMovementService } from '../services/bankAccountMovementService';
import { BankAccount } from '../types/bankAccount';

interface ModuleCardProps {
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  path: string;
  color: string;
  amount?: number;
  trend?: 'up' | 'down' | 'neutral';
  trendPercentage?: number;
}

const ModuleCard: React.FC<ModuleCardProps> = ({ 
  title, 
  description, 
  icon: Icon, 
  path, 
  color, 
  amount, 
  trend, 
  trendPercentage 
}) => {
  const navigate = useNavigate();

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const getTrendIcon = () => {
    switch (trend) {
      case 'up':
        return <TrendingUp className="w-4 h-4 text-success-600" />;
      case 'down':
        return <TrendingDown className="w-4 h-4 text-red-600" />;
      default:
        return null;
    }
  };

  const getTrendColor = () => {
    switch (trend) {
      case 'up':
        return 'text-success-600';
      case 'down':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  return (
    <div 
      className="bg-white rounded-2xl shadow-lg p-6 lg:p-8 border border-gray-100 hover:shadow-xl transition-all duration-300 transform hover:scale-[1.02] cursor-pointer group"
      onClick={() => navigate(path)}
    >
      <div className="flex flex-col h-full">
        <div className="flex items-start justify-between mb-4">
          <div className={`${color} w-14 h-14 lg:w-16 lg:h-16 rounded-2xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110`}>
            <Icon className="w-7 h-7 lg:w-8 lg:h-8 text-white" />
          </div>
          <div className="bg-gray-100 group-hover:bg-primary-500 group-hover:text-white p-2 rounded-full transition-all duration-300">
            <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
          </div>
        </div>
        
        <div className="flex-1">
          <h3 className="text-xl lg:text-2xl font-semibold text-gray-900 font-poppins mb-2">
            {title}
          </h3>
          <p className="text-gray-600 mb-4 leading-relaxed">
            {description}
          </p>
          
          {amount !== undefined && (
            <div className="mt-auto">
              <p className="text-2xl lg:text-3xl font-bold text-gray-900 font-poppins mb-2">
                {formatCurrency(amount)}
              </p>
              {trend && trendPercentage !== undefined && (
                <div className="flex items-center space-x-2">
                  {getTrendIcon()}
                  <span className={`text-sm font-medium ${getTrendColor()}`}>
                    {trendPercentage > 0 ? '+' : ''}{trendPercentage.toFixed(1)}% vs mes anterior
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const Contabilidad: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [financialStats, setFinancialStats] = useState<FinancialStats>({
    totalIncome: 0,
    totalExpenses: 0,
    netBalance: 0,
    profitMargin: 0
  });
  const [currentMonthProfit, setCurrentMonthProfit] = useState<number>(0);
  const [currentMonthIncome, setCurrentMonthIncome] = useState<number>(0);
  const [currentMonthExpenses, setCurrentMonthExpenses] = useState<number>(0);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [accountBalances, setAccountBalances] = useState<Record<string, number>>({});
  const [trends, setTrends] = useState({
    incomeTrend: 0,
    expensesTrend: 0
  });
  const [error, setError] = useState<string | null>(null);

  // Load financial data on component mount
  useEffect(() => {
    loadFinancialData();
  }, []);

  const loadFinancialData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [stats, currentProfit, currentIncome, currentExpenses, monthlyTrends, accounts] = await Promise.all([
        financialService.getFinancialStats(),
        financialService.getCurrentMonthProfit(),
        financialService.getCurrentMonthIncome(),
        financialService.getCurrentMonthExpenses(),
        financialService.getMonthlyTrends(),
        bankAccountService.getAccounts()
      ]);

      setFinancialStats(stats);
      setCurrentMonthProfit(currentProfit);
      setCurrentMonthIncome(currentIncome);
      setCurrentMonthExpenses(currentExpenses);
      setTrends(monthlyTrends);
      setBankAccounts(accounts);

      // Load current balances for all accounts
      const balances: Record<string, number> = {};
      for (const account of accounts) {
        try {
          const balance = await bankAccountMovementService.getCalculatedBalance(account.account_id);
          balances[account.account_id] = balance;
        } catch (err) {
          console.error(`Error loading balance for account ${account.account_id}:`, err);
          balances[account.account_id] = account.initial_balance;
        }
      }
      setAccountBalances(balances);
    } catch (err) {
      console.error('Error loading financial data:', err);
      setError('Error al cargar los datos financieros');
    } finally {
      setLoading(false);
    }
  };
  const getCurrentMonthName = () => {
    return new Date().toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const getTrendIcon = (trend: number) => {
    if (trend > 0) return <TrendingUp className="w-4 h-4 text-success-600" />;
    if (trend < 0) return <TrendingDown className="w-4 h-4 text-red-600" />;
    return null;
  };

  const getTrendColor = (trend: number) => {
    if (trend > 0) return 'text-success-600';
    if (trend < 0) return 'text-red-600';
    return 'text-gray-600';
  };

  const getBalanceColor = (balance: number) => {
    if (balance > 0) return 'text-success-600';
    if (balance < 0) return 'text-red-600';
    return 'text-gray-600';
  };

  const getCurrentBalance = (account: BankAccount) => {
    return accountBalances[account.account_id] ?? account.initial_balance;
  };

  const getTotalBankBalance = () => {
    return Object.values(accountBalances).reduce((total, balance) => total + balance, 0);
  };

  const mainModules = [
    {
      title: 'Ingresos',
      description: 'Gestiona y analiza todos los ingresos del negocio, incluyendo ventas, facturación y reportes de ingresos mensuales.',
      icon: TrendingUp,
      path: '/contabilidad/ingresos',
      color: 'bg-success-500',
      amount: currentMonthIncome,
      trend: trends.incomeTrend > 0 ? 'up' : trends.incomeTrend < 0 ? 'down' : 'neutral' as const,
      trendPercentage: trends.incomeTrend
    },
    {
      title: 'Gastos',
      description: 'Controla y categoriza todos los gastos operativos, incluyendo ingredientes, personal, servicios y gastos administrativos.',
      icon: TrendingDown,
      path: '/contabilidad/gastos',
      color: 'bg-red-500',
      amount: currentMonthExpenses,
      trend: trends.expensesTrend > 0 ? 'up' : trends.expensesTrend < 0 ? 'down' : 'neutral' as const,
      trendPercentage: trends.expensesTrend
    }
  ];

  const managementModules = [
    {
      title: 'Cuentas Bancarias',
      description: 'Administra y controla todas las cuentas bancarias del negocio, incluyendo saldos y movimientos financieros.',
      icon: CreditCard,
      path: '/contabilidad/cuentas-bancarias',
      color: 'bg-blue-500'
    },
    {
      title: 'Proveedores',
      description: 'Administra proveedores y sus datos de contacto, información fiscal y gestión de gastos relacionados.',
      icon: Truck,
      path: '/contabilidad/gastos/proveedores',
      color: 'bg-primary-500'
    },
    {
      title: 'Conceptos de Gastos',
      description: 'Define y gestiona conceptos y categorías de gastos para organizar y clasificar los gastos del negocio.',
      icon: Tag,
      path: '/contabilidad/gastos/conceptos',
      color: 'bg-secondary-500'
    },
    {
      title: 'Reportes',
      description: 'Visualiza reportes financieros detallados, gráficas de comparación y análisis de gastos por categoría.',
      icon: BarChart2,
      path: '/contabilidad/reportes',
      color: 'bg-accent-500'
    },
    {
      title: 'Facturas por Email',
      description: 'Importa y procesa facturas automáticamente desde tu correo Gmail, con extracción de datos XML y PDF.',
      icon: Mail,
      path: '/contabilidad/facturas-email',
      color: 'bg-red-500'
    },
    {
      title: 'CFDI Global',
      description: 'Genera una Factura Global al Público en General para facturas pagadas sin CFDI individual.',
      icon: FileText,
      path: '/contabilidad/cfdi-global',
      color: 'bg-amber-500'
    },
    {
      title: 'Recuperar CFDI SAT',
      description: 'Descarga masiva de CFDI emitidos y recibidos directamente desde el portal del SAT.',
      icon: CloudDownload,
      path: '/contabilidad/recuperar-cfdi',
      color: 'bg-emerald-600'
    },
    {
      title: 'Gastos Mercado Pago',
      description: 'Importa retiros, transferencias y comisiones de Mercado Pago como gastos.',
      icon: Wallet,
      path: '/contabilidad/mercado-pago-gastos',
      color: 'bg-cyan-500'
    }
  ];

  return (
    <div className="min-h-full bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 mb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="flex items-center space-x-4 mb-6">
            <div className="bg-primary-100 p-3 rounded-xl">
              <Calculator className="w-8 h-8 text-primary-600" />
            </div>
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 font-poppins">
                Contabilidad
              </h1>
              <p className="text-gray-600 mt-2 text-lg">
                Panel de control financiero y análisis contable
              </p>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center space-x-2">
              <span>{error}</span>
            </div>
          )}

          {/* Key Metrics Summary - Moved to Top */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            {/* Current Month */}
            <div className="bg-gradient-to-br from-primary-50 to-primary-100 border border-primary-200 rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="bg-primary-500 p-2 rounded-lg">
                  <Calendar className="w-5 h-5 text-white" />
                </div>
                <span className="text-xs font-medium text-primary-700 bg-primary-200 px-2 py-1 rounded-full">
                  Actual
                </span>
              </div>
              <h3 className="text-sm font-medium text-primary-800 mb-1">
                Período Actual
              </h3>
              <p className="text-2xl font-bold text-primary-900 font-poppins">
                {getCurrentMonthName()}
              </p>
            </div>

            {/* Current Month Profit */}
            <div className={`bg-gradient-to-br border rounded-xl p-5 ${
              currentMonthProfit >= 0
                ? 'from-success-50 to-success-100 border-success-200'
                : 'from-red-50 to-red-100 border-red-200'
            }`}>
              <div className="flex items-center justify-between mb-3">
                <div className={`p-2 rounded-lg ${
                  currentMonthProfit >= 0 ? 'bg-success-500' : 'bg-red-500'
                }`}>
                  <DollarSign className="w-5 h-5 text-white" />
                </div>
                <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                  currentMonthProfit >= 0
                    ? 'text-success-700 bg-success-200'
                    : 'text-red-700 bg-red-200'
                }`}>
                  Balance
                </span>
              </div>
              <h3 className={`text-sm font-medium mb-1 ${
                currentMonthProfit >= 0 ? 'text-success-800' : 'text-red-800'
              }`}>
                Utilidad del Mes
              </h3>
              {loading ? (
                <div className="flex items-center">
                  <Loader2 className={`w-6 h-6 animate-spin ${
                    currentMonthProfit >= 0 ? 'text-success-500' : 'text-red-500'
                  }`} />
                </div>
              ) : (
                <p className={`text-2xl font-bold font-poppins ${
                  currentMonthProfit >= 0 ? 'text-success-900' : 'text-red-900'
                }`}>
                  {formatCurrency(currentMonthProfit)}
                </p>
              )}
            </div>

            {/* Current Month Income */}
            <div className="bg-gradient-to-br from-success-50 to-success-100 border border-success-200 rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="bg-success-500 p-2 rounded-lg">
                  <TrendingUp className="w-5 h-5 text-white" />
                </div>
                {!loading && trends.incomeTrend !== 0 && (
                  <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                    trends.incomeTrend > 0
                      ? 'text-success-700 bg-success-200'
                      : 'text-red-700 bg-red-200'
                  }`}>
                    {trends.incomeTrend > 0 ? '+' : ''}{trends.incomeTrend.toFixed(1)}%
                  </span>
                )}
              </div>
              <h3 className="text-sm font-medium text-success-800 mb-1">
                Ingresos del Mes
              </h3>
              {loading ? (
                <div className="flex items-center">
                  <Loader2 className="w-6 h-6 animate-spin text-success-500" />
                </div>
              ) : (
                <p className="text-2xl font-bold text-success-900 font-poppins">
                  {formatCurrency(currentMonthIncome)}
                </p>
              )}
            </div>

            {/* Current Month Expenses */}
            <div className="bg-gradient-to-br from-red-50 to-red-100 border border-red-200 rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="bg-red-500 p-2 rounded-lg">
                  <TrendingDown className="w-5 h-5 text-white" />
                </div>
                {!loading && trends.expensesTrend !== 0 && (
                  <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                    trends.expensesTrend > 0
                      ? 'text-red-700 bg-red-200'
                      : 'text-success-700 bg-success-200'
                  }`}>
                    {trends.expensesTrend > 0 ? '+' : ''}{trends.expensesTrend.toFixed(1)}%
                  </span>
                )}
              </div>
              <h3 className="text-sm font-medium text-red-800 mb-1">
                Gastos del Mes
              </h3>
              {loading ? (
                <div className="flex items-center">
                  <Loader2 className="w-6 h-6 animate-spin text-red-500" />
                </div>
              ) : (
                <p className="text-2xl font-bold text-red-900 font-poppins">
                  {formatCurrency(currentMonthExpenses)}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bank Accounts Summary Section */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-8 sm:mb-12">
        <div className="bg-white rounded-2xl shadow-lg p-6 lg:p-8 border border-gray-100">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <div className="bg-blue-100 p-2 rounded-lg">
                <CreditCard className="w-5 h-5 text-blue-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 font-poppins">
                Resumen de Cuentas Bancarias
              </h3>
            </div>
            <button
              onClick={() => navigate('/contabilidad/cuentas-bancarias')}
              className="text-sm text-primary-600 hover:text-primary-700 font-medium flex items-center space-x-1 transition-colors"
            >
              <span>Ver todas</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
              <span className="ml-2 text-gray-600">Cargando cuentas...</span>
            </div>
          ) : bankAccounts.length === 0 ? (
            <div className="text-center py-8">
              <div className="bg-gray-100 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                <CreditCard className="w-6 h-6 text-gray-400" />
              </div>
              <p className="text-gray-600 mb-4">No hay cuentas bancarias registradas</p>
              <button
                onClick={() => navigate('/contabilidad/cuentas-bancarias')}
                className="bg-primary-500 hover:bg-primary-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
              >
                Agregar Primera Cuenta
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Total Balance Card */}
              <div className="bg-gradient-to-r from-blue-50 to-blue-100 border border-blue-200 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="bg-blue-500 p-2 rounded-lg">
                      <DollarSign className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-blue-800">
                        Balance Total de Cuentas
                      </h4>
                      <p className={`text-2xl font-bold font-poppins ${getBalanceColor(getTotalBankBalance())}`}>
                        {formatCurrency(getTotalBankBalance())}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-blue-700">
                      {bankAccounts.length} cuenta{bankAccounts.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
              </div>

              {/* Individual Account Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {bankAccounts.slice(0, 6).map((account) => (
                  <button
                    key={account.id}
                    onClick={() => navigate(`/contabilidad/cuentas-bancarias/${account.account_id}`)}
                    className="bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-xl p-4 text-left transition-all duration-200 transform hover:scale-105 group"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center space-x-2">
                        <div className="bg-primary-100 group-hover:bg-primary-200 p-1.5 rounded-lg transition-colors">
                          <Building className="w-4 h-4 text-primary-600" />
                        </div>
                        <span className="text-xs font-medium text-primary-600 bg-primary-50 px-2 py-1 rounded-full">
                          {account.account_id}
                        </span>
                      </div>
                      <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-primary-600 transition-colors" />
                    </div>
                    
                    <h4 className="font-semibold text-gray-900 mb-1 truncate group-hover:text-primary-900 transition-colors">
                      {account.account_name}
                    </h4>
                    <p className="text-xs text-gray-600 mb-3 line-clamp-2">
                      {account.account_description}
                    </p>
                    
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-500">Saldo actual:</span>
                        <span className={`text-sm font-bold ${getBalanceColor(getCurrentBalance(account))}`}>
                          {formatCurrency(getCurrentBalance(account))}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-500">Saldo inicial:</span>
                        <span className="text-xs text-gray-600">
                          {formatCurrency(account.initial_balance)}
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              {/* Show More Button if there are more than 6 accounts */}
              {bankAccounts.length > 6 && (
                <div className="text-center pt-4">
                  <button
                    onClick={() => navigate('/contabilidad/cuentas-bancarias')}
                    className="text-sm text-primary-600 hover:text-primary-700 font-medium flex items-center space-x-1 mx-auto transition-colors"
                  >
                    <span>Ver todas las cuentas ({bankAccounts.length})</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Navigation Modules Section */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-8 sm:mb-12">
        <div className="space-y-8">
          {/* First Row: Ingresos and Gastos */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
            {mainModules.map((module, index) => (
              <ModuleCard
                key={index}
                title={module.title}
                description={module.description}
                icon={module.icon}
                path={module.path}
                color={module.color}
                amount={module.amount}
                trend={module.trend}
                trendPercentage={module.trendPercentage}
              />
            ))}
          </div>

          {/* Second Row: Management Tools */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            {managementModules.map((module, index) => (
              <ModuleCard
                key={index}
                title={module.title}
                description={module.description}
                icon={module.icon}
                path={module.path}
                color={module.color}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Contabilidad;