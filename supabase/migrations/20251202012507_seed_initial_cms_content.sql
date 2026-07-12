/*
  # Seed Initial CMS Content

  1. Creates default homepage
  2. Adds sample modules with placeholder content
  3. Sets default site settings
*/

-- Insert default homepage
INSERT INTO cms_pages (path, title, module_order)
VALUES ('/', 'Inicio', '[]'::jsonb)
ON CONFLICT (path) DO NOTHING;

-- Insert default site settings
INSERT INTO cms_settings (setting_name, value)
VALUES 
  ('site_branding', '{
    "siteName": "Hola Dieta",
    "logoUrl": "/logo-h-rojo.png",
    "logoAlt": "Hola Dieta Logo",
    "tagline": "Comida saludable, entregada a tu puerta"
  }'::jsonb),
  ('contact_info', '{
    "phone": "+52 123 456 7890",
    "email": "contacto@holadieta.com",
    "address": "Ciudad de México"
  }'::jsonb),
  ('theme_colors', '{
    "primary": "#e9ff93",
    "secondary": "#ffb3e3",
    "accent": "#bfd730"
  }'::jsonb)
ON CONFLICT (setting_name) DO NOTHING;