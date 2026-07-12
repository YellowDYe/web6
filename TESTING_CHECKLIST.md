# Price Calculation Testing Checklist

## Pre-Testing Setup
- [ ] Verify meal plan prices in database are set as base prices (without tax)
- [ ] Note: If prices were previously with tax, divide by 1.16 to get base price
- [ ] Backup database before testing

## Test 1: Basic Order Creation
- [ ] Create new order with 5 dishes from one meal plan
- [ ] Verify subtotal shows correct amount
- [ ] Check that tax line appears (16%)
- [ ] Confirm final total = (subtotal × 1.16)
- [ ] Save order

## Test 2: Order with Plan Discount
- [ ] Create order with 10 dishes (triggers discount)
- [ ] Verify plan discount is applied
- [ ] Check discount amount is correct percentage
- [ ] Confirm tax is calculated AFTER discount
- [ ] Final total should be: (subtotal - discount) × 1.16

## Test 3: Order with Delivery
- [ ] Create order with items
- [ ] Add delivery option
- [ ] Verify delivery price is added to subtotal
- [ ] Confirm tax includes both items and delivery
- [ ] Check: tax = (items + delivery) × 0.16

## Test 4: Order with Custom Discount
- [ ] Create order with items and delivery
- [ ] Add custom discount (e.g., $50)
- [ ] Verify custom discount appears AFTER tax total
- [ ] Confirm: final = (subtotal + tax) - custom_discount
- [ ] Check order summary display shows correct breakdown

## Test 5: Complete Order (All Features)
- [ ] 10 dishes (triggers plan discount)
- [ ] Delivery option
- [ ] Custom discount
- [ ] Verify all calculations match example in EXAMPLE_CALCULATION.md
- [ ] Check OrderSummary shows all breakdown lines correctly

## Test 6: Invoice Generation
- [ ] Generate invoice for order from Test 5
- [ ] Open invoice details
- [ ] Verify these values match order:
  - [ ] subtotal (before tax)
  - [ ] tax_amount
  - [ ] custom_discount_amount
  - [ ] total_amount
- [ ] Check invoice displays correctly

## Test 7: PayPal Invoice Creation
- [ ] Create PayPal invoice for same order
- [ ] Verify PayPal invoice is created successfully
- [ ] Check PayPal total matches local invoice
- [ ] Verify item prices are correct (base prices)
- [ ] Confirm tax percentage is 16%
- [ ] Check custom discount appears correctly

## Test 8: PayPal Invoice Validation
- [ ] Open PayPal invoice in PayPal dashboard
- [ ] Verify line items show correct quantities and prices
- [ ] Check subtotal before tax matches
- [ ] Confirm tax calculation matches
- [ ] Verify final total matches exactly
- [ ] Acceptable difference: ≤ $0.50 due to rounding

## Test 9: Edge Cases
- [ ] Order with only plan discount (no custom discount)
- [ ] Order with only custom discount (no plan discount)
- [ ] Order with no discounts at all
- [ ] Order with no delivery
- [ ] Order with maximum possible discount (edge values)

## Test 10: Existing Orders
- [ ] Open an existing order
- [ ] Verify it displays correctly (should work with old data)
- [ ] Edit the order and save
- [ ] Check that new calculations apply correctly
- [ ] Verify invoice updates properly if it exists

## Success Criteria
All tests should show:
- [ ] Tax always calculated on: (items - plan_discounts + delivery)
- [ ] Custom discount always applied to: (subtotal + tax)
- [ ] Order, Invoice, and PayPal totals match (within $0.50)
- [ ] UI clearly shows tax breakdown
- [ ] No TypeScript or runtime errors

## If Issues Found
1. Check console logs for calculation details
2. Verify meal plan prices are base prices (not with tax)
3. Compare actual calculation with EXAMPLE_CALCULATION.md
4. Review PRICING_REFACTOR_SUMMARY.md for calculation order
5. Check src/utils/priceCalculations.ts validation

## Reporting
Document any issues with:
- Exact steps to reproduce
- Expected vs actual values
- Screenshots of order summary
- Console log output
- Order ID and invoice ID if applicable
