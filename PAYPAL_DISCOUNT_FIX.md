# PayPal Invoice Discount Fix

## Problem
The application was receiving the error "Item discount is invalid" when creating PayPal invoices with discounts.

## Root Cause
PayPal's Invoicing API v2 requires `item_discount` to use a **nested `amount` object** structure, matching the pattern used throughout their API for money values. The application was sending `item_discount` as a flat object with `{currency_code, value}` instead of the correct nested structure `{amount: {currency_code, value}}`, causing PayPal to reject invoices with the error "Item discount is invalid".

## Solution
Modified the PayPal service to use the correct nested `amount` object structure for `item_discount`, matching PayPal's API specification and the structure used by `invoice_discount`. Updated response parsing to read from the nested structure.

## Changes Made

### 1. Plan Discount (Item Discount)
**File:** `src/services/paypalService.ts`
**Lines:** 407-421

**Before:**
```typescript
invoiceRequest.amount.breakdown.discount.item_discount = {
  currency_code: 'MXN',
  value: planDiscountAmountStr  // INCORRECT: Flat structure
};
```

**After:**
```typescript
// CRITICAL: PayPal API requires item_discount to have nested amount object
// This matches the structure of invoice_discount and other money fields
invoiceRequest.amount.breakdown.discount.item_discount = {
  amount: {
    currency_code: 'MXN',
    value: planDiscountAmountStr  // Nested inside amount object
  }
};
```

### 2. Custom Discount (Invoice Discount)
**File:** `src/services/paypalService.ts`
**Lines:** 479-488

**Before:**
```typescript
invoiceRequest.amount.breakdown.discount.invoice_discount = {
  percent: customDiscountPercentage,
  amount: {
    currency_code: 'MXN',
    value: invoice.custom_discount_amount.toFixed(2)  // Positive value
  }
};
```

**After:**
```typescript
// invoice_discount already uses the correct nested amount structure
const customDiscountAmountStr = invoice.custom_discount_amount.toFixed(2);
invoiceRequest.amount.breakdown.discount.invoice_discount = {
  percent: customDiscountPercentage,
  amount: {
    currency_code: 'MXN',
    value: customDiscountAmountStr  // Nested inside amount object
  }
};
```

### 3. Response Parsing - Plan Discount
**File:** `src/services/paypalService.ts`
**Lines:** 598-608

**Before:**
```typescript
const paypalPlanDiscount = parseFloat(response.amount.breakdown.discount.item_discount.value || '0');
// This was incorrect - missing nested amount object
```

**After:**
```typescript
// PayPal returns discount with nested amount object, matching the request structure
const paypalPlanDiscountRaw = response.amount.breakdown.discount.item_discount.amount?.value || '0';
const paypalPlanDiscount = Math.abs(parseFloat(paypalPlanDiscountRaw));
// Now correctly reads item_discount.amount.value with proper nesting
```

### 4. Response Parsing - Custom Discount
**File:** `src/services/paypalService.ts`
**Lines:** 648-658

**After:**
```typescript
// PayPal returns discount as negative value, convert to positive for comparison
const paypalCustomDiscountRaw = response.amount.breakdown.discount.invoice_discount.amount?.value || '0';
const paypalCustomDiscount = Math.abs(parseFloat(paypalCustomDiscountRaw));
// Converts negative PayPal value to positive for comparison with local values
```

## PayPal API Specification

According to PayPal's Invoicing API v2 documentation:

### Discount Structure
```json
{
  "discount": {
    "invoice_discount": {
      "percent": "5",
      "amount": {
        "currency_code": "USD",
        "value": "2.63"
      }
    },
    "item_discount": {
      "amount": {
        "currency_code": "USD",
        "value": "7.50"
      }
    }
  }
}
```

### Key Points:
1. **Consistent Structure:** Both discount types use nested `amount` objects
2. **item_discount Structure:** Has `{ amount: { currency_code, value } }` (matches money schema)
3. **invoice_discount Structure:** Has `{ percent, amount: { currency_code, value } }`
4. **Value Format:** Discount values are positive numbers (the structure itself indicates a reduction)

## Testing Instructions

### Test Case 1: Plan Discount Only
1. Create an order with 10+ dishes to trigger a plan discount
2. Generate a PayPal invoice
3. Verify no "Item discount is invalid" error
4. Check PayPal invoice displays the discount correctly
5. Verify total amount is correct

### Test Case 2: Custom Discount Only
1. Create an order without plan discount
2. Add a custom discount amount
3. Generate a PayPal invoice
4. Verify no "Item discount is invalid" error
5. Check PayPal invoice displays the custom discount correctly

### Test Case 3: Both Discounts
1. Create an order with 10+ dishes (plan discount)
2. Add a custom discount amount
3. Generate a PayPal invoice
4. Verify both discounts appear correctly
5. Check total calculation is correct

### Console Logs to Check
Look for these log messages in the browser console:
```
[PayPal Service] ✓ Plan discount added to breakdown: {
  discountAmount: "50.00",
  paypalValue: "50.00",
  note: "Sent as positive value (discount semantics in structure)",
  itemsAfterDiscount: "450.00",
  percentOfSubtotal: "10.00%"
}

[PayPal Service] Custom discount added to breakdown: {
  totalBeforeDiscount: "600.00",
  discountAmount: "100.00",
  paypalValue: "100.00",
  note: "Sent as positive value (discount semantics in structure)",
  discountPercentage: "16.67%",
  finalTotal: "500.00"
}

[PayPal Service] Plan Discount - Local: 50.00, PayPal: 50.00 (raw: 50.00), Diff: 0.00
[PayPal Service] Custom Discount - Local: 100.00, PayPal: 100.00 (raw: 100.00), Diff: 0.00
```

## Impact
- **Fixes:** "Item discount is invalid" error when creating PayPal invoices
- **Affects:** All invoices with plan discounts or custom discounts
- **Breaking Changes:** None - internal formatting change only
- **Backward Compatible:** Yes - existing invoices in PayPal are not affected

## Related Files
- `src/services/paypalService.ts` - Main fix implementation
- `src/types/paypalConfig.ts` - Type definitions (no changes needed)
- `src/components/orders/PayPalInvoiceModal.tsx` - UI component (no changes needed)

## References
- PayPal Invoicing API v2: https://developer.paypal.com/docs/api/invoicing/v2/
- PayPal API Specifications: https://github.com/paypal/paypal-rest-api-specifications/blob/main/openapi/invoicing_v2.json
