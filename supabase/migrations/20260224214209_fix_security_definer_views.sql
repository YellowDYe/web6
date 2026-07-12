/*
  # Fix Security Definer Views

  Recreates all SECURITY DEFINER views as SECURITY INVOKER.
  SECURITY DEFINER views run with the privileges of the view creator,
  which can bypass RLS. SECURITY INVOKER views run with the caller's
  privileges and respect RLS on the underlying tables.

  Views fixed:
  - invitation_system_stats
  - customer_restriction_ingredients
  - bank_account_movements
  - v_pending_password_changes
  - current_account_balances
*/

-- Drop and recreate each view with SECURITY INVOKER

CREATE OR REPLACE VIEW public.invitation_system_stats
  WITH (security_invoker = true)
AS
  SELECT
    count(*) FILTER (WHERE accepted_at IS NULL AND expires_at > now()) AS pending_invitations,
    count(*) FILTER (WHERE accepted_at IS NULL AND expires_at <= now()) AS expired_invitations,
    count(*) FILTER (WHERE accepted_at IS NOT NULL) AS accepted_invitations,
    count(*) FILTER (WHERE created_at > (now() - '7 days'::interval)) AS invitations_last_7_days,
    count(*) FILTER (WHERE accepted_at > (now() - '7 days'::interval)) AS accepted_last_7_days,
    round(
      (100.0 * count(*) FILTER (WHERE accepted_at IS NOT NULL)::numeric)
      / NULLIF(count(*), 0)::numeric,
      2
    ) AS acceptance_rate_percent
  FROM public.user_invitations;

CREATE OR REPLACE VIEW public.customer_restriction_ingredients
  WITH (security_invoker = true)
AS
  SELECT
    i.id,
    i.ingredient_id,
    i.ingredient_name,
    i.ingredient_restriction,
    i.ingredient_spicy,
    ic.ingredient_category AS category_name
  FROM public.ingredients i
  LEFT JOIN public.ingredient_categories ic ON i.ingredient_category_id = ic.ingredient_category_id
  WHERE i.ingredient_restriction = true OR i.ingredient_spicy = true
  ORDER BY i.ingredient_name;

CREATE OR REPLACE VIEW public.bank_account_movements
  WITH (security_invoker = true)
AS
  SELECT
    i.id::text AS movement_id,
    i.bank_account_id,
    COALESCE(i.payment_date, i.invoice_date::timestamp with time zone) AS date,
    ('Factura ' || i.invoice_id || ' - ' || i.customer_name) AS description,
    i.total_amount AS amount,
    'income'::text AS type,
    'invoice'::text AS source_type,
    i.invoice_id AS source_id,
    i.created_at
  FROM public.invoices i
  WHERE i.invoice_status = 'paid' AND i.bank_account_id IS NOT NULL
UNION ALL
  SELECT
    e.id::text AS movement_id,
    e.bank_account_id,
    e.expense_date AS date,
    e.expense_name AS description,
    e.expense_total AS amount,
    'expense'::text AS type,
    'expense'::text AS source_type,
    e.expense_id AS source_id,
    e.created_at
  FROM public.expenses e
  WHERE e.bank_account_id IS NOT NULL
    AND (e.is_transfer = false OR e.is_transfer IS NULL)
    AND (e.is_reconciliation_adjustment = false OR e.is_reconciliation_adjustment IS NULL)
UNION ALL
  SELECT
    inc.id::text AS movement_id,
    inc.bank_account_id,
    COALESCE(inc.payment_date, inc.income_date) AS date,
    inc.income_description AS description,
    inc.income_amount AS amount,
    'income'::text AS type,
    'income'::text AS source_type,
    inc.income_id AS source_id,
    inc.created_at
  FROM public.incomes inc
  WHERE inc.bank_account_id IS NOT NULL
    AND (inc.is_transfer = false OR inc.is_transfer IS NULL)
    AND (inc.is_reconciliation_adjustment = false OR inc.is_reconciliation_adjustment IS NULL)
UNION ALL
  SELECT
    t.id::text AS movement_id,
    t.source_account_id AS bank_account_id,
    t.transfer_date::timestamp with time zone AS date,
    ('Transferencia a ' || COALESCE(ba_to.account_name, 'Cuenta Desconocida')) AS description,
    t.amount,
    'expense'::text AS type,
    'transfer_out'::text AS source_type,
    t.transfer_id AS source_id,
    t.created_at
  FROM public.bank_account_transfers t
  LEFT JOIN public.bank_accounts ba_to ON ba_to.account_id = t.destination_account_id
UNION ALL
  SELECT
    t.id::text AS movement_id,
    t.destination_account_id AS bank_account_id,
    t.transfer_date::timestamp with time zone AS date,
    ('Transferencia de ' || COALESCE(ba_from.account_name, 'Cuenta Desconocida')) AS description,
    t.amount,
    'income'::text AS type,
    'transfer_in'::text AS source_type,
    t.transfer_id AS source_id,
    t.created_at
  FROM public.bank_account_transfers t
  LEFT JOIN public.bank_accounts ba_from ON ba_from.account_id = t.source_account_id
  ORDER BY 3 DESC, 9 DESC;

CREATE OR REPLACE VIEW public.v_pending_password_changes
  WITH (security_invoker = true)
AS
  SELECT
    u.user_id,
    u.email,
    u.full_name,
    u.role_id,
    r.role_name,
    u.created_at,
    u.last_login,
    CASE
      WHEN u.last_login IS NULL THEN 'Never logged in'
      ELSE 'Logged in but password not changed'
    END AS status,
    u.password_change_required,
    ppc.created_at AS password_reset_requested_at
  FROM public.app_users u
  LEFT JOIN public.user_roles r ON u.role_id = r.role_id
  LEFT JOIN public.pending_password_changes ppc ON u.email = ppc.email
  WHERE u.password_change_required = true AND u.is_active = true
  ORDER BY u.created_at DESC;

CREATE OR REPLACE VIEW public.current_account_balances
  WITH (security_invoker = true)
AS
  SELECT DISTINCT ON (account_id)
    account_id,
    new_balance AS current_balance,
    created_at AS updated_at,
    movement_id,
    movement_table,
    movement_date,
    change_reason
  FROM public.account_balances
  ORDER BY account_id, created_at DESC;
