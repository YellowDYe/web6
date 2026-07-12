/*
  # Add Public Site URL Configuration

  1. Purpose
    - Adds public_site_url setting to cms_settings
    - Stores the deployed website URL for admin access
    - Supports future custom domain configuration

  2. Setting Structure
    - url: The main deployed site URL (e.g., https://your-site.com)
    - customDomain: Optional custom domain for future use
    - enabled: Toggle for public site access

  3. Usage
    - Admin can configure from Settings Manager
    - "Ver Sitio en Vivo" button uses this URL
    - Falls back to VITE_SITE_URL environment variable if not set

  4. Safety
    - Uses ON CONFLICT DO NOTHING to preserve existing settings
    - Safe to run multiple times
*/

-- Add public site URL configuration to cms_settings
INSERT INTO cms_settings (setting_name, value)
VALUES (
  'public_site_url',
  jsonb_build_object(
    'url', '',
    'customDomain', '',
    'enabled', true
  )
)
ON CONFLICT (setting_name) DO NOTHING;