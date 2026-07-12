/*
  # Add WhatsApp Widget Settings to CMS

  ## Summary
  Inserts a new `whatsapp_settings` entry into the `cms_settings` table to support
  the configurable WhatsApp floating button widget on the customer-facing website.

  ## New Settings Entry
  - **whatsapp_settings**: Controls the WhatsApp floating widget
    - `enabled` (boolean): Whether the widget is visible on the website
    - `phoneNumber` (string): WhatsApp phone number in international format (e.g. 521234567890)
    - `defaultMessage` (string): Pre-filled message when opening the WhatsApp chat
    - `buttonColor` (string): Hex color for the button background

  ## Notes
  - Widget is disabled by default until the admin fills in the phone number and enables it
  - Uses the existing cms_settings table structure with JSONB value column
*/

INSERT INTO cms_settings (setting_name, value)
VALUES (
  'whatsapp_settings',
  '{"enabled": false, "phoneNumber": "", "defaultMessage": "Hola, me gustaría obtener más información.", "buttonColor": "#25D366"}'::jsonb
)
ON CONFLICT (setting_name) DO NOTHING;
