import React, { useState, useEffect } from 'react';
import { X, Save, Loader as Loader2, DollarSign, AlertTriangle, FileText, CheckCircle } from 'lucide-react';
import { BankAccount } from '../../types/bankAccount';
import { formatDateWithoutTimezone } from '../../utils/dateFormatting';

interface ReconciliationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (newBalance: number, notes: string) => Promise<void>;
  account: BankAccount | null;
  currentBalance: number;
  loading?: boolean;
}

const ReconciliationModal: React.FC<ReconciliationModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  account,
  currentBalance,
  loading = false
}) => {
  const [newBalance, setNewBalance] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [confirmed, setConfirmed] = useState<boolean>(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen && account) {
      setNewBalance(currentBalance.toFixed(2));
      setNotes('');
      setConfirmed(false);
      setErrors({});
    }
  }, [isOpen, account, currentBalance]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    const balanceNum = parseFloat(newBalance);
    if (isNaN(balanceNum)) {
      newErrors.newBalance = 'El saldo debe ser un número válido';
    }

    if (!confirmed) {
      newErrors.confirmed = 'Debes confirmar que entiendes esta acción';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm() || !account) {
      return;
    }

    try {
      await onSubmit(parseFloat(newBalance), notes);
      onClose();
    } catch (error) {
      console.error('Error submitting reconciliation:', error);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(amount);
  };

  const getBalanceDifference = (): number => {
    const balanceNum = parseFloat(newBalance);
    if (isNaN(balanceNum)) return 0;
    return balanceNum - currentBalance;
  };

  const getDifferenceColor = (diff: number): string => {
    if (diff > 0) return 'text-green-600';
    if (diff < 0) return 'text-red-600';
    return 'text-gray-600';
  };

  const getDifferenceIcon = (diff: number) => {
    if (diff > 0) return '↑';
    if (diff < 0) return '↓';
    return '=';
  };

  const isLargeDifference = (): boolean => {
    const diff = Math.abs(getBalanceDifference());
    return diff > 10000;
  };

  if (!isOpen || !account) return null;

  const difference = getBalanceDifference();

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="bg-blue-100 p-2 rounded-lg">
              <DollarSign className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-900 font-poppins">
                Conciliar Cuenta
              </h2>
              <p className="text-sm text-gray-600">{account.account_name}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            aria-label="Cerrar modal"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
            <div className="flex items-start space-x-3">
              <AlertTriangle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <h3 className="text-sm font-semibold text-blue-900 mb-1">
                  ¿Qué es la conciliación?
                </h3>
                <p className="text-sm text-blue-800 leading-relaxed">
                  La conciliación te permite ajustar el saldo de la cuenta cuando encuentres diferencias con tu estado de cuenta bancario real.
                  Esto establecerá un nuevo punto de partida y solo se contarán los movimientos posteriores a esta fecha.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gray-50 rounded-xl p-4">
              <p className="text-xs text-gray-600 mb-1">Saldo Actual Calculado</p>
              <p className="text-lg font-semibold text-gray-900">
                {formatCurrency(currentBalance)}
              </p>
            </div>
            <div className="bg-gray-50 rounded-xl p-4">
              <p className="text-xs text-gray-600 mb-1">Última Conciliación</p>
              <p className="text-sm font-medium text-gray-900">
                {formatDateWithoutTimezone(account.reconciliation_date)}
              </p>
            </div>
          </div>

          <div>
            <label htmlFor="newBalance" className="block text-sm font-medium text-gray-700 mb-2">
              Nuevo Saldo Correcto (MXN) *
            </label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="number"
                id="newBalance"
                name="newBalance"
                value={newBalance}
                onChange={(e) => {
                  setNewBalance(e.target.value);
                  if (errors.newBalance) {
                    setErrors(prev => ({ ...prev, newBalance: '' }));
                  }
                }}
                step="0.01"
                className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all ${
                  errors.newBalance ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="0.00"
                disabled={loading}
              />
            </div>
            {errors.newBalance && (
              <p className="mt-1 text-sm text-red-600">{errors.newBalance}</p>
            )}
            <p className="mt-1 text-xs text-gray-500">
              Introduce el saldo correcto según tu estado de cuenta bancario
            </p>
          </div>

          {!isNaN(parseFloat(newBalance)) && difference !== 0 && (
            <div className={`rounded-xl p-4 ${
              difference > 0 ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
            }`}>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">Diferencia:</span>
                <span className={`text-lg font-bold ${getDifferenceColor(difference)} flex items-center space-x-1`}>
                  <span>{getDifferenceIcon(difference)}</span>
                  <span>{formatCurrency(Math.abs(difference))}</span>
                </span>
              </div>
              {isLargeDifference() && (
                <div className="mt-2 flex items-start space-x-2">
                  <AlertTriangle className="w-4 h-4 text-yellow-600 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-yellow-800">
                    Esta es una diferencia considerable. Por favor verifica que el saldo sea correcto.
                  </p>
                </div>
              )}
            </div>
          )}

          <div>
            <label htmlFor="notes" className="block text-sm font-medium text-gray-700 mb-2">
              Notas (opcional)
            </label>
            <div className="relative">
              <FileText className="absolute left-3 top-3 text-gray-400 w-5 h-5" />
              <textarea
                id="notes"
                name="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all resize-none"
                placeholder="Ej: Conciliación mensual de octubre, ajuste por comisiones bancarias..."
                disabled={loading}
              />
            </div>
          </div>

          <div className={`border rounded-xl p-4 ${
            errors.confirmed ? 'border-red-500 bg-red-50' : 'border-gray-300'
          }`}>
            <label className="flex items-start space-x-3 cursor-pointer">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => {
                  setConfirmed(e.target.checked);
                  if (errors.confirmed) {
                    setErrors(prev => ({ ...prev, confirmed: '' }));
                  }
                }}
                className="mt-1 w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                disabled={loading}
              />
              <span className="text-sm text-gray-700 leading-relaxed">
                Entiendo que esta acción actualizará el saldo base de la cuenta y solo se contarán los movimientos
                posteriores a la fecha de hoy. Esta acción quedará registrada en el historial.
              </span>
            </label>
            {errors.confirmed && (
              <p className="mt-2 text-sm text-red-600 flex items-center space-x-1">
                <AlertTriangle className="w-4 h-4" />
                <span>{errors.confirmed}</span>
              </p>
            )}
          </div>

          <div className="flex space-x-4 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors font-medium"
              disabled={loading}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading || !confirmed}
              className="flex-1 bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-xl transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Conciliando...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Conciliar Cuenta
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReconciliationModal;
