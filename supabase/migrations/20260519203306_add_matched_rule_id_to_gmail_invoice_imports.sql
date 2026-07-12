/*
  # Add matched rule reference to Gmail invoice imports

  1. Modified Tables
    - `gmail_invoice_imports`
      - Added `matched_rule_id` (uuid, nullable) - FK to gmail_invoice_rules
      - This allows tracking which rule was applied during sync

  2. Important Notes
    - Existing records will have NULL for matched_rule_id (no data loss)
    - The FK constraint enables cleanup if rules are deleted
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'gmail_invoice_imports' AND column_name = 'matched_rule_id'
  ) THEN
    ALTER TABLE gmail_invoice_imports
      ADD COLUMN matched_rule_id uuid REFERENCES gmail_invoice_rules(id) ON DELETE SET NULL;
  END IF;
END $$;
