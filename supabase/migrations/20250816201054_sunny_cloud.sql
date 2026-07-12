/*
  # Fix Email Configuration Permissions and RLS Policies

  1. New Permissions
    - `admin.email.config` - Configure email settings

  2. Role Permissions
    - Assign `admin.email.config` permission to ADMIN role

  3. Security
    - Update RLS policy on `email_configuration` table to check for proper permissions
    - Allow users with `admin.email.config` permission to manage email configuration
*/

-- Add the missing admin.email.config permission
INSERT INTO permissions (permission_id, permission_name, permission_description, permission_category)
VALUES (
  'admin.email.config',
  'Configure Email Settings',
  'Allows users to configure email settings including Mailgun API keys and domains',
  'admin'
) ON CONFLICT (permission_id) DO NOTHING;

-- Assign the admin.email.config permission to the ADMIN role
INSERT INTO role_permissions (role_id, permission_id)
VALUES ('ADMIN', 'admin.email.config')
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- Drop existing problematic RLS policy
DROP POLICY IF EXISTS "Authenticated users can manage email configuration" ON email_configuration;

-- Create new RLS policy that checks for admin.email.config permission
CREATE POLICY "Users with admin.email.config permission can manage email configuration"
ON email_configuration
FOR ALL TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM app_users au
    JOIN role_permissions rp ON au.role_id = rp.role_id
    WHERE au.firebase_uid = (auth.uid())::text
    AND au.is_active = true
    AND rp.permission_id = 'admin.email.config'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM app_users au
    JOIN role_permissions rp ON au.role_id = rp.role_id
    WHERE au.firebase_uid = (auth.uid())::text
    AND au.is_active = true
    AND rp.permission_id = 'admin.email.config'
  )
);