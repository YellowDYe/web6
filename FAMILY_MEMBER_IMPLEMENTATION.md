# Family Member Functionality Implementation

## Overview
This implementation adds complete family member support to the order process, allowing customers to order meal plans for different family members with their specific dietary restrictions.

## What Has Been Implemented

### 1. Database Changes ✅
- Added `family_member_id` column to `order_weeks` table
- Column is nullable (NULL = main customer)
- Indexed for performance
- Unique constraint prevents duplicates (same order, week, plan, and family member)

### 2. Type System ✅
Updated TypeScript interfaces:
- `OrderWeek`: Added `family_member_id` field
- `OrderWeekWithDetails`: Added `family_member_name` and `family_member_restrictions`
- `CreateOrderWeekData`: Added `family_member_id` field
- `PendingOrderItem`: Added `family_member_id` and `family_member_name`
- `SelectedWeek`: Added `family_member_id`, `family_member_name`, and `family_member_restrictions`
- `DeliveryLabelData`: Added `family_member_id` and `family_member_name`

### 3. Services ✅

#### familyMemberService
- `getFamilyMemberRestrictions()`: Get restriction IDs for a family member
- `getFamilyMemberWithRestrictionNames()`: Get family member with ingredient names

#### orderService
- Updated `createOrderWeek()`: Accepts and stores `family_member_id`
- Updated `createCompleteOrder()`: Groups order weeks by meal plan AND family member
- Updated `updateCompleteOrder()`: Groups order weeks by meal plan AND family member
- Now creates separate order_weeks for each family member

#### deliveryService
- Updated `getDeliveryLabelsForDate()`: Creates separate labels per family member
- Labels are grouped by order_id AND family_member_id
- Loads family member names and restrictions
- Uses family member restrictions for conflict detection
- Sorts labels: customer name → main customer first → family members alphabetically

### 4. UI Components ✅
- **Delivery Labels (Etiquetas.tsx)**: Updated to display family member name on label
  - Format: "Customer Name - Family Member Name"
  - Or just "Customer Name" for main customer

## What Needs UI Implementation

The following components need to be updated with family member selection UI:

### Admin Order Creation (NuevoPedido.tsx)
**Required Changes:**
1. After customer selection, load family members using `familyMemberService.getFamilyMembersByCustomerId()`
2. For each selected week, add a dropdown:
   ```tsx
   <select value={selectedFamilyMember} onChange={handleFamilyMemberChange}>
     <option value="main">Main Customer</option>
     {familyMembers.map(fm => (
       <option key={fm.id} value={fm.id}>{fm.family_member_name}</option>
     ))}
   </select>
   ```
3. Store selection in state: `Record<string, string>` (weekId → familyMemberId)
4. Pass family member info when adding items to order

### MenuPlanningGrid Component
**Required Changes:**
1. Accept `selectedFamilyMember` prop
2. Load family member restrictions instead of customer restrictions when family member is selected
3. Update conflict detection to use family member restrictions
4. Display which person's restrictions are being used

### OrderSummary Component
**Required Changes:**
1. Add "Family Member" column to order items table
2. Show "Main Customer" or family member name for each item
3. Group items by family member in the summary
4. Display clearly which items belong to which person

### Customer Order Flow (Shop)

#### Cart Context
Add to cart state:
```typescript
selectedFamilyMembers: Record<string, string>  // weekId → familyMemberId
```

#### Week Selection
When adding a week, show family member selector:
```tsx
{familyMembers.length > 0 && (
  <select onChange={(e) => setFamilyMemberForWeek(weekId, e.target.value)}>
    <option value="main">For Me</option>
    {familyMembers.map(fm => (
      <option key={fm.id} value={fm.id}>For {fm.family_member_name}</option>
    ))}
  </select>
)}
```

#### Menu Planning
- Pass selected family member to grid component
- Load and use family member restrictions
- Show whose restrictions are active

#### Checkout Display
- Show family member name for each week
- Format: "Week 1 - For: Maria" or "Week 1 - For: You"

### Kitchen Allergy Reports (Alergias.tsx)
**Required Changes:**
1. Update `getRawKitchenDataForRestrictions()` to include family_member_id
2. Join with customer table to load family member data
3. Add "Family Member" column to restriction tables
4. Group conflicts by customer AND family member
5. Update print preview to include family member info

## How It Works

### Order Creation Flow
1. Customer selects a week
2. Optionally selects a family member for that week
3. Adds meals to order (meals are tagged with family_member_id)
4. System groups items by week, meal plan, AND family member
5. Creates one order_week per unique combination
6. Each order_week stores its family_member_id

### Delivery Labels
1. Query order_weeks for delivery date
2. Group by order_id AND family_member_id
3. Create separate physical label for each group
4. Label shows: "Juan Pérez - Maria" (customer - family member)
5. Each label has its own meal list and restriction warnings

### Restrictions
- Main customer: Uses `customer_restrictions` field
- Family member: Uses `family_member_N_restrictions` field
- System automatically selects correct restrictions based on family_member_id
- Conflict detection uses appropriate restriction set

## Example Scenarios

### Scenario 1: Family with Different Restrictions
- Customer: Juan (no restrictions)
- Family Member 1: Maria (gluten intolerance)
- Family Member 2: Pedro (lactose intolerance)

**Order:**
- Week 1, Plan A for Juan → order_week with family_member_id = NULL
- Week 1, Plan B for Maria → order_week with family_member_id = "CUST-001-1"
- Week 1, Plan A for Pedro → order_week with family_member_id = "CUST-001-2"

**Result:**
- 3 separate order_weeks
- 3 separate delivery labels
- Each with appropriate restrictions

### Scenario 2: Same Plan, Different People
- Week 1, Plan A for Juan
- Week 1, Plan A for Maria

**Result:**
- 2 order_weeks (same week, same plan, different family_member_id)
- 2 labels with same meals but potentially different restriction warnings

## Data Model

### order_weeks table
```sql
order_week_id    | order_id | week_id | meal_plan_id | family_member_id | delivery_date
OW-123          | O1       | W1      | PLAN-A       | NULL             | 2025-01-01
OW-124          | O1       | W1      | PLAN-B       | CUST-001-1       | 2025-01-01
OW-125          | O1       | W2      | PLAN-A       | CUST-001-1       | 2025-01-08
```

### Family Member ID Format
- Main customer: NULL
- Family member: "CUST-XXXX-N" where N is slot number (1-5)
- Example: "CUST-0001-2" = Customer 0001's 2nd family member slot

## Testing Checklist

### Order Creation
- [ ] Create order with only main customer
- [ ] Create order with one family member
- [ ] Create order with multiple family members
- [ ] Same week, different family members
- [ ] Different weeks, same family member
- [ ] Verify family_member_id is saved in order_weeks

### Delivery Labels
- [ ] Generate labels for order with main customer only
- [ ] Generate labels for order with family members
- [ ] Verify separate labels per family member
- [ ] Verify family member name appears on label
- [ ] Verify correct restrictions per label
- [ ] Verify label sorting (customer → main → family members)

### Kitchen Reports
- [ ] View allergy report with family member orders
- [ ] Verify family member column shows correctly
- [ ] Verify family member restrictions are used
- [ ] Print report with family member info

### Restrictions
- [ ] Verify main customer restrictions work
- [ ] Verify family member restrictions work
- [ ] Verify correct restrictions used in menu planning
- [ ] Verify conflict warnings show for right person

## Migration Notes

### Backward Compatibility
- All existing orders have NULL family_member_id (interpreted as main customer)
- No data migration needed
- Existing functionality works unchanged
- Family member functionality is additive

### Performance Considerations
- Indexed family_member_id for fast queries
- Labels generation may create more labels per order
- Kitchen reports may have more rows (one per family member)

## Next Steps for Full Implementation

1. **Add Family Member UI to NuevoPedido.tsx**
   - Family member dropdown per week
   - Pass family_member_id when creating order items
   - Update state management

2. **Update MenuPlanningGrid.tsx**
   - Accept family member prop
   - Load family member restrictions
   - Show whose restrictions are active

3. **Update OrderSummary.tsx**
   - Add family member column
   - Group by family member
   - Show clear separation

4. **Update Customer Shop Flow**
   - Add family member selection to cart
   - Update checkout display
   - Pass family_member_id in order submission

5. **Update Kitchen Reports**
   - Add family member column
   - Update data queries
   - Modify print layouts

## Support Functions

### Helper: Get Family Member Restrictions in UI
```typescript
import { familyMemberService } from '../services/familyMemberService';

const loadFamilyMemberRestrictions = async (familyMemberId: string) => {
  const restrictions = await familyMemberService.getFamilyMemberRestrictions(familyMemberId);
  return restrictions;
};

const loadFamilyMemberWithNames = async (familyMemberId: string) => {
  const { familyMember, restrictionNames } =
    await familyMemberService.getFamilyMemberWithRestrictionNames(familyMemberId);
  return { familyMember, restrictionNames };
};
```

### Helper: Format Family Member Display
```typescript
const formatFamilyMemberName = (
  isMainCustomer: boolean,
  familyMemberName?: string
): string => {
  if (isMainCustomer || !familyMemberName) {
    return 'Main Customer';
  }
  return familyMemberName;
};
```

## Questions?

For implementation questions or issues:
1. Check type definitions in `src/types/orderWeek.ts`
2. Review service methods in `src/services/`
3. Examine delivery label logic in `src/services/deliveryService.ts`
4. Check database schema in migration file
