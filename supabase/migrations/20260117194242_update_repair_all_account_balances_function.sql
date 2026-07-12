/*
  # Update repair_all_account_balances to Exclude Reconciliation Adjustments

  1. Changes
    - Update repair_all_account_balances function to exclude is_reconciliation_adjustment entries
    - Ensures consistency with other balance calculation functions

  2. Security
    - No changes to RLS policies
*/

CREATE OR REPLACE FUNCTION repair_all_account_balances()
RETURNS TABLE (
  account_id text,
  movements_processed integer,
  final_balance numeric(15,2),
  status text
) AS $$
DECLARE
  v_account record;
  v_running_balance numeric(15,2);
  v_movement record;
  v_count integer;
BEGIN
  -- Loop through each bank account
  FOR v_account IN SELECT * FROM bank_accounts ORDER BY account_id LOOP
    -- Start with initial balance
    v_running_balance := COALESCE(v_account.initial_balance, 0);
    v_count := 0;

    -- Process all movements in strict chronological order
    -- EXCLUDING reconciliation adjustments
    FOR v_movement IN (
      SELECT
        'invoice' as source_type,
        id,
        invoice_date as movement_date,
        total_amount as amount,
        created_at
      FROM invoices
      WHERE bank_account_id = v_account.account_id
        AND invoice_status = 'paid'
        AND created_at > v_account.reconciliation_date
      UNION ALL
      SELECT
        'expense' as source_type,
        id,
        expense_date as movement_date,
        -expense_total as amount,
        created_at
      FROM expenses
      WHERE bank_account_id = v_account.account_id
        AND created_at > v_account.reconciliation_date
        AND COALESCE(is_reconciliation_adjustment, false) = false
      UNION ALL
      SELECT
        'income' as source_type,
        id,
        income_date as movement_date,
        income_amount as amount,
        created_at
      FROM incomes
      WHERE bank_account_id = v_account.account_id
        AND created_at > v_account.reconciliation_date
        AND COALESCE(is_reconciliation_adjustment, false) = false
      ORDER BY movement_date ASC, created_at ASC
    ) LOOP
      -- Add this movement's amount to running balance
      v_running_balance := v_running_balance + v_movement.amount;

      -- Update the appropriate table
      IF v_movement.source_type = 'invoice' THEN
        UPDATE invoices
        SET balance_after_movement = v_running_balance
        WHERE id = v_movement.id;
      ELSIF v_movement.source_type = 'expense' THEN
        UPDATE expenses
        SET balance_after_movement = v_running_balance
        WHERE id = v_movement.id;
      ELSIF v_movement.source_type = 'income' THEN
        UPDATE incomes
        SET balance_after_movement = v_running_balance
        WHERE id = v_movement.id;
      END IF;

      v_count := v_count + 1;
    END LOOP;

    -- Return status for this account
    account_id := v_account.account_id;
    movements_processed := v_count;
    final_balance := v_running_balance;
    status := 'success';
    RETURN NEXT;
  END LOOP;

  RETURN;
END;
$$ LANGUAGE plpgsql;
