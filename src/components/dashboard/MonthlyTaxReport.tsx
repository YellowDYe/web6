import React, { useState } from 'react';
import { Receipt, TrendingUp, TrendingDown, Loader as Loader2, BarChart3, Table, Calendar } from 'lucide-react';
import { MonthlyTaxData } from '../../services/financialService';

export type TimePeriod = 'last_7_days' | 'last_week' | 'previous_week' | 'last_14_days' | 'current_month' | 'prior_month' | 'last_3_months' | 'last_6_months' | 'last_12_months' | 'all_time' | 'custom';

interface MonthlyTaxReportProps {
  data: MonthlyTaxData[];
  loading: boolean;
  currentMonthTotals: {
    ivaCobrado: number;
    ivaPagado: number;
    isr: number;
  };
  periodLabel?: string;
  onPeriodChange?: (period: TimePeriod) => void;
  selectedPeriod?: TimePeriod;
}

const MonthlyTaxReport: React.FC<MonthlyTaxReportProps> = ({
  data,
  loading,
  currentMonthTotals,
  periodLabel,
  onPeriodChange,
  selectedPeriod = 'current_month'
}) => {
  const [viewMode, setViewMode] = useState<'chart' | 'table'>('chart');

  const periodOptions: { value: TimePeriod; label: string }[] = [
    { value: 'last_7_days', label: 'Últimos 7 días' },
    { value: 'last_week', label: 'Última semana' },
    { value: 'previous_week', label: 'Semana anterior' },
    { value: 'last_14_days', label: 'Últimos 14 días' },
    { value: 'current_month', label: 'Mes actual' },
    { value: 'prior_month', label: 'Mes anterior' },
    { value: 'last_3_months', label: 'Últimos 3 meses' },
    { value: 'last_6_months', label: 'Últimos 6 meses' },
    { value: 'last_12_months', label: 'Últimos 12 meses' },
    { value: 'all_time', label: 'Todo el tiempo' },
    { value: 'custom', label: 'Rango personalizado...' }
  ];

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const getCurrentMonthName = () => {
    return new Date().toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
  };

  const maxValue = Math.max(
    ...data.map(d => Math.max(d.ivaCobrado, d.ivaPagado, d.isr))
  );

  const getBarHeight = (value: number) => {
    if (maxValue === 0) return 2;
    if (value === 0) return 2;
    const percentage = value / maxValue;
    const chartHeight = 200;
    return Math.max(8, percentage * chartHeight);
  };

  return (
    <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg p-4 sm:p-6 lg:p-8 border border-gray-100">
      <div className="flex flex-col mb-4 sm:mb-6 gap-3 sm:gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2 sm:space-x-3 min-w-0 flex-1">
            <div className="bg-secondary-100 p-1.5 sm:p-2 rounded-lg flex-shrink-0">
              <Receipt className="w-4 h-4 sm:w-5 sm:h-5 text-secondary-600" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-base sm:text-lg lg:text-xl font-semibold text-gray-900 font-poppins truncate">
                Reporte de Impuestos
              </h3>
              {periodLabel && (
                <p className="text-xs sm:text-sm text-gray-600 flex items-center mt-1 truncate">
                  <Calendar className="w-3 h-3 mr-1 flex-shrink-0" />
                  <span className="truncate">{periodLabel}</span>
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
          {onPeriodChange && (
            <select
              value={selectedPeriod}
              onChange={(e) => onPeriodChange(e.target.value as TimePeriod)}
              className="w-full sm:flex-1 px-2 sm:px-3 py-1.5 sm:py-2 border border-gray-300 rounded-lg text-xs sm:text-sm focus:ring-2 focus:ring-secondary-500 focus:border-secondary-500 transition-colors"
            >
              {periodOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          )}

          <div className="flex items-center space-x-1 sm:space-x-2 bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setViewMode('chart')}
              className={`flex-1 sm:flex-initial px-2 sm:px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                viewMode === 'chart'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <BarChart3 className="w-3 h-3 sm:w-4 sm:h-4 inline mr-0.5 sm:mr-1" />
              Gráfica
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`flex-1 sm:flex-initial px-2 sm:px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                viewMode === 'table'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <Table className="w-3 h-3 sm:w-4 sm:h-4 inline mr-0.5 sm:mr-1" />
              Tabla
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-secondary-500" />
          <span className="ml-3 text-gray-600">Cargando datos fiscales...</span>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            <div className="bg-gradient-to-br from-success-50 to-success-100 border border-success-200 rounded-lg sm:rounded-xl p-4 sm:p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="bg-success-500 p-2 rounded-lg">
                  <TrendingUp className="w-5 h-5 text-white" />
                </div>
                <span className="text-xs font-medium text-success-700 bg-success-200 px-2 py-1 rounded-full">
                  Cobrado
                </span>
              </div>
              <h4 className="text-sm font-medium text-success-800 mb-1">
                IVA Cobrado
              </h4>
              <p className="text-2xl font-bold text-success-900 font-poppins">
                {formatCurrency(currentMonthTotals.ivaCobrado)}
              </p>
              <p className="text-xs text-success-700 mt-2">
                De facturas emitidas
              </p>
            </div>

            <div className="bg-gradient-to-br from-red-50 to-red-100 border border-red-200 rounded-lg sm:rounded-xl p-4 sm:p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="bg-red-500 p-2 rounded-lg">
                  <TrendingDown className="w-5 h-5 text-white" />
                </div>
                <span className="text-xs font-medium text-red-700 bg-red-200 px-2 py-1 rounded-full">
                  Pagado
                </span>
              </div>
              <h4 className="text-sm font-medium text-red-800 mb-1">
                IVA Pagado
              </h4>
              <p className="text-2xl font-bold text-red-900 font-poppins">
                {formatCurrency(currentMonthTotals.ivaPagado)}
              </p>
              <p className="text-xs text-red-700 mt-2">
                De gastos registrados
              </p>
            </div>

            <div className="bg-gradient-to-br from-orange-50 to-orange-100 border border-orange-200 rounded-lg sm:rounded-xl p-4 sm:p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="bg-orange-500 p-2 rounded-lg">
                  <Receipt className="w-5 h-5 text-white" />
                </div>
                <span className="text-xs font-medium text-orange-700 bg-orange-200 px-2 py-1 rounded-full">
                  Retenido
                </span>
              </div>
              <h4 className="text-sm font-medium text-orange-800 mb-1">
                ISR
              </h4>
              <p className="text-2xl font-bold text-orange-900 font-poppins">
                {formatCurrency(currentMonthTotals.isr)}
              </p>
              <p className="text-xs text-orange-700 mt-2">
                De gastos registrados
              </p>
            </div>
          </div>

          {/* Chart View */}
          {viewMode === 'chart' && (
            <div className="bg-gray-50 rounded-xl p-5 border border-gray-200">
              <h4 className="text-sm font-semibold text-gray-900 mb-6 flex items-center">
                <span className="bg-gray-200 p-1.5 rounded-lg mr-2">
                  <BarChart3 className="w-4 h-4 text-gray-700" />
                </span>
                Tendencia Mensual de Impuestos (Últimos 12 Meses)
              </h4>

              <div className="flex items-center justify-end space-x-2 sm:space-x-4 mb-4 text-xs overflow-x-auto pb-2">
                <div className="flex items-center space-x-1.5">
                  <div className="w-3 h-3 bg-success-500 rounded"></div>
                  <span className="text-gray-600">IVA Cobrado</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <div className="w-3 h-3 bg-red-500 rounded"></div>
                  <span className="text-gray-600">IVA Pagado</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <div className="w-3 h-3 bg-orange-500 rounded"></div>
                  <span className="text-gray-600">ISR</span>
                </div>
              </div>

              {/* Desktop View - Vertical Bars */}
              <div className="relative hidden sm:block">
                <div className="flex items-end justify-between space-x-2 h-[200px] mb-4">
                  {data.map((month, index) => {
                    const ivaBarHeight = getBarHeight(month.ivaCobrado);
                    const ivaPagadoBarHeight = getBarHeight(month.ivaPagado);
                    const isrBarHeight = getBarHeight(month.isr);

                    return (
                      <div key={index} className="flex-1 flex items-end space-x-0.5 group relative min-w-[24px]">
                        <div
                          className="w-full bg-success-500 rounded-t transition-all duration-300 hover:opacity-80"
                          style={{ height: `${ivaBarHeight}px` }}
                          title={`IVA Cobrado: ${formatCurrency(month.ivaCobrado)}`}
                        />
                        <div
                          className="w-full bg-red-500 rounded-t transition-all duration-300 hover:opacity-80"
                          style={{ height: `${ivaPagadoBarHeight}px` }}
                          title={`IVA Pagado: ${formatCurrency(month.ivaPagado)}`}
                        />
                        <div
                          className="w-full bg-orange-500 rounded-t transition-all duration-300 hover:opacity-80"
                          style={{ height: `${isrBarHeight}px` }}
                          title={`ISR: ${formatCurrency(month.isr)}`}
                        />

                        <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-20">
                          <div className="text-center">
                            <div className="font-medium mb-1">{month.month}</div>
                            <div className="text-success-300">Cobrado: {formatCurrency(month.ivaCobrado)}</div>
                            <div className="text-red-300">Pagado: {formatCurrency(month.ivaPagado)}</div>
                            <div className="text-orange-300">ISR: {formatCurrency(month.isr)}</div>
                          </div>
                          <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex justify-between text-xs text-gray-600">
                  {data.map((month, index) => (
                    <span key={index} className="flex-1 text-center min-w-[24px]">
                      {month.month.slice(0, 3)}
                    </span>
                  ))}
                </div>
              </div>

              {/* Mobile View - Horizontal Bars */}
              <div className="relative block sm:hidden">
                <div className="space-y-4 overflow-y-auto max-h-[600px]">
                  {data.map((month, index) => {
                    const ivaBarWidth = getBarHeight(month.ivaCobrado);
                    const ivaPagadoBarWidth = getBarHeight(month.ivaPagado);
                    const isrBarWidth = getBarHeight(month.isr);
                    const maxBarWidth = 200;

                    return (
                      <div key={index} className="flex items-center space-x-2 group relative">
                        {/* Month Label */}
                        <div className="w-12 flex-shrink-0 text-[10px] text-gray-600 font-medium text-right pr-2">
                          {month.month.slice(0, 3)}
                        </div>

                        {/* Bars Container */}
                        <div className="flex-1 space-y-1.5">
                          {/* IVA Cobrado Bar */}
                          <div className="flex items-center">
                            <div
                              className="bg-success-500 rounded-r transition-all duration-300 hover:opacity-80 h-3"
                              style={{ width: `${(ivaBarWidth / maxBarWidth) * 100}%` }}
                              title={`IVA Cobrado: ${formatCurrency(month.ivaCobrado)}`}
                            />
                          </div>

                          {/* IVA Pagado Bar */}
                          <div className="flex items-center">
                            <div
                              className="bg-red-500 rounded-r transition-all duration-300 hover:opacity-80 h-3"
                              style={{ width: `${(ivaPagadoBarWidth / maxBarWidth) * 100}%` }}
                              title={`IVA Pagado: ${formatCurrency(month.ivaPagado)}`}
                            />
                          </div>

                          {/* ISR Bar */}
                          <div className="flex items-center">
                            <div
                              className="bg-orange-500 rounded-r transition-all duration-300 hover:opacity-80 h-3"
                              style={{ width: `${(isrBarWidth / maxBarWidth) * 100}%` }}
                              title={`ISR: ${formatCurrency(month.isr)}`}
                            />
                          </div>
                        </div>

                        {/* Tooltip on hover */}
                        <div className="absolute left-16 top-1/2 transform -translate-y-1/2 ml-2 px-3 py-2 bg-gray-900 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-20">
                          <div>
                            <div className="font-medium mb-1">{month.month}</div>
                            <div className="text-success-300">Cobrado: {formatCurrency(month.ivaCobrado)}</div>
                            <div className="text-red-300">Pagado: {formatCurrency(month.ivaPagado)}</div>
                            <div className="text-orange-300">ISR: {formatCurrency(month.isr)}</div>
                          </div>
                          <div className="absolute left-0 top-1/2 transform -translate-x-full -translate-y-1/2 w-0 h-0 border-t-4 border-b-4 border-r-4 border-transparent border-r-gray-900"></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Table View */}
          {viewMode === 'table' && (
            <div className="bg-gray-50 rounded-xl p-5 border border-gray-200">
              <h4 className="text-sm font-semibold text-gray-900 mb-4 flex items-center">
                <span className="bg-gray-200 p-1.5 rounded-lg mr-2">
                  <Receipt className="w-4 h-4 text-gray-700" />
                </span>
                Histórico Mensual (Últimos 12 Meses)
              </h4>
              <div className="overflow-x-auto">
                <table className="min-w-full">
                <thead>
                  <tr className="border-b border-gray-300">
                    <th className="text-left text-xs font-semibold text-gray-700 uppercase tracking-wider pb-3 px-2">
                      Mes
                    </th>
                    <th className="text-right text-xs font-semibold text-gray-700 uppercase tracking-wider pb-3 px-2">
                      IVA Cobrado
                    </th>
                    <th className="text-right text-xs font-semibold text-gray-700 uppercase tracking-wider pb-3 px-2">
                      IVA Pagado
                    </th>
                    <th className="text-right text-xs font-semibold text-gray-700 uppercase tracking-wider pb-3 px-2">
                      ISR
                    </th>
                    <th className="text-right text-xs font-semibold text-gray-700 uppercase tracking-wider pb-3 px-2">
                      Diferencia IVA
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((month, index) => {
                    const ivaDifference = month.ivaCobrado - month.ivaPagado;
                    const isCurrentMonth = index === data.length - 1;

                    return (
                      <tr
                        key={`${month.year}-${month.monthNumber}`}
                        className={`border-b border-gray-200 ${
                          isCurrentMonth ? 'bg-blue-50' : 'hover:bg-gray-100'
                        } transition-colors`}
                      >
                        <td className="py-3 px-2">
                          <span className={`text-sm font-medium ${
                            isCurrentMonth ? 'text-blue-900' : 'text-gray-900'
                          }`}>
                            {month.month}
                            {isCurrentMonth && (
                              <span className="ml-2 text-xs bg-blue-500 text-white px-2 py-0.5 rounded-full">
                                Actual
                              </span>
                            )}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-right">
                          <span className="text-sm font-semibold text-success-700">
                            {formatCurrency(month.ivaCobrado)}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-right">
                          <span className="text-sm font-semibold text-red-700">
                            {formatCurrency(month.ivaPagado)}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-right">
                          <span className="text-sm font-semibold text-orange-700">
                            {formatCurrency(month.isr)}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-right">
                          <span className={`text-sm font-bold ${
                            ivaDifference > 0
                              ? 'text-success-700'
                              : ivaDifference < 0
                              ? 'text-red-700'
                              : 'text-gray-700'
                          }`}>
                            {formatCurrency(ivaDifference)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            </div>
          )}

          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
            <div className="flex items-start space-x-3">
              <div className="bg-blue-500 p-2 rounded-lg flex-shrink-0">
                <Receipt className="w-4 h-4 text-white" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-blue-900 mb-1">
                  Resumen Fiscal del Período Seleccionado
                </h4>
                <div className="text-sm text-blue-800 space-y-1">
                  <p>
                    <span className="font-medium">Diferencia IVA:</span>{' '}
                    <span className={`font-bold ${
                      currentMonthTotals.ivaCobrado - currentMonthTotals.ivaPagado > 0
                        ? 'text-success-700'
                        : 'text-red-700'
                    }`}>
                      {formatCurrency(currentMonthTotals.ivaCobrado - currentMonthTotals.ivaPagado)}
                    </span>
                    {currentMonthTotals.ivaCobrado - currentMonthTotals.ivaPagado > 0 ? (
                      <span className="text-xs ml-1">(A favor del SAT)</span>
                    ) : currentMonthTotals.ivaCobrado - currentMonthTotals.ivaPagado < 0 ? (
                      <span className="text-xs ml-1">(Saldo a favor)</span>
                    ) : null}
                  </p>
                  <p className="text-xs text-blue-700 mt-2">
                    {periodLabel
                      ? `Los datos reflejan los impuestos del período: ${periodLabel.toLowerCase()}`
                      : `Los datos reflejan los impuestos del mes ${getCurrentMonthName().toLowerCase()}`
                    }
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MonthlyTaxReport;
