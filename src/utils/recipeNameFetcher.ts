import { supabase } from '../config/supabase';
import { DayOfWeek, MealTypeLabel, buildRecipeColumn } from '../types/mealTypes';

export interface RecipeNameLookup {
  [key: string]: string;
}

export interface RecipeNameRequest {
  weekId: string;
  mealPlanId: string;
  day: DayOfWeek;
  mealType: MealTypeLabel;
}

export async function fetchRecipeNameForItem(
  weekId: string,
  mealPlanId: string,
  day: DayOfWeek,
  mealType: MealTypeLabel
): Promise<string | undefined> {
  try {
    const { data: weekData, error: weekError } = await supabase
      .from('weeks')
      .select('weekly_menu')
      .eq('week_id', weekId)
      .maybeSingle();

    if (weekError || !weekData?.weekly_menu) {
      console.warn('Week not found or has no weekly_menu:', { weekId, error: weekError });
      return undefined;
    }

    const { data: menuRecipeData, error: menuError } = await supabase
      .from('menu_recipes')
      .select('*')
      .eq('menu_id', weekData.weekly_menu)
      .eq('meal_plan_id', mealPlanId)
      .maybeSingle();

    if (menuError || !menuRecipeData) {
      console.warn('Menu recipe not found:', {
        menu_id: weekData.weekly_menu,
        meal_plan_id: mealPlanId,
        error: menuError
      });
      return undefined;
    }

    const recipeColumn = buildRecipeColumn(day, mealType);
    const recipeId = menuRecipeData[recipeColumn];

    if (!recipeId) {
      console.log('No recipe assigned for:', { day, mealType, recipeColumn });
      return undefined;
    }

    const { data: recipeData, error: recipeError } = await supabase
      .from('recipes')
      .select('recipe_name')
      .eq('recipe_id', recipeId)
      .maybeSingle();

    if (recipeError || !recipeData) {
      console.warn('Recipe not found:', { recipe_id: recipeId, error: recipeError });
      return undefined;
    }

    return recipeData.recipe_name;
  } catch (error) {
    console.error('Error fetching recipe name:', error);
    return undefined;
  }
}

export async function fetchRecipeNamesForWeekAndPlan(
  weekId: string,
  mealPlanId: string
): Promise<RecipeNameLookup> {
  const recipeNameLookup: RecipeNameLookup = {};

  try {
    const { data: weekData, error: weekError } = await supabase
      .from('weeks')
      .select('weekly_menu')
      .eq('week_id', weekId)
      .maybeSingle();

    if (weekError || !weekData?.weekly_menu) {
      console.warn('Week not found or has no weekly_menu:', { weekId, error: weekError });
      return recipeNameLookup;
    }

    const { data: menuRecipeData, error: menuError } = await supabase
      .from('menu_recipes')
      .select('*')
      .eq('menu_id', weekData.weekly_menu)
      .eq('meal_plan_id', mealPlanId)
      .maybeSingle();

    if (menuError || !menuRecipeData) {
      console.warn('Menu recipe not found:', {
        menu_id: weekData.weekly_menu,
        meal_plan_id: mealPlanId,
        error: menuError
      });
      return recipeNameLookup;
    }

    const recipeIds = new Set<string>();
    const recipeColumnMap: Record<string, string> = {};

    const DAYS_OF_WEEK: DayOfWeek[] = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
    const MEAL_TYPES: MealTypeLabel[] = ['Desayuno', 'Comida', 'Cena', 'Snack'];

    DAYS_OF_WEEK.forEach(day => {
      MEAL_TYPES.forEach(mealType => {
        const recipeColumn = buildRecipeColumn(day, mealType);
        const recipeId = menuRecipeData[recipeColumn];
        if (recipeId) {
          recipeIds.add(recipeId);
          const lookupKey = `${day}-${mealType}`;
          recipeColumnMap[lookupKey] = recipeId;
        }
      });
    });

    if (recipeIds.size === 0) {
      console.log('No recipes found in menu for:', { weekId, mealPlanId });
      return recipeNameLookup;
    }

    const { data: recipesData, error: recipeError } = await supabase
      .from('recipes')
      .select('recipe_id, recipe_name')
      .in('recipe_id', Array.from(recipeIds));

    if (recipeError || !recipesData) {
      console.warn('Error fetching recipes:', recipeError);
      return recipeNameLookup;
    }

    Object.entries(recipeColumnMap).forEach(([lookupKey, recipeId]) => {
      const recipe = recipesData.find(r => r.recipe_id === recipeId);
      if (recipe) {
        recipeNameLookup[lookupKey] = recipe.recipe_name;
      }
    });

    console.log('Fetched recipe names:', {
      weekId,
      mealPlanId,
      recipeCount: Object.keys(recipeNameLookup).length
    });

    return recipeNameLookup;
  } catch (error) {
    console.error('Error fetching recipe names for week and plan:', error);
    return recipeNameLookup;
  }
}

export async function batchFetchRecipeNames(
  requests: RecipeNameRequest[]
): Promise<Map<string, string>> {
  const resultMap = new Map<string, string>();

  const uniqueWeekPlans = new Map<string, Set<string>>();
  requests.forEach(req => {
    if (!uniqueWeekPlans.has(req.weekId)) {
      uniqueWeekPlans.set(req.weekId, new Set());
    }
    uniqueWeekPlans.get(req.weekId)!.add(req.mealPlanId);
  });

  for (const [weekId, mealPlanIds] of uniqueWeekPlans.entries()) {
    for (const mealPlanId of mealPlanIds) {
      const lookup = await fetchRecipeNamesForWeekAndPlan(weekId, mealPlanId);

      requests
        .filter(req => req.weekId === weekId && req.mealPlanId === mealPlanId)
        .forEach(req => {
          const lookupKey = `${req.day}-${req.mealType}`;
          const recipeName = lookup[lookupKey];
          if (recipeName) {
            const requestKey = `${req.weekId}-${req.mealPlanId}-${req.day}-${req.mealType}`;
            resultMap.set(requestKey, recipeName);
          }
        });
    }
  }

  return resultMap;
}
