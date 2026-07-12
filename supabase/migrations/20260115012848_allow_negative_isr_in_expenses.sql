/*
  # Allow Negative ISR Values in Expenses

  1. Changes
    - Drop the check constraint `expenses_isr_positive` that prevents negative ISR values
    - This allows expenses to have negative ISR values to represent tax withholdings/retentions
  
  2. Reasoning
    - In some jurisdictions, ISR (Income Tax) can be withheld at source, resulting in negative values
    - The negative ISR reduces the total amount paid by the company
    - Formula remains: Total = Subtotal + ISR + IVA (where ISR can be positive or negative)
  
  3. Security
    - No changes to RLS policies
    - Maintains all existing access controls
*/

-- Drop the constraint that prevents negative ISR values
DO $$ 
BEGIN
  IF EXISTS (
    SELECT 1 
    FROM information_schema.table_constraints 
    WHERE constraint_name = 'expenses_isr_positive'
    AND table_name = 'expenses'
  ) THEN
    ALTER TABLE public.expenses DROP CONSTRAINT expenses_isr_positive;
  END IF;
END $$;