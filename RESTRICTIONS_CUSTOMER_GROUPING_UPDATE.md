# Restrictions Display Update - Customer Grouping

## Summary
Updated the "Gestión de Alergias y Restricciones" page to display restrictions organized by customer instead of by individual ingredient. Each customer entry now shows all their restrictions together with the quantity ordered.

## Changes Made

### 1. Type Definitions (`src/types/kitchenOrder.ts`)
- Added `quantity` field to `RestrictionConflict` interface
- Created new `IngredientRestriction` interface for individual restriction details
- Created new `CustomerGroupedRestriction` interface for customer-grouped data

### 2. Utility Functions (`src/utils/restrictionUtils.ts`)
- Updated `getDetailedConflicts()` to include quantity information from orderMenuItems
- Added new method `groupConflictsByCustomer()` that:
  - Groups conflicts by meal plan > meal type > day > customer
  - Aggregates all restrictions per customer
  - Sorts customers alphabetically within each day
  - Returns a nested Map structure for efficient lookup

### 3. Display Component (`src/components/kitchenOrders/DishRestrictionTable.tsx`)
- Replaced ingredient-based grouping with customer-based grouping
- New display format:
  - **Customer Header**: Shows customer name prominently with quantity badge
  - **Restrictions List**: All restrictions for that customer shown as comma-separated entries with:
    - Ingredient name
    - Restriction management type
    - Substitute ingredient (when applicable)
  - **Summary Footer**: Total restriction count when customer has multiple restrictions
- Updated statistics to show "clientes afectados" instead of total conflicts

## Visual Example

**Before:**
```
Comida Martes:
- Maria Laura Lora - Leche entera - Remove
- Maria Laura Lora - Queso Chedar - unspecified
```

**After:**
```
Comida Martes:
┌─────────────────────────────────────────────┐
│ Maria Laura Lora          [Cantidad: 1]     │
│ ├─ Leche entera • Remove                    │
│ └─ Queso Chedar • unspecified               │
│ Total: 2 restricciones                      │
└─────────────────────────────────────────────┘
```

## Benefits
1. **Better Kitchen Workflow**: Staff can see all restrictions for a customer at once
2. **Quantity Visibility**: Shows how many meals need to be prepared with modifications
3. **Reduced Clutter**: Groups related information together
4. **Easier Preparation**: One card per customer makes it easier to prepare individual orders
5. **Alphabetical Sorting**: Customers sorted alphabetically for easy lookup

## Print Preview Updates

The print preview page (`AllergiesPrintPreview.tsx`) has also been updated to match the customer-grouped format:

### Print Table Structure
- **Column Layout**: Day | Meal | Customer | Quantity | Restrictions
- **Width Distribution**: 10% | 12% | 20% | 8% | 50%
- **Customer Information**: Shows customer name with user icon
- **Quantity Badge**: Blue badge showing meal quantity
- **Restrictions Column**: All restrictions for that customer listed with:
  - Ingredient name (red)
  - Management type (orange)
  - Substitute ingredient (green) when applicable
  - Comma-separated format for easy reading

### Print Styles (`src/styles/print.css`)
Added comprehensive print styles for the allergies table:
- Optimized column widths for print layout
- Page break controls to keep customer entries together
- Proper spacing and borders for clarity
- Color preservation for ingredient/management type indicators
- Responsive scaling for various paper sizes

## Testing Recommendations
1. Verify quantity displays correctly for different order sizes
2. Test with customers having multiple restrictions
3. Check display on mobile devices
4. Verify sorting is working correctly (alphabetical by customer name)
5. Test print functionality with new layout
6. Print preview for individual plans and all plans view
7. Verify PDF download maintains proper formatting
8. Test with different numbers of restrictions per customer
