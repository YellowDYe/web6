export interface KitchenOrderData {
  day_of_week: string;
  meal_type: string;
  meal_plan_name: string;
  recipe_name: string;
  total_quantity: number;
}

export interface MealPlanData {
  recipe_name: string;
  quantity: number;
}

export interface DayData {
  balance: MealPlanData;
  fitness: MealPlanData;
  lowCarb: MealPlanData;
  total: number;
}

export interface MealTypeReport {
  [key: string]: DayData; // Lunes, Martes, etc.
}

export interface KitchenReport {
  breakfast: MealTypeReport;
  lunch: MealTypeReport;
  dinner: MealTypeReport;
  colacionesAM: MealTypeReport;
  colacionesPM: MealTypeReport;
}

export interface WeekOption {
  id: string;
  week_name: string;
}

export interface CustomerRestrictionWarning {
  order_id: string;
  customer_name: string;
  customer_email: string;
  customer_restrictions: string[];
  conflicting_ingredients: {
    day: string;
    meal_type: string;
    meal_plan: string;
    recipe_name: string;
    restricted_ingredients: string[];
  }[];
  total_conflicts: number;
}

export interface RawRestrictionData {
  orders: any[];
  orderMenuItems: any[];
  menuPlans: any[];
  recipeIngredients: any[];
  ingredients: any[];
}

export interface RestrictionConflict {
  order_id: string;
  customer_name: string;
  customer_email: string;
  customer_restrictions: string[];
  day_of_week: string;
  meal_type: string;
  meal_plan_name: string;
  recipe_name: string;
  ingredient_name: string;
  recipe_ingredient_restriction_management: string;
  recipe_substitute_ingredient_id: string;
  recipe_substitute_ingredient_name: string;
  quantity: number;
}

export interface IngredientRestriction {
  ingredient_name: string;
  restriction_management: string;
  substitute_ingredient_name: string;
}

export interface CustomerGroupedRestriction {
  order_id: string;
  customer_name: string;
  customer_email: string;
  quantity: number;
  restrictions: IngredientRestriction[];
}