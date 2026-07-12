/*
  # Add rule_action column to gmail_invoice_rules

  1. Modified Tables
    - `gmail_invoice_rules`
      - Added `rule_action` (text, NOT NULL, default 'classify')
        - 'classify': pre-fill concept, supplier, bank account on matching emails (existing behavior)
        - 'discard': automatically reject matching emails during sync

  2. Notes
    - Default of 'classify' ensures all existing rules continue working unchanged
    - CHECK constraint limits values to 'classify' and 'discard'
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'gmail_invoice_rules' AND column_name = 'rule_action'
  ) THEN
    ALTER TABLE gmail_invoice_rules
      ADD COLUMN rule_action text NOT NULL DEFAULT 'classify';

    ALTER TABLE gmail_invoice_rules
      ADD CONSTRAINT gmail_invoice_rules_action_check
      CHECK (rule_action IN ('classify', 'discard'));
  END IF;
END $$;
