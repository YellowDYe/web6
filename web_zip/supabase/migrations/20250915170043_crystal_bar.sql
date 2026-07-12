/*
  # Seed Initial CMS Data

  1. Create homepage entry
  2. Create initial modules for existing homepage sections
  3. Create default global settings
*/

-- Insert homepage
INSERT INTO pages (path, title, module_order) VALUES 
('/', 'Home', '[]'::jsonb)
ON CONFLICT (path) DO NOTHING;

-- Get the homepage ID for module creation
DO $$
DECLARE
  homepage_id uuid;
  main_menu_id uuid;
  main_hero_id uuid;
  multi_card_id uuid;
  steps_id uuid;
  feature_full_id uuid;
  feature_square_id uuid;
  feature_pill_id uuid;
  footer_id uuid;
BEGIN
  -- Get homepage ID
  SELECT id INTO homepage_id FROM pages WHERE path = '/';
  
  -- Create MainMenu module
  INSERT INTO modules (page_id, type, content) VALUES (
    homepage_id,
    'MainMenu',
    '{
      "navigationItems": [
        {"label": "Planes", "href": "/", "active": true},
        {"label": "Nosotros", "href": "/about", "active": false},
        {"label": "FAQ", "href": "/faq", "active": false},
        {"label": "Contact", "href": "/contact", "active": false}
      ],
      "logo": "/logo-h-rojo.png",
      "logoAlt": "Hola Dieta Logo",
      "backgroundColor": "bg-[#e9ff93]"
    }'::jsonb
  ) RETURNING id INTO main_menu_id;

  -- Create MainHero module
  INSERT INTO modules (page_id, type, content) VALUES (
    homepage_id,
    'MainHero',
    '{
      "title": "COME SANO, AHORRA TIEMPO Y ALCANZA TUS METAS SIN COCINAR",
      "description": "Sabemos que estás cansado de cocinar y repetir siempre lo mismo. Con Hola Dieta comes delicioso, cuidas tu salud y te olvidas del estrés de planear.",
      "buttonText": "SELECCIONA TU PLAN",
      "leftBackgroundColor": "bg-[#ffcfe3]",
      "rightBackgroundImage": "bg-[url(/rectangle-1.png)]"
    }'::jsonb
  ) RETURNING id INTO main_hero_id;

  -- Create MultiCardFeature module
  INSERT INTO modules (page_id, type, content) VALUES (
    homepage_id,
    'MultiCardFeature',
    '{
      "title": "PLANES",
      "subtitle": "Cada plan se adapta a una necesidad",
      "backgroundColor": "bg-white",
      "cards": [
        {
          "id": "balance",
          "title": "BALANCE",
          "description": "Sabemos que estás cansado de cocinar y repetir siempre lo mismo. Con Hola Dieta comes delicioso, cuidas tu salud y te olvidas del estrés de planear.",
          "backgroundColor": "bg-[#e1fe6b]",
          "buttonText": "ORDENA"
        },
        {
          "id": "fitness",
          "title": "FITNESS",
          "description": "Sabemos que estás cansado de cocinar y repetir siempre lo mismo. Con Hola Dieta comes delicioso, cuidas tu salud y te olvidas del estrés de planear.",
          "backgroundColor": "bg-[#ffcfe3]",
          "buttonText": "ORDENA"
        },
        {
          "id": "lowcarb",
          "title": "LOW CARB",
          "description": "Sabemos que estás cansado de cocinar y repetir siempre lo mismo. Con Hola Dieta comes delicioso, cuidas tu salud y te olvidas del estrés de planear.",
          "backgroundColor": "bg-[#bfd730]",
          "buttonText": "ORDENA"
        }
      ]
    }'::jsonb
  ) RETURNING id INTO multi_card_id;

  -- Create StepsFeature module
  INSERT INTO modules (page_id, type, content) VALUES (
    homepage_id,
    'StepsFeature',
    '{
      "title": "COMO FUNCIONA",
      "subtitle": "Sabemos que estás cansado de cocinar y repetir siempre lo mismo.",
      "backgroundColor": "bg-[#f4ffeb]",
      "steps": [
        {
          "id": "step1",
          "number": "1",
          "title": "Paso 1",
          "description": "Sabemos que estás cansado de cocinar y repetir siempre lo mismo. Con Hola Dieta comes delicioso, cuidas tu salud y te olvidas del estrés de planear."
        },
        {
          "id": "step2",
          "number": "2",
          "title": "Paso 2",
          "description": "Sabemos que estás cansado de cocinar y repetir siempre lo mismo. Con Hola Dieta comes delicioso, cuidas tu salud y te olvidas del estrés de planear."
        },
        {
          "id": "step3",
          "number": "3",
          "title": "Paso 3",
          "description": "Sabemos que estás cansado de cocinar y repetir siempre lo mismo. Con Hola Dieta comes delicioso, cuidas tu salud y te olvidas del estrés de planear."
        }
      ]
    }'::jsonb
  ) RETURNING id INTO steps_id;

  -- Create FeatureFullImage module
  INSERT INTO modules (page_id, type, content) VALUES (
    homepage_id,
    'FeatureFullImage',
    '{
      "title": "RECIBE TODOS TUS ALIMENTOS SIN SALIR DE CASA",
      "description": "Sabemos que estás cansado de cocinar y repetir siempre lo mismo. Con Hola Dieta comes delicioso, cuidas tu salud y te olvidas del estrés de planear.",
      "buttonText": "SELECCIONA TU PLAN",
      "leftImage": "/clip-path-group.png",
      "rightBackgroundColor": "bg-white"
    }'::jsonb
  ) RETURNING id INTO feature_full_id;

  -- Create FeatureSquareImage module
  INSERT INTO modules (page_id, type, content) VALUES (
    homepage_id,
    'FeatureSquareImage',
    '{
      "title": "BENEFICIOS",
      "leftImage": "/rectangle.png",
      "rightBackgroundColor": "bg-[#e9ff93]",
      "benefits": [
        {
          "id": "tiempo",
          "title": "Más tiempo para ti",
          "description": "Olvídate de cocinar y lavar, la comida llega lista para calentar.",
          "highlighted": true
        },
        {
          "id": "comida",
          "title": "Comida rica y saludable",
          "description": "Platillos variados que te ayudan a bajar de peso y mantener energía.",
          "highlighted": true
        },
        {
          "id": "flexibilidad",
          "title": "Flexibilidad total",
          "description": "Pausa tu plan, ajusta por alergias o elige el menú que mejor se adapte a ti.",
          "highlighted": true
        }
      ]
    }'::jsonb
  ) RETURNING id INTO feature_square_id;

  -- Create FeaturePillImage module
  INSERT INTO modules (page_id, type, content) VALUES (
    homepage_id,
    'FeaturePillImage',
    '{
      "title": "CONTACTOS",
      "description": "Sabemos que estás cansado de cocinar y repetir siempre lo mismo. Con Hola Dieta comes delicioso, cuidas tu salud y te olvidas del estrés de planear.",
      "leftImage": "/clip-path-group-1.png",
      "backgroundColor": "bg-[#ffb3e3]",
      "iconImage": "/phone-call.svg",
      "contactInfo": {
        "phone": "52 1 5545559432",
        "email": "yellowdye@dobf.com"
      }
    }'::jsonb
  ) RETURNING id INTO feature_pill_id;

  -- Create Footer module
  INSERT INTO modules (page_id, type, content) VALUES (
    homepage_id,
    'Footer',
    '{
      "navigationItems": [
        {"label": "Planes", "href": "/", "active": false},
        {"label": "Nosotros", "href": "/about", "active": false},
        {"label": "FAQ", "href": "/faq", "active": false},
        {"label": "Contact", "href": "/contact", "active": false}
      ],
      "contactInfo": {
        "phone": "52 1 5545559432",
        "email": "yellowdye@dobf.com",
        "address": "Ciudad de México, México"
      },
      "socialLinks": {
        "facebook": "https://facebook.com/holadieta",
        "instagram": "https://instagram.com/holadieta",
        "twitter": "https://twitter.com/holadieta"
      },
      "logo": "/logo-h-rojo.png",
      "logoAlt": "Hola Dieta Logo",
      "backgroundColor": "bg-[#f4ffeb]"
    }'::jsonb
  ) RETURNING id INTO footer_id;

  -- Update homepage module_order
  UPDATE pages 
  SET module_order = jsonb_build_array(
    main_menu_id,
    main_hero_id,
    multi_card_id,
    steps_id,
    feature_full_id,
    feature_square_id,
    feature_pill_id,
    footer_id
  )
  WHERE path = '/';
END $$;

-- Insert default global settings
INSERT INTO settings (setting_name, value) VALUES 
('global_styles', '{
  "primaryColor": "#bfd730",
  "secondaryColor": "#ffb3e3",
  "accentColor": "#e9ff93",
  "backgroundColor": "#f4ffeb",
  "textColor": "#1d1c21",
  "fontFamily": "Chivo, Helvetica"
}'::jsonb),
('seo_defaults', '{
  "siteName": "Hola Dieta",
  "defaultTitle": "Hola Dieta - Come sano, ahorra tiempo",
  "defaultDescription": "Sabemos que estás cansado de cocinar y repetir siempre lo mismo. Con Hola Dieta comes delicioso, cuidas tu salud y te olvidas del estrés de planear.",
  "defaultKeywords": "comida saludable, dieta, delivery, alimentación"
}'::jsonb),
('custom_code', '{
  "headerScripts": "",
  "footerScripts": "",
  "googleAnalytics": "",
  "metaPixel": ""
}'::jsonb)
ON CONFLICT (setting_name) DO NOTHING;