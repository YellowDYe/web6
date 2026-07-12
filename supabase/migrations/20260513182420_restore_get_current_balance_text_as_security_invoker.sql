
/*
  # Restore get_current_balance(text) as SECURITY INVOKER

  The previous security migration dropped get_current_balance(text) because it was
  SECURITY DEFINER. However, the expense_balance_history_trigger (and similar triggers
  on incomes/transfers) calls get_current_balance(bank_account_id) where bank_account_id
  is a text column (e.g. 'BA1').

  The account_balances table uses account_id text (not uuid), so the text overload is
  the correct one for all trigger use. The uuid overload was a parallel schema version.

  Fix: Recreate get_current_balance(text) as SECURITY INVOKER — it only reads
  account_balances in the public schema, so SECURITY DEFINER is not needed.
  Trigger functions are already SECURITY DEFINER themselves, so they can call
  SECURITY INVOKER helpers without issue.

  This does NOT re-introduce any scanner warnings since SECURITY INVOKER functions
  are not flagged by the "Public/Signed-In Users Can Execute SECURITY DEFINER" check.
*/

CREATE OR REPLACE FUNCTION public.get_current_balance(p_account_id text)
RETURNS numeric
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_balance numeric;
BEGIN
  SELECT new_balance INTO v_balance
  FROM account_balances
  WHERE account_id = p_account_id
  ORDER BY created_at DESC
  LIMIT 1;
  RETURN COALESCE(v_balance, 0);
END;
$$;

-- Revoke from PUBLIC to prevent anon access, grant only to authenticated + service_role
-- (service_role is needed because triggers run under the function owner context)
REVOKE ALL ON FUNCTION public.get_current_balance(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_current_balance(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_current_balance(text) TO service_role;
