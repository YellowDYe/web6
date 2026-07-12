export interface GroceryItem {
  ingredient_id: string;
  ingredient_name: string;
  total_quantity: number;
  ingredient_cost: number;
  total_cost: number;
  category_name?: string;
  supplier_name?: string;
  unit: string; // kg, liters, pieces, etc.
}

export interface GroceryListSummary {
  total_items: number;
  total_cost: number;
  total_quantity: number;
  categories_count: number;
  suppliers_count: number;
}

export interface WeekGroceryData {
  week_id: string;
  week_name: string;
  grocery_items: GroceryItem[];
  summary: GroceryListSummary;
}