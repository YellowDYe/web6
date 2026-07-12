# Quick Fix Summary: PayPal Item Discount Error

## What Was Fixed
The "Item discount is invalid" error when creating PayPal invoices with plan discounts.

## The Problem
PayPal API v2 requires `item_discount` to use nested `amount` object:
```typescript
// ❌ WRONG (what we had)
item_discount: {
  currency_code: 'MXN',
  value: '74.99'
}

// ✅ CORRECT (what we need)
item_discount: {
  amount: {
    currency_code: 'MXN',
    value: '74.99'
  }
}
```

## Files Changed
1. **src/services/paypalService.ts** - Lines 417-420, 617
2. **src/components/orders/PayPalInvoiceModal.tsx** - Line 601
3. **src/types/paypalConfig.ts** - Lines 161-167, 204-210

## Testing
Create a new invoice with a plan discount (10+ dishes) and verify:
- ✅ No "Item discount is invalid" error
- ✅ Discount displays correctly in UI
- ✅ PayPal invoice shows correct discount amount
- ✅ Total calculations are accurate

## Technical Details
The fix aligns `item_discount` structure with PayPal's API specification where all monetary values use the `{amount: {currency_code, value}}` pattern, matching the structure already used by `invoice_discount` and other money fields throughout the API.
