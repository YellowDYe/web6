import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  ArrowLeft, 
  Edit, 
  Loader2,
  AlertCircle,
  ChefHat,
  Package,
  Settings,
  DollarSign,
  Zap,
  Wheat,
  Beef,
  Droplets,
  Clock,
  Container
} from 'lucide-react';
import { RecipeWithDetails } from '../../types/recipe';
import { recipeService } from '../../services/recipeService';

const RecipeView: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  
  const [recipe, setRecipe] = useState<RecipeWithDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      loadRecipe(id);
    }
  }, [id]);

  const loadRecipe = async (recipeId: string) => {
    try {
      setLoading(true);
      setError(null);
      const data = await recipeService.getRecipeWithDetails(recipeId);
      if (data) {
        setRecipe(data);
      } else {
        setError('Receta no encontrada');
      }
    } catch (err) {
      console.error('Error loading recipe:', err);
      setError('Error al cargar la receta');
    } finally {
      setLoading(false);
    }
  };

  const handleBackClick = () => {
    navigate('/menus/recetas');
  };

  const handleEditClick = () => {
    navigate(`/menus/recetas/editar/${id}`);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(amount);
  };

  const formatNumber = (value: number, decimals: number = 1) => {
    return value.toFixed(decimals);
  };

  if (loading) {
    return (
      <div className="min-h-full bg-gray-50 flex items-center justify-center">
        <div className="flex items-center space-x-2">
          <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
          <span className="text-gray-600">Cargando receta...</span>
        </div>
      </div>
    );
  }

  if (error || !recipe) {
    return (
      <div className="min-h-full bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Error</h2>
          <p className="text-gray-600 mb-4">{error || 'Receta no encontrada'}</p>
          <button
            onClick={handleBackClick}
            className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl font-medium transition-colors"
          >
            Volver a Recetas
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 mb-8">
        <div className="px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={handleBackClick}
                className="flex items-center justify-center w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-800 transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
                aria-label="Volver a Recetas"
                title="Volver a Recetas"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-3xl font-bold text-gray-900 font-poppins">
                  {recipe.recipe_name}
                </h1>
                <p className="text-gray-600 mt-1">
                  Receta ID: {recipe.recipe_id}
                </p>
              </div>
            </div>
            <button
              onClick={handleEditClick}
              className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl font-medium transition-all duration-200 transform hover:scale-105 flex items-center space-x-2"
            >
              <Edit className="w-5 h-5" />
              <span>Editar Receta</span>
            </button>
          </div>
        </div>
      </div>

      <div className="px-8 pb-8">
        <div className="max-w-6xl mx-auto space-y-8">
          {/* Recipe Image and Basic Info */}
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
            <div className="md:flex">
              {/* Image */}
              <div className="md:w-1/3">
                <div className="h-64 md:h-full bg-gray-200 flex items-center justify-center">
                  {recipe.image ? (
                    <img 
                      src={recipe.image} 
                      alt={recipe.recipe_name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="text-center">
                      <ChefHat className="w-16 h-16 text-gray-400 mx-auto mb-2" />
                      <p className="text-gray-500">Sin imagen</p>
                    </div>
                  )}
                </div>
              </div>
              
              {/* Basic Info */}
              <div className="md:w-2/3 p-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-sm font-medium text-gray-600 uppercase tracking-wide mb-2">
                      Plan Alimenticio
                    </h3>
                    <p className="text-lg font-semibold text-gray-900">
                      {recipe.plan_name || 'Sin plan'}
                    </p>
                  </div>
                  
                  <div>
                    <h3 className="text-sm font-medium text-gray-600 uppercase tracking-wide mb-2">
                      Contenedor
                    </h3>
                    <p className="text-lg font-semibold text-gray-900">
                      {recipe.container_name || 'Sin contenedor'}
                    </p>
                  </div>
                  
                  <div>
                    <h3 className="text-sm font-medium text-gray-600 uppercase tracking-wide mb-2">
                      Ingredientes
                    </h3>
                    <p className="text-lg font-semibold text-gray-900">
                      {recipe.ingredients?.length || 0} ingredientes
                    </p>
                  </div>
                  
                  <div>
                    <h3 className="text-sm font-medium text-gray-600 uppercase tracking-wide mb-2">
                      Pasos de Cocción
                    </h3>
                    <p className="text-lg font-semibold text-gray-900">
                      {recipe.steps?.length || 0} pasos
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Nutritional Summary */}
          <div className="bg-white rounded-2xl shadow-lg p-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">
              Información Nutricional y Costos
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Total Cost */}
              <div className="bg-primary-50 rounded-xl p-6 text-center">
                <div className="bg-primary-500 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                  <DollarSign className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-sm font-medium text-gray-600 uppercase tracking-wide mb-2">
                  Costo Total
                </h3>
                <p className="text-2xl font-bold text-gray-900 font-poppins">
                  {formatCurrency(recipe.recipe_total_cost)}
                </p>
              </div>

              {/* Total Calories */}
              <div className="bg-secondary-50 rounded-xl p-6 text-center">
                <div className="bg-secondary-500 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Zap className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-sm font-medium text-gray-600 uppercase tracking-wide mb-2">
                  Calorías
                </h3>
                <p className="text-2xl font-bold text-gray-900 font-poppins">
                  {formatNumber(recipe.recipe_total_calories, 0)} kcal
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
                  {formatNumber(recipe.recipe_total_carbohydrates)}g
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
                  {formatNumber(recipe.recipe_total_proteins)}g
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
                  {formatNumber(recipe.recipe_total_fats)}g
                </p>
              </div>
            </div>
          </div>

          {/* Ingredients List */}
          <div className="bg-white rounded-2xl shadow-lg p-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
              <Package className="w-5 h-5 mr-2 text-primary-600" />
              Ingredientes ({recipe.ingredients?.length || 0})
            </h2>
            
            {!recipe.ingredients || recipe.ingredients.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Package className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p>No se han agregado ingredientes a esta receta</p>
              </div>
            ) : (
              <div className="space-y-4">
                {recipe.ingredients.map((ingredient, index) => (
                  <div key={index} className="border border-gray-200 rounded-xl p-4">
                    <div className="flex items-center space-x-4">
                      <div className="bg-primary-100 p-2 rounded-lg">
                        <Package className="w-4 h-4 text-primary-600" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-900">
                          {ingredient.ingredient_name || ingredient.ingredient_id}
                        </h4>
                        <p className="text-sm text-gray-600">
                          Cantidad: {ingredient.recipe_ingredient_quantity} {ingredient.recipe_ingredient_unit}
                        </p>
                        {ingredient.recipe_ingredient_restriction_management && (
                          <p className="text-sm text-orange-600">
                            Manejo de restricción: {ingredient.recipe_ingredient_restriction_management}
                          </p>
                        )}
                        {ingredient.substitute_ingredient_name && (
                          <p className="text-sm text-blue-600">
                            Sustituto: {ingredient.substitute_ingredient_name}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Cooking Steps */}
          <div className="bg-white rounded-2xl shadow-lg p-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
              <Settings className="w-5 h-5 mr-2 text-primary-600" />
              Pasos de Cocción ({recipe.steps?.length || 0})
            </h2>
            
            {!recipe.steps || recipe.steps.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Settings className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p>No se han definido pasos de cocción para esta receta</p>
              </div>
            ) : (
              <div className="space-y-4">
                {recipe.steps.map((step, index) => (
                  <div key={index} className="border border-gray-200 rounded-xl p-4">
                    <div className="flex items-center space-x-4">
                      <div className="bg-secondary-100 p-2 rounded-lg">
                        <Settings className="w-4 h-4 text-secondary-600" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-900">
                          Paso {index + 1}: {step.cooking_step_name || step.cooking_step_id}
                        </h4>
                        <p className="text-sm text-gray-600">
                          Ingrediente: {step.ingredient_name || step.ingredient_id} ({step.ingredient_quantity} unidades)
                        </p>
                        {step.cooking_step_description && (
                          <p className="text-sm text-gray-500 mt-1">
                            {step.cooking_step_description}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RecipeView;