import React from 'react';
import { Calculator, DollarSign, Zap, Wheat, Beef, Droplets, Package, Container } from 'lucide-react';
import { IngredientFormData } from '../../types/recipe';

interface RecipeSummaryProps {
  recipeIngredients: IngredientFormData[];
  selectedContainer?: { food_containers_id: string; food_containers_cost: number } | null;
}

const RecipeSummary: React.FC<RecipeSummaryProps> = ({ recipeIngredients, selectedContainer }) => {
  // Calculate totals
  const calculateTotals = () => {
    let totals = {
      ingredientsCost: 0,
      containerCost: selectedContainer?.food_containers_cost || 0,
      cost: 0,
      calories: 0,
      carbs: 0,
      proteins: 0,
      fats: 0
    };

    recipeIngredients.forEach(ingredient => {
      const quantity = ingredient.quantity;
      const factor = quantity / 100; // Per 100g/ml values

      totals.ingredientsCost += (ingredient.ingredient_cost || 0) / 1000 * quantity; // Cost per gram/ml
      totals.calories += (ingredient.ingredient_calories || 0) * factor;
      totals.carbs += (ingredient.ingredient_carbs || 0) * factor;
      totals.proteins += (ingredient.ingredient_protein || 0) * factor;
      totals.fats += (ingredient.ingredient_fats || 0) * factor;
    });

    // Calculate total cost (ingredients + container)
    totals.cost = totals.ingredientsCost + totals.containerCost;

    return totals;
  };

  const totals = calculateTotals();

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(amount);
  };

  const formatNumber = (value: number, decimals: number = 1) => {
    return value.toFixed(decimals);
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg p-8">
      <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
        <Calculator className="w-5 h-5 mr-2 text-primary-600" />
        Resumen Nutricional y de Costos
      </h2>

      {recipeIngredients.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <Calculator className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <p>Agrega ingredientes para ver el resumen nutricional y de costos</p>
        </div>
      ) : (
        <>
          {/* Cost Breakdown Section */}
          <div className="bg-gray-50 rounded-xl p-6 mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Desglose de Costos</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Package className="w-4 h-4 text-primary-600" />
                  <span className="text-sm text-gray-700">Costo de ingredientes:</span>
                </div>
                <span className="font-semibold text-gray-900">
                  {formatCurrency(totals.ingredientsCost)}
                </span>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Container className="w-4 h-4 text-secondary-600" />
                  <span className="text-sm text-gray-700">Costo del contenedor:</span>
                </div>
                <span className="font-semibold text-gray-900">
                  {formatCurrency(totals.containerCost)}
                </span>
              </div>
              
              <div className="border-t border-gray-200 pt-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <DollarSign className="w-5 h-5 text-success-600" />
                    <span className="text-base font-semibold text-gray-900">Costo total:</span>
                  </div>
                  <span className="text-lg font-bold text-gray-900">
                    {formatCurrency(totals.cost)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Nutritional Information Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Total Cost Card - Updated */}
            <div className="bg-primary-50 rounded-xl p-6 text-center">
              <div className="bg-primary-500 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                <DollarSign className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-sm font-medium text-gray-600 uppercase tracking-wide mb-2">
                Costo Total
              </h3>
              <p className="text-2xl font-bold text-gray-900 font-poppins">
                {formatCurrency(totals.cost)}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Ingredientes + Contenedor
              </p>
            </div>

            {/* Total Calories */}
            <div className="bg-secondary-50 rounded-xl p-6 text-center">
              <div className="bg-secondary-500 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                <Zap className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-sm font-medium text-gray-600 uppercase tracking-wide mb-2">
                Calorías Totales
              </h3>
              <p className="text-2xl font-bold text-gray-900 font-poppins">
                {formatNumber(totals.calories, 0)} kcal
              </p>
            </div>

            {/* Total Carbs */}
            <div className="bg-accent-50 rounded-xl p-6 text-center">
              <div className="bg-accent-500 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                <Wheat className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-sm font-medium text-gray-600 uppercase tracking-wide mb-2">
                Carbohidratos
              </h3>
              <p className="text-2xl font-bold text-gray-900 font-poppins">
                {formatNumber(totals.carbs)}g
              </p>
            </div>

            {/* Total Proteins */}
            <div className="bg-success-50 rounded-xl p-6 text-center">
              <div className="bg-success-500 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                <Beef className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-sm font-medium text-gray-600 uppercase tracking-wide mb-2">
                Proteínas
              </h3>
              <p className="text-2xl font-bold text-gray-900 font-poppins">
                {formatNumber(totals.proteins)}g
              </p>
            </div>

            {/* Total Fats */}
            <div className="bg-orange-50 rounded-xl p-6 text-center">
              <div className="bg-orange-500 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                <Droplets className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-sm font-medium text-gray-600 uppercase tracking-wide mb-2">
                Grasas
              </h3>
              <p className="text-2xl font-bold text-gray-900 font-poppins">
                {formatNumber(totals.fats)}g
              </p>
            </div>

            {/* Ingredients Count */}
            <div className="bg-gray-50 rounded-xl p-6 text-center">
              <div className="bg-gray-500 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                <Package className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-sm font-medium text-gray-600 uppercase tracking-wide mb-2">
                Ingredientes
              </h3>
              <p className="text-2xl font-bold text-gray-900 font-poppins">
                {recipeIngredients.length}
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default RecipeSummary;