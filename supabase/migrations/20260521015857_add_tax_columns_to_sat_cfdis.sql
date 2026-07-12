/*
  # Add tax breakdown columns to sat_cfdis

  1. Modified Tables
    - `sat_cfdis`
      - Added `iva_trasladado` (numeric, nullable) - IVA tax transferred (code 002)
      - Added `isr_retenido` (numeric, nullable) - ISR tax withheld (code 001)
      - Added `iva_retenido` (numeric, nullable) - IVA tax withheld (code 002)
      - Added `ieps_trasladado` (numeric, nullable) - IEPS tax transferred (code 003)

  2. Notes
    - These values are parsed from the cfdi:Impuestos node in the XML
    - Allows accurate tax pre-filling when creating expenses from CFDIs
    - Impuesto codes: 001=ISR, 002=IVA, 003=IEPS
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'sat_cfdis' AND column_name = 'iva_trasladado'
  ) THEN
    ALTER TABLE sat_cfdis ADD COLUMN iva_trasladado numeric;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'sat_cfdis' AND column_name = 'isr_retenido'
  ) THEN
    ALTER TABLE sat_cfdis ADD COLUMN isr_retenido numeric;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'sat_cfdis' AND column_name = 'iva_retenido'
  ) THEN
    ALTER TABLE sat_cfdis ADD COLUMN iva_retenido numeric;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'sat_cfdis' AND column_name = 'ieps_trasladado'
  ) THEN
    ALTER TABLE sat_cfdis ADD COLUMN ieps_trasladado numeric;
  END IF;
END $$;
