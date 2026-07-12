/*
  # Add Missing CMS Pages

  1. New Pages
    - `/about` (Nosotros) - About page with company information
    - `/faq` (FAQ) - Frequently Asked Questions page
    - `/contact` (Contacto) - Contact page

  2. Structure
    - Each page gets a MainMenu module (reusing navigation)
    - Each page gets a Footer module (reusing footer)
    - Pages are created with proper module_order arrays
    - Content is provided in Spanish as per site requirements
*/

-- Create the missing pages with modules
DO $$
DECLARE
  about_page_id uuid;
  faq_page_id uuid;
  contact_page_id uuid;
  about_menu_id uuid;
  about_footer_id uuid;
  faq_menu_id uuid;
  faq_footer_id uuid;
  contact_menu_id uuid;
  contact_footer_id uuid;
BEGIN
  -- Check and create About page (/about)
  INSERT INTO cms_pages (path, title, module_order)
  VALUES ('/about', 'Nosotros', '[]'::jsonb)
  ON CONFLICT (path) DO NOTHING
  RETURNING id INTO about_page_id;

  -- If page was just created, get its ID
  IF about_page_id IS NULL THEN
    SELECT id INTO about_page_id FROM cms_pages WHERE path = '/about';
  END IF;

  -- Create MainMenu for About page
  INSERT INTO cms_modules (page_id, type, content) VALUES (
    about_page_id,
    'MainMenu',
    '{
      "navigationItems": [
        {"label": "Planes", "href": "/", "active": false},
        {"label": "Nosotros", "href": "/about", "active": true},
        {"label": "FAQ", "href": "/faq", "active": false},
        {"label": "Contacto", "href": "/contact", "active": false}
      ],
      "logo": "/logo-h-rojo.png",
      "logoAlt": "Hola Dieta Logo",
      "backgroundColor": "bg-[#e9ff93]"
    }'::jsonb
  ) RETURNING id INTO about_menu_id;

  -- Create Footer for About page
  INSERT INTO cms_modules (page_id, type, content) VALUES (
    about_page_id,
    'Footer',
    '{
      "navigationItems": [
        {"label": "Planes", "href": "/", "active": false},
        {"label": "Nosotros", "href": "/about", "active": true},
        {"label": "FAQ", "href": "/faq", "active": false},
        {"label": "Contacto", "href": "/contact", "active": false}
      ],
      "contactInfo": {
        "phone": "52 1 5545559432",
        "email": "contacto@holadieta.com"
      },
      "backgroundColor": "bg-[#e9ff93]"
    }'::jsonb
  ) RETURNING id INTO about_footer_id;

  -- Update About page module order
  UPDATE cms_pages
  SET module_order = jsonb_build_array(about_menu_id::text, about_footer_id::text)
  WHERE id = about_page_id;

  -- Check and create FAQ page (/faq)
  INSERT INTO cms_pages (path, title, module_order)
  VALUES ('/faq', 'FAQ', '[]'::jsonb)
  ON CONFLICT (path) DO NOTHING
  RETURNING id INTO faq_page_id;

  -- If page was just created, get its ID
  IF faq_page_id IS NULL THEN
    SELECT id INTO faq_page_id FROM cms_pages WHERE path = '/faq';
  END IF;

  -- Create MainMenu for FAQ page
  INSERT INTO cms_modules (page_id, type, content) VALUES (
    faq_page_id,
    'MainMenu',
    '{
      "navigationItems": [
        {"label": "Planes", "href": "/", "active": false},
        {"label": "Nosotros", "href": "/about", "active": false},
        {"label": "FAQ", "href": "/faq", "active": true},
        {"label": "Contacto", "href": "/contact", "active": false}
      ],
      "logo": "/logo-h-rojo.png",
      "logoAlt": "Hola Dieta Logo",
      "backgroundColor": "bg-[#e9ff93]"
    }'::jsonb
  ) RETURNING id INTO faq_menu_id;

  -- Create Footer for FAQ page
  INSERT INTO cms_modules (page_id, type, content) VALUES (
    faq_page_id,
    'Footer',
    '{
      "navigationItems": [
        {"label": "Planes", "href": "/", "active": false},
        {"label": "Nosotros", "href": "/about", "active": false},
        {"label": "FAQ", "href": "/faq", "active": true},
        {"label": "Contacto", "href": "/contact", "active": false}
      ],
      "contactInfo": {
        "phone": "52 1 5545559432",
        "email": "contacto@holadieta.com"
      },
      "backgroundColor": "bg-[#e9ff93]"
    }'::jsonb
  ) RETURNING id INTO faq_footer_id;

  -- Update FAQ page module order
  UPDATE cms_pages
  SET module_order = jsonb_build_array(faq_menu_id::text, faq_footer_id::text)
  WHERE id = faq_page_id;

  -- Check and create Contact page (/contact)
  INSERT INTO cms_pages (path, title, module_order)
  VALUES ('/contact', 'Contacto', '[]'::jsonb)
  ON CONFLICT (path) DO NOTHING
  RETURNING id INTO contact_page_id;

  -- If page was just created, get its ID
  IF contact_page_id IS NULL THEN
    SELECT id INTO contact_page_id FROM cms_pages WHERE path = '/contact';
  END IF;

  -- Create MainMenu for Contact page
  INSERT INTO cms_modules (page_id, type, content) VALUES (
    contact_page_id,
    'MainMenu',
    '{
      "navigationItems": [
        {"label": "Planes", "href": "/", "active": false},
        {"label": "Nosotros", "href": "/about", "active": false},
        {"label": "FAQ", "href": "/faq", "active": false},
        {"label": "Contacto", "href": "/contact", "active": true}
      ],
      "logo": "/logo-h-rojo.png",
      "logoAlt": "Hola Dieta Logo",
      "backgroundColor": "bg-[#e9ff93]"
    }'::jsonb
  ) RETURNING id INTO contact_menu_id;

  -- Create Footer for Contact page
  INSERT INTO cms_modules (page_id, type, content) VALUES (
    contact_page_id,
    'Footer',
    '{
      "navigationItems": [
        {"label": "Planes", "href": "/", "active": false},
        {"label": "Nosotros", "href": "/about", "active": false},
        {"label": "FAQ", "href": "/faq", "active": false},
        {"label": "Contacto", "href": "/contact", "active": true}
      ],
      "contactInfo": {
        "phone": "52 1 5545559432",
        "email": "contacto@holadieta.com"
      },
      "backgroundColor": "bg-[#e9ff93]"
    }'::jsonb
  ) RETURNING id INTO contact_footer_id;

  -- Update Contact page module order
  UPDATE cms_pages
  SET module_order = jsonb_build_array(contact_menu_id::text, contact_footer_id::text)
  WHERE id = contact_page_id;

END $$;
