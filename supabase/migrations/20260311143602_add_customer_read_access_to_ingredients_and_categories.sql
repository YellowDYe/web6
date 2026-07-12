/*
  # Allow customers to read ingredients and ingredient categories

  ## Problem
  The customer-facing shop displays dietary restriction names on the account profile page.
  Restriction IDs (e.g. "IG182", "IC2") are looked up against the `ingredients` and
  `ingredient_categories` tables. However, the existing SELECT policies on both tables
  only permit `app_users` (admin staff), so customer-authenticated users receive empty
  results and the raw IDs are displayed instead of names.

  ## Changes
  - Add SELECT policy on `ingredients` for authenticated customers
  - Add SELECT policy on `ingredient_categories` for authenticated customers

  ## Security
  - Read-only access (SELECT only)
  - Restricted to `authenticated` role
  - Customers can only read, not insert/update/delete
*/

CREATE POLICY "Customers can view ingredients"
  ON ingredients
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM customers
      WHERE customers.auth_user_id = auth.uid()
    )
  );

CREATE POLICY "Customers can view ingredient categories"
  ON ingredient_categories
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM customers
      WHERE customers.auth_user_id = auth.uid()
    )
  );
