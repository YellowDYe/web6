/*
  # Add bank_account_id to woocommerce_payment_mappings

  ## Summary
  Adds a `bank_account_id` column to the `woocommerce_payment_mappings` table so each
  WooCommerce payment method can be linked to a specific internal bank account. This is
  required for invoice creation: when an order is imported as "paid", the system needs to
  know which bank account to credit in the account_balances ledger.

  ## Changes
  - `woocommerce_payment_mappings`
    - New column: `bank_account_id` (text, nullable, FK → bank_accounts.account_id)
    - Nullable so existing mappings are not broken; unmapped methods cause the invoice to
      be created as "draft" instead of "paid".
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'woocommerce_payment_mappings' AND column_name = 'bank_account_id'
  ) THEN
    ALTER TABLE woocommerce_payment_mappings
      ADD COLUMN bank_account_id TEXT REFERENCES bank_accounts(account_id);
  END IF;
END $$;
