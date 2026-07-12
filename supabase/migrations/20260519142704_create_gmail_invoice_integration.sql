/*
  # Gmail Invoice Integration

  1. New Tables
    - `gmail_config`
      - `id` (uuid, primary key)
      - `client_id` (text) - Google OAuth2 client ID
      - `client_secret` (text) - Google OAuth2 client secret
      - `refresh_token` (text) - OAuth2 refresh token for persistent access
      - `access_token` (text) - Current OAuth2 access token
      - `token_expiry` (timestamptz) - When the access token expires
      - `connected_email` (text) - Gmail address connected
      - `is_active` (boolean) - Whether integration is enabled
      - `last_sync_at` (timestamptz) - Last successful sync timestamp
      - `sync_label` (text) - Gmail label to scan (default: INBOX)
      - `created_at` / `updated_at` (timestamptz)

    - `gmail_invoice_imports`
      - `id` (uuid, primary key)
      - `import_id` (text, unique) - Sequential ID (GII1, GII2, etc.)
      - `gmail_message_id` (text, unique) - Gmail message ID to prevent duplicates
      - `gmail_thread_id` (text) - Gmail thread ID
      - `from_email` (text) - Sender email address
      - `from_name` (text) - Sender display name
      - `subject` (text) - Email subject line
      - `received_at` (timestamptz) - When the email was received
      - `source_type` (text) - Where data was extracted from: 'body', 'pdf', 'xml'
      - `status` (text) - Processing status: 'pending', 'approved', 'rejected', 'error'
      - `extracted_data` (jsonb) - Parsed invoice data
      - `expense_id` (text, nullable) - Link to created expense
      - `rejection_reason` (text, nullable) - Why it was rejected
      - `raw_body_preview` (text, nullable) - Truncated email body for preview
      - `attachment_filename` (text, nullable) - Name of the processed attachment
      - `created_at` / `updated_at` (timestamptz)

    - `gmail_invoice_rules`
      - `id` (uuid, primary key)
      - `rule_name` (text) - Human-readable rule name
      - `sender_email_pattern` (text) - Pattern to match sender (e.g., "*@telmex.com")
      - `subject_pattern` (text, nullable) - Pattern to match subject
      - `expense_concept_id` (text, nullable) - Default concept for matching emails
      - `supplier_id` (text, nullable) - Default supplier for matching emails
      - `bank_account_id` (text, nullable) - Default bank account
      - `is_active` (boolean, default true)
      - `created_at` / `updated_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Admin/Manager only access policies
*/

-- Gmail Config Table
CREATE TABLE IF NOT EXISTS gmail_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id text NOT NULL DEFAULT '',
  client_secret text NOT NULL DEFAULT '',
  refresh_token text NOT NULL DEFAULT '',
  access_token text NOT NULL DEFAULT '',
  token_expiry timestamptz,
  connected_email text NOT NULL DEFAULT '',
  is_active boolean NOT NULL DEFAULT false,
  last_sync_at timestamptz,
  sync_label text NOT NULL DEFAULT 'INBOX',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE gmail_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin and Manager can view gmail_config"
  ON gmail_config FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
      AND app_users.role_id IN ('ADMIN', 'MANAGER')
      AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin and Manager can insert gmail_config"
  ON gmail_config FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
      AND app_users.role_id IN ('ADMIN', 'MANAGER')
      AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin and Manager can update gmail_config"
  ON gmail_config FOR UPDATE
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

CREATE POLICY "Admin and Manager can delete gmail_config"
  ON gmail_config FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
      AND app_users.role_id IN ('ADMIN', 'MANAGER')
      AND app_users.is_active = true
    )
  );

-- Gmail Invoice Imports Table
CREATE TABLE IF NOT EXISTS gmail_invoice_imports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  import_id text UNIQUE NOT NULL,
  gmail_message_id text UNIQUE NOT NULL,
  gmail_thread_id text,
  from_email text NOT NULL DEFAULT '',
  from_name text NOT NULL DEFAULT '',
  subject text NOT NULL DEFAULT '',
  received_at timestamptz NOT NULL DEFAULT now(),
  source_type text NOT NULL DEFAULT 'body',
  status text NOT NULL DEFAULT 'pending',
  extracted_data jsonb NOT NULL DEFAULT '{}',
  expense_id text,
  rejection_reason text,
  raw_body_preview text,
  attachment_filename text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT gmail_invoice_imports_status_check CHECK (status IN ('pending', 'approved', 'rejected', 'error')),
  CONSTRAINT gmail_invoice_imports_source_type_check CHECK (source_type IN ('body', 'pdf', 'xml'))
);

ALTER TABLE gmail_invoice_imports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin and Manager can view gmail_invoice_imports"
  ON gmail_invoice_imports FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
      AND app_users.role_id IN ('ADMIN', 'MANAGER')
      AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin and Manager can insert gmail_invoice_imports"
  ON gmail_invoice_imports FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
      AND app_users.role_id IN ('ADMIN', 'MANAGER')
      AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin and Manager can update gmail_invoice_imports"
  ON gmail_invoice_imports FOR UPDATE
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

CREATE POLICY "Admin and Manager can delete gmail_invoice_imports"
  ON gmail_invoice_imports FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
      AND app_users.role_id IN ('ADMIN', 'MANAGER')
      AND app_users.is_active = true
    )
  );

-- Gmail Invoice Rules Table
CREATE TABLE IF NOT EXISTS gmail_invoice_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_name text NOT NULL DEFAULT '',
  sender_email_pattern text NOT NULL DEFAULT '',
  subject_pattern text,
  expense_concept_id text,
  supplier_id text,
  bank_account_id text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE gmail_invoice_rules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin and Manager can view gmail_invoice_rules"
  ON gmail_invoice_rules FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
      AND app_users.role_id IN ('ADMIN', 'MANAGER')
      AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin and Manager can insert gmail_invoice_rules"
  ON gmail_invoice_rules FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
      AND app_users.role_id IN ('ADMIN', 'MANAGER')
      AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin and Manager can update gmail_invoice_rules"
  ON gmail_invoice_rules FOR UPDATE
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

CREATE POLICY "Admin and Manager can delete gmail_invoice_rules"
  ON gmail_invoice_rules FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE app_users.auth_user_id = auth.uid()
      AND app_users.role_id IN ('ADMIN', 'MANAGER')
      AND app_users.is_active = true
    )
  );

-- Indexes
CREATE INDEX IF NOT EXISTS idx_gmail_invoice_imports_status ON gmail_invoice_imports(status);
CREATE INDEX IF NOT EXISTS idx_gmail_invoice_imports_gmail_message_id ON gmail_invoice_imports(gmail_message_id);
CREATE INDEX IF NOT EXISTS idx_gmail_invoice_imports_expense_id ON gmail_invoice_imports(expense_id);
CREATE INDEX IF NOT EXISTS idx_gmail_invoice_rules_sender_pattern ON gmail_invoice_rules(sender_email_pattern);
