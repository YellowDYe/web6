import React, { useState, useEffect } from 'react';
import { Building2, Loader2, TrendingDown, Calendar, CheckSquare, Square } from 'lucide-react';
import { ExpenseBySupplierData } from '../../services/financialService';

interface ExpensesBySupplierChartProps {
  data: ExpenseBySupplierData[];
  loading?: boolean;
  totalExpenses: number;
  periodLabel?: string;
  onPeriodChange?: (period: TimePeriod) => void;
  selectedPeriod?: TimePeriod;
}

export type TimePeriod = 'last_7_days' | 'last_week' | 'previous_week' | 'last_14_days' | 'current_month' | 'prior_month' | 'last_3_months' | 'last_6_months' | 'last_12_months' | 'all_time' | 'custom';

const ExpensesBySupplierChart: React.FC<ExpensesBySupplierChartProps> = ({
  data,
  loading = false,
  totalExpenses,
  periodLabel = 'Total',
  onPeriodChange,
  selectedPeriod = 'current_month'
}) => {
  const [hoveredSupplier, setHoveredSupplier] = useState<string | null>(null);
  const [selectedSuppliers, setSelectedSuppliers] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (data.length > 0) {
      setSelectedSuppliers(new Set(data.map(sup => sup.supplierId)));
    }
  }, [data]);

  const toggleSupplier = (supplierId: string) => {
    setSelectedSuppliers(prev => {
      const newSet = new Set(prev);
      if (newSet.has(supplierId)) {
        if (newSet.size > 1) {
          newSet.delete(supplierId);
        }
      } else {
        newSet.add(supplierId);
      }
      return newSet;
    });
  };

  const toggleAllSuppliers = () => {
    if (selectedSuppliers.size === data.length) {
      const firstSupplier = data[0]?.supplierId;
      if (firstSupplier) {
        setSelectedSuppliers(new Set([firstSupplier]));
      }
    } else {
      setSelectedSuppliers(new Set(data.map(sup => sup.supplierId)));
    }
  };

  const filteredData = data.filter(sup => selectedSuppliers.has(sup.supplierId));

  const filteredTotal = filteredData.reduce((sum, sup) => sum + sup.totalAmount, 0);

  const recalculatedData = filteredData.map(sup => ({
    ...sup,
    percentage: filteredTotal > 0 ? (sup.totalAmount / filteredTotal) * 100 : 0
  }));

  const allSelected = selectedSuppliers.size === data.length;
  const someSelected = selectedSuppliers.size > 0 && selectedSuppliers.size < data.length;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const formatPercentage = (percentage: number) => {
    return `${percentage.toFixed(1)}%`;
  };

  const createDonutPath = (
    startAngle: number,
    endAngle: number,
    innerRadius: number,
    outerRadius: number
  ): string => {
    const startRadians = (startAngle - 90) * (Math.PI / 180);
    const endRadians = (endAngle - 90) * (Math.PI / 180);

    const x1 = 100 + outerRadius * Math.cos(startRadians);
    const y1 = 100 + outerRadius * Math.sin(startRadians);
    const x2 = 100 + outerRadius * Math.cos(endRadians);
    const y2 = 100 + outerRadius * Math.sin(endRadians);

    const x3 = 100 + innerRadius * Math.cos(endRadians);
    const y3 = 100 + innerRadius * Math.sin(endRadians);
    const x4 = 100 + innerRadius * Math.cos(startRadians);
    const y4 = 100 + innerRadius * Math.sin(startRadians);

    const largeArcFlag = endAngle - startAngle > 180 ? 1 : 0;

    return [
      `M ${x1} ${y1}`,
      `A ${outerRadius} ${outerRadius} 0 ${largeArcFlag} 1 ${x2} ${y2}`,
      `L ${x3} ${y3}`,
      `A ${innerRadius} ${innerRadius} 0 ${largeArcFlag} 0 ${x4} ${y4}`,
      'Z'
    ].join(' ');
  };

  const renderDonutChart = () => {
    if (recalculatedData.length === 0) {
      return (
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <Building2 className="w-8 h-8 text-gray-400" />
            </div>
            <p className="text-gray-600 text-sm">No hay gastos para mostrar</p>
          </div>
        </div>
      );
    }

    const outerRadius = 85;
    const innerRadius = 55;
    let currentAngle = 0;

    return (
      <div className="relative">
        <svg viewBox="0 0 200 200" className="w-full h-full max-w-[300px] mx-auto">
          {recalculatedData.map((supplier, index) => {
            const angle = (supplier.percentage / 100) * 360;
            const path = createDonutPath(currentAngle, currentAngle + angle, innerRadius, outerRadius);
            const isHovered = hoveredSupplier === supplier.supplierId;
            const midAngle = currentAngle + angle / 2;
            const midRadians = (midAngle - 90) * (Math.PI / 180);
            const labelRadius = (outerRadius + innerRadius) / 2;
            const labelX = 100 + labelRadius * Math.cos(midRadians);
            const labelY = 100 + labelRadius * Math.sin(midRadians);

            currentAngle += angle;

            return (
              <g key={supplier.supplierId}>
                <path
                  d={path}
                  fill={supplier.color}
                  opacity={hoveredSupplier && !isHovered ? 0.3 : 1}
                  className="transition-all duration-300 cursor-pointer hover:opacity-90"
                  onMouseEnter={() => setHoveredSupplier(supplier.supplierId)}
                  onMouseLeave={() => setHoveredSupplier(null)}
                  style={{
                    filter: isHovered ? 'drop-shadow(0 4px 6px rgba(0, 0, 0, 0.1))' : 'none',
                    transform: isHovered ? 'scale(1.05)' : 'scale(1)',
                    transformOrigin: '100px 100px',
                  }}
                />
                {supplier.percentage >= 8 && (
                  <text
                    x={labelX}
                    y={labelY}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    className="fill-white text-xs font-semibold pointer-events-none"
                    style={{ fontSize: '10px' }}
                  >
                    {formatPercentage(supplier.percentage)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none">
          <div className="text-xs text-gray-500 mb-1">
            {someSelected ? 'Selección' : 'Total'}
          </div>
          <div className="text-lg font-bold text-gray-900 font-poppins">
            {formatCurrency(filteredTotal)}
          </div>
        </div>
      </div>
    );
  };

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

  if (loading) {
    return (
      <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg p-4 sm:p-6 lg:p-8 border border-gray-100">
        <div className="flex items-center space-x-3 mb-6">
          <div className="bg-red-100 p-2 rounded-lg">
            <Building2 className="w-5 h-5 text-red-600" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 font-poppins">
            Gastos por Proveedor
          </h3>
        </div>

        <div className="animate-pulse flex flex-col items-center">
          <div className="w-64 h-64 bg-gray-200 rounded-full mb-6"></div>
          <div className="space-y-3 w-full">
            {[...Array(5)].map((_, index) => (
              <div key={index} className="flex items-center space-x-3">
                <div className="w-4 h-4 bg-gray-200 rounded"></div>
                <div className="flex-1">
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                </div>
                <div className="h-4 bg-gray-200 rounded w-20"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg p-4 sm:p-6 lg:p-8 border border-gray-100">
      <div className="flex flex-col mb-4 sm:mb-6">
        <div className="flex items-center justify-between mb-3 sm:mb-4">
          <div className="flex items-center space-x-2 sm:space-x-3 min-w-0 flex-1">
            <div className="bg-red-100 p-1.5 sm:p-2 rounded-lg flex-shrink-0">
              <Building2 className="w-4 h-4 sm:w-5 sm:h-5 text-red-600" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-base sm:text-lg lg:text-xl font-semibold text-gray-900 font-poppins truncate">
                Gastos por Proveedor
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

        {onPeriodChange && (
          <select
            value={selectedPeriod}
            onChange={(e) => onPeriodChange(e.target.value as TimePeriod)}
            className="w-full sm:w-auto px-2 sm:px-3 py-1.5 sm:py-2 border border-gray-300 rounded-lg text-xs sm:text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-colors"
          >
            {periodOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        )}
      </div>

      {data.length === 0 ? (
        <div className="text-center py-12">
          <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
            <TrendingDown className="w-8 h-8 text-gray-400" />
          </div>
          <h4 className="text-lg font-semibold text-gray-900 mb-2">
            No hay gastos registrados
          </h4>
          <p className="text-gray-600">
            No se encontraron gastos para el período seleccionado
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
          <div className="flex items-center justify-center py-2 sm:py-4">
            {renderDonutChart()}
          </div>

          <div className="space-y-2 sm:space-y-3">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200">
              <div className="flex items-center space-x-2">
                <button
                  onClick={toggleAllSuppliers}
                  className="flex items-center space-x-1 text-sm text-gray-600 hover:text-gray-900 transition-colors"
                >
                  {allSelected ? (
                    <CheckSquare className="w-4 h-4 text-red-600" />
                  ) : someSelected ? (
                    <div className="w-4 h-4 border-2 border-red-600 rounded bg-red-100 flex items-center justify-center">
                      <div className="w-2 h-2 bg-red-600"></div>
                    </div>
                  ) : (
                    <Square className="w-4 h-4" />
                  )}
                  <span className="text-sm font-medium text-gray-700">Proveedor</span>
                </button>
              </div>
              <span className="text-sm font-medium text-gray-700">Monto</span>
            </div>

            {data.length > 0 && someSelected && (
              <div className="px-2 py-1 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-xs text-blue-700">
                  Mostrando {selectedSuppliers.size} de {data.length} proveedores
                </p>
              </div>
            )}

            <div className="space-y-2 max-h-80 overflow-y-auto pr-2">
              {data.map((supplier) => {
                const isHovered = hoveredSupplier === supplier.supplierId;
                const isSelected = selectedSuppliers.has(supplier.supplierId);
                const recalcSupplier = recalculatedData.find(s => s.supplierId === supplier.supplierId);

                return (
                  <div
                    key={supplier.supplierId}
                    className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-all duration-200 ${
                      isHovered ? 'bg-gray-50 shadow-sm scale-105' : 'hover:bg-gray-50'
                    } ${!isSelected ? 'opacity-40' : ''}`}
                    onMouseEnter={() => setHoveredSupplier(supplier.supplierId)}
                    onMouseLeave={() => setHoveredSupplier(null)}
                    onClick={() => toggleSupplier(supplier.supplierId)}
                  >
                    <div className="flex items-center space-x-3 flex-1 min-w-0">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleSupplier(supplier.supplierId);
                        }}
                        className="flex-shrink-0"
                      >
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4 text-red-600" />
                        ) : (
                          <Square className="w-4 h-4 text-gray-400" />
                        )}
                      </button>
                      <div
                        className="w-4 h-4 rounded flex-shrink-0 transition-transform duration-200"
                        style={{
                          backgroundColor: supplier.color,
                          transform: isHovered ? 'scale(1.2)' : 'scale(1)'
                        }}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {supplier.supplierName}
                        </p>
                        <p className="text-xs text-gray-500">
                          {isSelected && recalcSupplier
                            ? `${formatPercentage(recalcSupplier.percentage)} del total seleccionado`
                            : `${formatPercentage(supplier.percentage)} del total`
                          }
                        </p>
                      </div>
                    </div>
                    <div className="text-right ml-4">
                      <p className="text-sm font-semibold text-gray-900">
                        {formatCurrency(supplier.totalAmount)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="space-y-2 pt-3 border-t border-gray-200 mt-4">
              {someSelected && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Total Seleccionado</span>
                  <span className="font-semibold text-gray-900">
                    {formatCurrency(filteredTotal)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-gray-900">Total de Gastos</span>
                <span className="text-lg font-bold text-red-600 font-poppins">
                  {formatCurrency(totalExpenses)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExpensesBySupplierChart;
