/*
  # Add expense_id column to sat_cfdis

  1. Modified Tables
    - `sat_cfdis`
      - Added `expense_id` (text, nullable) - links to the expense created from this CFDI

  2. Notes
    - Allows tracking which CFDIs have already been converted to expenses
    - No foreign key constraint since expense_id is a text-based ID (EX1, EX2, etc.)
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'sat_cfdis' AND column_name = 'expense_id'
  ) THEN
    ALTER TABLE sat_cfdis ADD COLUMN expense_id text;
  END IF;
END $$;
