import { MenuRecipes, MenuRecipesWithDetails, Recipe, MealPlanSummary, LegacyMenuPlanFormData } from './menuRecipes';
import { DAYS_OF_WEEK, MEAL_TYPES, DayOfWeek, MealTypeKey, MealTypeLabel } from './mealTypes';

// Weekly menu metadata (unchanged)
export interface WeeklyMenu {
  id: string;
  menu_id: string;
  menu_name: string;
  created_at: string;
  updated_at: string;
}

export interface CreateWeeklyMenuData {
  menu_name: string;
}

export interface UpdateWeeklyMenuData {
  menu_name: string;
}

// Weekly menu with menu_recipes (replaces WeeklyMenuWithPlans)
export interface WeeklyMenuWithRecipes {
  id: string;
  menu_id: string;
  menu_name: string;
  created_at: string;
  updated_at: string;
  menuRecipes: MenuRecipesWithDetails[];
}

// Legacy interface for backward compatibility (deprecated)
// Use MenuRecipes from menuRecipes.ts instead
export interface WeeklyMenuPlan {
  id: string;
  menu_id: string;
  meal_plan_id: string;
  day_of_week: DayOfWeek;
  meal_type: MealTypeLabel;
  recipe_id: string;
  created_at: string;
  updated_at: string;
}

// Legacy interface for backward compatibility (deprecated)
export interface WeeklyMenuWithPlans {
  id: string;
  menu_id: string;
  menu_name: string;
  created_at: string;
  updated_at: string;
  plans: WeeklyMenuPlan[];
}

// Legacy interface for backward compatibility (deprecated)
// Use LegacyMenuPlanFormData from menuRecipes.ts instead
export interface MenuPlanFormData {
  [key: string]: {
    [K in MealTypeKey]?: string | null;
  };
}

// Re-export types for convenience
export type { MenuRecipes, MenuRecipesWithDetails, Recipe, MealPlanSummary };
export { DAYS_OF_WEEK, MEAL_TYPES, type DayOfWeek, type MealTypeKey, type MealTypeLabel };
export type MealType = MealTypeKey;