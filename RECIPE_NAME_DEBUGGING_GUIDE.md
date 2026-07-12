# Recipe Name Display Debugging Guide

## Issue Description
Recipe names are not displaying correctly in the Order Summary when creating a new order.

## Investigation Completed

### Code Flow Analysis

The recipe name fetching logic follows this path:

1. **MenuPlanningGrid Component** (`src/components/orders/MenuPlanningGrid.tsx`)
   - Fetches menu recipes from the `menu_recipes` table (wide format)
   - Collects all recipe IDs from the wide table structure
   - Fetches recipe names from the `recipes` table
   - Stores recipe names in a Map for quick lookup

2. **GridCell Component** (within MenuPlanningGrid)
   - Receives `recipeName` and `recipeId` as props
   - When user adds an item, creates a `PendingOrderItem` with the `recipe_name` field
   - Passes the item to `onAddToOrder` callback

3. **OrderSummary Component** (`src/components/orders/OrderSummary.tsx`)
   - Receives `orderItems` array with `PendingOrderItem` objects
   - Displays `item.recipe_name` for each item

### Implementation Details

#### Database Queries
```typescript
// 1. Fetch menu recipes (wide format)
const { data: menuRecipesData } = await supabase
  .from('menu_recipes')
  .select('*')
  .eq('menu_id', activeWeek.week.weekly_menu)
  .eq('meal_plan_id', selectedPlan.meal_plans_id)
  .maybeSingle();

// 2. Collect recipe IDs from columns like: lunes_desayuno_recipe_id
const columnName = buildRecipeColumn(dayOfWeek, mealType);
const recipeId = menuRecipesData[columnName];

// 3. Fetch recipe names
const { data: recipesData } = await supabase
  .from('recipes')
  .select('recipe_id, recipe_name')
  .in('recipe_id', Array.from(recipeIds));
```

#### Data Flow
```typescript
// GridCell - handleAddOne
const item: PendingOrderItem = {
  tempId: `temp_${Date.now()}_${Math.random()}`,
  meal_plans_id: selectedPlan.meal_plans_id,
  meal_type: mealType,
  day_of_week: dayOfWeek,
  quantity: 1,
  meal_plan_name: selectedPlan.meal_plans_name,
  meal_plan_price: selectedPlan.meal_plans_price,
  recipe_name: recipeName || 'Sin receta asignada', // ← Recipe name is set here
  week_name: activeWeek.week.week_name,
  week_id: activeWeek.week.week_id
};
```

### Debugging Added

The following console logs have been added to help identify the issue:

1. **MenuPlanningGrid - Recipe Fetching**
   ```
   [MenuPlanningGrid] Fetching recipe names for IDs: [...]
   [MenuPlanningGrid] Fetched recipes: [...]
   [MenuPlanningGrid] Recipe name map created: [...]
   ```

2. **MenuPlanningGrid - getRecipeData Function**
   ```
   [MenuPlanningGrid] getRecipeData for {day} {mealType}: {
     columnName: ...,
     recipeId: ...,
     recipeName: ...,
     recipeNamesMapSize: ...
   }
   ```

3. **GridCell - Adding Items**
   ```
   [GridCell] Adding item to order: {
     mealType: ...,
     dayOfWeek: ...,
     recipeName: ...,
     recipeId: ...,
     item: {...}
   }
   ```

4. **OrderSummary - Receiving Items**
   ```
   [OrderSummary] Order items received: [...]
   ```

## Testing Instructions

### Step 1: Open Browser Console
1. Open the application in your browser
2. Open Developer Tools (F12)
3. Navigate to the Console tab

### Step 2: Create a New Order
1. Go to "Nuevo Pedido" (New Order)
2. Select a customer
3. Add a week to the order
4. Select a meal plan

### Step 3: Monitor Console Output
When the menu planning grid loads, you should see:
```
[MenuPlanningGrid] Fetching recipe names for IDs: [array of recipe IDs]
[MenuPlanningGrid] Fetched recipes: [array of recipe objects]
[MenuPlanningGrid] Recipe name map created: [array of [id, name] pairs]
```

### Step 4: Add Items to Order
Click the "+" button on any meal cell. You should see:
```
[MenuPlanningGrid] getRecipeData for {Day} {MealType}: {columnName, recipeId, recipeName, ...}
[GridCell] Adding item to order: {mealType, dayOfWeek, recipeName, recipeId, item: {...}}
```

### Step 5: Check Order Summary
The Order Summary should automatically update and show:
```
[OrderSummary] Order items received: [array with recipe_name fields]
```

## Possible Issues and Solutions

### Issue 1: Recipe Names are "Sin receta asignada"
**Cause:** No recipes are assigned in the menu_recipes table
**Solution:**
1. Go to "Menú Semanal" section
2. Edit the weekly menu for the selected week
3. Assign recipes to each meal slot
4. Save the menu

### Issue 2: recipeNamesMapSize is 0
**Cause:** Recipe IDs in menu_recipes don't match any recipes in the recipes table
**Solution:**
1. Check the console for the recipe IDs being fetched
2. Verify those IDs exist in the `recipes` table in Supabase
3. If they don't exist, recreate the weekly menu with valid recipes

### Issue 3: columnName doesn't match expected format
**Cause:** The buildRecipeColumn function isn't generating the correct column names
**Expected Format:** `{day}_{meal_type}_recipe_id` (e.g., `lunes_desayuno_recipe_id`)
**Solution:** This is a code issue - check the mealTypes.ts file

### Issue 4: Timing Issue - Recipe names load after items are added
**Symptom:** Recipe names show correctly in the grid but not in the order summary
**Cause:** Items are added before recipe names finish loading
**Solution:** This shouldn't happen as the grid waits for loadingRecipes to be false, but if it does:
- Add a check to disable adding items while `loadingRecipes === true`

## Expected Console Output (Example)

```
[MenuPlanningGrid] Fetching recipe names for IDs: ["uuid-1", "uuid-2", "uuid-3"]
[MenuPlanningGrid] Fetched recipes: [
  { recipe_id: "uuid-1", recipe_name: "Huevos Revueltos" },
  { recipe_id: "uuid-2", recipe_name: "Pechuga de Pollo" },
  { recipe_id: "uuid-3", recipe_name: "Ensalada César" }
]
[MenuPlanningGrid] Recipe name map created: [
  ["uuid-1", "Huevos Revueltos"],
  ["uuid-2", "Pechuga de Pollo"],
  ["uuid-3", "Ensalada César"]
]
[MenuPlanningGrid] getRecipeData for Lunes Desayuno: {
  columnName: "lunes_desayuno_recipe_id",
  recipeId: "uuid-1",
  recipeName: "Huevos Revueltos",
  recipeNamesMapSize: 3
}
[GridCell] Adding item to order: {
  mealType: "Desayuno",
  dayOfWeek: "Lunes",
  recipeName: "Huevos Revueltos",
  recipeId: "uuid-1",
  item: { ...full item object... }
}
[OrderSummary] Order items received: [
  {
    tempId: "temp_123...",
    recipe_name: "Huevos Revueltos",
    meal_type: "Desayuno",
    day_of_week: "Lunes",
    meal_plan_name: "Plan 1000 Cal"
  }
]
```

## Code Files Modified

1. `src/components/orders/MenuPlanningGrid.tsx` - Added debug logging
2. `src/components/orders/OrderSummary.tsx` - Added debug logging

## Next Steps

1. Test the application with the debugging enabled
2. Share the console output to identify the exact issue
3. Once the issue is identified, implement the fix
4. Remove debug logging after the issue is resolved

## Verification

The code logic is correct and follows the same pattern as the weekly menu form. The issue is likely one of:
- Missing data in the database
- Recipe IDs not matching between menu_recipes and recipes tables
- Timing/loading state issue (less likely given the code structure)

The debugging will help identify which of these is the actual problem.
