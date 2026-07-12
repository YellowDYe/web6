/*
  # Fix PayPal Invoice Bank Account Assignment
  
  1. Problem
    - 12 paid PayPal invoices assigned to wrong bank accounts
    - 11 assigned to BA1 (Santander) instead of BA4 (PayPal)
    - 1 assigned to BA2 (Mercado Pago) instead of BA4 (PayPal)
    - Causes incorrect balance tracking
  
  2. Solution
    - Update all paid invoices with paypal_invoice_id to use BA4 (PayPal)
    - Triggers will automatically adjust account balances
  
  3. Changes
    - Set bank_account_id = 'BA4' for PayPal invoices
    - Only affects paid invoices with paypal_invoice_id
*/

-- Fix PayPal invoices assigned to wrong bank accounts
UPDATE invoices
SET bank_account_id = 'BA4'
WHERE paypal_invoice_id IS NOT NULL 
  AND invoice_status = 'paid'
  AND bank_account_id != 'BA4';
