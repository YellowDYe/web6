/*
  # Initialize CMS Settings for Website Configuration

  1. Purpose
    - Ensures cms_settings table has default configuration records
    - Initializes Global Styles, Site Branding, SEO Defaults, and Custom Code settings
    - Uses ON CONFLICT to avoid overwriting existing settings

  2. Settings Initialized
    - global_styles: Theme colors and fonts for website
    - site_branding: Logo and site name configuration
    - seo_defaults: Default meta tags and SEO settings
    - custom_code: Analytics IDs and custom scripts

  3. Default Values
    - Primary Color: #bfd730 (lime green)
    - Secondary Color: #ffb3e3 (pink)
    - Accent Color: #e9ff93 (light yellow)
    - Font Family: Chivo, Helvetica

  4. Safety
    - Uses ON CONFLICT DO NOTHING to preserve existing settings
    - Only inserts if setting_name doesn't exist
    - Safe to run multiple times
*/

-- Initialize Global Styles settings
INSERT INTO cms_settings (setting_name, value)
VALUES (
  'global_styles',
  jsonb_build_object(
    'primaryColor', '#bfd730',
    'secondaryColor', '#ffb3e3',
    'accentColor', '#e9ff93',
    'fontFamily', 'Chivo, Helvetica'
  )
)
ON CONFLICT (setting_name) DO NOTHING;

-- Initialize Site Branding settings
INSERT INTO cms_settings (setting_name, value)
VALUES (
  'site_branding',
  jsonb_build_object(
    'siteName', '',
    'logoUrl', '',
    'logoAlt', ''
  )
)
ON CONFLICT (setting_name) DO NOTHING;

-- Initialize SEO Defaults settings
INSERT INTO cms_settings (setting_name, value)
VALUES (
  'seo_defaults',
  jsonb_build_object(
    'siteName', '',
    'defaultTitle', '',
    'defaultDescription', '',
    'defaultKeywords', ''
  )
)
ON CONFLICT (setting_name) DO NOTHING;

-- Initialize Custom Code settings
INSERT INTO cms_settings (setting_name, value)
VALUES (
  'custom_code',
  jsonb_build_object(
    'headerScripts', '',
    'footerScripts', '',
    'googleAnalytics', '',
    'metaPixel', ''
  )
)
ON CONFLICT (setting_name) DO NOTHING;
