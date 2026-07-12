-- Fix: The substitution CFDI (jB2qiRmKOqzHAnKQKnGaRw2) was created successfully but 
-- the old cancelCfdiWithSubstitution code overwrote the invoice status to 'cancelled'.
-- The CFDI itself is active in Facturama. Restoring the correct status.
UPDATE invoices 
SET facturama_cfdi_status = 'active' 
WHERE id = '6b543410-cf3d-4a1d-9701-6055f113bf3f' 
  AND facturama_cfdi_id = 'jB2qiRmKOqzHAnKQKnGaRw2';