import React, { useState, useEffect } from 'react';
import { X, Save, Loader as Loader2, CreditCard, FileText, DollarSign } from 'lucide-react';
import { BankAccount, CreateBankAccountData } from '../../types/bankAccount';

interface AccountFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateBankAccountData) => Promise<void>;
  editingAccount?: BankAccount | null;
  loading?: boolean;
}

const AccountForm: React.FC<AccountFormProps> = ({
  isOpen,
  onClose,
  onSubmit,
  editingAccount,
  loading = false
}) => {
  const [formData, setFormData] = useState<CreateBankAccountData>({
    account_name: '',
    account_description: '',
    initial_balance: 0,
    reconciliation_date: new Date().toISOString().split('T')[0]
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Reset form when modal opens/closes or editing account changes
  useEffect(() => {
    if (isOpen) {
      if (editingAccount) {
        setFormData({
          account_name: editingAccount.account_name,
          account_description: editingAccount.account_description,
          initial_balance: editingAccount.initial_balance,
          reconciliation_date: editingAccount.reconciliation_date.split('T')[0]
        });
      } else {
        setFormData({
          account_name: '',
          account_description: '',
          initial_balance: 0,
          reconciliation_date: new Date().toISOString().split('T')[0]
        });
      }
      setErrors({});
    }
  }, [isOpen, editingAccount]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.account_name.trim()) {
      newErrors.account_name = 'El nombre de la cuenta es requerido';
    }

    if (!formData.account_description.trim()) {
      newErrors.account_description = 'La descripción es requerida';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    try {
      await onSubmit(formData);
      onClose();
    } catch (error) {
      console.error('Error submitting form:', error);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? parseFloat(value) || 0 : value
    }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(amount);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900 font-poppins">
            {editingAccount ? 'Editar Cuenta Bancaria' : 'Agregar Cuenta Bancaria'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            aria-label="Cerrar modal"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Account Name */}
          <div>
            <label htmlFor="account_name" className="block text-sm font-medium text-gray-700 mb-2">
              Nombre de la Cuenta *
            </label>
            <div className="relative">
              <CreditCard className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                id="account_name"
                name="account_name"
                value={formData.account_name}
                onChange={handleChange}
                className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                  errors.account_name ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="Ej: Cuenta Corriente BBVA, Cuenta de Ahorros Santander"
                disabled={loading}
              />
            </div>
            {errors.account_name && (
              <p className="mt-1 text-sm text-red-600">{errors.account_name}</p>
            )}
          </div>

          {/* Account Description */}
          <div>
            <label htmlFor="account_description" className="block text-sm font-medium text-gray-700 mb-2">
              Descripción *
            </label>
            <div className="relative">
              <FileText className="absolute left-3 top-3 text-gray-400 w-5 h-5" />
              <textarea
                id="account_description"
                name="account_description"
                value={formData.account_description}
                onChange={handleChange}
                rows={4}
                className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all resize-none ${
                  errors.account_description ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="Describe el tipo de cuenta, banco, número de cuenta, etc."
                disabled={loading}
              />
            </div>
            {errors.account_description && (
              <p className="mt-1 text-sm text-red-600">{errors.account_description}</p>
            )}
          </div>

          {/* Account Balance */}
          <div>
            <label htmlFor="initial_balance" className="block text-sm font-medium text-gray-700 mb-2">
              Saldo Inicial (MXN) *
            </label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="number"
                id="initial_balance"
                name="initial_balance"
                value={formData.initial_balance}
                onChange={handleChange}
                step="0.01"
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                placeholder="0.00"
                disabled={loading}
              />
            </div>
            <p className="mt-1 text-xs text-gray-500">
              Saldo inicial: {formatCurrency(formData.initial_balance)}
            </p>
          </div>

          {/* Reconciliation Date */}
          <div>
            <label htmlFor="reconciliation_date" className="block text-sm font-medium text-gray-700 mb-2">
              Fecha de Reconciliación *
            </label>
            <input
              type="date"
              id="reconciliation_date"
              name="reconciliation_date"
              value={formData.reconciliation_date}
              onChange={handleChange}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
              disabled={loading}
            />
            <p className="mt-1 text-xs text-gray-500">
              Fecha desde la cual se calculan los movimientos
            </p>
          </div>

          {/* Form Actions */}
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
              disabled={loading}
              className="flex-1 bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Guardando...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  {editingAccount ? 'Actualizar' : 'Crear'} Cuenta
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AccountForm;