/*
  # Add Transfer Expense Concept
  
  1. New Data
    - Inserts a new expense concept called "Transferencia entre cuentas"
    - This concept will be used specifically for bank account transfers
    - Description explains this is for inter-account transfers
  
  2. Important Notes
    - This is a system concept that should not be deleted
    - Used to track money movement between bank accounts
    - Will be used as the expense concept when money is transferred out of an account
*/

DO $$
DECLARE
  v_concept_id TEXT;
  v_max_num INTEGER;
  v_exists BOOLEAN;
BEGIN
  -- Check if concept already exists
  SELECT EXISTS(
    SELECT 1 FROM expense_concepts 
    WHERE expense_concept_name = 'Transferencia entre cuentas'
  ) INTO v_exists;
  
  -- Only insert if it doesn't exist
  IF NOT v_exists THEN
    -- Get the maximum concept number
    SELECT COALESCE(MAX(CAST(SUBSTRING(expense_concept_id FROM 3) AS INTEGER)), 0)
    INTO v_max_num
    FROM expense_concepts
    WHERE expense_concept_id ~ '^EC[0-9]+$';
    
    -- Generate new concept ID
    v_concept_id := 'EC' || (v_max_num + 1)::TEXT;
    
    -- Insert the concept
    INSERT INTO expense_concepts (
      expense_concept_id,
      expense_concept_name,
      expense_concept_description
    )
    VALUES (
      v_concept_id,
      'Transferencia entre cuentas',
      'Concepto utilizado para registrar transferencias de dinero entre cuentas bancarias. Representa la salida de fondos de la cuenta de origen.'
    );
  END IF;
END $$;