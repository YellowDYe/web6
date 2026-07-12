import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  ArrowLeft, 
  Save, 
  Loader2,
  AlertCircle,
  ChefHat,
  Package,
  Settings,
  Container as ContainerIcon
} from 'lucide-react';
import { 
  CreateRecipeData, 
  Recipe, 
  IngredientFormData, 
  CookingStepFormData,
  CreateRecipeIngredientData,
  CreateRecipeStepData,
  RecipeWithDetails
} from '../../types/recipe';
import { MealPlan } from '../../types/mealPlan';
import { FoodContainer } from '../../types/foodContainer';
import { IngredientWithDetails } from '../../types/ingredient';
import { CookingStep } from '../../types/cookingStep';
import { recipeService } from '../../services/recipeService';
import { mealPlanService } from '../../services/mealPlanService';
import { foodContainerService } from '../../services/foodContainerService';
import { ingredientService } from '../../services/ingredientService';
import { cookingStepService } from '../../services/cookingStepService';
import IngredientSelector from '../../components/recipes/IngredientSelector';
import CookingStepSelector from '../../components/recipes/CookingStepSelector';
import RecipeSummary from '../../components/recipes/RecipeSummary';
import ImageUpload from '../../components/recipes/ImageUpload';

const RecipeForm: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEditing = !!id;

  const [formData, setFormData] = useState<CreateRecipeData>({
    recipe_name: '',
    recipe_image: '',
    image: '',
    recipe_plan: '',
    recipe_container: '',
    recipe_ingredients: [],
    recipe_cooking_steps: []
  });

  const [plans, setPlans] = useState<MealPlan[]>([]);
  const [containers, setContainers] = useState<FoodContainer[]>([]);
  const [ingredients, setIngredients] = useState<IngredientWithDetails[]>([]);
  const [cookingSteps, setCookingSteps] = useState<CookingStep[]>([]);
  
  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Recipe ingredients with details for display
  const [recipeIngredients, setRecipeIngredients] = useState<IngredientFormData[]>([]);
  const [recipeCookingSteps, setRecipeCookingSteps] = useState<CookingStepFormData[]>([]);

  // Load initial data
  useEffect(() => {
    loadInitialData();
  }, []);

  // Load recipe data if editing
  useEffect(() => {
    if (isEditing && id && !dataLoading) {
      console.log('Triggering loadRecipeData with:', { id, dataLoading });
      loadRecipeData(id);
    }
  }, [isEditing, id, dataLoading]);

  const loadInitialData = async () => {
    try {
      setDataLoading(true);
      const [plansData, containersData, ingredientsData, stepsData] = await Promise.all([
        mealPlanService.getPlans(),
        foodContainerService.getContainers(),
        ingredientService.getIngredients(),
        cookingStepService.getSteps()
      ]);
      setPlans(plansData);
      setContainers(containersData);
      setIngredients(ingredientsData);
      setCookingSteps(stepsData);
    } catch (err) {
      console.error('Error loading initial data:', err);
      setError('Error al cargar los datos iniciales');
    } finally {
      setDataLoading(false);
    }
  };

  const loadRecipeData = async (recipeId: string) => {
    try {
      console.log('Loading recipe data for ID:', recipeId);
      const recipeWithDetails = await recipeService.getRecipeWithDetails(recipeId);
      console.log('Recipe with details:', recipeWithDetails);
      if (recipeWithDetails) {
        setFormData({
          recipe_name: recipeWithDetails.recipe_name,
          recipe_image: recipeWithDetails.recipe_image,
          image: recipeWithDetails.image || '',
          recipe_plan: recipeWithDetails.recipe_plan,
          recipe_container: recipeWithDetails.recipe_container,
          recipe_ingredients: (recipeWithDetails.ingredients || []).map(ing => ({
            ingredient_id: ing.ingredient_id,
            recipe_ingredient_quantity: ing.recipe_ingredient_quantity,
            recipe_ingredient_unit: ing.recipe_ingredient_unit,
            recipe_ingredient_restriction_management: ing.recipe_ingredient_restriction_management,
            recipe_substitute_ingredient_id: ing.recipe_substitute_ingredient_id
          })),
          recipe_cooking_steps: (recipeWithDetails.steps || []).map(step => ({
            ingredient_id: step.ingredient_id,
            cooking_step_id: step.cooking_step_id,
            ingredient_quantity: step.ingredient_quantity
          }))
        });

        // Load ingredient details for display
        console.log('Loading ingredient details:', recipeWithDetails.ingredients);
        loadIngredientDetails(recipeWithDetails.ingredients || []);
        console.log('Loading cooking step details:', recipeWithDetails.steps);
        loadCookingStepDetails(recipeWithDetails.steps || []);
      } else {
        console.log('No recipe found with ID:', recipeId);
        setError('Receta no encontrada');
      }
    } catch (err) {
      console.error('Error loading recipe:', err);
      setError('Error al cargar la receta');
    }
  };

  const loadIngredientDetails = (recipeIngredientsData: any[]) => {
    console.log('loadIngredientDetails called with:', recipeIngredientsData);
    console.log('Available ingredients:', ingredients.length);
    const ingredientsWithDetails: IngredientFormData[] = [];
    
    for (const recipeIngredient of recipeIngredientsData) {
      const ingredient = ingredients.find(ing => ing.ingredient_id === recipeIngredient.ingredient_id);
      console.log('Looking for ingredient:', recipeIngredient.ingredient_id, 'Found:', !!ingredient);
      if (ingredient) {
        ingredientsWithDetails.push({
          ingredient_id: recipeIngredient.ingredient_id,
          quantity: recipeIngredient.recipe_ingredient_quantity,
          unit: recipeIngredient.recipe_ingredient_unit as 'gr' | 'ml',
          ingredient_name: ingredient.ingredient_name,
          ingredient_cost: ingredient.ingredient_cost,
          ingredient_calories: ingredient.ingredient_calories,
          ingredient_carbs: ingredient.ingredient_carbs,
          ingredient_protein: ingredient.ingredient_protein,
          ingredient_fats: ingredient.ingredient_fats,
          ingredient_restriction: ingredient.ingredient_restriction,
          restriction_management: recipeIngredient.recipe_ingredient_restriction_management as any,
          substitution_ingredient_id: recipeIngredient.recipe_substitute_ingredient_id,
          substitution_ingredient_name: recipeIngredient.recipe_substitute_ingredient_id 
            ? ingredients.find(sub => sub.ingredient_id === recipeIngredient.recipe_substitute_ingredient_id)?.ingredient_name
            : undefined
        });
      }
    }
    
    console.log('Setting recipe ingredients:', ingredientsWithDetails);
    setRecipeIngredients(ingredientsWithDetails);
  };

  const loadCookingStepDetails = (recipeCookingStepsData: any[]) => {
    console.log('loadCookingStepDetails called with:', recipeCookingStepsData);
    console.log('Available cooking steps:', cookingSteps.length);
    const stepsWithDetails: CookingStepFormData[] = [];
    
    for (const recipeStep of recipeCookingStepsData) {
      const step = cookingSteps.find(s => s.cooking_steps_id === recipeStep.cooking_step_id);
      const ingredient = recipeIngredients.find(ing => ing.ingredient_id === recipeStep.ingredient_id);
      console.log('Looking for step:', recipeStep.cooking_step_id, 'Found:', !!step);
      console.log('Looking for ingredient:', recipeStep.ingredient_id, 'Found:', !!ingredient);
      
      if (step) {
        stepsWithDetails.push({
          cooking_step_id: recipeStep.cooking_step_id,
          ingredient_id: recipeStep.ingredient_id,
          ingredient_quantity: recipeStep.ingredient_quantity,
          cooking_step_name: step.cooking_steps_name,
          ingredient_name: ingredient?.ingredient_name || 
            ingredients.find(ing => ing.ingredient_id === recipeStep.ingredient_id)?.ingredient_name
        });
      }
    }
    
    console.log('Setting recipe cooking steps:', stepsWithDetails);
    setRecipeCookingSteps(stepsWithDetails);
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.recipe_name.trim()) {
      newErrors.recipe_name = 'El nombre de la receta es requerido';
    }

    if (!formData.recipe_plan) {
      newErrors.recipe_plan = 'El plan es requerido';
    }

    if (!formData.recipe_container) {
      newErrors.recipe_container = 'El contenedor es requerido';
    }

    if (recipeIngredients.length === 0) {
      newErrors.ingredients = 'Debe agregar al menos un ingrediente';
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
      
      // Prepare final form data
      const finalFormData: CreateRecipeData = {
        recipe_name: formData.recipe_name,
        recipe_image: formData.recipe_image,
        image: formData.image,
        recipe_plan: formData.recipe_plan,
        recipe_container: formData.recipe_container,
        recipe_ingredients: recipeIngredients.map(ing => ({
          ingredient_id: ing.ingredient_id,
          recipe_ingredient_quantity: ing.quantity,
          recipe_ingredient_unit: ing.unit,
          recipe_ingredient_restriction_management: ing.restriction_management,
          recipe_substitute_ingredient_id: ing.substitution_ingredient_id
        })),
        recipe_cooking_steps: recipeCookingSteps.map(step => ({
          ingredient_id: step.ingredient_id,
          cooking_step_id: step.cooking_step_id,
          ingredient_quantity: step.ingredient_quantity
        }))
      };
      
      if (isEditing && id) {
        await recipeService.updateRecipeWithDetails(id, finalFormData);
      } else {
        await recipeService.createRecipe(finalFormData);
      }
      
      navigate('/menus/recetas');
    } catch (err) {
      console.error('Error saving recipe:', err);
      setError('Error al guardar la receta');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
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

  const handleBackClick = () => {
    navigate('/menus/recetas');
  };

  const handleAddIngredient = (ingredient: IngredientFormData) => {
    setRecipeIngredients(prev => [...prev, ingredient]);
    // Clear ingredients error if it exists
    if (errors.ingredients) {
      setErrors(prev => ({ ...prev, ingredients: '' }));
    }
  };

  const handleRemoveIngredient = (index: number) => {
    setRecipeIngredients(prev => prev.filter((_, i) => i !== index));
    // Also remove any cooking steps that use this ingredient
    const removedIngredient = recipeIngredients[index];
    setRecipeCookingSteps(prev => 
      prev.filter(step => step.ingredient_id !== removedIngredient.ingredient_id)
    );
  };

  const handleUpdateIngredient = (index: number, updatedIngredient: IngredientFormData) => {
    setRecipeIngredients(prev => 
      prev.map((ing, i) => i === index ? updatedIngredient : ing)
    );
  };

  const handleAddCookingStep = (step: CookingStepFormData) => {
    setRecipeCookingSteps(prev => [...prev, step]);
  };

  const handleRemoveCookingStep = (index: number) => {
    setRecipeCookingSteps(prev => prev.filter((_, i) => i !== index));
  };

  const handleUpdateCookingStep = (index: number, updatedStep: CookingStepFormData) => {
    setRecipeCookingSteps(prev => 
      prev.map((step, i) => i === index ? updatedStep : step)
    );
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
              onClick={handleBackClick}
              className="flex items-center justify-center w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-800 transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
              aria-label="Volver a Recetas"
              title="Volver a Recetas"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 font-poppins">
                {isEditing ? 'Editar Receta' : 'Nueva Receta'}
              </h1>
              <p className="text-gray-600 mt-1">
                {isEditing ? 'Modifica la información de la receta' : 'Completa la información de la nueva receta'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="px-8 pb-8">
        <div className="max-w-6xl mx-auto">
          {/* Error Message */}
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center space-x-2">
              <AlertCircle className="w-5 h-5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Basic Information Section */}
            <div className="bg-white rounded-2xl shadow-lg p-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
                <ChefHat className="w-5 h-5 mr-2 text-primary-600" />
                Información Básica
              </h2>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Left Column - Form Fields */}
                <div className="space-y-6">
                  {/* Recipe Name */}
                  <div>
                    <label htmlFor="recipe_name" className="block text-sm font-medium text-gray-700 mb-2">
                      Nombre de la Receta *
                    </label>
                    <input
                      type="text"
                      id="recipe_name"
                      name="recipe_name"
                      value={formData.recipe_name}
                      onChange={handleChange}
                      className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                        errors.recipe_name ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="Ej: Pollo a la plancha con vegetales"
                      disabled={loading}
                    />
                    {errors.recipe_name && (
                      <p className="mt-1 text-sm text-red-600">{errors.recipe_name}</p>
                    )}
                  </div>

                  {/* Plan */}
                  <div>
                    <label htmlFor="recipe_plan" className="block text-sm font-medium text-gray-700 mb-2">
                      Plan Alimenticio *
                    </label>
                    <select
                      id="recipe_plan"
                      name="recipe_plan"
                      value={formData.recipe_plan}
                      onChange={handleChange}
                      className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                        errors.recipe_plan ? 'border-red-500' : 'border-gray-300'
                      }`}
                      disabled={loading}
                    >
                      <option value="">Seleccionar plan</option>
                      {plans.map((plan) => (
                        <option key={plan.id} value={plan.meal_plans_id}>
                          {plan.meal_plans_name}
                        </option>
                      ))}
                    </select>
                    {errors.recipe_plan && (
                      <p className="mt-1 text-sm text-red-600">{errors.recipe_plan}</p>
                    )}
                  </div>

                  {/* Container */}
                  <div>
                    <label htmlFor="recipe_container" className="block text-sm font-medium text-gray-700 mb-2">
                      Contenedor *
                    </label>
                    <select
                      id="recipe_container"
                      name="recipe_container"
                      value={formData.recipe_container}
                      onChange={handleChange}
                      className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all ${
                        errors.recipe_container ? 'border-red-500' : 'border-gray-300'
                      }`}
                      disabled={loading}
                    >
                      <option value="">Seleccionar contenedor</option>
                      {containers.map((container) => (
                        <option key={container.id} value={container.food_containers_id}>
                          {container.food_containers_name} - {new Intl.NumberFormat('es-MX', {
                            style: 'currency',
                            currency: 'MXN'
                          }).format(container.food_containers_cost)}
                        </option>
                      ))}
                    </select>
                    {errors.recipe_container && (
                      <p className="mt-1 text-sm text-red-600">{errors.recipe_container}</p>
                    )}
                  </div>
                </div>

                {/* Right Column - Image Upload */}
                <div className="flex flex-col">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Imagen de la Receta
                  </label>
                  <div className="flex-1">
                    <ImageUpload
                      currentImageUrl={formData.image}
                      onImageChange={(imageUrl) => {
                        setFormData(prev => ({ ...prev, image: imageUrl }));
                        // Clear any image-related errors
                        if (errors.image) {
                          setErrors(prev => ({ ...prev, image: '' }));
                        }
                      }}
                      disabled={loading}
                      compact={true}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Ingredients Section */}
            <div className="bg-white rounded-2xl shadow-lg p-8">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900 flex items-center">
                  <Package className="w-5 h-5 mr-2 text-primary-600" />
                  Ingredientes
                </h2>
              </div>
              
              {errors.ingredients && (
                <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center space-x-2">
                  <AlertCircle className="w-5 h-5" />
                  <span>{errors.ingredients}</span>
                </div>
              )}

              <IngredientSelector
                ingredients={ingredients}
                recipeIngredients={recipeIngredients}
                onAddIngredient={handleAddIngredient}
                onRemoveIngredient={handleRemoveIngredient}
                onUpdateIngredient={handleUpdateIngredient}
                disabled={loading}
              />
            </div>

            {/* Cooking Steps Section */}
            <div className="bg-white rounded-2xl shadow-lg p-8">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900 flex items-center">
                  <Settings className="w-5 h-5 mr-2 text-primary-600" />
                  Pasos de Cocción
                </h2>
              </div>

              <CookingStepSelector
                cookingSteps={cookingSteps}
                recipeIngredients={recipeIngredients}
                recipeCookingSteps={recipeCookingSteps}
                onAddStep={handleAddCookingStep}
                onRemoveStep={handleRemoveCookingStep}
                onUpdateStep={handleUpdateCookingStep}
                disabled={loading}
              />
            </div>

            {/* Summary Section */}
            <RecipeSummary
              recipeIngredients={recipeIngredients}
              selectedContainer={
                formData.recipe_container 
                  ? containers.find(c => c.food_containers_id === formData.recipe_container) || null
                  : null
              }
            />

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
                      {isEditing ? 'Actualizar' : 'Crear'} Receta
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

export default RecipeForm;