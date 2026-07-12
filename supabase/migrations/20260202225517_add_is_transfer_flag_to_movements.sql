/*
  # Add is_transfer flag to expenses and incomes
  
  1. Changes
    - Add `is_transfer` boolean column to `expenses` table with default false
    - Add `is_transfer` boolean column to `incomes` table with default false
  
  2. Purpose
    - Allows us to identify transfers that were historically created as expense/income pairs
    - These transfers should not trigger balance calculations as they are handled separately
*/

-- Add is_transfer flag to expenses table
ALTER TABLE expenses 
ADD COLUMN IF NOT EXISTS is_transfer boolean DEFAULT false;

-- Add is_transfer flag to incomes table
ALTER TABLE incomes 
ADD COLUMN IF NOT EXISTS is_transfer boolean DEFAULT false;

-- Add indexes for faster filtering
CREATE INDEX IF NOT EXISTS idx_expenses_is_transfer ON expenses(is_transfer) WHERE is_transfer = true;
CREATE INDEX IF NOT EXISTS idx_incomes_is_transfer ON incomes(is_transfer) WHERE is_transfer = true;

-- Mark existing transfers in expenses and incomes
-- Look for expenses with expense_concept_id that matches the 'Transferencia' concept
UPDATE expenses 
SET is_transfer = true 
WHERE expense_concept_id IN (
  SELECT expense_concept_id 
  FROM expense_concepts 
  WHERE LOWER(expense_concept_name) LIKE '%transfer%'
);

UPDATE incomes 
SET is_transfer = true 
WHERE income_description ILIKE '%transfer%' OR income_description ILIKE '%transferencia%';
