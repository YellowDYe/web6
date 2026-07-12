import React, { useState, useEffect } from 'react';
import { X, Save, Loader2, Tag, Percent, DollarSign, Calendar, Hash } from 'lucide-react';
import { Coupon, CreateCouponData } from '../../types/coupon';

interface CouponFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateCouponData) => Promise<void>;
  editingCoupon?: Coupon | null;
  loading?: boolean;
}

const CouponForm: React.FC<CouponFormProps> = ({
  isOpen,
  onClose,
  onSubmit,
  editingCoupon,
  loading = false
}) => {
  const [formData, setFormData] = useState<CreateCouponData>({
    code: '',
    description: '',
    discount_type: 'percentage',
    discount_value: 0,
    min_purchase_amount: undefined,
    max_discount_amount: undefined,
    usage_limit: undefined,
    usage_limit_per_customer: undefined,
    valid_from: new Date().toISOString().split('T')[0],
    valid_until: undefined,
    is_active: true
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen) {
      if (editingCoupon) {
        setFormData({
          code: editingCoupon.code,
          description: editingCoupon.description || '',
          discount_type: editingCoupon.discount_type,
          discount_value: editingCoupon.discount_value,
          min_purchase_amount: editingCoupon.min_purchase_amount || undefined,
          max_discount_amount: editingCoupon.max_discount_amount || undefined,
          usage_limit: editingCoupon.usage_limit || undefined,
          usage_limit_per_customer: editingCoupon.usage_limit_per_customer || undefined,
          valid_from: editingCoupon.valid_from?.split('T')[0] || new Date().toISOString().split('T')[0],
          valid_until: editingCoupon.valid_until?.split('T')[0] || undefined,
          is_active: editingCoupon.is_active
        });
      } else {
        setFormData({
          code: '',
          description: '',
          discount_type: 'percentage',
          discount_value: 0,
          min_purchase_amount: undefined,
          max_discount_amount: undefined,
          usage_limit: undefined,
          usage_limit_per_customer: undefined,
          valid_from: new Date().toISOString().split('T')[0],
          valid_until: undefined,
          is_active: true
        });
      }
      setErrors({});
    }
  }, [isOpen, editingCoupon]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.code.trim()) {
      newErrors.code = 'El código del cupón es requerido';
    } else if (formData.code.length < 3) {
      newErrors.code = 'El código debe tener al menos 3 caracteres';
    }

    if (formData.discount_value <= 0) {
      newErrors.discount_value = 'El valor del descuento debe ser mayor a 0';
    }

    if (formData.discount_type === 'percentage' && formData.discount_value > 100) {
      newErrors.discount_value = 'El porcentaje no puede ser mayor a 100';
    }

    if (formData.min_purchase_amount && formData.min_purchase_amount < 0) {
      newErrors.min_purchase_amount = 'El monto mínimo no puede ser negativo';
    }

    if (formData.max_discount_amount && formData.max_discount_amount < 0) {
      newErrors.max_discount_amount = 'El descuento máximo no puede ser negativo';
    }

    if (formData.usage_limit && formData.usage_limit < 1) {
      newErrors.usage_limit = 'El límite de uso debe ser al menos 1';
    }

    if (formData.usage_limit_per_customer && formData.usage_limit_per_customer < 1) {
      newErrors.usage_limit_per_customer = 'El límite por cliente debe ser al menos 1';
    }

    if (formData.valid_until && formData.valid_from && formData.valid_until < formData.valid_from) {
      newErrors.valid_until = 'La fecha de fin debe ser posterior a la fecha de inicio';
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
      const submitData = {
        ...formData,
        code: formData.code.toUpperCase().trim()
      };
      await onSubmit(submitData);
      onClose();
    } catch (error) {
      console.error('Error submitting form:', error);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    let processedValue: string | number | boolean | undefined = value;

    if (type === 'number') {
      processedValue = value === '' ? undefined : parseFloat(value);
    } else if (type === 'checkbox') {
      processedValue = (e.target as HTMLInputElement).checked;
    } else if (type === 'date') {
      processedValue = value || undefined;
    }

    setFormData(prev => ({
      ...prev,
      [name]: processedValue
    }));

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
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between rounded-t-2xl">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center">
              <Tag className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                {editingCoupon ? 'Editar Cupón' : 'Nuevo Cupón'}
              </h2>
              <p className="text-sm text-gray-500">
                {editingCoupon ? 'Actualiza la información del cupón' : 'Crea un nuevo cupón de descuento'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors p-2 hover:bg-gray-100 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label htmlFor="code" className="block text-sm font-semibold text-gray-700 mb-2">
                Código del Cupón *
              </label>
              <input
                type="text"
                id="code"
                name="code"
                value={formData.code}
                onChange={handleChange}
                className={`w-full px-4 py-2.5 border ${
                  errors.code ? 'border-red-300' : 'border-gray-300'
                } rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all uppercase`}
                placeholder="DESCUENTO20"
                disabled={loading}
              />
              {errors.code && (
                <p className="mt-1 text-sm text-red-600">{errors.code}</p>
              )}
            </div>

            <div className="md:col-span-2">
              <label htmlFor="description" className="block text-sm font-semibold text-gray-700 mb-2">
                Descripción
              </label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows={3}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                placeholder="Descripción del cupón..."
                disabled={loading}
              />
            </div>

            <div>
              <label htmlFor="discount_type" className="block text-sm font-semibold text-gray-700 mb-2">
                Tipo de Descuento *
              </label>
              <select
                id="discount_type"
                name="discount_type"
                value={formData.discount_type}
                onChange={handleChange}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                disabled={loading}
              >
                <option value="percentage">Porcentaje</option>
                <option value="fixed">Monto Fijo</option>
              </select>
            </div>

            <div>
              <label htmlFor="discount_value" className="block text-sm font-semibold text-gray-700 mb-2">
                Valor del Descuento *
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  {formData.discount_type === 'percentage' ? (
                    <Percent className="w-5 h-5 text-gray-400" />
                  ) : (
                    <DollarSign className="w-5 h-5 text-gray-400" />
                  )}
                </div>
                <input
                  type="number"
                  id="discount_value"
                  name="discount_value"
                  value={formData.discount_value || ''}
                  onChange={handleChange}
                  step={formData.discount_type === 'percentage' ? '1' : '0.01'}
                  className={`w-full pl-10 pr-4 py-2.5 border ${
                    errors.discount_value ? 'border-red-300' : 'border-gray-300'
                  } rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all`}
                  placeholder={formData.discount_type === 'percentage' ? '20' : '100.00'}
                  disabled={loading}
                />
              </div>
              {errors.discount_value && (
                <p className="mt-1 text-sm text-red-600">{errors.discount_value}</p>
              )}
            </div>

            <div>
              <label htmlFor="min_purchase_amount" className="block text-sm font-semibold text-gray-700 mb-2">
                Compra Mínima
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <DollarSign className="w-5 h-5 text-gray-400" />
                </div>
                <input
                  type="number"
                  id="min_purchase_amount"
                  name="min_purchase_amount"
                  value={formData.min_purchase_amount || ''}
                  onChange={handleChange}
                  step="0.01"
                  className={`w-full pl-10 pr-4 py-2.5 border ${
                    errors.min_purchase_amount ? 'border-red-300' : 'border-gray-300'
                  } rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all`}
                  placeholder="0.00"
                  disabled={loading}
                />
              </div>
              {errors.min_purchase_amount && (
                <p className="mt-1 text-sm text-red-600">{errors.min_purchase_amount}</p>
              )}
            </div>

            {formData.discount_type === 'percentage' && (
              <div>
                <label htmlFor="max_discount_amount" className="block text-sm font-semibold text-gray-700 mb-2">
                  Descuento Máximo
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <DollarSign className="w-5 h-5 text-gray-400" />
                  </div>
                  <input
                    type="number"
                    id="max_discount_amount"
                    name="max_discount_amount"
                    value={formData.max_discount_amount || ''}
                    onChange={handleChange}
                    step="0.01"
                    className={`w-full pl-10 pr-4 py-2.5 border ${
                      errors.max_discount_amount ? 'border-red-300' : 'border-gray-300'
                    } rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all`}
                    placeholder="0.00"
                    disabled={loading}
                  />
                </div>
                {errors.max_discount_amount && (
                  <p className="mt-1 text-sm text-red-600">{errors.max_discount_amount}</p>
                )}
              </div>
            )}

            <div>
              <label htmlFor="usage_limit" className="block text-sm font-semibold text-gray-700 mb-2">
                Límite de Uso Total
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Hash className="w-5 h-5 text-gray-400" />
                </div>
                <input
                  type="number"
                  id="usage_limit"
                  name="usage_limit"
                  value={formData.usage_limit || ''}
                  onChange={handleChange}
                  className={`w-full pl-10 pr-4 py-2.5 border ${
                    errors.usage_limit ? 'border-red-300' : 'border-gray-300'
                  } rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all`}
                  placeholder="Ilimitado"
                  disabled={loading}
                />
              </div>
              {errors.usage_limit && (
                <p className="mt-1 text-sm text-red-600">{errors.usage_limit}</p>
              )}
            </div>

            <div>
              <label htmlFor="usage_limit_per_customer" className="block text-sm font-semibold text-gray-700 mb-2">
                Límite por Cliente
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Hash className="w-5 h-5 text-gray-400" />
                </div>
                <input
                  type="number"
                  id="usage_limit_per_customer"
                  name="usage_limit_per_customer"
                  value={formData.usage_limit_per_customer || ''}
                  onChange={handleChange}
                  className={`w-full pl-10 pr-4 py-2.5 border ${
                    errors.usage_limit_per_customer ? 'border-red-300' : 'border-gray-300'
                  } rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all`}
                  placeholder="Ilimitado"
                  disabled={loading}
                />
              </div>
              {errors.usage_limit_per_customer && (
                <p className="mt-1 text-sm text-red-600">{errors.usage_limit_per_customer}</p>
              )}
            </div>

            <div>
              <label htmlFor="valid_from" className="block text-sm font-semibold text-gray-700 mb-2">
                Válido Desde *
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Calendar className="w-5 h-5 text-gray-400" />
                </div>
                <input
                  type="date"
                  id="valid_from"
                  name="valid_from"
                  value={formData.valid_from}
                  onChange={handleChange}
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                  disabled={loading}
                />
              </div>
            </div>

            <div>
              <label htmlFor="valid_until" className="block text-sm font-semibold text-gray-700 mb-2">
                Válido Hasta
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Calendar className="w-5 h-5 text-gray-400" />
                </div>
                <input
                  type="date"
                  id="valid_until"
                  name="valid_until"
                  value={formData.valid_until || ''}
                  onChange={handleChange}
                  className={`w-full pl-10 pr-4 py-2.5 border ${
                    errors.valid_until ? 'border-red-300' : 'border-gray-300'
                  } rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all`}
                  disabled={loading}
                />
              </div>
              {errors.valid_until && (
                <p className="mt-1 text-sm text-red-600">{errors.valid_until}</p>
              )}
            </div>

            <div className="md:col-span-2">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  name="is_active"
                  checked={formData.is_active}
                  onChange={handleChange}
                  className="w-4 h-4 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
                  disabled={loading}
                />
                <span className="text-sm font-medium text-gray-700">Cupón activo</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-6 py-2.5 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl font-medium transition-colors disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 bg-purple-600 text-white rounded-xl font-medium hover:bg-purple-700 transition-all disabled:opacity-50 flex items-center space-x-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Guardando...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>{editingCoupon ? 'Actualizar' : 'Crear'} Cupón</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CouponForm;
