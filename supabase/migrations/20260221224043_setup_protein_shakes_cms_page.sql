/*
  # Setup Protein Shakes CMS Page

  ## Summary
  Updates the existing /proteinas CMS page to use the new ProteinShakes system module,
  replacing the placeholder modules with the actual ordering component.

  ## Changes
  - Deletes old placeholder modules from the /proteinas page
  - Inserts new MainMenu, ProteinShakes, and Footer modules
  - Updates the page's module_order to reflect the new modules
*/

DO $$
DECLARE
  v_page_id uuid := '252b15c5-ce7b-4e20-8ae9-9c5585b2c90b';
  v_menu_id uuid := gen_random_uuid();
  v_protein_id uuid := gen_random_uuid();
  v_footer_id uuid := gen_random_uuid();
BEGIN
  DELETE FROM cms_modules WHERE cms_modules.page_id = v_page_id;

  INSERT INTO cms_modules (id, page_id, type, content)
  VALUES (
    v_menu_id,
    v_page_id,
    'MainMenu',
    '{
      "backgroundColor": "bg-[#e9ff93]",
      "navigationItems": [
        {"href": "/", "label": "Planes", "active": false},
        {"href": "/order", "label": "Ordenar", "active": false},
        {"href": "/proteinas", "label": "Proteínas", "active": true},
        {"href": "/about", "label": "Nosotros", "active": false},
        {"href": "/faq", "label": "FAQ", "active": false},
        {"href": "/contact", "label": "Contacto", "active": false}
      ]
    }'::jsonb
  );

  INSERT INTO cms_modules (id, page_id, type, content)
  VALUES (
    v_protein_id,
    v_page_id,
    'ProteinShakes',
    '{}'::jsonb
  );

  INSERT INTO cms_modules (id, page_id, type, content)
  VALUES (
    v_footer_id,
    v_page_id,
    'Footer',
    '{
      "contactInfo": {
        "email": "yellowdye@dobf.com",
        "phone": "52 1 5545559432",
        "address": "Ciudad de México, México"
      },
      "socialLinks": {
        "twitter": "https://twitter.com/holadieta",
        "facebook": "https://facebook.com/holadieta",
        "instagram": "https://instagram.com/holadieta"
      },
      "backgroundColor": "bg-[#f4ffeb]",
      "navigationItems": [
        {"href": "/", "label": "Planes", "active": false},
        {"href": "/about", "label": "Nosotros", "active": false},
        {"href": "/faq", "label": "FAQ", "active": false},
        {"href": "/contact", "label": "Contacto", "active": false}
      ]
    }'::jsonb
  );

  UPDATE cms_pages
  SET module_order = jsonb_build_array(v_menu_id::text, v_protein_id::text, v_footer_id::text),
      updated_at = now()
  WHERE id = v_page_id;
END $$;
