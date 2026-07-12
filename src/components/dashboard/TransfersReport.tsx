import React from 'react';
import { ArrowRightLeft, Calendar, Loader2 } from 'lucide-react';

export type TimePeriod = 'last_7_days' | 'last_week' | 'previous_week' | 'last_14_days' | 'current_month' | 'prior_month' | 'last_3_months' | 'last_6_months' | 'last_12_months' | 'all_time' | 'custom';

interface Transfer {
  id: string;
  date: Date;
  sourceAccount: string;
  destinationAccount: string;
  amount: number;
  description: string;
}

interface TransfersReportProps {
  data: Transfer[];
  loading: boolean;
  totalAmount: number;
  periodLabel: string;
  onPeriodChange: (period: TimePeriod) => void;
  selectedPeriod: TimePeriod;
}

const TransfersReport: React.FC<TransfersReportProps> = ({
  data,
  loading,
  totalAmount,
  periodLabel,
  onPeriodChange,
  selectedPeriod
}) => {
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
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  return (
    <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg p-4 sm:p-6 border border-gray-100">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div className="flex items-center space-x-3">
          <div className="bg-blue-100 p-2 rounded-lg">
            <ArrowRightLeft className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h3 className="text-lg sm:text-xl font-semibold text-gray-900 font-poppins">
              Transferencias Entre Cuentas
            </h3>
            <div className="flex items-center space-x-2 mt-1">
              <Calendar className="w-3 h-3 text-gray-500" />
              <p className="text-xs sm:text-sm text-gray-600">{periodLabel}</p>
            </div>
          </div>
        </div>

        {/* Period Selector */}
        <select
          value={selectedPeriod}
          onChange={(e) => onPeriodChange(e.target.value as TimePeriod)}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
        >
          <option value="last_7_days">Últimos 7 días</option>
          <option value="last_week">Última semana</option>
          <option value="previous_week">Semana anterior</option>
          <option value="last_14_days">Últimos 14 días</option>
          <option value="current_month">Mes actual</option>
          <option value="prior_month">Mes anterior</option>
          <option value="last_3_months">Últimos 3 meses</option>
          <option value="last_6_months">Últimos 6 meses</option>
          <option value="last_12_months">Últimos 12 meses</option>
          <option value="all_time">Todo el tiempo</option>
          <option value="custom">Rango personalizado...</option>
        </select>
      </div>

      {/* Summary Card */}
      <div className="bg-gradient-to-r from-blue-50 to-blue-100 border border-blue-200 rounded-xl p-4 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-blue-700 mb-1">Total Transferido</p>
            <p className="text-2xl font-bold text-blue-900 font-poppins">
              {formatCurrency(totalAmount)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-blue-700 mb-1">Transferencias</p>
            <p className="text-2xl font-bold text-blue-900 font-poppins">
              {data.length}
            </p>
          </div>
        </div>
      </div>

      {/* Transfers List */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
          <span className="ml-3 text-gray-600">Cargando transferencias...</span>
        </div>
      ) : data.length === 0 ? (
        <div className="text-center py-12">
          <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
            <ArrowRightLeft className="w-8 h-8 text-gray-400" />
          </div>
          <p className="text-gray-600 font-medium mb-2">No hay transferencias</p>
          <p className="text-sm text-gray-500">
            No se encontraron transferencias para el período seleccionado
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-2 text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Fecha
                </th>
                <th className="text-left py-3 px-2 text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Desde
                </th>
                <th className="text-center py-3 px-2 text-xs font-semibold text-gray-600 uppercase tracking-wider">

                </th>
                <th className="text-left py-3 px-2 text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Hacia
                </th>
                <th className="text-right py-3 px-2 text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Monto
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.map((transfer) => (
                <tr
                  key={transfer.id}
                  className="hover:bg-gray-50 transition-colors"
                >
                  <td className="py-3 px-2">
                    <div className="flex items-center space-x-2">
                      <Calendar className="w-4 h-4 text-gray-400 flex-shrink-0" />
                      <span className="text-sm text-gray-900">
                        {formatDate(transfer.date)}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-2">
                    <div className="text-sm font-medium text-gray-900 truncate max-w-[200px]">
                      {transfer.sourceAccount}
                    </div>
                  </td>
                  <td className="py-3 px-2 text-center">
                    <ArrowRightLeft className="w-4 h-4 text-blue-500 mx-auto" />
                  </td>
                  <td className="py-3 px-2">
                    <div className="text-sm font-medium text-gray-900 truncate max-w-[200px]">
                      {transfer.destinationAccount}
                    </div>
                  </td>
                  <td className="py-3 px-2 text-right">
                    <span className="text-sm font-semibold text-blue-600">
                      {formatCurrency(transfer.amount)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default TransfersReport;
