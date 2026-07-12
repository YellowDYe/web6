/*
  # Fix Invoice Payment Dates - Timezone Correction

  ## Problem
  483 paid invoices have payment_date set to UTC date instead of Mexico City date.
  This causes movements to be processed in wrong chronological order.

  ## Fix
  Update payment_date to match the Mexico City timezone date from created_at
*/

UPDATE invoices
SET payment_date = to_char(created_at AT TIME ZONE 'America/Mexico_City', 'YYYY-MM-DD')::date
WHERE invoice_status = 'paid'
  AND payment_date IS NOT NULL
  AND bank_account_id IS NOT NULL
  AND payment_date::text != to_char(created_at AT TIME ZONE 'America/Mexico_City', 'YYYY-MM-DD');
