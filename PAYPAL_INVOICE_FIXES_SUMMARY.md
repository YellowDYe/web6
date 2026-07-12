# PayPal Invoice Fixes Summary

## Issues Fixed

### 1. Non-Billable Items Filtering
**Problem:** The invoice was including non-billable items (colaciones) in the total amount calculation.

**Solution:**
- Updated `buildInvoiceItems()` method in `paypalService.ts` to filter out non-billable meal types
- Added explicit check for `BILLABLE_MEAL_TYPES = ['Desayuno', 'Comida', 'Cena']` before processing items
- Non-billable items (Colación AM, Colación PM) are now skipped and logged

**Files Modified:**
- `src/services/paypalService.ts` (line 462-506)

### 2. Discount Application
**Problem:** Discounts were not being properly reflected in the PayPal invoice breakdown.

**Solution:**
- Updated invoice service to store the TOTAL discount amount (custom + plan-specific) in `custom_discount_amount` field
- Modified `createInvoice()` method to calculate: `totalDiscountForInvoice = customDiscountAmount + totalDiscountAmount`
- Modified `updateInvoiceFromOrder()` method with same logic
- Updated PayPal discount calculation to use the total discount amount stored in the invoice
- Added logging to track discount calculations throughout the process

**Files Modified:**
- `src/services/invoiceService.ts` (lines 119-122, 459-462)
- `src/services/paypalService.ts` (lines 357-389)

### 3. Due Date Configuration
**Problem:** Invoices did not have a proper due date set (was using DUE_ON_RECEIPT).

**Solution:**
- Calculate due date as 10 days after invoice creation date
- Changed `payment_term.term_type` from `'DUE_ON_RECEIPT'` to `'NET_10'`
- Added `payment_term.due_date` field with calculated date in ISO format (YYYY-MM-DD)

**Files Modified:**
- `src/services/paypalService.ts` (lines 300-312)

### 4. Invoicer Details
**Problem:** Invoicer information was using placeholder/incorrect contact details.

**Solution:**
- Updated invoicer email from `'holadieta@holadieta.com'` to `'yellowdyemx@gmail.com'`
- Updated phone number from `'5512345678'` to `'5579381735'`
- Kept business name as "Hola Dieta"

**Files Modified:**
- `src/services/paypalService.ts` (lines 313-333)

## Technical Details

### Invoice Calculation Flow
1. Filter order items to include only billable meal types (Desayuno, Comida, Cena)
2. Calculate meals total before discount
3. Apply custom discount
4. Apply plan-specific discounts
5. Calculate subtotal (without IVA)
6. Add delivery cost
7. Calculate IVA on subtotal
8. Calculate final total
9. Store COMBINED discount amount for PayPal integration

### PayPal Invoice Request Structure
```typescript
{
  detail: {
    invoice_date: "YYYY-MM-DD",
    payment_term: {
      term_type: "NET_10",
      due_date: "YYYY-MM-DD" // 10 days after invoice_date
    }
  },
  invoicer: {
    name: { given_name: "Hola", surname: "Dieta" },
    email_address: "yellowdyemx@gmail.com",
    phones: [{ national_number: "5579381735" }]
  },
  items: [/* Only billable meal types */],
  amount: {
    breakdown: {
      discount: {
        invoice_discount: {
          amount: /* Total of all discounts */,
          percent: /* Calculated percentage */
        }
      }
    }
  }
}
```

## Testing Recommendations

1. **Test Non-Billable Filtering:**
   - Create an order with both billable items (Desayuno, Comida, Cena) and non-billable items (Colación AM, Colación PM)
   - Generate invoice and verify only billable items are counted
   - Check PayPal invoice items list excludes colaciones

2. **Test Discount Application:**
   - Create order with custom discount
   - Create order with plan-specific discount
   - Create order with both discount types
   - Verify total amount reflects all discounts
   - Check PayPal invoice shows correct discount breakdown

3. **Test Due Date:**
   - Create PayPal invoice
   - Verify invoice detail shows due_date = invoice_date + 10 days
   - Check payment_term.term_type = "NET_10"

4. **Test Invoicer Details:**
   - Create PayPal invoice
   - Verify invoicer email is "yellowdyemx@gmail.com"
   - Verify invoicer phone is "5579381735"

## Logging Added

All modifications include comprehensive console logging:
- `[Invoice Service]` - Invoice calculation steps
- `[Invoice Update]` - Invoice update calculation steps
- `[PayPal Service]` - Item building and filtering process

Check browser console for detailed calculation breakdown when creating/updating invoices.
