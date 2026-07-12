/*
  # Populate Homepage Content

  1. Clear existing placeholder data
  2. Create homepage with complete content
  3. Insert all 8 modules with full configuration
  4. Update module order for proper sequence

  Modules:
    - MainMenu: Navigation header
    - MainHero: Hero section with CTA
    - MultiCardFeature: 3 plan cards
    - StepsFeature: 3-step process
    - FeatureFullImage: Delivery feature
    - FeatureSquareImage: Benefits list
    - FeaturePillImage: Contact section
    - Footer: Site footer
*/

-- Clear existing data
DELETE FROM cms_modules;
DELETE FROM cms_pages;

-- Insert homepage
INSERT INTO cms_pages (path, title, module_order) VALUES 
('/', 'Inicio', '[]'::jsonb)
ON CONFLICT (path) DO UPDATE
SET title = 'Inicio', module_order = '[]'::jsonb;

-- Create modules and update homepage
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
  SELECT id INTO homepage_id FROM cms_pages WHERE path = '/';
  
  -- Create MainMenu module
  INSERT INTO cms_modules (page_id, type, content) VALUES (
    homepage_id,
    'MainMenu',
    '{
      "navigationItems": [
        {"label": "Inicio", "href": "/preview", "active": true},
        {"label": "Proteinas", "href": "/preview/proteinas", "active": false},
        {"label": "Nosotros", "href": "/preview/about", "active": false},
        {"label": "FAQ", "href": "/preview/faq", "active": false},
        {"label": "Contacto", "href": "/preview/contact", "active": false}
      ],
      "logo": "/logo-h-rojo.png",
      "logoAlt": "Hola Dieta Logo",
      "backgroundColor": "bg-[#e9ff93]"
    }'::jsonb
  ) RETURNING id INTO main_menu_id;

  -- Create MainHero module
  INSERT INTO cms_modules (page_id, type, content) VALUES (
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
  INSERT INTO cms_modules (page_id, type, content) VALUES (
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
          "buttonText": "ORDENA",
          "imageUrl": "/rectangle-9.svg"
        },
        {
          "id": "fitness",
          "title": "FITNESS",
          "description": "Sabemos que estás cansado de cocinar y repetir siempre lo mismo. Con Hola Dieta comes delicioso, cuidas tu salud y te olvidas del estrés de planear.",
          "backgroundColor": "bg-[#ffcfe3]",
          "buttonText": "ORDENA",
          "imageUrl": "/rectangle-9.svg"
        },
        {
          "id": "lowcarb",
          "title": "LOW CARB",
          "description": "Sabemos que estás cansado de cocinar y repetir siempre lo mismo. Con Hola Dieta comes delicioso, cuidas tu salud y te olvidas del estrés de planear.",
          "backgroundColor": "bg-[#bfd730]",
          "buttonText": "ORDENA",
          "imageUrl": "/rectangle-9.svg"
        }
      ]
    }'::jsonb
  ) RETURNING id INTO multi_card_id;

  -- Create StepsFeature module
  INSERT INTO cms_modules (page_id, type, content) VALUES (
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
          "title": "Elige tu plan",
          "description": "Selecciona el plan alimenticio que mejor se adapte a tus necesidades y metas de salud."
        },
        {
          "id": "step2",
          "number": "2",
          "title": "Recibe tus alimentos",
          "description": "Te entregamos todos tus alimentos frescos y listos para calentar directamente en tu puerta."
        },
        {
          "id": "step3",
          "number": "3",
          "title": "Disfruta y alcanza tus metas",
          "description": "Come delicioso, cuida tu salud y olvídate del estrés de planear y cocinar."
        }
      ]
    }'::jsonb
  ) RETURNING id INTO steps_id;

  -- Create FeatureFullImage module
  INSERT INTO cms_modules (page_id, type, content) VALUES (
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
  INSERT INTO cms_modules (page_id, type, content) VALUES (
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
  INSERT INTO cms_modules (page_id, type, content) VALUES (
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
        "email": "contacto@holadieta.com"
      }
    }'::jsonb
  ) RETURNING id INTO feature_pill_id;

  -- Create Footer module
  INSERT INTO cms_modules (page_id, type, content) VALUES (
    homepage_id,
    'Footer',
    '{
      "navigationItems": [
        {"label": "Inicio", "href": "/preview", "active": false},
        {"label": "Proteinas", "href": "/preview/proteinas", "active": false},
        {"label": "Nosotros", "href": "/preview/about", "active": false},
        {"label": "FAQ", "href": "/preview/faq", "active": false},
        {"label": "Contacto", "href": "/preview/contact", "active": false}
      ],
      "contactInfo": {
        "phone": "52 1 5545559432",
        "email": "contacto@holadieta.com",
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
  UPDATE cms_pages 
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