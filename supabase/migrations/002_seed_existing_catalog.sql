-- =============================================================================
-- A.I.D AUTO KEY STORE — Migrate Existing Categories, Products & Settings
-- Preserves all original IDs (p1..p12), category IDs, images, descriptions & prices.
-- Safe to run multiple times (idempotent ON CONFLICT DO NOTHING).
-- =============================================================================

-- Default business settings (row id = 1)
INSERT INTO public.business_settings (
  id, business_name, whatsapp_number, whatsapp_display, email,
  location, website_url, currency_symbol, currency_code,
  hero_eyebrow, hero_headline, hero_description, hero_image_url,
  delivery_info, payment_info, contact_intro, delivery_countries
) VALUES (
  1,
  'A.I.D AUTO KEY STORE',
  '',
  '',
  '',
  'Nigeria',
  'aidautokeystore.com',
  '₦',
  'NGN',
  'Automotive Keys & Programming Hardware',
  'The Right Key. The Right Fit.',
  'Quality automotive keys and accessories, with compatibility assistance to help you find the right solution for your vehicle.',
  '/images/hero-key.jpg',
  'Delivery covers Nigeria and selected West African countries. Fees depend on location and are confirmed before dispatch.',
  'There is no online card checkout on this website. Payment on delivery is available where supported; otherwise arrangements are confirmed on WhatsApp prior to dispatch.',
  'Reach out directly on WhatsApp for compatibility questions, bulk enquiries, or delivery details.',
  ARRAY['Nigeria', 'Ghana', 'Benin Republic', 'Togo', 'Côte d''Ivoire', 'Niger']::text[]
)
ON CONFLICT (id) DO NOTHING;

-- Existing 5 categories
INSERT INTO public.categories (id, name, description, image_url, is_visible, sort_order) VALUES
  ('smart',  'Smart Keys',          'Proximity & push-start',     '/images/cat-smart.jpg',   true, 1),
  ('xhorse', 'Xhorse & VVDI',       'Key programming tools',      '/images/cat-vvdi.jpg',    true, 2),
  ('chips',  'Super Chips',         'Transponder & super chips',  '/images/cat-chips.jpg',   true, 3),
  ('remote', 'Remotes & Flip Keys', 'Remote & flip sets',         '/images/cat-remotes.jpg', true, 4),
  ('acc',    'Accessories',         'Blades, shells & batteries', '/images/cat-acc.jpg',     true, 5)
ON CONFLICT (id) DO NOTHING;

-- Existing 12 products (stock_quantity left NULL until admin enters exact inventory counts)
INSERT INTO public.products (
  id, sku, category_id, name, brand, product_type, description,
  price, previous_price, images, features, specifications, compatibility_info,
  stock_quantity, in_stock, is_published, is_featured, tag, tags, seo_title, seo_description
) VALUES
(
  'p1', 'AID-SM-001', 'smart',
  'Xhorse XSCS00EN 4-Button Smart Key (Crystal Style)',
  'Xhorse', 'Smart Key',
  'Universal 4-button smart key with proximity function in a crystal-style finish. Works with a compatible Xhorse programmer.',
  18000, NULL,
  '[{"url":"/images/smart-key.jpg","alt":"Xhorse XSCS00EN 4-Button Smart Key (Crystal Style)","is_primary":true}]'::jsonb,
  '["4 buttons with proximity function","Crystal-style shell","Programmed with compatible Xhorse tool","Confirm car fit on WhatsApp"]'::jsonb,
  '[{"label":"Buttons","value":"4"},{"label":"Style","value":"Crystal"},{"label":"Brand","value":"Xhorse"},{"label":"Model","value":"XSCS00EN"}]'::jsonb,
  'Programming required with a compatible Xhorse VVDI tool. Confirm vehicle make, model, year, and frequency on WhatsApp before ordering.',
  NULL, true, true, true, 'Popular', ARRAY['smart key','xhorse','XSCS00EN','proximity','crystal'],
  'Xhorse XSCS00EN 4-Button Smart Key | A.I.D AUTO KEY STORE',
  'Universal 4-button proximity smart key in crystal-style finish. Order via WhatsApp with compatibility assistance.'
),
(
  'p2', 'AID-SM-002', 'smart',
  'Universal Smart Remote Bundle (30 pcs)',
  'Universal', 'Smart Remote Bundle',
  'Bulk bundle of 30 universal smart remotes for locksmiths and key shops.',
  450000, NULL,
  '[{"url":"/images/bundle-30.jpg","alt":"Universal Smart Remote Bundle (30 pcs)","is_primary":true}]'::jsonb,
  '["30-piece locksmith bundle","Universal smart remotes","Best value per key","Message us for exact mix"]'::jsonb,
  '[{"label":"Pack Size","value":"30 pcs"},{"label":"Type","value":"Smart Remote Bundle"}]'::jsonb,
  'Confirm desired styles, button layouts, and programmer compatibility on WhatsApp prior to dispatch.',
  NULL, true, true, true, 'Bulk', ARRAY['bundle','bulk','wholesale','smart remote','locksmith'],
  'Universal Smart Remote Bundle (30 pcs) | A.I.D AUTO KEY STORE',
  'Bulk 30-piece universal smart remote bundle suited for locksmiths and automotive key shops.'
),
(
  'p3', 'AID-VV-001', 'xhorse',
  'VVDI Key Tool Max',
  'Xhorse', 'Key Programmer',
  'Key programming tool in the Xhorse VVDI range for generating and programming remotes and keys.',
  650000, NULL,
  '[{"url":"/images/vvdi-max.jpg","alt":"VVDI Key Tool Max","is_primary":true}]'::jsonb,
  '["Remote generation & key programming","Xhorse VVDI ecosystem","Confirm activation details on WhatsApp"]'::jsonb,
  '[{"label":"Brand","value":"Xhorse"},{"label":"Range","value":"VVDI"},{"label":"Type","value":"Key Programmer"}]'::jsonb,
  'Confirm firmware, activation region, and included cables/accessories on WhatsApp before paying.',
  NULL, true, true, true, 'Pro Tool', ARRAY['xhorse','vvdi','key tool max','programmer'],
  'VVDI Key Tool Max | A.I.D AUTO KEY STORE',
  'Xhorse VVDI Key Tool Max for generating and programming automotive remotes and transponder keys.'
),
(
  'p4', 'AID-VV-002', 'xhorse',
  'VVDI Mini Key Tool',
  'Xhorse', 'Key Programmer',
  'Compact Xhorse VVDI key programmer built for mobile locksmith jobs.',
  280000, NULL,
  '[{"url":"/images/vvdi-mini.jpg","alt":"VVDI Mini Key Tool","is_primary":true}]'::jsonb,
  '["Compact portable design","Remote generation & programming","Broad vehicle coverage"]'::jsonb,
  '[{"label":"Brand","value":"Xhorse"},{"label":"Range","value":"VVDI"},{"label":"Form Factor","value":"Compact / Portable"}]'::jsonb,
  'Confirm app compatibility and regional activation details on WhatsApp before ordering.',
  NULL, true, true, true, '', ARRAY['xhorse','vvdi','mini key tool','portable','programmer'],
  'VVDI Mini Key Tool | A.I.D AUTO KEY STORE',
  'Compact portable Xhorse VVDI Mini Key Tool built for mobile locksmith jobs.'
),
(
  'p5', 'AID-CH-001', 'chips',
  'Xhorse VVDI Super Chip XT27A',
  'Xhorse', 'Super Chip',
  'Configurable super chip that replaces multiple transponder types with a compatible VVDI tool.',
  12000, NULL,
  '[{"url":"/images/super-chip.jpg","alt":"Xhorse VVDI Super Chip XT27A","is_primary":true}]'::jsonb,
  '["Replaces multiple transponder types","Works with compatible VVDI tools","Reliable signal response"]'::jsonb,
  '[{"label":"Brand","value":"Xhorse"},{"label":"Chip Code","value":"XT27A"},{"label":"Type","value":"Super Chip"}]'::jsonb,
  'Requires a compatible VVDI programmer to generate target transponder type. Verify vehicle support on WhatsApp.',
  NULL, true, true, true, '', ARRAY['xhorse','vvdi','super chip','xt27a','transponder'],
  'Xhorse VVDI Super Chip XT27A | A.I.D AUTO KEY STORE',
  'Configurable Xhorse VVDI XT27A super chip supporting multiple transponder types.'
),
(
  'p6', 'AID-RM-001', 'remote',
  'Universal Flip Remote Key (3 Button)',
  'Universal', 'Flip Remote Key',
  'Universal 3-button flip remote key with folding blade.',
  9500, NULL,
  '[{"url":"/images/flip-remote.jpg","alt":"Universal Flip Remote Key (3 Button)","is_primary":true}]'::jsonb,
  '["3-button flip design","Folding key blade","Requires cutting & programming"]'::jsonb,
  '[{"label":"Buttons","value":"3"},{"label":"Style","value":"Flip / Folding Blade"}]'::jsonb,
  'Requires key cutting and programming for your vehicle. Confirm blade profile and programmer compatibility on WhatsApp.',
  NULL, true, true, true, '', ARRAY['flip key','remote','3 button','folding blade'],
  'Universal Flip Remote Key (3 Button) | A.I.D AUTO KEY STORE',
  'Universal 3-button flip remote key with folding blade. Requires cutting and programming.'
),
(
  'p7', 'AID-RM-002', 'remote',
  'Universal Wire Remote Key (3 Button)',
  'Universal', 'Wire Remote Key',
  'Wire-style universal remote key for compatible vehicles.',
  8000, NULL,
  '[{"url":"/images/wire-remote.jpg","alt":"Universal Wire Remote Key (3 Button)","is_primary":true}]'::jsonb,
  '["3-button remote","Pairs with VVDI tools","Confirm fit before ordering"]'::jsonb,
  '[{"label":"Buttons","value":"3"},{"label":"Type","value":"Wire Remote"}]'::jsonb,
  'Wire-style remote requires compatible programming hardware. Verify fit on WhatsApp before ordering.',
  NULL, true, true, false, '', ARRAY['wire remote','3 button','universal','remote'],
  'Universal Wire Remote Key (3 Button) | A.I.D AUTO KEY STORE',
  'Wire-style universal 3-button remote key for compatible vehicles.'
),
(
  'p8', 'AID-CH-002', 'chips',
  'Blank Transponder Chip Pack (ID46 / ID48)',
  'Generic', 'Transponder Chip',
  'Pack of blank transponder chips for cloning and programming.',
  6500, NULL,
  '[{"url":"/images/transponder-pack.jpg","alt":"Blank Transponder Chip Pack (ID46 / ID48)","is_primary":true}]'::jsonb,
  '["ID46 / ID48 types","For cloning & programming"]'::jsonb,
  '[{"label":"Chip Types","value":"ID46 / ID48"},{"label":"Condition","value":"Blank"}]'::jsonb,
  'Confirm whether your vehicle uses ID46, ID48, or another immobilizer transponder before purchase.',
  NULL, true, true, false, '', ARRAY['transponder','chip','id46','id48','blank'],
  'Blank Transponder Chip Pack (ID46 / ID48) | A.I.D AUTO KEY STORE',
  'Pack of blank ID46 and ID48 transponder chips for cloning and key programming.'
),
(
  'p9', 'AID-AC-001', 'acc',
  'Uncut Key Blade Set',
  'Generic', 'Key Blade',
  'Assorted uncut key blades for cutting to match your vehicle profile.',
  4500, NULL,
  '[{"url":"/images/key-blades.jpg","alt":"Uncut Key Blade Set","is_primary":true}]'::jsonb,
  '["Uncut blades","Assorted profiles"]'::jsonb,
  '[{"label":"Condition","value":"Uncut"},{"label":"Assortment","value":"Mixed profiles"}]'::jsonb,
  'Confirm required blade code/profile on WhatsApp if ordering for a specific vehicle model.',
  NULL, true, true, false, '', ARRAY['blade','uncut','key blade','accessory'],
  'Uncut Key Blade Set | A.I.D AUTO KEY STORE',
  'Assorted uncut automotive key blades for cutting to vehicle profile.'
),
(
  'p10', 'AID-AC-002', 'acc',
  'CR2032 Key Battery Pack',
  'Generic', 'Battery',
  '3V lithium coin batteries for key fobs and smart keys.',
  2500, NULL,
  '[{"url":"/images/cr2032.jpg","alt":"CR2032 Key Battery Pack","is_primary":true}]'::jsonb,
  '["CR2032 3V lithium","Fits most key fobs"]'::jsonb,
  '[{"label":"Battery Type","value":"CR2032"},{"label":"Voltage","value":"3V Lithium"}]'::jsonb,
  'Check your existing key fob battery code before ordering (most smart keys use CR2032, some use CR2025 or CR1632).',
  NULL, true, true, false, '', ARRAY['battery','cr2032','3v','lithium','key fob'],
  'CR2032 Key Battery Pack | A.I.D AUTO KEY STORE',
  '3V CR2032 lithium coin batteries for automotive key fobs and smart keys.'
),
(
  'p11', 'AID-AC-003', 'acc',
  'Smart Key Replacement Shell',
  'Generic', 'Key Shell',
  'Replacement outer shell for worn or cracked smart keys.',
  3500, NULL,
  '[{"url":"/images/key-shell.jpg","alt":"Smart Key Replacement Shell","is_primary":true}]'::jsonb,
  '["Durable replacement case","Confirm car model"]'::jsonb,
  '[{"label":"Part Type","value":"Outer Shell / Case"}]'::jsonb,
  'Shell shape and button layout must match your original PCB. Send a photo on WhatsApp to confirm.',
  NULL, true, true, false, '', ARRAY['shell','replacement case','smart key','accessory'],
  'Smart Key Replacement Shell | A.I.D AUTO KEY STORE',
  'Durable replacement outer shell for worn or cracked automotive smart keys.'
),
(
  'p12', 'AID-AC-004', 'acc',
  'OBD Programming Cable',
  'Generic', 'Programming Cable',
  'OBD cable for connecting programmers to the diagnostic port.',
  15000, NULL,
  '[{"url":"/images/obd-cable.jpg","alt":"OBD Programming Cable","is_primary":true}]'::jsonb,
  '["OBD diagnostic connection","For use with key programmers"]'::jsonb,
  '[{"label":"Interface","value":"OBD-II"},{"label":"Use","value":"Programmer diagnostic connection"}]'::jsonb,
  'Confirm connector pinout compatibility with your key programming device on WhatsApp before ordering.',
  NULL, true, true, false, '', ARRAY['obd','cable','programming','diagnostic'],
  'OBD Programming Cable | A.I.D AUTO KEY STORE',
  'OBD diagnostic cable for connecting automotive key programmers.'
)
ON CONFLICT (id) DO NOTHING;
