import { supabase } from '../config/supabase';
import { PrepItem, PrepListSummary, WeekPrepData } from '../types/prepList';
import { WeekOption } from '../types/kitchenOrder';
import {
  unpivotOrderWeek,
  OrderWeekWithQuantities,
  MealPlanInfo
} from '../utils/orderWeeksTransformer';
import {
  unpivotMenuRecipe,
  MenuRecipeWithRecipes
} from '../utils/menuRecipesTransformer';

export class PrepListService {
  // Get all weeks for dropdown selection
  async getWeeks(): Promise<WeekOption[]> {
    const { data, error } = await supabase
      .from('weeks')
      .select('id, week_name')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Error fetching weeks: ${error.message}`);
    }

    return data || [];
  }

  // Search weeks by name
  async searchWeeks(searchTerm: string): Promise<WeekOption[]> {
    if (!searchTerm.trim()) {
      return this.getWeeks();
    }

    const { data, error } = await supabase
      .from('weeks')
      .select('id, week_name')
      .ilike('week_name', `%${searchTerm}%`)
      .order('week_name', { ascending: true })
      .limit(20);

    if (error) {
      throw new Error(`Error searching weeks: ${error.message}`);
    }

    return data || [];
  }

  // Get prep list for a specific week
  async getPrepListForWeek(weekId: string): Promise<WeekPrepData> {
    // First, get the week_id from the weeks table using the provided id
    const { data: weekData, error: weekError } = await supabase
      .from('weeks')
      .select('week_id, week_name')
      .eq('id', weekId)
      .single();

    if (weekError) {
      throw new Error(`Error fetching week: ${weekError.message}`);
    }

    if (!weekData) {
      throw new Error('Week not found');
    }

    // Get all order_weeks with quantities for this week
    const { data: orderWeeksData, error: orderWeeksError } = await supabase
      .from('order_weeks')
      .select(`
        *,
        meal_plans(
          meal_plans_id,
          meal_plans_name
        ),
        orders!inner(
          order_id,
          order_status
        )
      `)
      .eq('week_id', weekData.week_id)
      .neq('orders.order_status', 'cancelled');

    if (orderWeeksError) {
      throw new Error(`Error fetching order weeks: ${orderWeeksError.message}`);
    }

    // Unpivot order_weeks to create orderMenuData array
    const orderMenuData: any[] = [];
    for (const orderWeek of orderWeeksData || []) {
      if (orderWeek.meal_plans && orderWeek.meal_plan_id) {
        const mealPlanInfo: MealPlanInfo = {
          meal_plans_id: orderWeek.meal_plans.meal_plans_id,
          meal_plans_name: orderWeek.meal_plans.meal_plans_name,
          meal_plans_price: 0
        };

        const items = unpivotOrderWeek(
          orderWeek as OrderWeekWithQuantities,
          mealPlanInfo,
          weekData.week_name
        );

        for (const item of items) {
          orderMenuData.push({
            day_of_week: item.day_of_week,
            meal_type: item.meal_type,
            quantity: item.quantity,
            meal_plans_id: item.meal_plans_id,
            meal_plans: { meal_plans_name: item.meal_plan_name },
            order_weeks: {
              week_id: orderWeek.week_id,
              orders: orderWeek.orders
            }
          });
        }
      }
    }

    // Get weekly menus for this week
    const { data: weeklyMenus, error: weeklyMenusError } = await supabase
      .from('weekly_menus')
      .select('menu_id')
      .eq('week_id', weekData.week_id);

    if (weeklyMenusError) {
      throw new Error(`Error fetching weekly menus: ${weeklyMenusError.message}`);
    }

    const menuIds = weeklyMenus?.map(wm => wm.menu_id) || [];

    // Get menu recipes for these menus
    let menuRecipesData: any[] = [];
    if (menuIds.length > 0) {
      const { data, error: menuRecipesError } = await supabase
        .from('menu_recipes')
        .select('*')
        .in('menu_id', menuIds);

      if (menuRecipesError) {
        throw new Error(`Error fetching menu recipes: ${menuRecipesError.message}`);
      }

      menuRecipesData = data || [];
    }

    // Unpivot menu_recipes to create menuPlansData array
    const menuPlansData: any[] = [];
    for (const menuRecipe of menuRecipesData) {
      const assignments = unpivotMenuRecipe(menuRecipe as MenuRecipeWithRecipes);
      for (const assignment of assignments) {
        menuPlansData.push({
          day_of_week: assignment.day_of_week,
          meal_plan_id: assignment.meal_plan_id,
          meal_type: assignment.meal_type,
          recipe_id: assignment.recipe_id
        });
      }
    }

    // Create a map of recipe IDs for each day/meal_plan/meal_type combination
    const recipeMap = new Map<string, string>();
    
    (menuPlansData || []).forEach(menuPlan => {
      const key = `${menuPlan.day_of_week}-${menuPlan.meal_plan_id}-${menuPlan.meal_type}`;
      if (menuPlan.recipe_id) {
        recipeMap.set(key, menuPlan.recipe_id);
      }
    });

    // Get all unique recipe IDs
    const recipeIds = Array.from(new Set(recipeMap.values()));

    if (recipeIds.length === 0) {
      return {
        week_id: weekData.week_id,
        week_name: weekData.week_name,
        prep_items: [],
        summary: {
          total_ingredients: 0,
          total_cooking_steps: 0,
          total_quantity: 0,
          categories_count: 0,
          suppliers_count: 0
        }
      };
    }

    // Get recipe ingredients for all recipes
    const { data: recipeIngredientsData, error: recipeIngredientsError } = await supabase
      .from('recipe_ingredients')
      .select(`
        recipe_id,
        ingredient_id,
        recipe_ingredient_quantity,
        recipe_ingredient_unit
      `)
      .in('recipe_id', recipeIds);

    if (recipeIngredientsError) {
      throw new Error(`Error fetching recipe ingredients: ${recipeIngredientsError.message}`);
    }

    // Get recipe steps for all recipes
    const { data: recipeStepsData, error: recipeStepsError } = await supabase
      .from('recipe_steps')
      .select(`
        recipe_id,
        ingredient_id,
        cooking_step_id,
        ingredient_quantity
      `)
      .in('recipe_id', recipeIds);

    if (recipeStepsError) {
      throw new Error(`Error fetching recipe steps: ${recipeStepsError.message}`);
    }

    // Calculate ingredient quantities needed per recipe
    const ingredientQuantities = new Map<string, number>();

    (orderMenuData || []).forEach(orderItem => {
      const lookupKey = `${orderItem.day_of_week}-${orderItem.meal_plans_id}-${orderItem.meal_type}`;
      const recipeId = recipeMap.get(lookupKey);
      
      if (recipeId) {
        const recipeIngredients = (recipeIngredientsData || []).filter(ri => ri.recipe_id === recipeId);
        
        recipeIngredients.forEach(ingredient => {
          if (ingredient.ingredient_id && ingredient.recipe_ingredient_quantity) {
            const currentQuantity = ingredientQuantities.get(ingredient.ingredient_id) || 0;
            const additionalQuantity = ingredient.recipe_ingredient_quantity * (orderItem.quantity || 1);
            ingredientQuantities.set(ingredient.ingredient_id, currentQuantity + additionalQuantity);
          }
        });
      }
    });

    // Get cooking steps for ingredients that have quantities
    const ingredientIds = Array.from(ingredientQuantities.keys());
    
    if (ingredientIds.length === 0) {
      return {
        week_id: weekData.week_id,
        week_name: weekData.week_name,
        prep_items: [],
        summary: {
          total_ingredients: 0,
          total_cooking_steps: 0,
          total_quantity: 0,
          categories_count: 0,
          suppliers_count: 0
        }
      };
    }

    // Get recipe steps that involve our ingredients
    const relevantRecipeSteps = (recipeStepsData || []).filter(step => 
      recipeIds.includes(step.recipe_id) && 
      ingredientIds.includes(step.ingredient_id)
    );

    // Get unique cooking step IDs
    const cookingStepIds = Array.from(new Set(relevantRecipeSteps.map(step => step.cooking_step_id)));

    // Get cooking step details
    const { data: cookingStepsData, error: cookingStepsError } = await supabase
      .from('cooking_steps')
      .select('cooking_steps_id, cooking_steps_name, cooking_steps_description')
      .in('cooking_steps_id', cookingStepIds);

    if (cookingStepsError) {
      throw new Error(`Error fetching cooking steps: ${cookingStepsError.message}`);
    }

    // Get ingredient details
    const { data: ingredientsData, error: ingredientsError } = await supabase
      .from('ingredients')
      .select(`
        ingredient_id,
        ingredient_name,
        ingredient_category_id,
        supplier_id,
        ingredient_categories!inner(ingredient_category),
        suppliers!inner(supplier_name)
      `)
      .in('ingredient_id', ingredientIds);

    if (ingredientsError) {
      throw new Error(`Error fetching ingredients: ${ingredientsError.message}`);
    }

    // Create maps for quick lookup
    const cookingStepMap = new Map();
    (cookingStepsData || []).forEach(step => {
      cookingStepMap.set(step.cooking_steps_id, step);
    });

    const ingredientMap = new Map();
    (ingredientsData || []).forEach(ingredient => {
      ingredientMap.set(ingredient.ingredient_id, ingredient);
    });

    // Transform data into prep items
    const prepItemsMap = new Map<string, PrepItem>();

    relevantRecipeSteps.forEach(recipeStep => {
      const ingredient = ingredientMap.get(recipeStep.ingredient_id);
      const cookingStep = cookingStepMap.get(recipeStep.cooking_step_id);
      const totalQuantity = ingredientQuantities.get(recipeStep.ingredient_id) || 0;

      if (ingredient && cookingStep && totalQuantity > 0) {
        const key = `${recipeStep.ingredient_id}-${recipeStep.cooking_step_id}`;
        
        if (!prepItemsMap.has(key)) {
          const quantityInKg = totalQuantity / 1000; // Convert grams to kilograms
          
          prepItemsMap.set(key, {
            ingredient_id: recipeStep.ingredient_id,
            ingredient_name: ingredient.ingredient_name,
            cooking_step_id: recipeStep.cooking_step_id,
            cooking_step_name: cookingStep.cooking_steps_name,
            cooking_step_description: cookingStep.cooking_steps_description,
            total_quantity: quantityInKg,
            unit: 'kg',
            category_name: ingredient.ingredient_categories?.ingredient_category,
            supplier_name: ingredient.suppliers?.supplier_name
          });
        }
      }
    });

    const prepItems = Array.from(prepItemsMap.values());

    // Sort by ingredient name, then by cooking step name
    prepItems.sort((a, b) => {
      const ingredientCompare = a.ingredient_name.localeCompare(b.ingredient_name);
      if (ingredientCompare !== 0) return ingredientCompare;
      return a.cooking_step_name.localeCompare(b.cooking_step_name);
    });

    // Calculate summary
    const summary: PrepListSummary = {
      total_ingredients: new Set(prepItems.map(item => item.ingredient_id)).size,
      total_cooking_steps: new Set(prepItems.map(item => item.cooking_step_id)).size,
      total_quantity: prepItems.reduce((sum, item) => sum + item.total_quantity, 0),
      categories_count: new Set(prepItems.map(item => item.category_name).filter(Boolean)).size,
      suppliers_count: new Set(prepItems.map(item => item.supplier_name).filter(Boolean)).size
    };

    return {
      week_id: weekData.week_id,
      week_name: weekData.week_name,
      prep_items: prepItems,
      summary
    };
  }
}

export const prepListService = new PrepListService();