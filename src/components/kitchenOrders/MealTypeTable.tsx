import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Printer } from 'lucide-react';
import { MealTypeReport, KitchenOrderData } from '../../types/kitchenOrder';

interface MealTypeTableProps {
  title: string;
  data: MealTypeReport;
  loading?: boolean;
  weekId?: string;
  mealTypeKey?: string;
}

const MealTypeTable: React.FC<MealTypeTableProps> = ({
  title,
  data,
  loading = false,
  weekId,
  mealTypeKey
}) => {
  const navigate = useNavigate();
  const days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
  const mealPlans = ['balance', 'fitness', 'lowCarb'] as const;
  const mealPlanLabels = {
    balance: 'Balance',
    fitness: 'Fitness',
    lowCarb: 'Low Carb'
  };

  // Get recipe name for a specific day and meal plan from data
  const getRecipeName = (day: string, mealPlan: string): string => {
    const mealPlanKey = mealPlan as keyof Omit<DayData, 'total'>;
    const dayData = data[day];
    return dayData?.[mealPlanKey]?.recipe_name || '';
  };

  // Get quantity for a specific day and meal plan from data
  const getQuantity = (day: string, mealPlan: string): number => {
    const mealPlanKey = mealPlan as keyof Omit<DayData, 'total'>;
    const dayData = data[day];
    return dayData?.[mealPlanKey]?.quantity || 0;
  };

  // Calculate totals for each meal plan across all days
  const calculateMealPlanTotals = () => {
    const totals = { balance: 0, fitness: 0, lowCarb: 0 };
    
    days.forEach(day => {
      totals.balance += getQuantity(day, 'balance');
      totals.fitness += getQuantity(day, 'fitness');
      totals.lowCarb += getQuantity(day, 'lowCarb');
    });
    
    return totals;
  };

  // Calculate grand total
  const calculateGrandTotal = () => {
    return days.reduce((total, day) => {
      return total + getQuantity(day, 'balance') + getQuantity(day, 'fitness') + getQuantity(day, 'lowCarb');
    }, 0);
  };

  const mealPlanTotals = calculateMealPlanTotals();
  const grandTotal = calculateGrandTotal();

  const handlePrintTable = () => {
    if (weekId && mealTypeKey) {
      navigate(`/cocina/print-preview/${weekId}?mealType=${mealTypeKey}`);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
        <div className="bg-gray-50 border-b border-gray-200 p-4">
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
        </div>
        <div className="p-6">
          <div className="animate-pulse">
            {/* Desktop Loading */}
            <div className="hidden md:block">
              <div className="grid grid-cols-6 gap-2 mb-2">
              {[...Array(8)].map((_, index) => (
                  <div key={index} className="h-8 bg-gray-200 rounded"></div>
              ))}
              </div>
            {[...Array(5)].map((_, index) => (
                <div key={index} className="grid grid-cols-6 gap-4 mb-3">
                  {[...Array(6)].map((_, cellIndex) => (
                  <div key={cellIndex} className="h-8 bg-gray-200 rounded"></div>
                ))}
              </div>
            ))}
            </div>
            
            {/* Mobile Loading */}
            <div className="md:hidden space-y-4">
              {[...Array(5)].map((_, dayIndex) => (
                <div key={dayIndex} className="bg-gray-50 rounded-xl p-4">
                  <div className="h-6 bg-gray-200 rounded w-20 mb-4"></div>
                  <div className="space-y-3">
                    {[...Array(3)].map((_, planIndex) => (
                      <div key={planIndex} className="bg-white rounded-lg p-3">
                        <div className="h-4 bg-gray-200 rounded w-16 mb-2"></div>
                        <div className="h-6 bg-gray-200 rounded w-full mb-2"></div>
                        <div className="h-8 bg-gray-200 rounded w-12 mx-auto"></div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
      {/* Table Header */}
      <div className="bg-gray-50 border-b border-gray-200 p-4 relative">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
          {weekId && mealTypeKey && (
            <button
              onClick={handlePrintTable}
              className="flex items-center space-x-2 px-3 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors text-sm print-button"
              title={`Imprimir tabla de ${title}`}
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile Layout - Day Cards */}
      <div className="md:hidden">
        <div className="p-4 space-y-4">
          {days.map((day) => {
            const dayTotal = getQuantity(day, 'balance') + getQuantity(day, 'fitness') + getQuantity(day, 'lowCarb');
            
            return (
              <div key={day} className="bg-gray-50 rounded-xl p-4">
                {/* Day Header */}
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-lg font-semibold text-gray-900">{day}</h4>
                  <div className="bg-gray-100 rounded-lg px-3 py-1">
                    <span className="text-sm font-bold text-gray-900">Total: {dayTotal}</span>
                  </div>
                </div>
                
                {/* Meal Plans for this day */}
                <div className="space-y-3">
                  {mealPlans.map(plan => {
                    const recipeName = getRecipeName(day, plan);
                    const quantity = getQuantity(day, plan);
                    
                    return (
                      <div key={plan} className={`bg-white rounded-lg p-3 border-l-4 ${
                        plan === 'balance' ? 'border-yellow-500 bg-yellow-50' :
                        plan === 'fitness' ? 'border-red-500 bg-red-50' :
                        plan === 'lowCarb' ? 'border-green-500 bg-green-50' : 'border-gray-300'
                      }`}>
                        <div className="flex items-center justify-between mb-2">
                          <h5 className="text-sm font-semibold text-gray-900">
                            {mealPlanLabels[plan]}
                          </h5>
                          <div className={`rounded-full px-2 py-1 text-xs font-bold ${
                            plan === 'balance' ? 'bg-yellow-200 text-yellow-800' :
                            plan === 'fitness' ? 'bg-red-200 text-red-800' :
                            plan === 'lowCarb' ? 'bg-green-200 text-green-800' : 'bg-gray-200 text-gray-800'
                          }`}>
                            {quantity}
                          </div>
                        </div>
                        
                        {recipeName ? (
                          <div className="text-sm text-gray-700 leading-tight">
                            {recipeName}
                          </div>
                        ) : (
                          <div className="text-sm text-gray-400 italic">Sin receta asignada</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
          
          {/* Mobile Summary */}
          <div className="bg-primary-50 border border-primary-200 rounded-xl p-4 mt-6">
            <h4 className="text-lg font-semibold text-primary-900 mb-3">Resumen Semanal</h4>
            <div className="grid grid-cols-3 gap-4 text-center">
              {mealPlans.map(plan => (
                <div key={plan} className="bg-white rounded-lg p-3">
                  <div className={`text-xs font-medium mb-1 ${
                    plan === 'balance' ? 'text-yellow-700' :
                    plan === 'fitness' ? 'text-red-700' :
                    plan === 'lowCarb' ? 'text-green-700' : 'text-gray-700'
                  }`}>
                    {mealPlanLabels[plan]}
                  </div>
                  <div className="text-xl font-bold text-gray-900">
                    {mealPlanTotals[plan]}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 pt-4 border-t border-primary-200 text-center">
              <div className="text-sm text-primary-700 mb-1">Total General</div>
              <div className="text-2xl font-bold text-primary-900">{grandTotal}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Desktop Layout - Original Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-100 border-b border-gray-200">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 min-w-[100px]">
                Día
              </th>
              {mealPlans.map(plan => (
                <th key={plan} className={`px-4 py-3 text-center text-sm font-medium text-gray-700 w-1/4 ${
                  plan === 'balance' ? 'bg-yellow-100' :
                  plan === 'fitness' ? 'bg-red-100' :
                  plan === 'lowCarb' ? 'bg-green-100' : ''
                }`}>
                  <div className="space-y-1">
                    <div className="font-semibold">{mealPlanLabels[plan]}</div>
                    <div className="text-xs text-gray-500">Receta | Cant.</div>
                  </div>
                </th>
              ))}
              <th className="px-4 py-3 text-center text-sm font-medium text-gray-700 w-1/6">
                Total
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {days.map((day) => {
              return (
                <tr key={day} className="hover:bg-gray-50 transition-colors">
                  {/* Day Column */}
                  <td className="px-4 py-4 text-sm font-medium text-gray-900 w-1/6">
                    {day}
                  </td>
                  
                  {/* Meal Plan Columns */}
                  {mealPlans.map(plan => {
                    const recipeName = getRecipeName(day, plan);
                    const quantity = getQuantity(day, plan);
                    
                    return (
                      <td key={plan} className={`px-4 py-4 text-center text-sm w-1/4 ${
                        plan === 'balance' ? 'bg-yellow-50' :
                        plan === 'fitness' ? 'bg-red-50' :
                        plan === 'lowCarb' ? 'bg-green-50' : ''
                      }`}>
                        {recipeName ? (
                          <>
                            <div className="space-y-2 min-w-0">
                            <div className="text-gray-900 font-semibold text-sm leading-tight break-words hyphens-auto overflow-hidden">
                              {recipeName}
                            </div>
                            </div>
                            <div className="bg-white rounded-lg py-3 px-4 shadow-sm mt-4 min-w-0">
                              <div className="text-primary-600 font-bold text-3xl text-center">
                                {quantity}
                              </div>
                            </div>
                          </>
                        ) : (
                          <div className="text-gray-400 text-sm min-w-0">-</div>
                        )}
                      </td>
                    );
                  })}
                  
                  {/* Total Column */}
                  <td className="px-4 py-4 text-center text-sm font-bold text-2xl text-gray-900 w-1/6 min-w-0">
                   <div className="bg-gray-100 rounded-lg py-3 px-4 shadow-sm mt-4 min-w-0">
                      <div className="text-gray-900 font-bold text-3xl">
                        {getQuantity(day, 'balance') + getQuantity(day, 'fitness') + getQuantity(day, 'lowCarb')}
                      </div>
                    </div>
                  </td>
                </tr>
              );
            })}
           </tbody>
           
        </table>
      </div>
    </div>
  );
};

export default MealTypeTable;