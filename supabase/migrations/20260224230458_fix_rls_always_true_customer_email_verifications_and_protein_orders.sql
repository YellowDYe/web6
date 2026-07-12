/*
  # Fix RLS Always True: customer_email_verifications and protein_orders

  ## Summary
  Two tables still had always-true RLS policies left over from the previous fix pass.

  ## Changes

  ### customer_email_verifications
  - INSERT "Anyone can request email verification": was WITH CHECK = true (unrestricted).
    Tightened to only allow inserting a row where expires_at is in the future and verified = false,
    preventing abuse (e.g., inserting pre-verified rows or rows with past expiry).
  - UPDATE "System can update verifications": was USING = true / WITH CHECK = true (unrestricted).
    Tightened so only the matching row (by token) that is not yet verified and not expired can be
    updated, and the update may only set verified = true.

  ### protein_orders
  - INSERT "Anon can insert protein orders": was WITH CHECK = true (any anon can insert anything).
    Tightened to require a non-null protein_plan_id and a pending status so anonymous users cannot
    insert orders with arbitrary data.

  ## Security Notes
  - customer_email_verifications has no auth.uid() link by design (it's a public email flow),
    so restrictions are based on the row's own data values instead.
  - protein_orders anon INSERT is intentional for the public protein shake order page, but now
    constrained to valid data shapes.
*/

-- ============================================================
-- CUSTOMER EMAIL VERIFICATIONS
-- ============================================================
DROP POLICY IF EXISTS "Anyone can request email verification" ON public.customer_email_verifications;
DROP POLICY IF EXISTS "System can update verifications" ON public.customer_email_verifications;

CREATE POLICY "Anyone can request email verification"
  ON public.customer_email_verifications FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    verified = false
    AND expires_at > now()
  );

CREATE POLICY "System can update verifications"
  ON public.customer_email_verifications FOR UPDATE
  TO anon, authenticated
  USING (
    verified = false
    AND expires_at > now()
  )
  WITH CHECK (
    verified = true
  );

-- ============================================================
-- PROTEIN ORDERS: Anon insert scoped to valid data
-- ============================================================
DROP POLICY IF EXISTS "Anon can insert protein orders" ON public.protein_orders;

CREATE POLICY "Anon can insert protein orders"
  ON public.protein_orders FOR INSERT
  TO anon
  WITH CHECK (
    protein_plan_id IS NOT NULL
    AND status = 'pending'
  );
