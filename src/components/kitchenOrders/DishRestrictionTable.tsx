import React, { useMemo } from 'react';
import { TriangleAlert as AlertTriangle, User, ChefHat, Package, Settings, ArrowRight, Printer, ClipboardList, Ban } from 'lucide-react';
import { RestrictionConflict, CustomerGroupedRestriction } from '../../types/kitchenOrder';
import { RestrictionUtils } from '../../utils/restrictionUtils';

interface DishRestrictionTableProps {
  conflicts: RestrictionConflict[];
  loading?: boolean;
  selectedWeekName?: string;
  onPrintPlan?: (planName: string) => void;
}

const DishRestrictionTable: React.FC<DishRestrictionTableProps> = ({
  conflicts,
  loading = false,
  selectedWeekName,
  onPrintPlan
}) => {
  // Define display order
  const mealPlans = ['Balance', 'Fitness', 'Low Carb'];
  const mealTypes = ['Desayuno', 'Colación AM', 'Comida', 'Colación PM', 'Cena'];
  const daysOfWeek = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];

  // Group conflicts by customer using the utility
  const groupedByCustomer = useMemo(() => {
    return RestrictionUtils.groupConflictsByCustomer(conflicts);
  }, [conflicts]);

  // Calculate summary statistics
  const totalConflicts = conflicts.length;
  const uniqueCustomers = new Set(conflicts.map(c => c.customer_name)).size;
  const uniqueDishes = new Set(conflicts.map(c => `${c.meal_plan_name}-${c.meal_type}-${c.day_of_week}`)).size;

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
        <div className="p-6">
          <div className="animate-pulse space-y-4">
            {[...Array(3)].map((_, index) => (
              <div key={index} className="border border-gray-200 rounded-xl p-4">
                <div className="h-6 bg-gray-200 rounded w-1/4 mb-4"></div>
                <div className="space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-full"></div>
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {totalConflicts === 0 ? (
        <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
          <div className="bg-green-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
            <ChefHat className="w-8 h-8 text-green-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            ¡Sin Conflictos Detectados!
          </h3>
          <p className="text-gray-600">
            Todas las recetas de esta semana son compatibles con las restricciones dietéticas de los clientes.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {mealPlans.map(mealPlan => {
            const planMap = groupedByCustomer.get(mealPlan);
            if (!planMap) return null;

            // Count total customer-dish combinations for this plan
            let totalCustomerDishes = 0;
            planMap.forEach(mealTypeMap => {
              mealTypeMap.forEach(customerArray => {
                totalCustomerDishes += customerArray.length;
              });
            });

            return (
              <div key={mealPlan} className="bg-white rounded-2xl shadow-lg p-6 space-y-6">
                {/* Meal Plan Header with Print Button */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className={`w-4 h-4 rounded-full ${
                      mealPlan === 'Balance' ? 'bg-yellow-500' :
                      mealPlan === 'Fitness' ? 'bg-red-500' :
                      mealPlan === 'Low Carb' ? 'bg-green-500' : 'bg-gray-500'
                    }`}></div>
                    <h2 className="text-2xl font-bold text-gray-900 font-poppins">
                      {mealPlan}
                    </h2>
                    <span className="text-sm text-gray-600">
                      ({totalCustomerDishes} cliente{totalCustomerDishes !== 1 ? 's' : ''} afectado{totalCustomerDishes !== 1 ? 's' : ''})
                    </span>
                  </div>
                  {onPrintPlan && (
                    <button
                      onClick={() => onPrintPlan(mealPlan)}
                      className="flex items-center space-x-2 px-3 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors text-sm"
                      title={`Imprimir restricciones del plan ${mealPlan}`}
                    >
                      <Printer className="w-4 h-4" />
                      <span>Imprimir {mealPlan}</span>
                    </button>
                  )}
                </div>

                {/* Meal Types */}
                {mealTypes.map(mealType => {
                  const mealTypeMap = planMap.get(mealType);
                  if (!mealTypeMap) return null;

                  // Check if this meal type has any conflicts
                  let hasDayWithConflicts = false;
                  mealTypeMap.forEach(customerArray => {
                    if (customerArray.length > 0) hasDayWithConflicts = true;
                  });
                  if (!hasDayWithConflicts) return null;

                  return (
                    <div key={mealType} className="space-y-4">
                      {/* Meal Type Header */}
                      <div className="flex items-center space-x-3 pl-6">
                        <div className="bg-gray-100 p-2 rounded-lg">
                          <ChefHat className="w-4 h-4 text-gray-600" />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-800">
                          {mealType}
                        </h3>
                      </div>

                      {/* Days */}
                      {daysOfWeek.map(day => {
                        const customerGroups = mealTypeMap.get(day);
                        if (!customerGroups || customerGroups.length === 0) return null;

                        // Get recipe name from first conflict
                        const firstConflict = conflicts.find(c =>
                          c.meal_plan_name === mealPlan &&
                          c.meal_type === mealType &&
                          c.day_of_week === day
                        );

                        return (
                          <div key={day} className="ml-12 bg-red-50 border border-red-200 rounded-xl p-4">
                            {/* Day Header */}
                            <div className="flex items-center justify-between mb-3">
                              <h4 className="font-medium text-red-900 flex items-center">
                                <span className="w-2 h-2 bg-red-500 rounded-full mr-2"></span>
                                {day}
                              </h4>
                              <span className="text-xs text-red-700 bg-red-100 px-2 py-1 rounded-full">
                                {customerGroups.length} cliente{customerGroups.length !== 1 ? 's' : ''}
                              </span>
                            </div>

                            {/* Recipe Name */}
                            {firstConflict && (
                              <div className="mb-3 p-2 bg-white rounded-lg border border-red-200">
                                <p className="text-sm font-medium text-gray-900">
                                  Receta: {firstConflict.recipe_name}
                                </p>
                              </div>
                            )}

                            {/* Customer Groups */}
                            <div className="space-y-3">
                              {customerGroups.map((customerGroup, index) => (
                                <div key={index} className="bg-white rounded-lg p-4 border border-red-200">
                                  {/* Customer Header with Quantity */}
                                  <div className="flex items-center justify-between mb-3">
                                    <div className="flex items-center space-x-2">
                                      <User className="w-4 h-4 text-red-600 flex-shrink-0" />
                                      <span className="font-semibold text-red-900">
                                        {customerGroup.customer_name}
                                      </span>
                                    </div>
                                    <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                                      Cantidad: {customerGroup.quantity}
                                    </span>
                                  </div>

                                  {/* Restrictions List */}
                                  <div className="space-y-2">
                                    {customerGroup.restrictions.map((restriction, rIndex) => {
                                      const isInstruction = restriction.restriction_management?.toLowerCase() === 'instruction';
                                      const isBlock = restriction.restriction_management?.toLowerCase() === 'block';
                                      const borderColor = isInstruction ? 'border-amber-400' : isBlock ? 'border-slate-500' : 'border-red-300';
                                      return (
                                        <div key={rIndex} className={`text-sm pl-6 border-l-2 ${borderColor}`}>
                                          <div className="flex flex-wrap items-center gap-2">
                                            {isInstruction ? (
                                              <ClipboardList className="w-3 h-3 text-amber-600 flex-shrink-0" />
                                            ) : isBlock ? (
                                              <Ban className="w-3 h-3 text-slate-700 flex-shrink-0" />
                                            ) : (
                                              <Package className="w-3 h-3 text-red-600 flex-shrink-0" />
                                            )}
                                            <span className={`font-medium ${isInstruction ? 'text-amber-800' : isBlock ? 'text-slate-800' : 'text-red-800'}`}>
                                              {restriction.ingredient_name}
                                            </span>
                                            {!isInstruction && !isBlock && (
                                              <>
                                                <span className="text-gray-400">&bull;</span>
                                                <Settings className="w-3 h-3 text-orange-600 flex-shrink-0" />
                                                <span className="text-orange-800">
                                                  {restriction.restriction_management || 'No especificado'}
                                                </span>
                                                {restriction.substitute_ingredient_name && (
                                                  <>
                                                    <ArrowRight className="w-3 h-3 text-green-600 flex-shrink-0" />
                                                    <span className="text-green-800">
                                                      {restriction.substitute_ingredient_name}
                                                    </span>
                                                  </>
                                                )}
                                              </>
                                            )}
                                            {isBlock && (
                                              <>
                                                <span className="text-gray-400">&bull;</span>
                                                <span className="text-slate-600 text-xs font-semibold uppercase bg-slate-100 px-1.5 py-0.5 rounded">Bloqueado</span>
                                              </>
                                            )}
                                            {isInstruction && (
                                              <>
                                                <span className="text-gray-400">&bull;</span>
                                                <span className="text-amber-600 text-xs font-semibold uppercase">Instrucción Especial</span>
                                              </>
                                            )}
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>

                                  {/* Summary if multiple restrictions */}
                                  {customerGroup.restrictions.length > 1 && (
                                    <div className="mt-3 pt-3 border-t border-red-100">
                                      <p className="text-xs text-gray-600">
                                        Total: {customerGroup.restrictions.length} restricción{customerGroup.restrictions.length !== 1 ? 'es' : ''}
                                      </p>
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default DishRestrictionTable;
