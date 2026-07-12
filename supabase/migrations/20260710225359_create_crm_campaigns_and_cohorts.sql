/*
  # Create CRM Module Tables

  ## Overview
  Creates the foundational tables for the CRM campaign system, enabling
  configurable message campaigns sent to customer cohorts based on order week filters.

  ## New Tables

  ### `crm_cohorts`
  Stores reusable customer segment definitions based on order week inclusion/exclusion rules.
  - `id` (uuid, primary key)
  - `name` (text, not null) - Human-readable cohort name
  - `description` (text) - Optional description of the cohort purpose
  - `filter_rules` (jsonb, not null) - JSONB with `include_weeks` and `exclude_weeks` arrays
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### `crm_campaigns`
  Stores campaign configurations including channel, template, and target cohort.
  - `id` (uuid, primary key)
  - `name` (text, not null) - Campaign name
  - `description` (text) - Optional description
  - `channel` (text, not null) - Channel type: 'manychat', 'mailchimp', 'mailgun'
  - `channel_config` (jsonb, not null) - Channel-specific config (e.g. flow_ns for ManyChat)
  - `cohort_id` (uuid, FK to crm_cohorts) - Optional saved cohort reference
  - `inline_filter_rules` (jsonb) - Inline filter rules if no saved cohort is used
  - `status` (text, default 'draft') - Campaign status: draft, active, completed, archived
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### `crm_campaign_executions`
  Tracks each time a campaign is sent, with aggregate results.
  - `id` (uuid, primary key)
  - `campaign_id` (uuid, FK to crm_campaigns, not null)
  - `started_at` (timestamptz)
  - `completed_at` (timestamptz)
  - `total_recipients` (integer, default 0)
  - `successful` (integer, default 0)
  - `failed` (integer, default 0)
  - `not_found` (integer, default 0)
  - `status` (text, default 'pending') - pending, running, completed, failed

  ### `crm_campaign_recipients`
  Logs individual send results for each recipient in an execution.
  - `id` (uuid, primary key)
  - `execution_id` (uuid, FK to crm_campaign_executions, not null)
  - `customer_id` (text, not null) - Customer ID from customers table
  - `customer_name` (text) - Denormalized for display
  - `customer_phone` (text) - Phone used for matching
  - `manychat_subscriber_id` (text) - ManyChat subscriber ID if found
  - `status` (text, default 'pending') - pending, success, failed, not_found
  - `error_message` (text) - Error details if failed
  - `sent_at` (timestamptz) - When the message was sent

  ## Security
  - RLS enabled on all tables
  - Full CRUD for authenticated users (admin app, role-based access via frontend)

  ## Indexes
  - campaign_id on executions
  - execution_id on recipients
  - cohort_id on campaigns
*/

-- Cohorts table
CREATE TABLE IF NOT EXISTS crm_cohorts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  filter_rules jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE crm_cohorts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "authenticated_select_crm_cohorts" ON crm_cohorts;
CREATE POLICY "authenticated_select_crm_cohorts" ON crm_cohorts FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "authenticated_insert_crm_cohorts" ON crm_cohorts;
CREATE POLICY "authenticated_insert_crm_cohorts" ON crm_cohorts FOR INSERT
  TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "authenticated_update_crm_cohorts" ON crm_cohorts;
CREATE POLICY "authenticated_update_crm_cohorts" ON crm_cohorts FOR UPDATE
  TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "authenticated_delete_crm_cohorts" ON crm_cohorts;
CREATE POLICY "authenticated_delete_crm_cohorts" ON crm_cohorts FOR DELETE
  TO authenticated USING (true);

-- Campaigns table
CREATE TABLE IF NOT EXISTS crm_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  channel text NOT NULL DEFAULT 'manychat',
  channel_config jsonb NOT NULL DEFAULT '{}',
  cohort_id uuid REFERENCES crm_cohorts(id) ON DELETE SET NULL,
  inline_filter_rules jsonb,
  status text NOT NULL DEFAULT 'draft',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE crm_campaigns ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "authenticated_select_crm_campaigns" ON crm_campaigns;
CREATE POLICY "authenticated_select_crm_campaigns" ON crm_campaigns FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "authenticated_insert_crm_campaigns" ON crm_campaigns;
CREATE POLICY "authenticated_insert_crm_campaigns" ON crm_campaigns FOR INSERT
  TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "authenticated_update_crm_campaigns" ON crm_campaigns;
CREATE POLICY "authenticated_update_crm_campaigns" ON crm_campaigns FOR UPDATE
  TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "authenticated_delete_crm_campaigns" ON crm_campaigns;
CREATE POLICY "authenticated_delete_crm_campaigns" ON crm_campaigns FOR DELETE
  TO authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_crm_campaigns_cohort_id ON crm_campaigns(cohort_id);

-- Executions table
CREATE TABLE IF NOT EXISTS crm_campaign_executions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES crm_campaigns(id) ON DELETE CASCADE,
  started_at timestamptz DEFAULT now(),
  completed_at timestamptz,
  total_recipients integer NOT NULL DEFAULT 0,
  successful integer NOT NULL DEFAULT 0,
  failed integer NOT NULL DEFAULT 0,
  not_found integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE crm_campaign_executions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "authenticated_select_crm_executions" ON crm_campaign_executions;
CREATE POLICY "authenticated_select_crm_executions" ON crm_campaign_executions FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "authenticated_insert_crm_executions" ON crm_campaign_executions;
CREATE POLICY "authenticated_insert_crm_executions" ON crm_campaign_executions FOR INSERT
  TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "authenticated_update_crm_executions" ON crm_campaign_executions;
CREATE POLICY "authenticated_update_crm_executions" ON crm_campaign_executions FOR UPDATE
  TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "authenticated_delete_crm_executions" ON crm_campaign_executions;
CREATE POLICY "authenticated_delete_crm_executions" ON crm_campaign_executions FOR DELETE
  TO authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_crm_executions_campaign_id ON crm_campaign_executions(campaign_id);

-- Recipients table
CREATE TABLE IF NOT EXISTS crm_campaign_recipients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  execution_id uuid NOT NULL REFERENCES crm_campaign_executions(id) ON DELETE CASCADE,
  customer_id text NOT NULL,
  customer_name text,
  customer_phone text,
  manychat_subscriber_id text,
  status text NOT NULL DEFAULT 'pending',
  error_message text,
  sent_at timestamptz
);

ALTER TABLE crm_campaign_recipients ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "authenticated_select_crm_recipients" ON crm_campaign_recipients;
CREATE POLICY "authenticated_select_crm_recipients" ON crm_campaign_recipients FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "authenticated_insert_crm_recipients" ON crm_campaign_recipients;
CREATE POLICY "authenticated_insert_crm_recipients" ON crm_campaign_recipients FOR INSERT
  TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "authenticated_update_crm_recipients" ON crm_campaign_recipients;
CREATE POLICY "authenticated_update_crm_recipients" ON crm_campaign_recipients FOR UPDATE
  TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "authenticated_delete_crm_recipients" ON crm_campaign_recipients;
CREATE POLICY "authenticated_delete_crm_recipients" ON crm_campaign_recipients FOR DELETE
  TO authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_crm_recipients_execution_id ON crm_campaign_recipients(execution_id);
