/*
  # Create Banxico API Configuration Table

  1. New Tables
    - `banxico_config`
      - `id` (uuid, primary key)
      - `api_token` (text) - Banxico SIE API token for fetching exchange rates
      - `is_active` (boolean) - Whether the integration is enabled
      - `created_at` / `updated_at` (timestamptz)

  2. Notes
    - Only one row should exist (singleton config pattern)
    - Token is obtained from https://www.banxico.org.mx/SieAPIRest/service/v1/token
    - Used by the exchange-rate edge function to fetch USD/MXN FIX rate
    - If not configured, the system falls back to Frankfurter API (ECB data)

  3. Security
    - Enable RLS on table
    - Admin and Manager access only
*/

CREATE TABLE IF NOT EXISTS banxico_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  api_token text NOT NULL DEFAULT '',
  is_active boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE banxico_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin and Manager can view banxico_config"
  ON banxico_config FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
      AND app_users.role_id IN ('ADMIN', 'MANAGER')
      AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin and Manager can insert banxico_config"
  ON banxico_config FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
      AND app_users.role_id IN ('ADMIN', 'MANAGER')
      AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin and Manager can update banxico_config"
  ON banxico_config FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
      AND app_users.role_id IN ('ADMIN', 'MANAGER')
      AND app_users.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
      AND app_users.role_id IN ('ADMIN', 'MANAGER')
      AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin and Manager can delete banxico_config"
  ON banxico_config FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
      AND app_users.role_id IN ('ADMIN', 'MANAGER')
      AND app_users.is_active = true
    )
  );
