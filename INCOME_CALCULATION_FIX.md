# Income Calculation Fix

## Problem
The income calculation in the accounting page was showing approximately twice the actual amount. This was caused by using `invoice_date` (when invoices were created) instead of `payment_date` (when payment was received) for all financial calculations.

## Root Cause
The system was counting income based on when invoices were issued (`invoice_date`) rather than when payment was actually received (`payment_date`). In proper accrual accounting, income should only be recognized when payment is received, not when an invoice is created.

## Solution
Updated all financial calculation methods in `src/services/financialService.ts` to use `payment_date` instead of `invoice_date` for invoice-based income calculations. This ensures:

1. Only paid invoices with payment dates are counted in income totals
2. Income is recognized in the correct month (when payment was received)
3. All financial reports use consistent payment-based accounting

## Changes Made

### Methods Updated in `financialService.ts`

1. **`getCurrentMonthIncome()`**
   - Changed to filter by `payment_date` instead of `invoice_date`
   - Added filter to exclude invoices without payment dates

2. **`getMonthlyFinancialData()`**
   - Changed invoice queries to use `payment_date`
   - Updated date aggregation to group by payment date

3. **`getMonthlyTaxData()`**
   - Changed to use `payment_date` for IVA calculations
   - Ensures tax calculations align with when income was received

4. **`getCurrentMonthTaxTotals()`**
   - Updated to filter by `payment_date`
   - Tax totals now match income recognition dates

5. **`getFinancialStatsByDateRange()`**
   - Changed all date filtering to use `payment_date`
   - Added explicit filter to exclude null payment dates

6. **`getTaxTotalsByDateRange()`**
   - Updated to use `payment_date` for date range filtering
   - Ensures consistent tax calculations across all reports

7. **`getMovementsByDateRange()`**
   - Changed to use `payment_date` for invoice movements
   - Financial timeline now shows when money actually moved

## Impact

### What Changed
- **Accounting Dashboard**: The "Ingresos del Mes" (Current Month Income) now shows only income from paid invoices based on payment date
- **Monthly Financial Reports**: All monthly charts and trends now use payment dates for accurate period-over-period comparisons
- **Tax Calculations**: IVA and ISR calculations now align with payment dates for proper tax reporting
- **Bank Account Movements**: Income transactions are now recorded when payment is received

### What Stayed the Same
- **Invoice Display**: The Ingresos page still displays all invoices (both paid and unpaid)
- **Invoice Management**: No changes to how invoices are created, edited, or managed
- **Simple Incomes**: Non-invoice income entries are unaffected and continue to use their own date fields

## Verification
To verify the fix is working:
1. Check the Contabilidad page - "Ingresos del Mes" should show only paid invoices from this month
2. Compare with the previous incorrect calculation - the amount should be approximately half (no duplication)
3. Verify unpaid invoices are still visible on the Ingresos page but not counted in totals

## Technical Notes
- All queries now include `.not('payment_date', 'is', null)` to exclude unpaid invoices
- The `payment_date` column was added in migration `20251105145116_add_payment_date_to_invoices.sql`
- Payment dates are automatically set when invoice status changes to 'paid' but remain user-editable
