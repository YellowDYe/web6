ALTER TABLE mercado_pago_rules
  ADD COLUMN IF NOT EXISTS amount_filter numeric(12,2);
