import React, { useState, useEffect } from 'react';
import { X, Save, Loader2, Receipt } from 'lucide-react';
import { Tax, CreateTaxData } from '../../types/tax';

interface TaxFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateTaxData) => Promise<void>;
  editingTax?: Tax | null;
  loading?: boolean;
}

const TaxForm: React.FC<TaxFormProps> = ({
  isOpen,
  onClose,
  onSubmit,
  editingTax,
  loading = false
}) => {
  const [formData, setFormData] = useState<CreateTaxData>({
    tax_name: '',
    tax_percentage: 0
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Reset form when modal opens/closes or editing tax changes
  useEffect(() => {
    if (isOpen) {
      if (editingTax) {
        setFormData({
          tax_name: editingTax.tax_name,
          tax_percentage: editingTax.tax_percentage
        });
      } else {
        setFormData({
          tax_name: '',
          tax_percentage: 0
        });
      }
      setErrors({});
    }
  }, [isOpen, editingTax]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.tax_name.trim()) {
      newErrors.tax_name = 'El nombre del impuesto es requerido';
    }

    if (formData.tax_percentage < 0 || formData.tax_percentage > 100) {
      newErrors.tax_percentage = 'El porcentaje debe estar entre 0 y 100';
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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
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

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900 font-poppins">
            {editingTax ? 'Editar Impuesto' : 'Agregar Impuesto'}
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
          {/* Tax Name */}
          <div>
            <label htmlFor="tax_name" className="block text-sm font-medium text-gray-700 mb-2">
              Nombre del Impuesto *
            </label>
            <div className="relative">
              <Receipt className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                id="tax_name"
                name="tax_name"
                value={formData.tax_name}
                onChange={handleChange}
                className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                  errors.tax_name ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="Ej: IVA, ISR, IEPS"
                disabled={loading}
              />
            </div>
            {errors.tax_name && (
              <p className="mt-1 text-sm text-red-600">{errors.tax_name}</p>
            )}
          </div>

          {/* Tax Percentage */}
          <div>
            <label htmlFor="tax_percentage" className="block text-sm font-medium text-gray-700 mb-2">
              Porcentaje (%) *
            </label>
            <input
              type="number"
              id="tax_percentage"
              name="tax_percentage"
              value={formData.tax_percentage}
              onChange={handleChange}
              min="0"
              max="100"
              step="0.01"
              className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                errors.tax_percentage ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="16.00"
              disabled={loading}
            />
            {errors.tax_percentage && (
              <p className="mt-1 text-sm text-red-600">{errors.tax_percentage}</p>
            )}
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
                  {editingTax ? 'Actualizar' : 'Crear'} Impuesto
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TaxForm;