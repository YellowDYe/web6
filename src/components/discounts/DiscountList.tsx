import React from 'react';
import { Edit, Trash2, Percent, Hash, Calendar, AlertTriangle } from 'lucide-react';
import { Discount } from '../../types/discount';
import { MealPlan } from '../../types/mealPlan';

interface DiscountListProps {
  discounts: Discount[];
  mealPlans: MealPlan[];
  onEdit: (discount: Discount) => void;
  onDelete: (discount: Discount) => void;
  loading?: boolean;
  onSort?: any;
  sortField?: any;
  sortDirection?: any;
}

const DiscountList: React.FC<DiscountListProps> = ({
  discounts,
  mealPlans,
  onEdit,
  onDelete,
  loading = false
}) => {
  const getMealPlanName = (mealPlansId: string): string => {
    const plan = mealPlans.find(p => p.meal_plans_id === mealPlansId);
    return plan ? plan.meal_plans_name : 'Desconocido';
  };

  const isExpired = (expiresAt: string | null): boolean => {
    if (!expiresAt) return false;
    return new Date(expiresAt) < new Date();
  };

  const isExpiringSoon = (expiresAt: string | null): boolean => {
    if (!expiresAt) return false;
    const expiryDate = new Date(expiresAt);
    const today = new Date();
    const daysUntilExpiry = Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return daysUntilExpiry > 0 && daysUntilExpiry <= 7;
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Sin expiración';
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatPercentage = (percentage: number) => {
    return `${percentage.toFixed(2)}%`;
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
        <div className="animate-pulse">
          {[...Array(5)].map((_, index) => (
            <div key={index} className="border-b border-gray-100 p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4 flex-1">
                  <div className="w-10 h-10 bg-gray-200 rounded-lg"></div>
                  <div className="flex-1">
                    <div className="h-4 bg-gray-200 rounded w-1/4 mb-2"></div>
                    <div className="h-5 bg-gray-200 rounded w-1/3 mb-2"></div>
                    <div className="h-3 bg-gray-200 rounded w-3/4"></div>
                  </div>
                </div>
                <div className="flex space-x-2">
                  <div className="w-8 h-8 bg-gray-200 rounded"></div>
                  <div className="w-8 h-8 bg-gray-200 rounded"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (discounts.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
        <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
          <Percent className="w-8 h-8 text-gray-400" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">
          No se encontraron descuentos
        </h3>
        <p className="text-gray-600">
          No hay descuentos que coincidan con los criterios de búsqueda
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
      {/* Desktop Header */}
      <div className="hidden lg:block bg-gray-50 border-b border-gray-200">
        <div className="px-6 py-4">
          <div className="grid grid-cols-12 gap-4 text-sm font-medium text-gray-700">
            <div className="col-span-2">Plan</div>
            <div className="col-span-1">Umbral</div>
            <div className="col-span-1">%</div>
            <div className="col-span-3">Nombre</div>
            <div className="col-span-2">Expiración</div>
            <div className="col-span-1">ID</div>
            <div className="col-span-2 text-right">Acciones</div>
          </div>
        </div>
      </div>

      {/* Discount List */}
      <div className="divide-y divide-gray-100">
        {discounts.map((discount) => {
          const expired = isExpired(discount.expires_at);
          const expiringSoon = isExpiringSoon(discount.expires_at);

          return (
            <div
              key={discount.id}
              className={`p-6 hover:bg-gray-50 transition-colors duration-200 ${expired ? 'opacity-60' : ''}`}
            >
              {/* Mobile Layout */}
              <div className="lg:hidden space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <span className="text-xs font-medium text-primary-600 bg-primary-50 px-2 py-1 rounded-full">
                        {getMealPlanName(discount.meal_plans_id)}
                      </span>
                      <span className="text-xs font-medium text-gray-600 bg-gray-100 px-2 py-1 rounded-full flex items-center">
                        <Hash className="w-3 h-3 mr-1" />
                        {discount.threshold}+
                      </span>
                      {expired && (
                        <span className="text-xs font-medium text-red-600 bg-red-50 px-2 py-1 rounded-full flex items-center">
                          <AlertTriangle className="w-3 h-3 mr-1" />
                          Expirado
                        </span>
                      )}
                      {expiringSoon && !expired && (
                        <span className="text-xs font-medium text-yellow-600 bg-yellow-50 px-2 py-1 rounded-full flex items-center">
                          <AlertTriangle className="w-3 h-3 mr-1" />
                          Próximo
                        </span>
                      )}
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">
                      {discount.discount_name}
                    </h3>
                    <div className="flex items-center space-x-3 text-sm text-gray-600">
                      <span className="font-semibold text-primary-600">
                        {formatPercentage(discount.discount_percentage)}
                      </span>
                      <span>•</span>
                      <span>{discount.discount_id}</span>
                    </div>
                    {discount.expires_at && (
                      <div className="flex items-center text-xs text-gray-500 mt-2">
                        <Calendar className="w-3 h-3 mr-1.5" />
                        <span>Expira: {formatDate(discount.expires_at)}</span>
                      </div>
                    )}
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => onEdit(discount)}
                      className="p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-md transition-colors"
                      title="Editar descuento"
                      aria-label={`Editar descuento ${discount.discount_name}`}
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onDelete(discount)}
                      className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                      title="Eliminar descuento"
                      aria-label={`Eliminar descuento ${discount.discount_name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Desktop Layout */}
              <div className="hidden lg:block">
                <div className="grid grid-cols-12 gap-4 items-center">
                  {/* Meal Plan */}
                  <div className="col-span-2">
                    <span className="text-sm font-medium text-primary-600 bg-primary-50 px-2 py-1 rounded-full">
                      {getMealPlanName(discount.meal_plans_id)}
                    </span>
                  </div>

                  {/* Threshold */}
                  <div className="col-span-1">
                    <span className="text-sm font-medium text-gray-900 flex items-center">
                      <Hash className="w-4 h-4 mr-1 text-gray-400" />
                      {discount.threshold}+
                    </span>
                  </div>

                  {/* Percentage */}
                  <div className="col-span-1">
                    <span className="text-sm font-semibold text-gray-900 flex items-center">
                      <Percent className="w-4 h-4 mr-1 text-gray-400" />
                      {formatPercentage(discount.discount_percentage)}
                    </span>
                  </div>

                  {/* Name */}
                  <div className="col-span-3">
                    <h3 className="text-sm font-medium text-gray-900">
                      {discount.discount_name}
                    </h3>
                  </div>

                  {/* Expiration */}
                  <div className="col-span-2">
                    {discount.expires_at ? (
                      <div className="flex items-center space-x-2">
                        <Calendar className="w-4 h-4 text-gray-400" />
                        <span className={`text-sm ${expired ? 'text-red-600 font-medium' : expiringSoon ? 'text-yellow-600 font-medium' : 'text-gray-600'}`}>
                          {formatDate(discount.expires_at)}
                        </span>
                        {expired && (
                          <span className="text-xs font-medium text-red-600 bg-red-50 px-2 py-1 rounded-full flex items-center">
                            <AlertTriangle className="w-3 h-3 mr-1" />
                            Expirado
                          </span>
                        )}
                        {expiringSoon && !expired && (
                          <span className="text-xs font-medium text-yellow-600 bg-yellow-50 px-2 py-1 rounded-full">
                            Próximo
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-sm text-gray-500">Sin expiración</span>
                    )}
                  </div>

                  {/* ID */}
                  <div className="col-span-1">
                    <span className="text-xs font-medium text-gray-500">
                      {discount.discount_id}
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="col-span-2">
                    <div className="flex justify-end space-x-2">
                      <button
                        onClick={() => onEdit(discount)}
                        className="p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                        title="Editar descuento"
                        aria-label={`Editar descuento ${discount.discount_name}`}
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDelete(discount)}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Eliminar descuento"
                        aria-label={`Eliminar descuento ${discount.discount_name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default DiscountList;
