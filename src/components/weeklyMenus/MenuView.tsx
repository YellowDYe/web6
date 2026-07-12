import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  ArrowLeft, 
  Calendar, 
  Loader2,
  AlertCircle,
  Edit,
  DollarSign,
  Zap
} from 'lucide-react';
import { 
  WeeklyMenuWithPlans,
  DAYS_OF_WEEK,
  MEAL_TYPES,
  MealPlanSummary,
  DayOfWeek,
  MealTypeLabel
} from '../../types/weeklyMenu';
import { weeklyMenuService } from '../../services/weeklyMenuService';

const MenuView: React.FC = () => {
  const navigate = useNavigate();
  const { menuId } = useParams<{ menuId: string }>();
  
  const [menu, setMenu] = useState<WeeklyMenuWithPlans | null>(null);
  const [plansSummary, setPlansSummary] = useState<MealPlanSummary[]>([]);
  const [recipes, setRecipes] = useState<{ [key: string]: string }>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (menuId) {
      loadMenuData(menuId);
    }
  }, [menuId]);

  const loadMenuData = async (id: string) => {
    try {
      setLoading(true);
      setError(null);
      
      const [menuData, recipesData, summaryData] = await Promise.all([
        weeklyMenuService.getMenuWithPlans(id),
        weeklyMenuService.getRecipes(),
        weeklyMenuService.getMenuPlansSummary(id)
      ]);
      
      if (!menuData) {
        setError('Menú no encontrado');
        return;
      }
      
      setMenu(menuData);
      setPlansSummary(summaryData);
      
      // Create recipe lookup map
      const recipeMap: { [key: string]: string } = {};
      recipesData.forEach(recipe => {
        recipeMap[recipe.recipe_id] = recipe.recipe_name;
      });
      setRecipes(recipeMap);
      
    } catch (err) {
      console.error('Error loading menu:', err);
      setError('Error al cargar el menú');
    } finally {
      setLoading(false);
    }
  };

  const handleBackClick = () => {
    navigate('/menus/menu-semanal');
  };

  const handleEditClick = () => {
    if (menu) {
      navigate(`/menus/menu-semanal/editar/${menu.id}`);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(amount);
  };

  const getRecipeName = (recipeId: string | null): string => {
    if (!recipeId) return '-';
    return recipes[recipeId] || 'Receta no encontrada';
  };

  // Get recipe for specific meal plan, day, and meal type
  const getRecipeForMeal = (mealPlanId: string, day: DayOfWeek, mealType: MealTypeLabel): string | null => {
    const plan = menu?.plans.find(p => 
      p.meal_plan_id === mealPlanId && 
      p.day_of_week === day && 
      p.meal_type === mealType
    );
    return plan?.recipe_id || null;
  };

  if (loading) {
    return (
      <div className="min-h-full bg-gray-50 flex items-center justify-center">
        <div className="flex items-center space-x-2">
          <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
          <span className="text-gray-600">Cargando menú...</span>
        </div>
      </div>
    );
  }

  if (error || !menu) {
    return (
      <div className="min-h-full bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Error</h2>
          <p className="text-gray-600 mb-4">{error || 'Menú no encontrado'}</p>
          <button
            onClick={handleBackClick}
            className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl transition-colors"
          >
            Volver a Menús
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
                aria-label="Volver a Menú Semanal"
                title="Volver a Menú Semanal"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-3xl font-bold text-gray-900 font-poppins">
                  {menu.menu_name}
                </h1>
                <p className="text-gray-600 mt-1">
                  ID: {menu.menu_id}
                </p>
              </div>
            </div>
            
            <button
              onClick={handleEditClick}
              className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl font-medium transition-all duration-200 transform hover:scale-105 flex items-center space-x-2"
            >
              <Edit className="w-5 h-5" />
              <span>Editar Menú</span>
            </button>
          </div>
        </div>
      </div>

      <div className="px-8">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Summary Cards */}
          {plansSummary.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {plansSummary.map((summary) => (
                <div key={summary.meal_plan_id} className="bg-white rounded-2xl shadow-lg p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    {summary.meal_plan_name}
                  </h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <DollarSign className="w-4 h-4 text-success-600" />
                        <span className="text-sm text-gray-600">Costo total:</span>
                      </div>
                      <span className="font-semibold text-gray-900">
                        {formatCurrency(summary.total_cost)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Zap className="w-4 h-4 text-secondary-600" />
                        <span className="text-sm text-gray-600">Calorías totales:</span>
                      </div>
                      <span className="font-semibold text-gray-900">
                        {summary.total_calories.toFixed(0)} kcal
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Menu Planning Tables */}
          {plansSummary.map((summary) => (
            <div key={summary.meal_plan_id} className="bg-white rounded-2xl shadow-lg p-8">
              <h3 className="text-xl font-semibold text-gray-900 mb-6">
                {summary.meal_plan_name}
              </h3>
              
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">
                        Día / Comida
                      </th>
                      {MEAL_TYPES.map((mealType) => (
                        <th key={mealType.key} className="text-left py-3 px-4 text-sm font-medium text-gray-700 min-w-48">
                          {mealType.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {DAYS_OF_WEEK.map((day) => (
                      <tr key={day} className="border-b border-gray-100">
                        <td className="py-3 px-4 font-medium text-gray-900 text-sm">
                          {day}
                        </td>
                        {MEAL_TYPES.map((mealType) => {
                          const recipeId = getRecipeForMeal(summary.meal_plan_id, day, mealType.label);
                          const recipeName = getRecipeName(recipeId);
                          
                          return (
                            <td key={mealType.key} className="py-3 px-4">
                              <div className={`px-3 py-2 rounded-lg text-sm ${
                                recipeName === '-' 
                                  ? 'bg-gray-100 text-gray-500' 
                                  : 'bg-primary-50 text-primary-700'
                              }`}>
                                {recipeName}
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}

          {plansSummary.length === 0 && (
            <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
              <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Calendar className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Menú sin planificación
              </h3>
              <p className="text-gray-600 mb-6">
                Este menú no tiene planes alimenticios configurados
              </p>
              <button
                onClick={handleEditClick}
                className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl transition-colors"
              >
                Configurar Planes
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MenuView;