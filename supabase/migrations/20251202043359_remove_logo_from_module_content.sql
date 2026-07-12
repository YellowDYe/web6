/*
  # Remove Logo Fields from Module Content

  1. Purpose
    - Removes hardcoded logo and logoAlt fields from MainMenu and Footer modules
    - Centralizes logo management to cms_settings.site_branding
    - Ensures modules use dynamic logo from settings instead of hardcoded paths

  2. Changes
    - Removes 'logo' field from MainMenu and Footer module content
    - Removes 'logoAlt' field from MainMenu and Footer module content

  3. Why This is Needed
    - Logo should be site-wide branding, not module-specific content
    - Single source of truth: cms_settings.site_branding
    - Prevents confusion when logo is in both settings and module content
    - Makes logo updates apply immediately across all modules

  4. Impact
    - MainMenu and Footer will now use logo passed from PublicPreview
    - PublicPreview loads logo from cms_settings.site_branding
    - Updating logo in Settings Manager affects all modules instantly

  5. Safety
    - Only removes logo-related fields
    - Preserves all other module content (navigation, colors, etc.)
    - Non-destructive operation
*/

-- Remove logo and logoAlt fields from MainMenu and Footer modules
UPDATE cms_modules
SET content = content - 'logo' - 'logoAlt'
WHERE type IN ('MainMenu', 'Footer');