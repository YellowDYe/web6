/*
  # Fix Multiple Permissive SELECT Policies on referral_codes

  ## Summary
  The referral_codes table has two SELECT policies for authenticated users:
  - "Anyone can view active referral codes" (anon + authenticated, active only)
  - "Customers can view own referral codes" (authenticated, own codes)

  Both apply to authenticated users, creating multiple permissive SELECT policies.
  The fix merges them into one SELECT policy for authenticated with OR logic,
  while keeping a separate narrow policy for anon users.

  ## Changes
  - Drop both overlapping SELECT policies
  - Create: "Anon can view active referral codes" (anon only, is_active = true)
  - Create: "Authenticated users can view referral codes" (authenticated, own OR active OR app_user)
*/

DROP POLICY IF EXISTS "Anyone can view active referral codes" ON public.referral_codes;
DROP POLICY IF EXISTS "Customers can view own referral codes" ON public.referral_codes;

CREATE POLICY "Anon can view active referral codes"
  ON public.referral_codes FOR SELECT TO anon
  USING (is_active = true);

CREATE POLICY "Authenticated users can view referral codes"
  ON public.referral_codes FOR SELECT TO authenticated
  USING (
    (is_active = true)
    OR
    (EXISTS (
      SELECT 1 FROM customers c
      WHERE c.id = referral_codes.customer_id
        AND c.auth_user_id = (SELECT auth.uid())
    ))
    OR
    (EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
    ))
  );
