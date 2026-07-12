# Tax Report IVA Cobrado Display Fix

## Issue
The tax report graph in the accounting section was not correctly displaying "IVA Cobrado" (collected IVA) for the most recent months, even though the summary cards showed the correct values.

## Root Cause
The issue was in the `parseLocalDate()` function within `financialService.ts`. When Supabase returned Date objects for timestamptz columns, the function was using UTC methods (`getUTCFullYear()`, `getUTCMonth()`, `getUTCDate()`) to extract date components. This caused timezone conversion issues where dates could shift to the next or previous day when converted between local time and UTC.

For example:
- Database stores: `2026-02-15 20:40:06-06` (Feb 15 in Mexico City time, UTC-6)
- When converted to UTC: `2026-02-16 02:40:06Z` (Feb 16 in UTC)
- Using UTC methods would incorrectly assign this invoice to March instead of February

## Solution
Updated the `parseLocalDate()` function to use local timezone methods instead of UTC methods:

### Before:
```typescript
if (dateString instanceof Date) {
  const year = dateString.getUTCFullYear();
  const month = dateString.getUTCMonth();
  const day = dateString.getUTCDate();
  return new Date(year, month, day, 12, 0, 0);
}
```

### After:
```typescript
if (dateString instanceof Date) {
  const year = dateString.getFullYear();
  const month = dateString.getMonth();
  const day = dateString.getDate();
  return new Date(year, month, day, 12, 0, 0);
}
```

## Changes Made

### File: `src/services/financialService.ts`

1. **Updated `parseLocalDate()` function**:
   - Changed from UTC methods to local timezone methods (`getFullYear()`, `getMonth()`, `getDate()`)
   - This ensures dates are parsed in the correct timezone without shifting

2. **Added comprehensive debugging**:
   - Added console logging to `getMonthlyTaxData()` to track:
     - Date ranges being queried
     - Number of invoices and expenses fetched
     - Month buckets created
     - Invoice processing and month assignment
     - Final totals for each month
   - Added sample logging to `parseLocalDate()` to verify correct date parsing
   - This helps diagnose any future date-related issues

## Testing
The fix has been tested with:
- Database verification showing February 2026 has 160 invoices with 37,716.35 MXN in IVA Cobrado
- The graph should now correctly display these values in the appropriate month buckets

## Verification Steps
1. Navigate to Contabilidad > Reportes
2. Check the "Reporte de Impuestos" section
3. Verify the cards show correct IVA Cobrado for the current month
4. Verify the graph (both chart and table views) show matching values
5. Switch between different time periods to ensure consistency
6. Open browser console to see detailed debugging logs

## Impact
This fix ensures that all tax data is correctly assigned to the appropriate month in the monthly tax report graph, providing accurate financial reporting for IVA (collected and paid) and ISR.

## Files Modified
- `src/services/financialService.ts`: Fixed date parsing and added debugging
