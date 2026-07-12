import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  ArrowLeft, 
  Save, 
  Loader2,
  AlertCircle,
  Calendar,
  ChevronDown
} from 'lucide-react';
import { 
  CreateWeeklyMenuData, 
  WeeklyMenuWithPlans,
  DAYS_OF_WEEK,
  MEAL_TYPES,
  DayOfWeek,
  MealTypeKey,
  Recipe,
  MealPlanSummary,
  MenuPlanFormData
} from '../../types/weeklyMenu';
import { MealPlan } from '../../types/mealPlan';
import { weeklyMenuService } from '../../services/weeklyMenuService';
import { mealPlanService } from '../../services/mealPlanService';
import { recipeService } from '../../services/recipeService';

interface RecipeSelectProps {
  value: string | null;
  onChange: (recipeId: string | null) => void;
  recipes: Recipe[];
  disabled?: boolean;
  mealPlanId?: string;
  showDropdownAbove?: boolean;
  alignDropdownRight?: boolean;
}

const RecipeSelect: React.FC<RecipeSelectProps> = ({
  value,
  onChange,
  recipes,
  disabled = false,
  mealPlanId,
  showDropdownAbove = false,
  alignDropdownRight = false
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredRecipes, setFilteredRecipes] = useState<Recipe[]>([]);

  // Filter recipes by meal plan and search term
  useEffect(() => {
    // Optimize filtering with early returns
    if (recipes.length === 0) {
      setFilteredRecipes([]);
      return;
    }
    
    let availableRecipes = recipes;
    
    // Filter by meal plan if specified
    if (mealPlanId) {
      availableRecipes = recipes.filter(recipe => 
        !recipe.recipe_plan || recipe.recipe_plan === mealPlanId
      );
    }

    // Filter by search term if provided
    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase();
      availableRecipes = availableRecipes.filter(recipe =>
        recipe.recipe_name.toLowerCase().includes(searchLower)
      );
    }
    
    setFilteredRecipes(availableRecipes);
  }, [searchTerm, recipes, mealPlanId]);

  // Get selected recipe name
  const selectedRecipe = filteredRecipes.find(recipe => recipe.recipe_id === value) || 
                        recipes.find(recipe => recipe.recipe_id === value);
  const displayValue = selectedRecipe ? selectedRecipe.recipe_name : '';

  // Auto-resize textarea
  const autoResize = (element: HTMLTextAreaElement) => {
    element.style.height = 'auto';
    element.style.height = element.scrollHeight + 'px';
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setSearchTerm(e.target.value);
    autoResize(e.target);
    if (!isOpen) {
      setIsOpen(true);
    }
  };

  const handleInputFocus = () => {
    setIsOpen(true);
    setSearchTerm('');
  };

  const handleInputBlur = () => {
    // Only close if not actively interacting with dropdown
    setTimeout(() => {
      if (document.activeElement?.closest('.recipe-dropdown') === null) {
        setIsOpen(false);
        setSearchTerm('');
      }
    }, 150);
  };

  const handleOptionSelect = (recipeId: string | null) => {
    onChange(recipeId);
    setIsOpen(false);
    setSearchTerm('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
      setSearchTerm('');
    }
  };

  // Effect to auto-resize all textareas when displayValue changes
  useEffect(() => {
    const textareas = document.querySelectorAll('textarea[data-recipe-id]') as NodeListOf<HTMLTextAreaElement>;
    textareas.forEach(textarea => {
      if (!textarea.readOnly || !isOpen) {
        autoResize(textarea);
      }
    });
  }, [displayValue, isOpen, value]);

  // Effect to auto-resize on component mount and when recipes change
  useEffect(() => {
    const timer = setTimeout(() => {
      const textareas = document.querySelectorAll('textarea[data-recipe-id]') as NodeListOf<HTMLTextAreaElement>;
      textareas.forEach(textarea => {
        autoResize(textarea);
      });
    }, 100);
    
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="relative w-full">
      <div className="relative">
        <textarea
          value={isOpen ? searchTerm : displayValue}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          onBlur={handleInputBlur}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder={isOpen ? "Buscar receta..." : "Sin receta"}
          rows={1}
          readOnly={!isOpen}
          data-recipe-id={value || 'null'}
          className="w-full min-h-10 px-2 py-2 pr-6 border border-gray-300 rounded-md focus:ring-1 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all text-xs bg-white hover:bg-gray-50 disabled:bg-gray-100 disabled:cursor-not-allowed resize-none leading-tight whitespace-normal break-words"
          style={{ overflow: 'hidden' }}
        />
        <ChevronDown className="absolute right-2 top-1/2 transform -translate-y-1/2 w-3 h-3 text-gray-400 pointer-events-none" />
      </div>

      {/* Dropdown Menu */}
      {isOpen && !disabled && (
        <div className={`recipe-dropdown absolute z-50 w-full min-w-48 max-w-80 bg-white border border-gray-300 rounded-md shadow-lg max-h-48 overflow-y-auto ${
          showDropdownAbove ? 'bottom-full mb-1' : 'top-full mt-1'
        } ${
          alignDropdownRight ? 'right-0' : 'left-0'
        }`}>
          {/* No Recipe Option */}
          <button
            type="button"
            onClick={() => handleOptionSelect(null)}
            onMouseDown={(e) => e.preventDefault()}
            className="w-full px-3 py-2 text-left text-xs hover:bg-gray-50 focus:bg-gray-50 focus:outline-none border-b border-gray-100"
          >
            <span className="text-gray-500 italic">Sin receta</span>
          </button>
          
          {/* Recipe Options */}
          {filteredRecipes.length > 0 ? (
            filteredRecipes.map((recipe) => (
              <button
                key={recipe.recipe_id}
                type="button"
                onClick={() => handleOptionSelect(recipe.recipe_id)}
                onMouseDown={(e) => e.preventDefault()}
                className={`w-full px-3 py-2 text-left text-xs hover:bg-gray-50 focus:bg-gray-50 focus:outline-none leading-tight ${
                  value === recipe.recipe_id ? 'bg-primary-50 text-primary-700' : 'text-gray-900'
                }`}
                title={recipe.recipe_name}
              >
                <span className="block whitespace-normal break-words">
                  {recipe.recipe_name}
                </span>
              </button>
            ))
          ) : (
            <div className="px-3 py-2 text-xs text-gray-500 italic">
              No se encontraron recetas
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const MenuForm: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEditing = !!id;

  const [formData, setFormData] = useState<CreateWeeklyMenuData>({
    menu_name: ''
  });

  const [menuPlans, setMenuPlans] = useState<MenuPlanFormData>({});
  const [mealPlans, setMealPlans] = useState<MealPlan[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [plansSummary, setPlansSummary] = useState<MealPlanSummary[]>([]);
  
  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Add immediate navigation function
  const handleImmediateBack = () => {
    navigate('/menus/menu-semanal');
  };

  // Load initial data
  useEffect(() => {
    loadInitialData();
  }, []);

  // Load menu data if editing - trigger after initial data is loaded
  useEffect(() => {
    if (isEditing && id && mealPlans.length > 0 && recipes.length > 0 && !dataLoading) {
      loadMenuData(id);
    }
  }, [isEditing, id, mealPlans.length, recipes.length, dataLoading]);

  const loadInitialData = async () => {
    try {
      setDataLoading(true);
      
      // Load meal plans first (smaller dataset)
      const mealPlansData = await mealPlanService.getPlans();
      setMealPlans(mealPlansData);
      
      // Then load recipes (larger dataset)
      const recipesData = await recipeService.getRecipes();
      setRecipes(recipesData);
    } catch (err) {
      console.error('Error loading initial data:', err);
      setError('Error al cargar los datos iniciales');
    } finally {
      setDataLoading(false);
    }
  };

  const loadMenuData = async (menuId: string) => {
    try {
      console.log('Loading menu data for ID:', menuId);
      
      // Get the menu with plans using the UUID directly
      const menu = await weeklyMenuService.getMenuById(menuId);
      if (!menu) {
        console.error('Menu not found for ID:', menuId);
        throw new Error('Menú no encontrado');
      }
      
      console.log('Found menu:', menu);
      
      // Get the menu with plans using the menu_id
      const menuWithPlans = await weeklyMenuService.getMenuWithPlans(menu.menu_id);
      if (menuWithPlans) {
        console.log('Menu with plans loaded:', menuWithPlans);
        
        setFormData({
          menu_name: menuWithPlans.menu_name
        });

        // Convert normalized plans to form data structure
        const plansData = weeklyMenuService.convertPlansToFormData(menuWithPlans.plans);
        console.log('Converted plans data:', plansData);
        setMenuPlans(plansData);
        
        // Load summary
        try {
          const summary = await weeklyMenuService.getMenuPlansSummary(menu.menu_id);
          setPlansSummary(summary);
        } catch (summaryError) {
          console.warn('Error loading menu summary:', summaryError);
          // Don't fail the entire load if summary fails
        }
      } else {
        console.error('Menu with plans not found');
        setError('No se pudieron cargar los detalles del menú');
      }
    } catch (err) {
      console.error('Error loading menu:', err);
      setError(`Error al cargar el menú: ${err instanceof Error ? err.message : 'Error desconocido'}`);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.menu_name.trim()) {
      newErrors.menu_name = 'El nombre del menú es requerido';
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
      setLoading(true);
      setError(null);
      
      let menuId: string;
      
      if (isEditing && id) {
        // Update existing menu
        const menu = await weeklyMenuService.getMenuById(id);
        if (!menu) {
          throw new Error('Menú no encontrado');
        }
        await weeklyMenuService.updateMenu(id, formData);
        menuId = menu.menu_id;
      } else {
        // Create new menu
        const newMenu = await weeklyMenuService.createMenu(formData);
        menuId = newMenu.menu_id;
      }

      // Save all menu plans using the new bulk save method
      await weeklyMenuService.saveMenuPlans(menuId, menuPlans);
      
      // Navigate back to menu list
      handleImmediateBack();
    } catch (err) {
      console.error('Error saving menu:', err);
      setError(err instanceof Error ? err.message : 'Error al guardar el menú');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const handleRecipeChange = (mealPlanId: string, day: DayOfWeek, mealType: MealTypeKey, recipeId: string | null) => {
    const key = `${mealPlanId}_${day}`;
    setMenuPlans(prev => ({
      ...prev,
      [key]: {
        ...prev[key],
        [mealType]: recipeId
      }
    }));
  };

  const handleBackClick = () => {
    handleImmediateBack();
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(amount);
  };

  if (dataLoading) {
    return (
      <div className="min-h-full bg-gray-50 flex items-center justify-center">
        <div className="flex items-center space-x-2">
          <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
          <span className="text-gray-600">Cargando datos...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 mb-8">
        <div className="px-8 py-6">
          <div className="flex items-center space-x-4">
            <button
              onClick={handleImmediateBack}
              type="button"
              className="flex items-center justify-center w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-800 transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
              aria-label="Volver a Menú Semanal"
              title="Volver a Menú Semanal"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 font-poppins">
                {isEditing ? 'Editar Menú Semanal' : 'Crear Menú Semanal'}
              </h1>
              <p className="text-gray-600 mt-1">
                {isEditing ? 'Modifica la planificación del menú semanal' : 'Planifica un nuevo menú para la semana'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="px-2 sm:px-8">
        <div className="max-w-7xl mx-auto">
          {/* Error Message */}
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center space-x-2">
              <AlertCircle className="w-5 h-5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Basic Information */}
            <div className="bg-white rounded-2xl shadow-lg p-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
                <Calendar className="w-5 h-5 mr-2 text-primary-600" />
                Información Básica
              </h2>
              
              <div>
                <label htmlFor="menu_name" className="block text-sm font-medium text-gray-700 mb-2">
                  Nombre del Menú *
                </label>
                <input
                  type="text"
                  id="menu_name"
                  name="menu_name"
                  value={formData.menu_name}
                  onChange={handleChange}
                  className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                    errors.menu_name ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Ej: Menú Semana 1 - Enero 2024"
                  disabled={loading}
                />
                {errors.menu_name && (
                  <p className="mt-1 text-sm text-red-600">{errors.menu_name}</p>
                )}
              </div>
            </div>

            {/* Menu Planning Grid */}
            {mealPlans.map((mealPlan, index) => (
              <div key={mealPlan.id} className={`bg-white shadow-lg p-2 sm:p-8 ${index === 0 ? 'rounded-t-2xl' : index === mealPlans.length - 1 ? 'rounded-b-2xl' : ''} lg:rounded-2xl lg:mb-8`}>
                <h3 className="text-lg font-semibold text-gray-900 mb-6">
                  {mealPlan.meal_plans_name}
                </h3>
                
                {/* Desktop Table Layout - Hidden on mobile */}
                <div className="hidden lg:block">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[800px]">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-3 px-2 text-sm font-medium text-gray-700 w-20 min-w-16 sticky left-0 bg-white z-10">
                          Día / Comida
                        </th>
                        {MEAL_TYPES.map((mealType) => (
                          <th key={mealType.key} className="text-left py-3 px-2 text-sm font-medium text-gray-700 min-w-32 w-[156px] max-w-40">
                            {mealType.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {DAYS_OF_WEEK.map((day) => (
                        <tr key={day} className="border-b border-gray-100">
                          <td className="py-3 px-2 font-medium text-gray-900 text-sm align-top sticky left-0 bg-white z-10 border-r border-gray-100">
                            {day}
                          </td>
                          {MEAL_TYPES.map((mealType) => {
                            const key = `${mealPlan.meal_plans_id}_${day}`;
                            const currentValue = menuPlans[key]?.[mealType.key] || null;
                            
                            return (
                              <td key={mealType.key} className="py-3 px-2 align-top w-[156px]">
                                <RecipeSelect
                                  value={currentValue}
                                  onChange={(recipeId) => handleRecipeChange(mealPlan.meal_plans_id, day, mealType.key, recipeId)}
                                  recipes={recipes}
                                  disabled={loading}
                                  mealPlanId={mealPlan.meal_plans_id}
                                  showDropdownAbove={day === 'Jueves' || day === 'Viernes'}
                                  alignDropdownRight={mealType.key === 'colacion_pm' || mealType.key === 'cena'}
                                />
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                    </table>
                  </div>
                </div>

                {/* Medium Screen Layout - Hybrid approach for tablets in landscape */}
                <div className="hidden md:block lg:hidden">
                  <div className="space-y-6">
                    {DAYS_OF_WEEK.map((day) => (
                      <div key={day} className="bg-gray-50 rounded-xl p-6">
                        <h4 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
                          <div className="bg-primary-100 px-3 py-1 rounded-lg mr-3">
                            <span className="text-primary-600 font-bold">{day}</span>
                          </div>
                        </h4>
                        
                        {/* Meals in a responsive grid */}
                        <div className="grid grid-cols-2 xl:grid-cols-3 gap-4">
                          {MEAL_TYPES.map((mealType) => {
                            const key = `${mealPlan.meal_plans_id}_${day}`;
                            const currentValue = menuPlans[key]?.[mealType.key] || null;
                            
                            return (
                              <div key={mealType.key} className="bg-white rounded-lg p-4 border border-gray-200">
                                <label className="block text-sm font-medium text-gray-700 mb-3">
                                  {mealType.label}
                                </label>
                                <RecipeSelect
                                  value={currentValue}
                                  onChange={(recipeId) => handleRecipeChange(mealPlan.meal_plans_id, day, mealType.key, recipeId)}
                                  recipes={recipes}
                                  disabled={loading}
                                  mealPlanId={mealPlan.meal_plans_id}
                                  showDropdownAbove={false}
                                  alignDropdownRight={false}
                                />
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                {/* Tablet/Mobile Card Layout - Shown on smaller screens */}
                <div className="lg:hidden space-y-4">
                  {DAYS_OF_WEEK.map((day) => (
                    <div key={day} className="bg-gray-50 rounded-lg p-4">
                      <h4 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                        <div className="bg-primary-100 px-3 py-1 rounded-md">
                          <span className="text-primary-600 font-bold text-sm">{day}</span>
                        </div>
                      </h4>
                      
                      {/* Responsive meal grid - wraps on smaller screens */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                        {MEAL_TYPES.map((mealType) => {
                          const key = `${mealPlan.meal_plans_id}_${day}`;
                          const currentValue = menuPlans[key]?.[mealType.key] || null;
                          
                          return (
                            <div key={mealType.key} className="bg-white rounded-md p-3">
                              <label className="block text-sm font-medium text-gray-700 mb-2">
                                {mealType.label}
                              </label>
                              <RecipeSelect
                                value={currentValue}
                                onChange={(recipeId) => handleRecipeChange(mealPlan.meal_plans_id, day, mealType.key, recipeId)}
                                recipes={recipes}
                                disabled={loading}
                                mealPlanId={mealPlan.meal_plans_id}
                                showDropdownAbove={false}
                                alignDropdownRight={false}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {/* Summary Section */}
            {plansSummary.length > 0 && (
              <div className="bg-white rounded-2xl shadow-lg p-8">
                <h3 className="text-lg font-semibold text-gray-900 mb-6">
                  Resumen por Plan
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {plansSummary.map((summary) => (
                    <div key={summary.meal_plan_id} className="bg-gray-50 rounded-xl p-4">
                      <h4 className="font-semibold text-gray-900 mb-2">
                        {summary.meal_plan_name}
                      </h4>
                      <div className="space-y-1 text-sm">
                        <p className="text-gray-600">
                          Costo total: <span className="font-medium text-gray-900">{formatCurrency(summary.total_cost)}</span>
                        </p>
                        <p className="text-gray-600">
                          Calorías totales: <span className="font-medium text-gray-900">{summary.total_calories.toFixed(0)} kcal</span>
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Form Actions */}
            <div className="bg-white rounded-2xl shadow-lg p-8">
              <div className="flex space-x-4">
                <button
                  type="button"
                  onClick={handleBackClick}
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
                      {isEditing ? 'Actualizar' : 'Crear'} Menú
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default MenuForm;