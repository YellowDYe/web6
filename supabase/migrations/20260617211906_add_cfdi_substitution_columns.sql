/*
  # Add CFDI substitution/cancellation tracking columns

  Adds columns to support CFDI corrections (substitutions) and cancellation motives:
  - `related_cfdi_uuid` — the UUID of the CFDI being substituted
  - `relation_type` — SAT relation type code (e.g. '04' for substitution)
  - `cancellation_motive` — SAT cancellation motive ('01' with replacement, '02' without)
*/

ALTER TABLE cfdis ADD COLUMN IF NOT EXISTS related_cfdi_uuid text;
ALTER TABLE cfdis ADD COLUMN IF NOT EXISTS relation_type text;
ALTER TABLE cfdis ADD COLUMN IF NOT EXISTS cancellation_motive text;

CREATE INDEX IF NOT EXISTS idx_cfdis_related_cfdi_uuid ON cfdis(related_cfdi_uuid);
