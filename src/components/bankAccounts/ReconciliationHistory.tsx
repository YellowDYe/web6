import React from 'react';
import { Calendar, TrendingUp, TrendingDown, FileText, User, Minus } from 'lucide-react';
import { BankAccountReconciliation } from '../../types/bankAccountReconciliation';
import { formatDateLongWithoutTimezone } from '../../utils/dateFormatting';

interface ReconciliationHistoryProps {
  reconciliations: BankAccountReconciliation[];
  loading?: boolean;
}

const ReconciliationHistory: React.FC<ReconciliationHistoryProps> = ({
  reconciliations,
  loading = false
}) => {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(amount);
  };

  const getDifferenceColor = (diff: number): string => {
    if (diff > 0) return 'text-green-600';
    if (diff < 0) return 'text-red-600';
    return 'text-gray-600';
  };

  const getDifferenceIcon = (diff: number) => {
    if (diff > 0) return <TrendingUp className="w-4 h-4" />;
    if (diff < 0) return <TrendingDown className="w-4 h-4" />;
    return <Minus className="w-4 h-4" />;
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Historial de Conciliaciones</h3>
        <div className="animate-pulse space-y-4">
          {[...Array(3)].map((_, index) => (
            <div key={index} className="border border-gray-200 rounded-xl p-4">
              <div className="h-4 bg-gray-200 rounded w-1/4 mb-2"></div>
              <div className="h-5 bg-gray-200 rounded w-1/2 mb-2"></div>
              <div className="h-3 bg-gray-200 rounded w-3/4"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (reconciliations.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Historial de Conciliaciones</h3>
        <div className="text-center py-8">
          <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
            <Calendar className="w-8 h-8 text-gray-400" />
          </div>
          <p className="text-gray-600">No hay conciliaciones registradas</p>
          <p className="text-sm text-gray-500 mt-1">
            Las conciliaciones aparecerán aquí cuando ajustes el saldo de la cuenta
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Historial de Conciliaciones</h3>
        <span className="text-sm text-gray-600">
          {reconciliations.length} registro{reconciliations.length !== 1 ? 's' : ''}
        </span>
      </div>

      <div className="space-y-4">
        {reconciliations.map((reconciliation, index) => (
          <div
            key={reconciliation.id}
            className={`border border-gray-200 rounded-xl p-4 hover:bg-gray-50 transition-colors ${
              index === 0 ? 'border-blue-300 bg-blue-50' : ''
            }`}
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center space-x-3">
                <div className={`p-2 rounded-lg ${
                  index === 0 ? 'bg-blue-100' : 'bg-gray-100'
                }`}>
                  <Calendar className={`w-4 h-4 ${
                    index === 0 ? 'text-blue-600' : 'text-gray-600'
                  }`} />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {formatDateLongWithoutTimezone(reconciliation.reconciliation_date)}
                  </p>
                  {index === 0 && (
                    <span className="inline-block mt-1 text-xs font-medium text-blue-600 bg-blue-100 px-2 py-0.5 rounded-full">
                      Más reciente
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 mb-3">
              <div>
                <p className="text-xs text-gray-600 mb-1">Saldo Anterior</p>
                <p className="text-sm font-semibold text-gray-900">
                  {formatCurrency(reconciliation.previous_balance)}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-600 mb-1">Nuevo Saldo</p>
                <p className="text-sm font-semibold text-gray-900">
                  {formatCurrency(reconciliation.new_balance)}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-600 mb-1">Diferencia</p>
                <div className={`flex items-center space-x-1 text-sm font-semibold ${
                  getDifferenceColor(reconciliation.balance_difference)
                }`}>
                  {getDifferenceIcon(reconciliation.balance_difference)}
                  <span>{formatCurrency(Math.abs(reconciliation.balance_difference))}</span>
                </div>
              </div>
            </div>

            {reconciliation.notes && (
              <div className="mt-3 pt-3 border-t border-gray-200">
                <div className="flex items-start space-x-2">
                  <FileText className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-gray-600 mb-1">Notas:</p>
                    <p className="text-sm text-gray-700 leading-relaxed">{reconciliation.notes}</p>
                  </div>
                </div>
              </div>
            )}

            {reconciliation.created_by && (
              <div className="mt-2 flex items-center space-x-1 text-xs text-gray-500">
                <User className="w-3 h-3" />
                <span>ID: {reconciliation.created_by.substring(0, 8)}...</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default ReconciliationHistory;
