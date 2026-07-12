# Monthly Chart Date Parsing Fix

## Problem
The monthly income bars in the financial reports were showing incorrect amounts. For example, January 2026 showed approximately 478k instead of the actual 618k income.

## Root Cause
The issue was caused by timezone conversion when parsing dates from Supabase timestamps. Supabase returns dates with timezone information like `"2026-01-31 00:00:00-06"`. When JavaScript's `Date()` constructor parses these timestamps directly, it performs timezone conversions that can shift dates near month boundaries (especially midnight timestamps) to different months depending on the runtime environment's timezone.

For example:
- A payment on `2026-01-31 00:00:00-06` (midnight in Mexico City timezone)
- When parsed in a different timezone, could become `2026-01-30` or `2026-02-01`
- This causes transactions to be aggregated into the wrong month

## Solution
Enhanced the existing `parseLocalDate()` helper method to:
1. Extract only the date portion (YYYY-MM-DD) from timestamp strings
2. Parse dates using local date components to avoid timezone conversions
3. Set time to noon (12:00:00) to ensure dates stay in the correct day

Updated all monthly aggregation methods to use `parseLocalDate()` instead of direct `new Date()` calls.

## Changes Made

### Files Modified
- `src/services/financialService.ts`

### Methods Updated

1. **`parseLocalDate()` (lines 956-961)**
   - Enhanced to extract date portion from timestamps
   - Now handles both date strings and full timestamp strings
   - Prevents timezone conversion issues

2. **`getMonthlyFinancialData()` (lines 276-336)**
   - Updated invoice payment_date parsing (line 280)
   - Updated income income_date parsing (line 301)
   - Updated expense expense_date parsing (line 324)
   - All now use `this.parseLocalDate()` instead of `new Date()`

3. **`getMonthlyTaxData()` (lines 408-489)**
   - Updated invoice payment_date parsing (line 447)
   - Updated expense expense_date parsing (line 470)
   - Ensures tax data aggregation matches income/expense aggregation

## Verification

### Before Fix
- January 2026 showed ~478,000 in income (approximately 140k missing)
- Dates near month boundaries were shifted to wrong months

### After Fix
- January 2026 correctly shows 618,695 in income:
  - Invoices: 610,195 (329 paid invoices)
  - Other Income: 8,500 (1 income record)
  - Total: 618,695 ✓

### Testing
Run the following query to verify:
```sql
SELECT
  DATE_TRUNC('month', payment_date) as month,
  COUNT(*) as invoice_count,
  SUM(total_amount) as total_amount
FROM invoices
WHERE payment_date::date >= '2026-01-01'
  AND payment_date::date < '2026-02-01'
  AND invoice_status = 'paid'
  AND payment_date IS NOT NULL
GROUP BY DATE_TRUNC('month', payment_date);
```

Expected result: 329 invoices, 610,195 total

## Impact
- **Financial Charts**: Monthly income/expense bars now show correct amounts
- **Tax Reports**: Monthly tax aggregations now align with income/expense data
- **Consistency**: All monthly aggregations now use the same date parsing logic
- **Reliability**: Works correctly regardless of server or client timezone settings

## Technical Notes
- The fix extracts the date portion using `dateString.split(' ')[0]`
- This handles both formats: "2026-01-31" and "2026-01-31 00:00:00-06"
- Dates are parsed as local dates at noon to avoid any day boundary issues
- The parseLocalDate method was already used for movements but not for aggregations
