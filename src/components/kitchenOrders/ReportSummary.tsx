import React from 'react';
import { ChartBar as BarChart3, ChefHat, Calendar, TrendingUp } from 'lucide-react';

interface ReportSummaryProps {
  summary: any;
  totalProcessedDishes: number;
  selectedWeekName?: string;
}

const ReportSummary: React.FC<ReportSummaryProps> = ({
  summary,
  totalProcessedDishes,
  selectedWeekName
}) => {
  const mealTypeLabels = {
    breakfast: 'Desayunos',
    lunch: 'Comidas',
    dinner: 'Cenas',
    colacionesAM: 'Colaciones AM',
    colacionesPM: 'Colaciones PM'
  };

  const mealPlanLabels = {
    balance: 'Balance',
    fitness: 'Fitness',
    lowCarb: 'Low Carb'
  };

  if (!summary) {
    return null;
  }
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">

      {/* Total Processed Dishes */}
      <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
        <div className="flex items-center space-x-3 mb-4">
          <div className="bg-secondary-100 p-2 rounded-lg">
            <TrendingUp className="w-5 h-5 text-secondary-600" />
          </div>
          <div>
            <h3 className="text-sm font-medium text-gray-600 uppercase tracking-wide">
              Total Platillos Procesados
            </h3>
            <p className="text-2xl font-bold text-gray-900 font-poppins">
              {totalProcessedDishes}
            </p>
          </div>
        </div>
        <p className="text-xs text-gray-500">
          Todos los platillos de la semana
        </p>
      </div>

      {/* Categorized Dishes */}
      <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
        <div className="flex items-center space-x-3 mb-4">
          <div className="bg-primary-100 p-2 rounded-lg">
            <ChefHat className="w-5 h-5 text-primary-600" />
          </div>
          <div>
            <h3 className="text-sm font-medium text-gray-600 uppercase tracking-wide">
              Platillos Categorizados
            </h3>
            <p className="text-2xl font-bold text-gray-900 font-poppins">
              {summary.totalQuantity}
            </p>
          </div>
        </div>
        <p className="text-xs text-gray-500">
          En tablas por tipo de comida
        </p>
      </div>

      {/* Meal Type Breakdown */}
      <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
        <div className="flex items-center space-x-3 mb-4">
          <div className="bg-accent-100 p-2 rounded-lg">
            <Calendar className="w-5 h-5 text-accent-600" />
          </div>
          <div>
            <h3 className="text-sm font-medium text-gray-600 uppercase tracking-wide">
              Por Tipo de Comida
            </h3>
          </div>
        </div>
        <div className="space-y-2">
          {Object.entries(summary.mealTypeTotals).map(([type, total]) => (
            <div key={type} className="flex justify-between items-center">
              <span className="text-sm text-gray-600">
                {mealTypeLabels[type as keyof typeof mealTypeLabels]}:
              </span>
              <span className="text-sm font-semibold text-gray-900">
                {total}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Meal Plan Breakdown */}
      <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
        <div className="flex items-center space-x-3 mb-4">
          <div className="bg-success-100 p-2 rounded-lg">
            <BarChart3 className="w-5 h-5 text-success-600" />
          </div>
          <div>
            <h3 className="text-sm font-medium text-gray-600 uppercase tracking-wide">
              Por Plan
            </h3>
          </div>
        </div>
        <div className="space-y-2">
          {Object.entries(summary.mealPlanTotals).map(([plan, total]) => (
            <div key={plan} className="flex justify-between items-center">
              <span className="text-sm text-gray-600">
                {mealPlanLabels[plan as keyof typeof mealPlanLabels]}:
              </span>
              <span className="text-sm font-semibold text-gray-900">
                {total}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ReportSummary;