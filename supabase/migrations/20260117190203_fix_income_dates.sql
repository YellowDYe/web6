/*
  # Fix Income Dates - Timezone Correction

  ## Problem
  24 incomes have income_date set to UTC date instead of Mexico City date.
  This causes movements to be processed in wrong chronological order.

  ## Fix
  Update income_date to match the Mexico City timezone date from created_at
*/

UPDATE incomes
SET income_date = to_char(created_at AT TIME ZONE 'America/Mexico_City', 'YYYY-MM-DD')::date
WHERE bank_account_id IS NOT NULL
  AND income_date::text != to_char(created_at AT TIME ZONE 'America/Mexico_City', 'YYYY-MM-DD');
