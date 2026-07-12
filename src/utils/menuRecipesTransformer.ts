import {
  DayOfWeek,
  MealTypeLabel,
  DAYS_OF_WEEK,
  MEAL_TYPES,
  buildRecipeColumn,
  RecipeColumns
} from '../types/mealTypes';

export interface MenuRecipeWithRecipes extends Partial<RecipeColumns> {
  id: string;
  menu_id: string;
  meal_plan_id: string;
}

export interface RecipeAssignment {
  day_of_week: DayOfWeek;
  meal_type: MealTypeLabel;
  recipe_id: string;
  meal_plan_id: string;
}

export function unpivotMenuRecipe(
  menuRecipe: MenuRecipeWithRecipes
): RecipeAssignment[] {
  const assignments: RecipeAssignment[] = [];

  for (const day of DAYS_OF_WEEK) {
    for (const mealType of MEAL_TYPES) {
      const columnName = buildRecipeColumn(day, mealType.label);
      const recipeId = menuRecipe[columnName];

      if (recipeId) {
        assignments.push({
          day_of_week: day,
          meal_type: mealType.label,
          recipe_id: recipeId,
          meal_plan_id: menuRecipe.meal_plan_id
        });
      }
    }
  }

  return assignments;
}

export function createRecipeLookupMap(
  menuRecipes: MenuRecipeWithRecipes[]
): Map<string, string> {
  const lookupMap = new Map<string, string>();

  for (const menuRecipe of menuRecipes) {
    const assignments = unpivotMenuRecipe(menuRecipe);

    for (const assignment of assignments) {
      const key = `${assignment.day_of_week}-${assignment.meal_plan_id}-${assignment.meal_type}`;
      lookupMap.set(key, assignment.recipe_id);
    }
  }

  return lookupMap;
}

export function pivotRecipeAssignments(
  assignments: RecipeAssignment[]
): Partial<RecipeColumns> {
  const recipes: Partial<RecipeColumns> = {};

  for (const assignment of assignments) {
    const columnName = buildRecipeColumn(assignment.day_of_week, assignment.meal_type);
    recipes[columnName] = assignment.recipe_id;
  }

  return recipes;
}
