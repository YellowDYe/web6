import React, { useState, useEffect } from 'react';
import { X, ArrowRight, Loader2, DollarSign, Calendar, FileText } from 'lucide-react';
import { BankAccount } from '../../types/bankAccount';
import { TransferData } from '../../services/transferService';

interface TransferFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (transferData: TransferData) => Promise<void>;
  loading: boolean;
  accounts: BankAccount[];
  accountBalances: Record<string, number>;
}

const TransferForm: React.FC<TransferFormProps> = ({
  isOpen,
  onClose,
  onSubmit,
  loading,
  accounts,
  accountBalances
}) => {
  const [formData, setFormData] = useState<TransferData>({
    source_account_id: '',
    destination_account_id: '',
    amount: 0,
    transfer_date: new Date().toISOString().split('T')[0],
    description: ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sourceBalance, setSourceBalance] = useState<number>(0);
  const [destinationBalance, setDestinationBalance] = useState<number>(0);

  useEffect(() => {
    if (formData.source_account_id) {
      setSourceBalance(accountBalances[formData.source_account_id] || 0);
    }
    if (formData.destination_account_id) {
      setDestinationBalance(accountBalances[formData.destination_account_id] || 0);
    }
  }, [formData.source_account_id, formData.destination_account_id, accountBalances]);

  useEffect(() => {
    if (isOpen) {
      setFormData({
        source_account_id: '',
        destination_account_id: '',
        amount: 0,
        transfer_date: new Date().toISOString().split('T')[0],
        description: ''
      });
      setErrors({});
    }
  }, [isOpen]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.source_account_id) {
      newErrors.source_account_id = 'Selecciona una cuenta de origen';
    }

    if (!formData.destination_account_id) {
      newErrors.destination_account_id = 'Selecciona una cuenta de destino';
    }

    if (formData.source_account_id === formData.destination_account_id) {
      newErrors.destination_account_id = 'La cuenta de destino debe ser diferente';
    }

    if (!formData.amount || formData.amount <= 0) {
      newErrors.amount = 'El monto debe ser mayor que cero';
    }

    if (formData.amount > sourceBalance) {
      newErrors.amount = `Saldo insuficiente. Disponible: $${sourceBalance.toFixed(2)}`;
    }

    if (!formData.transfer_date) {
      newErrors.transfer_date = 'Selecciona una fecha';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    await onSubmit(formData);
  };

  const handleChange = (field: keyof TransferData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const getSourceAccount = () => accounts.find(a => a.account_id === formData.source_account_id);
  const getDestinationAccount = () => accounts.find(a => a.account_id === formData.destination_account_id);

  const previewSourceBalance = formData.source_account_id && formData.amount > 0
    ? sourceBalance - formData.amount
    : sourceBalance;

  const previewDestinationBalance = formData.destination_account_id && formData.amount > 0
    ? destinationBalance + formData.amount
    : destinationBalance;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between rounded-t-2xl">
          <h2 className="text-2xl font-bold text-gray-900">Transferir entre Cuentas</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            disabled={loading}
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Cuenta de Origen *
              </label>
              <select
                value={formData.source_account_id}
                onChange={(e) => handleChange('source_account_id', e.target.value)}
                className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 ${
                  errors.source_account_id ? 'border-red-500' : 'border-gray-300'
                }`}
                disabled={loading}
              >
                <option value="">Seleccionar cuenta...</option>
                {accounts.map(account => (
                  <option key={account.id} value={account.account_id}>
                    {account.account_name} - ${(accountBalances[account.account_id] || 0).toFixed(2)}
                  </option>
                ))}
              </select>
              {errors.source_account_id && (
                <p className="mt-1 text-sm text-red-600">{errors.source_account_id}</p>
              )}
              {formData.source_account_id && (
                <div className="mt-2 p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600">Saldo actual: <span className="font-semibold">${sourceBalance.toFixed(2)}</span></p>
                  {formData.amount > 0 && (
                    <p className="text-sm text-gray-600">
                      Saldo después: <span className={`font-semibold ${previewSourceBalance < 0 ? 'text-red-600' : 'text-gray-900'}`}>
                        ${previewSourceBalance.toFixed(2)}
                      </span>
                    </p>
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Cuenta de Destino *
              </label>
              <select
                value={formData.destination_account_id}
                onChange={(e) => handleChange('destination_account_id', e.target.value)}
                className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 ${
                  errors.destination_account_id ? 'border-red-500' : 'border-gray-300'
                }`}
                disabled={loading}
              >
                <option value="">Seleccionar cuenta...</option>
                {accounts
                  .filter(account => account.account_id !== formData.source_account_id)
                  .map(account => (
                    <option key={account.id} value={account.account_id}>
                      {account.account_name} - ${(accountBalances[account.account_id] || 0).toFixed(2)}
                    </option>
                  ))}
              </select>
              {errors.destination_account_id && (
                <p className="mt-1 text-sm text-red-600">{errors.destination_account_id}</p>
              )}
              {formData.destination_account_id && (
                <div className="mt-2 p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600">Saldo actual: <span className="font-semibold">${destinationBalance.toFixed(2)}</span></p>
                  {formData.amount > 0 && (
                    <p className="text-sm text-gray-600">
                      Saldo después: <span className="font-semibold text-green-600">
                        ${previewDestinationBalance.toFixed(2)}
                      </span>
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {formData.source_account_id && formData.destination_account_id && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-center justify-center">
              <div className="flex items-center space-x-4">
                <div className="text-center">
                  <p className="text-sm font-medium text-gray-700">{getSourceAccount()?.account_name}</p>
                  <p className="text-xs text-gray-500">{formData.source_account_id}</p>
                </div>
                <ArrowRight className="w-6 h-6 text-primary-500" />
                <div className="text-center">
                  <p className="text-sm font-medium text-gray-700">{getDestinationAccount()?.account_name}</p>
                  <p className="text-xs text-gray-500">{formData.destination_account_id}</p>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <div className="flex items-center space-x-2">
                  <DollarSign className="w-4 h-4" />
                  <span>Monto *</span>
                </div>
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.amount || ''}
                onChange={(e) => handleChange('amount', parseFloat(e.target.value) || 0)}
                className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 ${
                  errors.amount ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="0.00"
                disabled={loading}
              />
              {errors.amount && (
                <p className="mt-1 text-sm text-red-600">{errors.amount}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <div className="flex items-center space-x-2">
                  <Calendar className="w-4 h-4" />
                  <span>Fecha *</span>
                </div>
              </label>
              <input
                type="date"
                value={formData.transfer_date}
                onChange={(e) => handleChange('transfer_date', e.target.value)}
                className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 ${
                  errors.transfer_date ? 'border-red-500' : 'border-gray-300'
                }`}
                disabled={loading}
              />
              {errors.transfer_date && (
                <p className="mt-1 text-sm text-red-600">{errors.transfer_date}</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <div className="flex items-center space-x-2">
                <FileText className="w-4 h-4" />
                <span>Descripción (Opcional)</span>
              </div>
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => handleChange('description', e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
              rows={3}
              placeholder="Notas sobre la transferencia..."
              disabled={loading}
            />
          </div>

          <div className="flex justify-end space-x-4 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-3 border border-gray-300 rounded-xl text-gray-700 hover:bg-gray-50 transition-colors"
              disabled={loading}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl font-medium transition-all duration-200 transform hover:scale-105 flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Procesando...</span>
                </>
              ) : (
                <>
                  <ArrowRight className="w-5 h-5" />
                  <span>Realizar Transferencia</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TransferForm;
