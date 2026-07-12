import React, { useState } from 'react';
import { ChartBar as BarChart3, DollarSign, Calculator } from 'lucide-react';
import { MonthlyFinancialData } from '../../services/financialService';

interface FinancialChartProps {
  data: MonthlyFinancialData[];
  loading?: boolean;
  totalIncome: number;
  totalExpenses: number;
}

const FinancialChart: React.FC<FinancialChartProps> = ({
  data,
  loading = false,
  totalIncome,
  totalExpenses
}) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const maxValue = Math.max(...data.map(d => Math.max(d.totalIncome, d.totalExpenses)), 1);

  const getBarHeight = (value: number) => {
    if (maxValue === 0) return 1;
    if (value === 0) return 1;
    const percentage = value / maxValue;
    return Math.max(4, percentage * 100);
  };

  const getIncomeBarColor = (income: number) => {
    if (income === 0) return 'bg-gray-200';
    const intensity = income / maxValue;
    if (intensity >= 0.8) return 'bg-success-600';
    if (intensity >= 0.6) return 'bg-success-500';
    if (intensity >= 0.4) return 'bg-success-400';
    if (intensity >= 0.2) return 'bg-success-300';
    return 'bg-success-200';
  };

  const getExpenseBarColor = (expenses: number) => {
    if (expenses === 0) return 'bg-gray-200';
    const intensity = expenses / maxValue;
    if (intensity >= 0.8) return 'bg-red-600';
    if (intensity >= 0.6) return 'bg-red-500';
    if (intensity >= 0.4) return 'bg-red-400';
    if (intensity >= 0.2) return 'bg-red-300';
    return 'bg-red-200';
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(0)}K`;
    return num.toString();
  };

  const getHighestMonth = () => {
    if (data.length === 0) return null;
    return data.reduce((max, month) =>
      month.totalIncome > max.totalIncome ? month : max
    );
  };

  const highestMonth = getHighestMonth();
  const hoveredData = hoveredIndex !== null ? data[hoveredIndex] : null;

  if (loading) {
    return (
      <div className="hidden md:block bg-white rounded-2xl shadow-lg p-4 sm:p-6 lg:p-8 border border-gray-100">
        <div className="flex items-center space-x-3 mb-6">
          <div className="bg-primary-100 p-2 rounded-lg">
            <BarChart3 className="w-5 h-5 text-primary-600" />
          </div>
          <h3 className="text-lg sm:text-xl font-semibold text-gray-900 font-poppins">
            Comparación Mensual: Ingresos vs Gastos (Últimos 12 Meses)
          </h3>
        </div>
        <div className="animate-pulse">
          <div className="flex items-end justify-between space-x-1 h-[220px] mb-4">
            {[...Array(12)].map((_, index) => (
              <div key={index} className="flex-1 flex items-end justify-center h-full gap-[2px]">
                <div
                  className="w-full bg-gray-200 rounded-t-lg"
                  style={{ height: `${Math.random() * 80 + 20}px`, maxWidth: '10px' }}
                ></div>
                <div
                  className="w-full bg-gray-200 rounded-t-lg"
                  style={{ height: `${Math.random() * 80 + 20}px`, maxWidth: '10px' }}
                ></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="hidden md:block bg-white rounded-2xl shadow-lg p-4 sm:p-6 lg:p-8 border border-gray-100">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-6 sm:mb-8">
        <div className="flex items-center space-x-3 mb-4 lg:mb-0">
          <div className="bg-primary-100 p-2 rounded-lg">
            <BarChart3 className="w-5 h-5 text-primary-600" />
          </div>
          <h3 className="text-lg sm:text-xl font-semibold text-gray-900 font-poppins">
            Comparación Mensual: Ingresos vs Gastos (Últimos 12 Meses)
          </h3>
        </div>

        <div className="flex items-center space-x-4 sm:space-x-6 text-sm">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-success-500 rounded"></div>
            <span className="text-gray-600">Ingresos</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-red-500 rounded"></div>
            <span className="text-gray-600">Gastos</span>
          </div>
        </div>
      </div>

      <div className="flex">
        {/* Y-axis labels */}
        <div className="flex flex-col justify-between h-[220px] text-xs text-gray-500 pr-2 shrink-0">
          <span>{formatNumber(maxValue)}</span>
          <span>{formatNumber(Math.round(maxValue * 0.75))}</span>
          <span>{formatNumber(Math.round(maxValue * 0.5))}</span>
          <span>{formatNumber(Math.round(maxValue * 0.25))}</span>
          <span>0</span>
        </div>

        {/* Chart area */}
        <div className="flex-1 min-w-0">
          <div className="relative h-[220px]">
            {/* Gridlines */}
            <div className="absolute inset-0 pointer-events-none">
              {[0, 25, 50, 75, 100].map((percentage) => (
                <div
                  key={percentage}
                  className="absolute w-full border-t border-gray-100"
                  style={{ top: `${percentage}%` }}
                />
              ))}
            </div>

            {/* Bars */}
            <div className="flex items-end h-full gap-[3px]">
              {data.map((monthData, index) => (
                <div
                  key={index}
                  className="flex-1 flex items-end justify-center h-full gap-[2px] cursor-pointer"
                  style={{ minWidth: '8px' }}
                  onMouseEnter={() => setHoveredIndex(index)}
                  onMouseLeave={() => setHoveredIndex(null)}
                >
                  <div
                    className={`w-1/2 rounded-t transition-all duration-150 ${getIncomeBarColor(monthData.totalIncome)} ${hoveredIndex === index ? 'opacity-100 ring-1 ring-success-700' : 'hover:opacity-80'}`}
                    style={{ height: `${getBarHeight(monthData.totalIncome)}%` }}
                  />
                  <div
                    className={`w-1/2 rounded-t transition-all duration-150 ${getExpenseBarColor(monthData.totalExpenses)} ${hoveredIndex === index ? 'opacity-100 ring-1 ring-red-700' : 'hover:opacity-80'}`}
                    style={{ height: `${getBarHeight(monthData.totalExpenses)}%` }}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* X-axis labels */}
          <div className="flex justify-between mt-2 text-xs text-gray-400">
            {data.length > 0 && (
              <>
                <span>{data[0].month.slice(0, 3)}</span>
                <span>Meses</span>
                <span>{data[data.length - 1].month.slice(0, 3)}</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Hover info panel */}
      <div className="mt-3 h-8 flex items-center justify-center text-sm">
        {hoveredData ? (
          <div className="flex items-center space-x-4 bg-gray-50 px-4 py-1.5 rounded-lg border border-gray-200">
            <span className="font-medium text-gray-900">{hoveredData.month}</span>
            <span className="text-gray-300">|</span>
            <span className="flex items-center space-x-1 text-success-600">
              <DollarSign className="w-3.5 h-3.5" />
              <span className="font-semibold">{formatCurrency(hoveredData.totalIncome)}</span>
              <span className="text-gray-500 font-normal">ingresos</span>
            </span>
            <span className="text-gray-300">|</span>
            <span className="flex items-center space-x-1 text-red-600">
              <Calculator className="w-3.5 h-3.5" />
              <span className="font-semibold">{formatCurrency(hoveredData.totalExpenses)}</span>
              <span className="text-gray-500 font-normal">gastos</span>
            </span>
            <span className="text-gray-300">|</span>
            <span className={`font-semibold ${hoveredData.totalIncome - hoveredData.totalExpenses >= 0 ? 'text-success-600' : 'text-red-600'}`}>
              {formatCurrency(hoveredData.totalIncome - hoveredData.totalExpenses)}
            </span>
          </div>
        ) : (
          <p className="text-gray-400 text-xs">Pasa el cursor sobre una barra para ver detalles</p>
        )}
      </div>

      {/* Summary stats */}
      <div className="mt-4 pt-6 border-t border-gray-200">
        <div className="grid grid-cols-3 gap-4 lg:gap-6">
          <div className="text-center">
            <div className="flex items-center justify-center space-x-1 mb-2">
              <DollarSign className="w-3 h-3 text-success-600" />
              <p className="text-xs text-gray-500 uppercase tracking-wide">Total Ingresos</p>
            </div>
            <p className="text-lg font-semibold text-gray-900">
              {formatCurrency(totalIncome)}
            </p>
          </div>

          <div className="text-center">
            <div className="flex items-center justify-center space-x-1 mb-2">
              <Calculator className="w-3 h-3 text-red-600" />
              <p className="text-xs text-gray-500 uppercase tracking-wide">Total Gastos</p>
            </div>
            <p className="text-lg font-semibold text-gray-900">
              {formatCurrency(totalExpenses)}
            </p>
          </div>

          <div className="text-center">
            <div className="flex items-center justify-center space-x-1 mb-2">
              <BarChart3 className="w-3 h-3 text-primary-600" />
              <p className="text-xs text-gray-500 uppercase tracking-wide">Mes Pico</p>
            </div>
            <p className="text-lg font-semibold text-gray-900">
              {highestMonth ? formatCurrency(highestMonth.totalIncome) : '$0'}
            </p>
            {highestMonth && (
              <p className="text-xs text-gray-500 mt-1">
                {highestMonth.month}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FinancialChart;
