import { supabase } from '../config/supabase';
import { KitchenOrderData, WeekOption, RawRestrictionData } from '../types/kitchenOrder';
import {
  unpivotOrderWeek,
  OrderWeekWithQuantities,
  MealPlanInfo
} from '../utils/orderWeeksTransformer';
import {
  unpivotMenuRecipe,
  MenuRecipeWithRecipes
} from '../utils/menuRecipesTransformer';

export class KitchenOrderService {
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

  // Get aggregated kitchen orders data for reporting
  async getKitchenReport(weekId: string): Promise<KitchenOrderData[]> {
    try {
      // First, get the week_id, week_name, and menu_id from the weeks table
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

      if (!weekData.weekly_menu) {
        throw new Error('No menu assigned to this week');
      }

      console.log('Kitchen report - Processing week:', weekData.week_name);
      console.log('Kitchen report - Menu ID:', weekData.weekly_menu);

      // Fetch all order_weeks for this week with quantity columns
      const { data: orderWeeks, error: orderWeeksError } = await supabase
        .from('order_weeks')
        .select(`
          *,
          meal_plans!inner(
            meal_plans_id,
            meal_plans_name
          ),
          orders!inner(
            order_status
          )
        `)
        .eq('week_id', weekData.week_id)
        .in('orders.order_status', ['pending', 'processing', 'completed', 'delivered']);

      if (orderWeeksError) {
        throw new Error(`Error fetching order weeks: ${orderWeeksError.message}`);
      }

      console.log('Kitchen report - Found order weeks:', orderWeeks?.length || 0);

      // Unpivot all order weeks to get individual meal items
      const allMealItems: Array<{
        day_of_week: string;
        meal_type: string;
        quantity: number;
        meal_plan_name: string;
        meal_plans_id: string;
      }> = [];

      for (const orderWeek of orderWeeks || []) {
        if (orderWeek.meal_plans && orderWeek.meal_plan_id) {
          const mealPlanInfo: MealPlanInfo = {
            meal_plans_id: orderWeek.meal_plans.meal_plans_id,
            meal_plans_name: orderWeek.meal_plans.meal_plans_name,
            meal_plans_price: 0 // Not needed for kitchen report
          };

          const items = unpivotOrderWeek(
            orderWeek as OrderWeekWithQuantities,
            mealPlanInfo,
            weekData.week_name
          );

          // Add unpivoted items to our collection
          for (const item of items) {
            allMealItems.push({
              day_of_week: item.day_of_week,
              meal_type: item.meal_type,
              quantity: item.quantity,
              meal_plan_name: item.meal_plan_name,
              meal_plans_id: item.meal_plans_id
            });
          }
        }
      }

      console.log('Kitchen report - Total meal items unpivoted:', allMealItems.length);

      // Get menu recipes for this week's menu
      const { data: menuRecipesData, error: menuRecipesError } = await supabase
        .from('menu_recipes')
        .select('*')
        .eq('menu_id', weekData.weekly_menu);

      if (menuRecipesError) {
        console.warn('Error fetching menu recipes:', menuRecipesError.message);
      }

      console.log('Kitchen report - Found menu recipes:', menuRecipesData?.length || 0);

      // Create recipe lookup map with composite key including menu_id
      const recipeLookupByPlan = new Map<string, string>();

      for (const menuRecipe of menuRecipesData || []) {
        const assignments = unpivotMenuRecipe(menuRecipe as MenuRecipeWithRecipes);
        for (const assignment of assignments) {
          const key = `${weekData.weekly_menu}-${assignment.day_of_week}-${assignment.meal_plan_id}-${assignment.meal_type}`;
          recipeLookupByPlan.set(key, assignment.recipe_id);
        }
      }

      console.log('Kitchen report - Recipe lookup map size:', recipeLookupByPlan.size);
      if (recipeLookupByPlan.size > 0) {
        const sampleKey = Array.from(recipeLookupByPlan.keys())[0];
        console.log('Kitchen report - Sample recipe lookup key:', sampleKey);
      }

      // Get all unique recipe IDs
      const recipeIds = Array.from(new Set(recipeLookupByPlan.values()));

      // Fetch recipe details
      let recipesMap = new Map<string, string>();
      if (recipeIds.length > 0) {
        const { data: recipesData, error: recipesError } = await supabase
          .from('recipes')
          .select('recipe_id, recipe_name')
          .in('recipe_id', recipeIds);

        if (recipesError) {
          console.warn('Error fetching recipes:', recipesError.message);
        } else {
          for (const recipe of recipesData || []) {
            recipesMap.set(recipe.recipe_id, recipe.recipe_name);
          }
        }
      }

      // Aggregate meal items with recipe names
      const aggregatedData = new Map<string, KitchenOrderData>();
      let matchedRecipes = 0;
      let totalItems = 0;

      for (const item of allMealItems) {
        totalItems++;
        const lookupKey = `${weekData.weekly_menu}-${item.day_of_week}-${item.meal_plans_id}-${item.meal_type}`;
        const recipeId = recipeLookupByPlan.get(lookupKey);
        const recipeName = recipeId ? (recipesMap.get(recipeId) || 'Sin receta asignada') : 'Sin receta asignada';

        if (recipeId) {
          matchedRecipes++;
        }

        if (totalItems === 1) {
          console.log('Kitchen report - First lookup key:', lookupKey);
          console.log('Kitchen report - Recipe found:', recipeId ? 'Yes' : 'No');
          console.log('Kitchen report - Recipe name:', recipeName);
        }

        const aggregationKey = `${item.day_of_week}-${item.meal_type}-${item.meal_plan_name}-${recipeName}`;

        if (aggregatedData.has(aggregationKey)) {
          const existing = aggregatedData.get(aggregationKey)!;
          existing.total_quantity += item.quantity;
        } else {
          aggregatedData.set(aggregationKey, {
            day_of_week: item.day_of_week,
            meal_type: item.meal_type,
            meal_plan_name: item.meal_plan_name,
            recipe_name: recipeName,
            total_quantity: item.quantity
          });
        }
      }

      console.log('Kitchen report - Aggregated data items:', aggregatedData.size);
      console.log(`Kitchen report - Recipe matching: ${matchedRecipes}/${totalItems} items matched`);
      return Array.from(aggregatedData.values());
    } catch (error) {
      console.error('Error getting kitchen report:', error);
      throw error;
    }
  }

  // Get raw data for restriction analysis
  async getRawKitchenDataForRestrictions(weekId: string): Promise<RawRestrictionData> {
    try {
      console.log('Restrictions - Starting data fetch for week ID:', weekId);

      // First, get the week_id and menu_id from the weeks table
      const { data: weekData, error: weekError } = await supabase
        .from('weeks')
        .select('week_id, weekly_menu')
        .eq('id', weekId)
        .single();

      if (weekError) {
        console.error('Error fetching week:', weekError);
        throw new Error(`Error fetching week: ${weekError.message}`);
      }

      if (!weekData) {
        console.error('Week not found for ID:', weekId);
        throw new Error('Week not found');
      }

      console.log('Restrictions - Found week_id:', weekData.week_id);
      console.log('Restrictions - Menu ID:', weekData.weekly_menu);

      // Single query fetches all order_weeks with both customer details AND quantities
      // Uses regular join (not !inner) on customers to prevent RLS from silently dropping rows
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
            customer_id,
            order_customer_name,
            order_customer_email,
            order_status,
            customers(
              customer_id,
              customer_name,
              customer_lastname,
              customer_email,
              customer_restrictions,
              special_instructions
            )
          )
        `)
        .eq('week_id', weekData.week_id)
        .in('orders.order_status', ['pending', 'processing', 'completed', 'delivered'])
        .range(0, 4999);

      if (orderWeeksError) {
        console.error('Error fetching order weeks:', orderWeeksError);
        throw new Error(`Error fetching order weeks: ${orderWeeksError.message}`);
      }

      console.log(`Restrictions - Fetched ${orderWeeksData?.length || 0} order_weeks for week ${weekData.week_id}`);

      // Build ordersData and orderMenuData from the single query result
      const seenOrderIds = new Set<string>();
      const ordersData: any[] = [];
      const orderMenuData: any[] = [];

      for (const orderWeek of orderWeeksData || []) {
        const order = orderWeek.orders;

        // Collect unique orders with customer info for restriction checking
        if (order && !seenOrderIds.has(order.order_id)) {
          seenOrderIds.add(order.order_id);
          ordersData.push({
            order_id: orderWeek.order_id,
            week_id: orderWeek.week_id,
            orders: order
          });
        }

        // Unpivot meal plan quantities
        if (orderWeek.meal_plans && orderWeek.meal_plan_id) {
          const mealPlanInfo: MealPlanInfo = {
            meal_plans_id: orderWeek.meal_plans.meal_plans_id,
            meal_plans_name: orderWeek.meal_plans.meal_plans_name,
            meal_plans_price: 0
          };

          const items = unpivotOrderWeek(
            orderWeek as OrderWeekWithQuantities,
            mealPlanInfo,
            ''
          );

          for (const item of items) {
            orderMenuData.push({
              order_week_id: orderWeek.order_week_id,
              meal_plans_id: item.meal_plans_id,
              meal_type: item.meal_type,
              day_of_week: item.day_of_week,
              quantity: item.quantity,
              meal_plans: { meal_plans_name: item.meal_plan_name },
              order_weeks: {
                order_id: orderWeek.order_id,
                week_id: orderWeek.week_id,
                orders: order
              }
            });
          }
        }
      }

      console.log(`Restrictions - Unique orders: ${ordersData.length}, menu items: ${orderMenuData.length}`);

      // Get menu recipes for this week's menu
      let menuRecipesData: any[] = [];
      if (weekData.weekly_menu) {
        const { data, error: menuRecipesError } = await supabase
          .from('menu_recipes')
          .select('*')
          .eq('menu_id', weekData.weekly_menu);

        if (menuRecipesError) {
          console.error('Error fetching menu recipes for restrictions:', menuRecipesError);
          throw new Error(`Error fetching menu recipes: ${menuRecipesError.message}`);
        }

        menuRecipesData = data || [];
      }

      // Unpivot menu_recipes to create menuPlansData array for compatibility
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

      console.log(`Restrictions - Unpivoted ${menuPlansData.length} menu plan assignments for week ${weekData.week_id}`);

      // Get all unique recipe IDs from the menu plans
      const recipeIds = Array.from(new Set(
        (menuPlansData || [])
          .map(menuPlan => menuPlan.recipe_id)
          .filter(Boolean)
      ));

      // Fetch recipe details to get recipe names
      const recipesMap = new Map<string, string>();
      if (recipeIds.length > 0) {
        const { data: recipesData, error: recipesError } = await supabase
          .from('recipes')
          .select('recipe_id, recipe_name')
          .in('recipe_id', recipeIds);

        if (recipesError) {
          console.warn('Error fetching recipes for restrictions:', recipesError.message);
        } else {
          recipesData?.forEach(recipe => {
            recipesMap.set(recipe.recipe_id, recipe.recipe_name);
          });
          console.log(`Restrictions - Fetched ${recipesData?.length || 0} recipe names`);
        }
      }

      // Enrich menuPlansData with recipe names
      menuPlansData.forEach(menuPlan => {
        const recipeName = recipesMap.get(menuPlan.recipe_id) || '';
        menuPlan.recipes = {
          recipe_name: recipeName
        };
      });

      // Fetch recipe ingredients with ingredient details
      let recipeIngredientsData: any[] = [];
      if (recipeIds.length > 0) {
        const { data, error: recipeIngredientsError } = await supabase
          .from('recipe_ingredients')
          .select(`
            recipe_ingredient_id,
            recipe_id,
            ingredient_id,
            recipe_ingredient_quantity,
            recipe_ingredient_unit,
            recipe_ingredient_restriction_management,
            recipe_substitute_ingredient_id,
            main_ingredient:ingredients!recipe_ingredients_ingredient_id_fkey(
              ingredient_id,
              ingredient_name,
              ingredient_restriction,
              ingredient_spicy
            )
          `)
          .in('recipe_id', recipeIds)
          .range(0, 4999);

        if (recipeIngredientsError) {
          console.warn('Error fetching recipe ingredients:', recipeIngredientsError.message);
        } else {
          recipeIngredientsData = data || [];
          console.log(`Restrictions - Fetched ${recipeIngredientsData.length} recipe ingredients`);
        }
      } else {
        console.log('Restrictions - No recipes found, skipping recipe ingredients fetch');
      }

      // Get all ingredients for restriction checking
      const { data: ingredientsData, error: ingredientsError } = await supabase
        .from('ingredients')
        .select(`
          ingredient_id,
          ingredient_name,
          ingredient_restriction,
          ingredient_spicy
        `);

      if (ingredientsError) {
        console.warn('Error fetching ingredients:', ingredientsError.message);
      } else {
        console.log(`Restrictions - Fetched ${ingredientsData?.length || 0} total ingredients`);
      }

      console.log('Restrictions - Data fetch complete, returning results');

      return {
        orders: ordersData || [],
        orderMenuItems: orderMenuData || [],
        menuPlans: menuPlansData || [],
        recipeIngredients: recipeIngredientsData || [],
        ingredients: ingredientsData || []
      };
    } catch (error) {
      console.error('Error getting raw kitchen data for restrictions:', error);
      throw error;
    }
  }
}

export const kitchenOrderService = new KitchenOrderService();