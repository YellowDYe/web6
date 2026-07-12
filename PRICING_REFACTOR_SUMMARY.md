# Price Calculation Refactoring Summary

## Overview

This refactoring standardizes all price calculations across orders, invoices, and PayPal invoices to use a consistent, simplified approach.

## Key Changes

### 1. Pricing Philosophy

**NEW APPROACH:**
- All prices in database (`meal_plans_price`, `delivery_options_price`) are **BASE PRICES (before tax)**
- Plan-specific discounts apply to the subtotal (before tax)
- Tax is calculated on the subtotal after plan discounts
- Custom discounts apply to the **FINAL TOTAL (after tax and delivery)**

**CALCULATION ORDER:**
```
1. Items Subtotal = sum(base_price × quantity) for all items
2. Apply plan-specific discounts to Items Subtotal
3. Add Delivery base price
4. Subtotal Before Tax = Items Subtotal - Plan Discounts + Delivery
5. Tax Amount = Subtotal Before Tax × tax_rate
6. Total Before Custom Discount = Subtotal Before Tax + Tax
7. Apply Custom Discount to Total
8. Final Total = Total Before Custom Discount - Custom Discount
```

### 2. Files Modified

#### Core Utilities
- **src/utils/priceCalculations.ts** (NEW)
  - Centralized price calculation logic
  - `calculatePriceBreakdown()` function
  - Validation and formatting utilities

#### Services
- **src/services/invoiceService.ts**
  - Refactored `createInvoice()` to use new calculation logic
  - Refactored `updateInvoiceFromOrder()` with same logic
  - Removed complex back-calculations

- **src/services/paypalService.ts**
  - Updated `buildInvoiceItems()` - meal_plan_price is now treated as base price (NO conversion needed)
  - Updated custom discount handling - applied to total after tax
  - Removed division by (1 + IVA rate) conversions

#### Components
- **src/components/orders/OrderSummary.tsx**
  - Updated `calculateTotal()` to follow new calculation order
  - Enhanced display to show tax breakdown clearly
  - Moved custom discount to display after tax total
  - Added "Subtotal antes de impuestos" line
  - Added "IVA (16%)" line
  - Shows custom discount separately at the end

### 3. Important Notes

#### Database Prices
- **NO database migrations required**
- Meal plan prices are treated as base prices (without tax)
- User should manually update prices if they were previously with tax included

#### Custom Discounts vs Plan Discounts
- **Plan discounts**: Applied to items subtotal (before tax)
- **Custom discounts**: Applied to final total (after tax and delivery)
- This is a critical distinction!

#### Tax Rate
- Currently hardcoded at 16% in OrderSummary component
- Properly fetched from tax service in invoice/PayPal services
- Consider making this more centralized in future

### 4. Testing Checklist

- [ ] Create a new order with items
- [ ] Apply plan-specific discount
- [ ] Add delivery option
- [ ] Verify tax is calculated correctly
- [ ] Apply custom discount
- [ ] Verify final total matches expectations
- [ ] Generate invoice
- [ ] Create PayPal invoice
- [ ] Verify all three (order, invoice, PayPal) show same total

### 5. Example Calculation

```
Items: 10 dishes × $100 = $1,000
Plan Discount (20%): -$200
Subtotal after plan discount: $800
Delivery: $100
Subtotal before tax: $900
Tax (16%): $144
Total before custom discount: $1,044
Custom Discount: -$50
FINAL TOTAL: $994
```

### 6. Benefits

1. **Simplified Logic**: No more complex back-calculations or price conversions
2. **Consistency**: All services (order, invoice, PayPal) use same calculation
3. **Transparency**: UI clearly shows tax breakdown
4. **Maintainability**: Centralized utilities make updates easier
5. **Flexibility**: Custom discounts can adjust final total independently

### 7. Breaking Changes

**None for existing data**, but:
- If meal plan prices were entered with tax included, they will now be treated as base prices
- User should review and update prices accordingly
- Future price entries should be entered as base prices (without tax)

### 8. Future Improvements

1. Make tax rate configurable per order/invoice
2. Support multiple tax rates
3. Add tax exemptions for certain items
4. Create admin UI to toggle between "prices include tax" and "prices exclude tax" modes
5. Add automated tests for price calculations

---

## Developer Notes

The key insight of this refactoring is treating custom discounts differently from plan discounts:

- **Plan discounts** = Marketing discounts based on meal plan type/quantity (applied pre-tax)
- **Custom discounts** = One-off adjustments to final invoice (applied post-tax)

This matches common business practices where:
- Regular discounts reduce taxable amount
- Special adjustments are made to final bill

If you need to modify calculations, always start in `src/utils/priceCalculations.ts` and ensure the validation function passes.
