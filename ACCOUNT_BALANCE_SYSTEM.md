# Account Balance System Documentation

## Overview

The account balance system uses a **history-based approach** where every balance change creates a new row in the `account_balances` table. This provides a complete audit trail of all balance changes over time.

## Database Structure

### account_balances Table

```sql
- id (uuid) - Unique identifier for this balance record
- account_id (text) - Bank account ID
- previous_balance (numeric) - Balance before this change
- new_balance (numeric) - Balance after this change
- balance_change (numeric) - Amount of change (positive or negative)
- movement_id (text) - ID of the movement that caused this change
- movement_table (text) - Source table (invoices, expenses, incomes, bank_account_reconciliations)
- movement_date (timestamptz) - When the movement occurred
- created_at (timestamptz) - When this balance record was created
- change_reason (text) - Description of why the balance changed
```

### Key Concepts

1. **No Updates, Only Inserts**: Every balance change creates a new row. We NEVER update existing balance records.

2. **Current Balance**: The current balance is the `new_balance` of the most recent record for an account:
   ```sql
   SELECT new_balance
   FROM account_balances
   WHERE account_id = 'account123'
   ORDER BY created_at DESC
   LIMIT 1;
   ```

3. **Full History**: All historical balance changes are preserved, providing a complete audit trail.

## How Balances are Updated

### Automatic Updates via Triggers

Balance updates happen automatically through database triggers when you:

#### 1. Invoices (Paid Status)
- **INSERT paid invoice** → Adds amount to balance
- **UPDATE to paid** → Adds amount to balance
- **UPDATE amount on paid invoice** → Adjusts balance by difference
- **UPDATE to unpaid** → Removes amount from balance
- **DELETE paid invoice** → Removes amount from balance

Trigger: `invoice_balance_history_trigger` → `record_invoice_balance_change()`

#### 2. Expenses
- **INSERT expense** → Subtracts amount from balance
- **UPDATE amount** → Adjusts balance by difference
- **UPDATE account** → Moves balance between accounts
- **DELETE expense** → Adds amount back to balance

Note: Expenses marked as `is_transfer = true` or `is_reconciliation_adjustment = true` are skipped by the trigger.

Trigger: `expense_balance_history_trigger` → `record_expense_balance_change()`

#### 3. Incomes
- **INSERT income** → Adds amount to balance
- **UPDATE amount** → Adjusts balance by difference
- **UPDATE account** → Moves balance between accounts
- **DELETE income** → Subtracts amount from balance

Note: Incomes marked as `is_transfer = true` or `is_reconciliation_adjustment = true` are skipped by the trigger.

Trigger: `income_balance_history_trigger` → `record_income_balance_change()`

### Manual Balance Corrections

#### Reconciliation

Use the `reconcile_account_balance()` function to manually set an account's balance:

```sql
SELECT reconcile_account_balance(
  'account_id',
  0,  -- old_balance (ignored, calculated automatically)
  1500.00,  -- new_balance to set
  '2024-02-04 10:00:00+00'  -- reconciliation date
);
```

This function:
1. Gets the current balance from history
2. Creates a record in `bank_account_reconciliations`
3. Inserts a new balance history row with the corrected amount
4. Returns the reconciliation UUID

## Important Behavior Notes

### Editing Old Movements

When you edit an old invoice, expense, or income:

- **The current balance is always correct** - it's updated immediately
- **Historical balances are NOT recalculated** - intermediate records remain unchanged
- **A correction entry is created** - with today's date, not the original movement date

Example: If you edit an expense from January 1st on February 4th:
- A new balance record is created with `created_at` = February 4th
- The balance changes to reflect the edit
- All balance records between January 1st and February 4th remain unchanged
- This creates a correction trail showing when changes were made

This is **intentional** and provides:
- Accurate current balances
- An audit trail of when corrections were made
- No need for expensive historical recalculations

### Transfer Handling

Transfers between accounts are handled specially:
- Expenses and incomes with `is_transfer = true` don't affect balances
- The transfer system handles both sides of the transaction
- This prevents double-counting

### Reconciliation Adjustments

Reconciliation adjustments are similar to transfers:
- Flagged with `is_reconciliation_adjustment = true`
- Don't trigger balance changes
- Used for correcting discrepancies found during reconciliation

## Querying Balances

### Get Current Balance

```sql
SELECT get_current_balance('account_id');
```

Or use the convenience view:

```sql
SELECT current_balance
FROM current_account_balances
WHERE account_id = 'account_id';
```

### Get Balance History

```sql
SELECT
  new_balance,
  balance_change,
  movement_date,
  change_reason,
  created_at
FROM account_balances
WHERE account_id = 'account_id'
ORDER BY created_at DESC;
```

### Get Balance at Specific Date

```sql
SELECT new_balance
FROM account_balances
WHERE account_id = 'account_id'
  AND movement_date <= '2024-01-31'
ORDER BY created_at DESC
LIMIT 1;
```

## Common Operations

### Reconciling an Account

From the UI (BankAccountDetail page):
1. Click "Reconcile Account"
2. Enter the actual balance from your bank statement
3. Enter the reconciliation date
4. Click "Reconcile"

This calls `bankAccountService.reconcileAccount()` which uses the database function.

### Viewing Balance History

The `bank_account_movements` view shows all movements affecting balances:
- Invoices (paid)
- Expenses (non-transfer)
- Incomes (non-transfer)
- Reconciliations

Each row shows the balance after that movement.

## Security

### Row Level Security (RLS)

The `account_balances` table has RLS enabled with restrictive policies:
- **SELECT Policy**: Authenticated users can view balance history
- **INSERT Policy**: None - only authorized system functions can insert records

### How Functions Bypass RLS

Five functions are marked as `SECURITY DEFINER` to safely bypass RLS when inserting balance records:

1. **reconcile_account_balance()** - Inserts reconciliation balance records
2. **get_current_balance()** - Reads current balance for calculations
3. **record_invoice_balance_change()** - Trigger function for invoice payments
4. **record_expense_balance_change()** - Trigger function for expenses
5. **record_income_balance_change()** - Trigger function for incomes

#### Why SECURITY DEFINER Is Safe

These functions run with elevated privileges (as the function owner) but remain secure because:

- **Input Validation**: Functions validate all data before insertion
- **No Direct Control**: Users cannot directly call these functions or control what gets inserted
- **Automatic Execution**: Trigger functions execute automatically based on already-authorized changes to invoices/expenses/incomes
- **Audit Trail**: Every balance change is logged with complete metadata (who, what, when, why)
- **RLS on Source Tables**: The source tables (invoices, expenses, incomes) have their own RLS policies
- **search_path Protection**: Functions use `SET search_path = public` to prevent schema injection attacks

#### RLS Error Prevention

Without `SECURITY DEFINER` on trigger functions, you would see errors like:
```
Error updating invoice: new row violates row-level security policy for table "account_balances"
```

This occurred because the trigger runs in the user's security context by default, which blocks the INSERT into account_balances. Using `SECURITY DEFINER` allows the trigger to safely insert balance records while maintaining all security controls.

## Troubleshooting

### RLS Policy Violation Errors

If you see errors like:
```
Error updating invoice: new row violates row-level security policy for table "account_balances"
```

This means a trigger function is not properly configured with `SECURITY DEFINER`. Check:

1. **Verify Function Security Settings**:
   ```sql
   SELECT
     p.proname as function_name,
     CASE
       WHEN p.prosecdef THEN 'SECURITY DEFINER'
       ELSE 'SECURITY INVOKER (needs fix)'
     END as security_type
   FROM pg_proc p
   WHERE p.proname IN (
     'record_invoice_balance_change',
     'record_expense_balance_change',
     'record_income_balance_change'
   );
   ```

2. **Expected Result**: All three should show 'SECURITY DEFINER'

3. **Fix**: Re-apply the migration `fix_balance_trigger_functions_security_definer.sql`

### Balance Doesn't Match Expected

1. Check for unprocessed invoices (status = 'pending' or 'sent')
2. Verify no transfers are accidentally affecting balances
3. Review reconciliation history
4. Check balance history for unexpected corrections

### Missing Balance Record

If `get_current_balance()` returns NULL:
- No movements have been recorded for that account yet
- This is normal for new accounts
- Balance will be treated as 0.00 until first movement

### Historical Balance Seems Wrong

Remember: Historical balances are NOT recalculated when old movements are edited. If you see an unexpected historical balance, check:
- Was a correction made after that date?
- Look for change_reason = 'invoice_updated', 'expense_updated', etc.
- The current balance should still be correct

### Invoice Won't Mark as Paid

If updating an invoice to "paid" status fails:
1. Check for RLS errors in the console
2. Verify the invoice has a valid bank_account_id
3. Ensure payment_date is being set (auto-set when status changes to paid)
4. Check that trigger functions use SECURITY DEFINER (see RLS section above)

## Migration Notes

The system was migrated from an UPDATE-based approach to INSERT-based history in:
- Migration: `20260204193101_rebuild_account_balances_as_history_fixed.sql`
- Fixed reconciliation: `fix_reconciliation_function_for_history_table.sql`

All old balance update code was removed and replaced with insert-based triggers.
