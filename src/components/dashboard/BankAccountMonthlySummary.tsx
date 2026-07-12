import React, { useState, useEffect } from 'react';
import { Building2, TrendingUp, TrendingDown, Receipt, ChevronLeft, ChevronRight, Loader as Loader2 } from 'lucide-react';
import { financialService } from '../../services/financialService';

interface BankAccountMonthlySummaryProps {
  bankAccountId: string;
  bankAccountName: string;
  accentColor: 'red' | 'yellow';
}

interface SummaryData {
  totalIncome: number;
  totalExpenses: number;
  netBalance: number;
  ivaCobrado: number;
  ivaPagado: number;
  ivaNeto: number;
  isrRetenido: number;
  incomeCount: number;
  expenseCount: number;
}

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const BankAccountMonthlySummary: React.FC<BankAccountMonthlySummaryProps> = ({
  bankAccountId,
  bankAccountName,
  accentColor,
}) => {
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth());
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [data, setData] = useState<SummaryData | null>(null);
  const [loading, setLoading] = useState(true);

  const colorClasses = accentColor === 'red'
    ? { bg: 'bg-red-50', icon: 'bg-red-100 text-red-600', border: 'border-red-100', accent: 'text-red-600' }
    : { bg: 'bg-amber-50', icon: 'bg-amber-100 text-amber-600', border: 'border-amber-100', accent: 'text-amber-600' };

  useEffect(() => {
    loadData();
  }, [selectedMonth, selectedYear, bankAccountId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const startDate = new Date(selectedYear, selectedMonth, 1);
      const endDate = new Date(selectedYear, selectedMonth + 1, 0);

      const result = await financialService.getExcelReportData(startDate, endDate, bankAccountId);

      const totalIncome = result.incomes.reduce((sum, r) => sum + r.amount, 0);
      const totalExpenses = result.expenses.reduce((sum, r) => sum + r.total, 0);
      const ivaCobrado = result.incomes.reduce((sum, r) => sum + r.iva, 0);
      const ivaPagado = result.expenses.reduce((sum, r) => sum + r.iva, 0);
      const isrRetenido = result.expenses.reduce((sum, r) => sum + r.isr, 0);

      setData({
        totalIncome,
        totalExpenses,
        netBalance: totalIncome - totalExpenses,
        ivaCobrado,
        ivaPagado,
        ivaNeto: ivaCobrado - ivaPagado,
        isrRetenido,
        incomeCount: result.incomes.length,
        expenseCount: result.expenses.length,
      });
    } catch (err) {
      console.error('Error loading bank account summary:', err);
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  const goToPreviousMonth = () => {
    if (selectedMonth === 0) {
      setSelectedMonth(11);
      setSelectedYear(selectedYear - 1);
    } else {
      setSelectedMonth(selectedMonth - 1);
    }
  };

  const goToNextMonth = () => {
    const isCurrentMonth = selectedMonth === now.getMonth() && selectedYear === now.getFullYear();
    if (isCurrentMonth) return;

    if (selectedMonth === 11) {
      setSelectedMonth(0);
      setSelectedYear(selectedYear + 1);
    } else {
      setSelectedMonth(selectedMonth + 1);
    }
  };

  const isCurrentMonth = selectedMonth === now.getMonth() && selectedYear === now.getFullYear();

  const formatCurrency = (value: number): string => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 2,
    }).format(value);
  };

  return (
    <div className={`bg-white rounded-xl sm:rounded-2xl shadow-lg p-4 sm:p-6 border ${colorClasses.border}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className={`${colorClasses.icon} p-2 rounded-lg`}>
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">{bankAccountName}</h3>
            <p className="text-sm text-gray-500">Resumen mensual</p>
          </div>
        </div>
      </div>

      {/* Month Selector */}
      <div className="flex items-center justify-center space-x-3 mb-5">
        <button
          onClick={goToPreviousMonth}
          className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors text-gray-500"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="text-sm font-medium text-gray-700 min-w-[140px] text-center">
          {MONTH_NAMES[selectedMonth]} {selectedYear}
        </span>
        <button
          onClick={goToNextMonth}
          disabled={isCurrentMonth}
          className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors text-gray-500 disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
        </div>
      ) : data ? (
        <div className="space-y-4">
          {/* Financial Summary */}
          <div className={`${colorClasses.bg} rounded-lg p-3`}>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <p className="text-xs text-gray-500 mb-0.5">Ingresos</p>
                <p className="text-sm font-semibold text-green-700">{formatCurrency(data.totalIncome)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 mb-0.5">Gastos</p>
                <p className="text-sm font-semibold text-red-700">{formatCurrency(data.totalExpenses)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 mb-0.5">Balance</p>
                <p className={`text-sm font-semibold ${data.netBalance >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                  {formatCurrency(data.netBalance)}
                </p>
              </div>
            </div>
          </div>

          {/* Tax Summary */}
          <div className="border-t border-gray-100 pt-3">
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Resumen Fiscal</h4>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <TrendingUp className="w-3.5 h-3.5 text-green-500" />
                  <span className="text-sm text-gray-600">IVA Cobrado</span>
                </div>
                <span className="text-sm font-medium text-gray-900">{formatCurrency(data.ivaCobrado)}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <TrendingDown className="w-3.5 h-3.5 text-red-500" />
                  <span className="text-sm text-gray-600">IVA Pagado</span>
                </div>
                <span className="text-sm font-medium text-gray-900">{formatCurrency(data.ivaPagado)}</span>
              </div>
              <div className="flex items-center justify-between border-t border-gray-50 pt-1.5">
                <span className="text-sm font-medium text-gray-700">IVA Neto</span>
                <span className={`text-sm font-bold ${data.ivaNeto >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                  {formatCurrency(data.ivaNeto)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Receipt className="w-3.5 h-3.5 text-gray-400" />
                  <span className="text-sm text-gray-600">ISR Retenido</span>
                </div>
                <span className="text-sm font-medium text-gray-900">{formatCurrency(data.isrRetenido)}</span>
              </div>
            </div>
          </div>

          {/* Counts */}
          <div className="border-t border-gray-100 pt-3 flex justify-between text-xs text-gray-400">
            <span>{data.incomeCount} ingresos</span>
            <span>{data.expenseCount} gastos</span>
          </div>
        </div>
      ) : (
        <p className="text-sm text-gray-500 text-center py-4">No se pudieron cargar los datos</p>
      )}
    </div>
  );
};

export default BankAccountMonthlySummary;
