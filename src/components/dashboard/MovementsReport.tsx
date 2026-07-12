import React, { useState, useEffect } from 'react';
import { ArrowUpCircle, ArrowDownCircle, Loader2, Calendar, FileText, ChevronLeft, ChevronRight } from 'lucide-react';
import { MovementData } from '../../services/financialService';

export type TimePeriod = 'last_7_days' | 'last_week' | 'previous_week' | 'last_14_days' | 'current_month' | 'prior_month' | 'last_3_months' | 'last_6_months' | 'last_12_months' | 'all_time' | 'custom';

interface MovementsReportProps {
  data: MovementData[];
  loading: boolean;
  periodLabel?: string;
  onPeriodChange?: (period: TimePeriod) => void;
  selectedPeriod?: TimePeriod;
}

const ITEMS_PER_PAGE = 20;

const MovementsReport: React.FC<MovementsReportProps> = ({
  data,
  loading,
  periodLabel,
  onPeriodChange,
  selectedPeriod = 'current_month'
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  useEffect(() => {
    setCurrentPage(1);
  }, [data.length, selectedPeriod]);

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

  const totalPages = Math.ceil(data.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const paginatedData = data.slice(startIndex, endIndex);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount);
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const calculateSummary = () => {
    const totalIncome = data
      .filter(m => m.type === 'income')
      .reduce((sum, m) => sum + m.amount, 0);

    const totalExpenses = data
      .filter(m => m.type === 'expense')
      .reduce((sum, m) => sum + m.amount, 0);

    const netBalance = totalIncome - totalExpenses;

    return { totalIncome, totalExpenses, netBalance };
  };

  const summary = calculateSummary();

  const renderPagination = () => {
    if (totalPages <= 1) return null;

    const pageNumbers: (number | string)[] = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pageNumbers.push(i);
      }
    } else {
      if (currentPage <= 3) {
        for (let i = 1; i <= 4; i++) {
          pageNumbers.push(i);
        }
        pageNumbers.push('...');
        pageNumbers.push(totalPages);
      } else if (currentPage >= totalPages - 2) {
        pageNumbers.push(1);
        pageNumbers.push('...');
        for (let i = totalPages - 3; i <= totalPages; i++) {
          pageNumbers.push(i);
        }
      } else {
        pageNumbers.push(1);
        pageNumbers.push('...');
        for (let i = currentPage - 1; i <= currentPage + 1; i++) {
          pageNumbers.push(i);
        }
        pageNumbers.push('...');
        pageNumbers.push(totalPages);
      }
    }

    return (
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 mt-4 sm:mt-6">
        <div className="text-xs sm:text-sm text-gray-600">
          Mostrando <span className="font-semibold">{startIndex + 1}</span> a{' '}
          <span className="font-semibold">{Math.min(endIndex, data.length)}</span> de{' '}
          <span className="font-semibold">{data.length}</span> entradas
        </div>

        <div className="flex items-center gap-1 sm:gap-2">
          <button
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className={`p-1.5 sm:p-2 rounded-lg border transition-colors ${
              currentPage === 1
                ? 'border-gray-200 text-gray-400 cursor-not-allowed'
                : 'border-gray-300 text-gray-700 hover:bg-gray-100'
            }`}
            aria-label="Página anterior"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1">
            {pageNumbers.map((pageNum, index) => (
              pageNum === '...' ? (
                <span
                  key={`ellipsis-${index}`}
                  className="px-2 sm:px-3 py-1 text-gray-500 text-xs sm:text-sm"
                >
                  ...
                </span>
              ) : (
                <button
                  key={pageNum}
                  onClick={() => handlePageChange(pageNum as number)}
                  className={`px-2 sm:px-3 py-1 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                    currentPage === pageNum
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-700 hover:bg-gray-100 border border-gray-300'
                  }`}
                >
                  {pageNum}
                </button>
              )
            ))}
          </div>

          <button
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className={`p-1.5 sm:p-2 rounded-lg border transition-colors ${
              currentPage === totalPages
                ? 'border-gray-200 text-gray-400 cursor-not-allowed'
                : 'border-gray-300 text-gray-700 hover:bg-gray-100'
            }`}
            aria-label="Página siguiente"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg p-4 sm:p-6 lg:p-8 border border-gray-100">
      <div className="flex flex-col mb-4 sm:mb-6 gap-3 sm:gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2 sm:space-x-3 min-w-0 flex-1">
            <div className="bg-blue-100 p-1.5 sm:p-2 rounded-lg flex-shrink-0">
              <FileText className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-base sm:text-lg lg:text-xl font-semibold text-gray-900 font-poppins truncate">
                Reporte de Movimientos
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
            className="w-full sm:w-auto px-2 sm:px-3 py-1.5 sm:py-2 border border-gray-300 rounded-lg text-xs sm:text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
          >
            {periodOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      ) : data.length === 0 ? (
        <div className="text-center py-12">
          <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
            <FileText className="w-8 h-8 text-gray-400" />
          </div>
          <p className="text-gray-600 text-sm">No hay movimientos para mostrar en este período</p>
        </div>
      ) : (
        <>
          {renderPagination()}

          {/* Mobile Card Layout */}
          <div className="block sm:hidden space-y-3 mt-4">
            {paginatedData.map((movement) => (
              <div key={movement.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200 hover:bg-gray-100 transition-colors">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      {movement.type === 'income' ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-success-100 text-success-800">
                          <ArrowUpCircle className="w-3 h-3 mr-1" />
                          Ingreso
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                          <ArrowDownCircle className="w-3 h-3 mr-1" />
                          Gasto
                        </span>
                      )}
                      <span className="text-xs text-gray-500">{formatDate(movement.date)}</span>
                    </div>
                    <p className="text-sm text-gray-900 leading-relaxed">{movement.description}</p>
                  </div>
                  <div className={`text-right ml-4 flex-shrink-0 font-bold text-base ${
                    movement.type === 'income' ? 'text-success-600' : 'text-red-600'
                  }`}>
                    <div>{movement.type === 'income' ? '+' : '-'}{formatCurrency(movement.amount)}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table Layout */}
          <div className="hidden sm:block overflow-x-auto mt-4">
            <div className="inline-block min-w-full align-middle">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Fecha
                    </th>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Tipo
                    </th>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Descripción
                    </th>
                    <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                      Monto
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {paginatedData.map((movement) => (
                    <tr key={movement.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 text-sm text-gray-900 whitespace-nowrap">
                        {formatDate(movement.date)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {movement.type === 'income' ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-success-100 text-success-800">
                            <ArrowUpCircle className="w-3 h-3 mr-1" />
                            Ingreso
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                            <ArrowDownCircle className="w-3 h-3 mr-1" />
                            Gasto
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900">
                        <div className="max-w-md">{movement.description}</div>
                      </td>
                      <td className={`px-4 py-3 whitespace-nowrap text-sm text-right font-semibold ${
                        movement.type === 'income' ? 'text-success-600' : 'text-red-600'
                      }`}>
                        {movement.type === 'income' ? '+' : '-'}{formatCurrency(movement.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {renderPagination()}

          <div className="mt-4 sm:mt-6 pt-4 sm:pt-6 border-t border-gray-200">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              <div className="bg-success-50 rounded-lg p-4">
                <div className="flex items-center space-x-2 mb-1">
                  <ArrowUpCircle className="w-4 h-4 text-success-600" />
                  <p className="text-sm font-medium text-success-900">Total Ingresos</p>
                </div>
                <p className="text-xl font-bold text-success-700 font-poppins">
                  {formatCurrency(summary.totalIncome)}
                </p>
              </div>

              <div className="bg-red-50 rounded-lg p-4">
                <div className="flex items-center space-x-2 mb-1">
                  <ArrowDownCircle className="w-4 h-4 text-red-600" />
                  <p className="text-sm font-medium text-red-900">Total Gastos</p>
                </div>
                <p className="text-xl font-bold text-red-700 font-poppins">
                  {formatCurrency(summary.totalExpenses)}
                </p>
              </div>

              <div className={`rounded-lg p-4 ${
                summary.netBalance >= 0 ? 'bg-blue-50' : 'bg-orange-50'
              }`}>
                <div className="flex items-center space-x-2 mb-1">
                  <FileText className={`w-4 h-4 ${
                    summary.netBalance >= 0 ? 'text-blue-600' : 'text-orange-600'
                  }`} />
                  <p className={`text-sm font-medium ${
                    summary.netBalance >= 0 ? 'text-blue-900' : 'text-orange-900'
                  }`}>
                    Balance Neto
                  </p>
                </div>
                <p className={`text-xl font-bold font-poppins ${
                  summary.netBalance >= 0 ? 'text-blue-700' : 'text-orange-700'
                }`}>
                  {formatCurrency(summary.netBalance)}
                </p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default MovementsReport;
