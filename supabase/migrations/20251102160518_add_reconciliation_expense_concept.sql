/*
  # Add Reconciliation Expense Concept

  1. New Data
    - Inserts a new expense concept called "Conciliación"
    - This concept will be used specifically for bank account reconciliation adjustments (negative adjustments)
    - Description explains this is for balance reconciliation adjustments

  2. Important Notes
    - This is a system concept that should not be deleted
    - Used to track balance adjustments when reconciling accounts
    - Will be used as the expense concept when a reconciliation results in a negative adjustment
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
    WHERE expense_concept_name = 'Conciliación'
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
      'Conciliación',
      'Concepto utilizado para registrar ajustes negativos de saldo durante la conciliación de cuentas bancarias. Representa una corrección a la baja del balance de la cuenta.'
    );
  END IF;
END $$;
