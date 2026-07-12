export interface PrepItem {
  ingredient_id: string;
  ingredient_name: string;
  cooking_step_id: string;
  cooking_step_name: string;
  cooking_step_description: string;
  total_quantity: number;
  unit: string; // kg, liters, pieces, etc.
  category_name?: string;
  supplier_name?: string;
}

export interface PrepListSummary {
  total_ingredients: number;
  total_cooking_steps: number;
  total_quantity: number;
  categories_count: number;
  suppliers_count: number;
}

export interface WeekPrepData {
  week_id: string;
  week_name: string;
  prep_items: PrepItem[];
  summary: PrepListSummary;
}