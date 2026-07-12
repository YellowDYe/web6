/*
  # Fix Expense Dates - Timezone Correction

  ## Problem
  99 expenses have expense_date set to UTC date instead of Mexico City date.
  This causes movements to be processed in wrong chronological order.

  ## Fix
  Update expense_date to match the Mexico City timezone date from created_at
*/

UPDATE expenses
SET expense_date = to_char(created_at AT TIME ZONE 'America/Mexico_City', 'YYYY-MM-DD')::date
WHERE bank_account_id IS NOT NULL
  AND expense_date::text != to_char(created_at AT TIME ZONE 'America/Mexico_City', 'YYYY-MM-DD');
