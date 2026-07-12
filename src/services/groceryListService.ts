import { supabase } from '../config/supabase';
import { GroceryItem, GroceryListSummary, WeekGroceryData } from '../types/groceryList';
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

export class GroceryListService {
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

  // Get grocery list for a specific week
  async getGroceryListForWeek(weekId: string): Promise<WeekGroceryData> {
    // First, get the week_id from the weeks table using the provided id
    const { data: weekData, error: weekError } = await supabase
      .from('weeks')
      .select('week_id, week_name, weekly_menu')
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

    const menuId = weekData.weekly_menu;

    // Get menu recipes for this week's menu
    let menuRecipesData: any[] = [];
    if (menuId) {
      const { data, error: menuRecipesError } = await supabase
        .from('menu_recipes')
        .select('*')
        .eq('menu_id', menuId);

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
        grocery_items: [],
        summary: {
          total_items: 0,
          total_cost: 0,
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

    // Calculate ingredient quantities needed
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

    // Get ingredient details for all ingredients
    const ingredientIds = Array.from(ingredientQuantities.keys());
    
    if (ingredientIds.length === 0) {
      return {
        week_id: weekData.week_id,
        week_name: weekData.week_name,
        grocery_items: [],
        summary: {
          total_items: 0,
          total_cost: 0,
          total_quantity: 0,
          categories_count: 0,
          suppliers_count: 0
        }
      };
    }

    const { data: ingredientsData, error: ingredientsError } = await supabase
      .from('ingredients')
      .select(`
        ingredient_id,
        ingredient_name,
        ingredient_cost,
        ingredient_shrinkage,
        ingredient_category_id,
        supplier_id,
        ingredient_categories!inner(ingredient_category),
        suppliers!inner(supplier_name)
      `)
      .in('ingredient_id', ingredientIds);

    if (ingredientsError) {
      throw new Error(`Error fetching ingredients: ${ingredientsError.message}`);
    }

    // Transform data into grocery items
    const groceryItems: GroceryItem[] = (ingredientsData || []).map(ingredient => {
      const quantity = ingredientQuantities.get(ingredient.ingredient_id) || 0;
      const quantityInKg = quantity / 1000; // Convert grams to kilograms
      
      // Apply shrinkage: total quantity + (shrinkage% * total quantity)
      const shrinkagePercentage = ingredient.ingredient_shrinkage || 0;
      const adjustedQuantityInKg = quantityInKg + (shrinkagePercentage / 100 * quantityInKg);
      const totalCost = adjustedQuantityInKg * (ingredient.ingredient_cost || 0);
      
      return {
        ingredient_id: ingredient.ingredient_id,
        ingredient_name: ingredient.ingredient_name,
        total_quantity: adjustedQuantityInKg, // Quantity in kilograms with shrinkage
        ingredient_cost: ingredient.ingredient_cost || 0,
        total_cost: totalCost,
        category_name: ingredient.ingredient_categories?.ingredient_category,
        supplier_name: ingredient.suppliers?.supplier_name,
        unit: 'kg' // Unit in kilograms
      };
    });

    // Sort by ingredient name
    groceryItems.sort((a, b) => a.ingredient_name.localeCompare(b.ingredient_name));

    // Calculate summary
    const summary: GroceryListSummary = {
      total_items: groceryItems.length,
      total_cost: groceryItems.reduce((sum, item) => sum + item.total_cost, 0),
      total_quantity: groceryItems.reduce((sum, item) => sum + item.total_quantity, 0),
      categories_count: new Set(groceryItems.map(item => item.category_name).filter(Boolean)).size,
      suppliers_count: new Set(groceryItems.map(item => item.supplier_name).filter(Boolean)).size
    };

    return {
      week_id: weekData.week_id,
      week_name: weekData.week_name,
      grocery_items: groceryItems,
      summary
    };
  }
}

export const groceryListService = new GroceryListService();