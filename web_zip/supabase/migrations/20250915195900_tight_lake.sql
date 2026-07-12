/*
  # Add Site Branding Settings

  1. Settings
    - Creates site_branding setting with default values
    - Includes logoUrl, logoAlt, and siteName fields
  
  2. Purpose
    - Allows administrators to manage site logo and branding
    - Provides centralized branding configuration
*/

-- Insert site branding settings if they don't exist
INSERT INTO settings (setting_name, value)
VALUES (
  'site_branding',
  '{
    "logoUrl": "",
    "logoAlt": "Site Logo",
    "siteName": "Hola Dieta"
  }'::jsonb
)
ON CONFLICT (setting_name) DO NOTHING;