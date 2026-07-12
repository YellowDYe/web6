import { supabase } from '../config/supabase';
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

export interface ContainerPurchaseItem {
  container_id: string;
  container_name: string;
  total_quantity: number;
  unit_cost: number;
  total_cost: number;
}

export interface ContainerPurchaseSummary {
  total_types: number;
  total_units: number;
  total_cost: number;
}

export interface WeekContainerData {
  week_id: string;
  week_name: string;
  items: ContainerPurchaseItem[];
  summary: ContainerPurchaseSummary;
}

class ContainerPurchaseService {
  async getWeeks(): Promise<WeekOption[]> {
    const { data, error } = await supabase
      .from('weeks')
      .select('id, week_name')
      .order('created_at', { ascending: false });

    if (error) throw new Error(`Error fetching weeks: ${error.message}`);
    return data || [];
  }

  async getContainerListForWeek(weekId: string): Promise<WeekContainerData> {
    const { data: weekData, error: weekError } = await supabase
      .from('weeks')
      .select('week_id, week_name, weekly_menu')
      .eq('id', weekId)
      .single();

    if (weekError) throw new Error(`Error fetching week: ${weekError.message}`);
    if (!weekData) throw new Error('Week not found');

    const { data: orderWeeksData, error: orderWeeksError } = await supabase
      .from('order_weeks')
      .select(`
        *,
        meal_plans(meal_plans_id, meal_plans_name),
        orders!inner(order_id, order_status)
      `)
      .eq('week_id', weekData.week_id)
      .neq('orders.order_status', 'cancelled');

    if (orderWeeksError) throw new Error(`Error fetching order weeks: ${orderWeeksError.message}`);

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
          });
        }
      }
    }

    const menuId = weekData.weekly_menu;
    let menuRecipesData: any[] = [];
    if (menuId) {
      const { data, error: menuRecipesError } = await supabase
        .from('menu_recipes')
        .select('*')
        .eq('menu_id', menuId);

      if (menuRecipesError) throw new Error(`Error fetching menu recipes: ${menuRecipesError.message}`);
      menuRecipesData = data || [];
    }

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

    const recipeMap = new Map<string, string>();
    for (const menuPlan of menuPlansData) {
      const key = `${menuPlan.day_of_week}-${menuPlan.meal_plan_id}-${menuPlan.meal_type}`;
      if (menuPlan.recipe_id) {
        recipeMap.set(key, menuPlan.recipe_id);
      }
    }

    const recipeIds = Array.from(new Set(recipeMap.values()));
    if (recipeIds.length === 0) {
      return this.emptyResult(weekData.week_id, weekData.week_name);
    }

    const { data: recipesData, error: recipesError } = await supabase
      .from('recipes')
      .select('id, recipe_id, recipe_container')
      .in('recipe_id', recipeIds);

    if (recipesError) throw new Error(`Error fetching recipes: ${recipesError.message}`);

    // Count how many of each container are needed
    const containerCounts = new Map<string, number>();

    for (const orderItem of orderMenuData) {
      const lookupKey = `${orderItem.day_of_week}-${orderItem.meal_plans_id}-${orderItem.meal_type}`;
      const recipeId = recipeMap.get(lookupKey);

      if (recipeId) {
        const recipe = (recipesData || []).find(r => r.recipe_id === recipeId);
        if (recipe?.recipe_container) {
          const current = containerCounts.get(recipe.recipe_container) || 0;
          containerCounts.set(recipe.recipe_container, current + (orderItem.quantity || 1));
        }
      }
    }

    const containerIds = Array.from(containerCounts.keys());
    if (containerIds.length === 0) {
      return this.emptyResult(weekData.week_id, weekData.week_name);
    }

    const { data: containersData, error: containersError } = await supabase
      .from('food_containers')
      .select('food_containers_id, food_containers_name, food_containers_cost')
      .in('food_containers_id', containerIds);

    if (containersError) throw new Error(`Error fetching containers: ${containersError.message}`);

    const items: ContainerPurchaseItem[] = (containersData || []).map(container => {
      const qty = containerCounts.get(container.food_containers_id) || 0;
      const cost = container.food_containers_cost || 0;
      return {
        container_id: container.food_containers_id,
        container_name: container.food_containers_name,
        total_quantity: qty,
        unit_cost: cost,
        total_cost: qty * cost,
      };
    });

    items.sort((a, b) => a.container_name.localeCompare(b.container_name));

    const summary: ContainerPurchaseSummary = {
      total_types: items.length,
      total_units: items.reduce((sum, i) => sum + i.total_quantity, 0),
      total_cost: items.reduce((sum, i) => sum + i.total_cost, 0),
    };

    return { week_id: weekData.week_id, week_name: weekData.week_name, items, summary };
  }

  private emptyResult(weekId: string, weekName: string): WeekContainerData {
    return {
      week_id: weekId,
      week_name: weekName,
      items: [],
      summary: { total_types: 0, total_units: 0, total_cost: 0 },
    };
  }
}

export const containerPurchaseService = new ContainerPurchaseService();
