/*
  # Fix invoice number padding to 4 digits

  ## Problem
  Invoice numbers were padded to 3 digits (e.g. 2026-001), but since the counter
  has exceeded 999 the format is now inconsistent: old invoices are 2026-001 while
  new ones are 2026-1197. The business has more than 999 invoices per year.

  ## Solution
  Update both number-generation functions to pad to 4 digits (e.g. 2026-0001),
  supporting up to 9999 invoices per year with a consistent format.

  Note: Existing invoice numbers are not changed — they remain as-is. Only new
  invoices going forward will use the 4-digit format.
*/

CREATE OR REPLACE FUNCTION generate_next_invoice_number()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_yr    INTEGER;
  next_counter  INTEGER;
  state_year    INTEGER;
  state_counter INTEGER;
BEGIN
  current_yr := EXTRACT(YEAR FROM NOW())::INTEGER;

  SELECT current_year, current_counter
  INTO state_year, state_counter
  FROM invoice_number_state
  WHERE id = 1
  FOR UPDATE;

  IF NOT FOUND THEN
    INSERT INTO invoice_number_state (id, current_year, current_counter)
    VALUES (1, current_yr, 0);
    state_year    := current_yr;
    state_counter := 0;
  END IF;

  IF state_year <> current_yr THEN
    state_counter := 0;
  END IF;

  next_counter := state_counter + 1;

  UPDATE invoice_number_state
  SET current_year    = current_yr,
      current_counter = next_counter
  WHERE id = 1;

  RETURN current_yr || '-' || LPAD(next_counter::TEXT, 4, '0');
END;
$$;


CREATE OR REPLACE FUNCTION create_invoice_atomic(
  p_order_id              TEXT,
  p_customer_name         TEXT,
  p_customer_email        TEXT,
  p_invoice_summary       TEXT,
  p_subtotal              NUMERIC,
  p_delivery_option_price NUMERIC,
  p_tax_amount            NUMERIC,
  p_delivery_tax_amount   NUMERIC,
  p_total_amount          NUMERIC,
  p_invoice_status        TEXT,
  p_bank_account_id       TEXT,
  p_plan_discount_amount    NUMERIC,
  p_coupon_discount_amount  NUMERIC,
  p_custom_discount_amount  NUMERIC,
  p_payment_date          TIMESTAMPTZ DEFAULT NULL
)
RETURNS SETOF invoices
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_current_yr     INTEGER;
  v_next_counter   INTEGER;
  v_state_year     INTEGER;
  v_state_counter  INTEGER;
  v_invoice_number TEXT;
  v_invoice_id     TEXT;
BEGIN
  v_current_yr := EXTRACT(YEAR FROM NOW())::INTEGER;

  SELECT current_year, current_counter
  INTO v_state_year, v_state_counter
  FROM invoice_number_state
  WHERE id = 1
  FOR UPDATE;

  IF NOT FOUND THEN
    INSERT INTO invoice_number_state (id, current_year, current_counter)
    VALUES (1, v_current_yr, 0);
    v_state_year    := v_current_yr;
    v_state_counter := 0;
  END IF;

  IF v_state_year <> v_current_yr THEN
    v_state_counter := 0;
  END IF;

  v_next_counter := v_state_counter + 1;

  UPDATE invoice_number_state
  SET current_year    = v_current_yr,
      current_counter = v_next_counter
  WHERE id = 1;

  v_invoice_number := v_current_yr || '-' || LPAD(v_next_counter::TEXT, 4, '0');
  v_invoice_id     := 'INV-' || EXTRACT(EPOCH FROM NOW())::BIGINT || '-' || FLOOR(RANDOM() * 1000)::INT;

  RETURN QUERY
  INSERT INTO invoices (
    invoice_id,
    order_id,
    invoice_number,
    invoice_date,
    customer_name,
    customer_email,
    invoice_summary,
    subtotal,
    delivery_option_price,
    tax_amount,
    delivery_tax_amount,
    total_amount,
    invoice_status,
    bank_account_id,
    plan_discount_amount,
    coupon_discount_amount,
    custom_discount_amount,
    payment_date
  ) VALUES (
    v_invoice_id,
    p_order_id,
    v_invoice_number,
    (NOW() AT TIME ZONE 'America/Mexico_City')::DATE,
    p_customer_name,
    p_customer_email,
    p_invoice_summary,
    p_subtotal,
    p_delivery_option_price,
    p_tax_amount,
    p_delivery_tax_amount,
    p_total_amount,
    p_invoice_status,
    p_bank_account_id,
    p_plan_discount_amount,
    p_coupon_discount_amount,
    p_custom_discount_amount,
    p_payment_date
  )
  RETURNING *;
END;
$$;
