import React, { useState, useEffect } from 'react';
import { X, Save, Loader2, Percent, Hash, Calendar } from 'lucide-react';
import { Discount, CreateDiscountData } from '../../types/discount';
import { MealPlan } from '../../types/mealPlan';
import { mealPlanService } from '../../services/mealPlanService';

interface DiscountFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateDiscountData) => Promise<void>;
  editingDiscount?: Discount | null;
  loading?: boolean;
}

const DiscountForm: React.FC<DiscountFormProps> = ({
  isOpen,
  onClose,
  onSubmit,
  editingDiscount,
  loading = false
}) => {
  const [formData, setFormData] = useState<CreateDiscountData>({
    discount_name: '',
    discount_percentage: 0,
    meal_plans_id: '',
    threshold: 0,
    expires_at: null
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [mealPlans, setMealPlans] = useState<MealPlan[]>([]);
  const [loadingPlans, setLoadingPlans] = useState(false);

  // Load meal plans when modal opens
  useEffect(() => {
    if (isOpen) {
      loadMealPlans();
    }
  }, [isOpen]);

  // Reset form when modal opens/closes or editing discount changes
  useEffect(() => {
    if (isOpen) {
      if (editingDiscount) {
        setFormData({
          discount_name: editingDiscount.discount_name,
          discount_percentage: editingDiscount.discount_percentage,
          meal_plans_id: editingDiscount.meal_plans_id,
          threshold: editingDiscount.threshold,
          expires_at: editingDiscount.expires_at
        });
      } else {
        setFormData({
          discount_name: '',
          discount_percentage: 0,
          meal_plans_id: '',
          threshold: 0,
          expires_at: null
        });
      }
      setErrors({});
    }
  }, [isOpen, editingDiscount]);

  const loadMealPlans = async () => {
    try {
      setLoadingPlans(true);
      const plans = await mealPlanService.getPlans();
      setMealPlans(plans);
    } catch (error) {
      console.error('Error loading meal plans:', error);
    } finally {
      setLoadingPlans(false);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.discount_name.trim()) {
      newErrors.discount_name = 'El nombre del descuento es requerido';
    }

    if (formData.discount_percentage < 0 || formData.discount_percentage > 100) {
      newErrors.discount_percentage = 'El porcentaje debe estar entre 0 y 100';
    }

    if (!formData.meal_plans_id) {
      newErrors.meal_plans_id = 'Debe seleccionar un plan de comidas';
    }

    if (formData.threshold <= 0) {
      newErrors.threshold = 'El umbral debe ser mayor a 0';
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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    let processedValue: string | number | null = value;

    if (type === 'number') {
      processedValue = parseFloat(value) || 0;
    } else if (type === 'date') {
      processedValue = value || null;
    }

    setFormData(prev => ({
      ...prev,
      [name]: processedValue
    }));

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const handleClearExpiration = () => {
    setFormData(prev => ({
      ...prev,
      expires_at: null
    }));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900 font-poppins">
            {editingDiscount ? 'Editar Descuento' : 'Agregar Descuento'}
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
          {/* Discount Name */}
          <div>
            <label htmlFor="discount_name" className="block text-sm font-medium text-gray-700 mb-2">
              Nombre del Descuento *
            </label>
            <div className="relative">
              <Percent className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                id="discount_name"
                name="discount_name"
                value={formData.discount_name}
                onChange={handleChange}
                className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                  errors.discount_name ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="Ej: Descuento Estudiante, Promoción Verano"
                disabled={loading}
              />
            </div>
            {errors.discount_name && (
              <p className="mt-1 text-sm text-red-600">{errors.discount_name}</p>
            )}
          </div>

          {/* Meal Plan Selection */}
          <div>
            <label htmlFor="meal_plans_id" className="block text-sm font-medium text-gray-700 mb-2">
              Plan de Comidas *
            </label>
            <select
              id="meal_plans_id"
              name="meal_plans_id"
              value={formData.meal_plans_id}
              onChange={handleChange}
              className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                errors.meal_plans_id ? 'border-red-500' : 'border-gray-300'
              }`}
              disabled={loading || loadingPlans}
            >
              <option value="">Seleccionar plan de comidas...</option>
              {mealPlans.map(plan => (
                <option key={plan.meal_plans_id} value={plan.meal_plans_id}>
                  {plan.meal_plans_name}
                </option>
              ))}
            </select>
            {errors.meal_plans_id && (
              <p className="mt-1 text-sm text-red-600">{errors.meal_plans_id}</p>
            )}
          </div>

          {/* Threshold */}
          <div>
            <label htmlFor="threshold" className="block text-sm font-medium text-gray-700 mb-2">
              Umbral (cantidad mínima de platillos) *
            </label>
            <div className="relative">
              <Hash className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="number"
                id="threshold"
                name="threshold"
                value={formData.threshold}
                onChange={handleChange}
                min="1"
                step="1"
                className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                  errors.threshold ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="10"
                disabled={loading}
              />
            </div>
            {errors.threshold && (
              <p className="mt-1 text-sm text-red-600">{errors.threshold}</p>
            )}
            <p className="mt-1 text-xs text-gray-500">
              El descuento se aplicará cuando el pedido tenga este número o más platillos
            </p>
          </div>

          {/* Discount Percentage */}
          <div>
            <label htmlFor="discount_percentage" className="block text-sm font-medium text-gray-700 mb-2">
              Porcentaje de Descuento (%) *
            </label>
            <div className="relative">
              <Percent className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="number"
                id="discount_percentage"
                name="discount_percentage"
                value={formData.discount_percentage}
                onChange={handleChange}
                min="0"
                max="100"
                step="0.01"
                className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                  errors.discount_percentage ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="10.00"
                disabled={loading}
              />
            </div>
            {errors.discount_percentage && (
              <p className="mt-1 text-sm text-red-600">{errors.discount_percentage}</p>
            )}
          </div>

          {/* Expiration Date (Optional) */}
          <div>
            <label htmlFor="expires_at" className="block text-sm font-medium text-gray-700 mb-2">
              Fecha de Expiración (Opcional)
            </label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="date"
                id="expires_at"
                name="expires_at"
                value={formData.expires_at ? new Date(formData.expires_at).toISOString().split('T')[0] : ''}
                onChange={handleChange}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                disabled={loading}
              />
            </div>
            {formData.expires_at && (
              <button
                type="button"
                onClick={handleClearExpiration}
                className="mt-2 text-sm text-primary-600 hover:text-primary-700"
              >
                Eliminar fecha de expiración
              </button>
            )}
            <p className="mt-1 text-xs text-gray-500">
              Si no se especifica, el descuento estará activo indefinidamente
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
                  {editingDiscount ? 'Actualizar' : 'Crear'} Descuento
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default DiscountForm;