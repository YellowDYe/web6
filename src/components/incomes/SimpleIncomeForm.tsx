import React, { useState, useEffect } from 'react';
import { X, DollarSign, Calendar, FileText, Building, Loader2 } from 'lucide-react';
import { BankAccount } from '../../types/bankAccount';
import { CreateIncomeData } from '../../types/income';

interface SimpleIncomeFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (incomeData: CreateIncomeData) => Promise<void>;
  loading: boolean;
  accounts: BankAccount[];
  editingIncome?: any;
}

const SimpleIncomeForm: React.FC<SimpleIncomeFormProps> = ({
  isOpen,
  onClose,
  onSubmit,
  loading,
  accounts,
  editingIncome
}) => {
  const [formData, setFormData] = useState<CreateIncomeData>({
    income_description: '',
    bank_account_id: '',
    income_amount: 0,
    income_date: new Date().toISOString().split('T')[0]
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen) {
      if (editingIncome) {
        setFormData({
          income_description: editingIncome.income_description,
          bank_account_id: editingIncome.bank_account_id,
          income_amount: editingIncome.income_amount,
          income_date: editingIncome.income_date
        });
      } else {
        setFormData({
          income_description: '',
          bank_account_id: '',
          income_amount: 0,
          income_date: new Date().toISOString().split('T')[0]
        });
      }
      setErrors({});
    }
  }, [isOpen, editingIncome]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.income_description.trim()) {
      newErrors.income_description = 'La descripción es requerida';
    }

    if (!formData.bank_account_id) {
      newErrors.bank_account_id = 'Selecciona una cuenta bancaria';
    }

    if (!formData.income_amount || formData.income_amount <= 0) {
      newErrors.income_amount = 'El monto debe ser mayor que cero';
    }

    if (!formData.income_date) {
      newErrors.income_date = 'La fecha es requerida';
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

  const handleChange = (field: keyof CreateIncomeData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between rounded-t-2xl">
          <h2 className="text-2xl font-bold text-gray-900">
            {editingIncome ? 'Editar Ingreso' : 'Registrar Ingreso Simple'}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            disabled={loading}
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <div className="flex items-center space-x-2">
                <FileText className="w-4 h-4" />
                <span>Descripción *</span>
              </div>
            </label>
            <textarea
              value={formData.income_description}
              onChange={(e) => handleChange('income_description', e.target.value)}
              className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 ${
                errors.income_description ? 'border-red-500' : 'border-gray-300'
              }`}
              rows={3}
              placeholder="Descripción del ingreso..."
              disabled={loading}
            />
            {errors.income_description && (
              <p className="mt-1 text-sm text-red-600">{errors.income_description}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <div className="flex items-center space-x-2">
                <Building className="w-4 h-4" />
                <span>Cuenta Bancaria *</span>
              </div>
            </label>
            <select
              value={formData.bank_account_id}
              onChange={(e) => handleChange('bank_account_id', e.target.value)}
              className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 ${
                errors.bank_account_id ? 'border-red-500' : 'border-gray-300'
              }`}
              disabled={loading}
            >
              <option value="">Seleccionar cuenta...</option>
              {accounts.map(account => (
                <option key={account.id} value={account.account_id}>
                  {account.account_name} ({account.account_id})
                </option>
              ))}
            </select>
            {errors.bank_account_id && (
              <p className="mt-1 text-sm text-red-600">{errors.bank_account_id}</p>
            )}
          </div>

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
                value={formData.income_amount || ''}
                onChange={(e) => handleChange('income_amount', parseFloat(e.target.value) || 0)}
                className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 ${
                  errors.income_amount ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="0.00"
                disabled={loading}
              />
              {errors.income_amount && (
                <p className="mt-1 text-sm text-red-600">{errors.income_amount}</p>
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
                value={formData.income_date}
                onChange={(e) => handleChange('income_date', e.target.value)}
                className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 ${
                  errors.income_date ? 'border-red-500' : 'border-gray-300'
                }`}
                disabled={loading}
              />
              {errors.income_date && (
                <p className="mt-1 text-sm text-red-600">{errors.income_date}</p>
              )}
            </div>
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
                  <span>Guardando...</span>
                </>
              ) : (
                <span>{editingIncome ? 'Actualizar' : 'Registrar'} Ingreso</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SimpleIncomeForm;
