-- =============================================================================
-- A.I.D AUTO KEY STORE — Initial Schema, RLS Policies, Storage & Secure RPCs
-- Run this first in Supabase Dashboard -> SQL Editor (or via Supabase CLI).
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Helper: auto-update updated_at
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- 2. Admin roles table (no public writes; promoted via SQL Editor / service_role)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  role text NOT NULL DEFAULT 'admin' CHECK (role IN ('super_admin', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

-- Logged-in user can check only their OWN admin membership row.
DROP POLICY IF EXISTS "Admins can read own row" ON public.admin_users;
CREATE POLICY "Admins can read own row"
  ON public.admin_users
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Helper used by all RLS policies (SECURITY DEFINER prevents recursive RLS errors)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users
    WHERE user_id = auth.uid()
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

-- -----------------------------------------------------------------------------
-- 3. Categories table
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id text PRIMARY KEY CHECK (id ~ '^[a-z0-9][a-z0-9-]*$'),
  name text NOT NULL CHECK (length(trim(name)) > 0),
  description text NOT NULL DEFAULT '',
  image_url text NOT NULL DEFAULT '',
  image_storage_path text NULL,
  is_visible boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_categories_sort ON public.categories (sort_order, name);

DROP TRIGGER IF EXISTS trg_categories_updated_at ON public.categories;
CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public reads visible categories" ON public.categories;
CREATE POLICY "Public reads visible categories"
  ON public.categories
  FOR SELECT
  TO anon, authenticated
  USING (is_visible = true OR public.is_admin());

DROP POLICY IF EXISTS "Admins insert categories" ON public.categories;
CREATE POLICY "Admins insert categories"
  ON public.categories
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins update categories" ON public.categories;
CREATE POLICY "Admins update categories"
  ON public.categories
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins delete categories" ON public.categories;
CREATE POLICY "Admins delete categories"
  ON public.categories
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- -----------------------------------------------------------------------------
-- 4. Products table
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.products (
  id text PRIMARY KEY CHECK (id ~ '^[a-z0-9][a-z0-9_-]*$'),
  sku text NOT NULL UNIQUE CHECK (length(trim(sku)) > 0),
  category_id text NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  name text NOT NULL CHECK (length(trim(name)) > 0),
  brand text NOT NULL DEFAULT '',
  product_type text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  price numeric(12, 2) NOT NULL CHECK (price >= 0),
  previous_price numeric(12, 2) NULL CHECK (previous_price IS NULL OR previous_price >= 0),
  -- JSON array of { url: string, alt: string, is_primary: boolean, storage_path?: string }
  images jsonb NOT NULL DEFAULT '[]'::jsonb,
  -- JSON array of plain feature bullets (preserves existing storefront feature list)
  features jsonb NOT NULL DEFAULT '[]'::jsonb,
  -- JSON array of { label: string, value: string }
  specifications jsonb NOT NULL DEFAULT '[]'::jsonb,
  compatibility_info text NOT NULL DEFAULT '',
  -- NULL means untracked count (governed solely by in_stock boolean)
  -- Integer >= 0 means exact inventory count
  stock_quantity integer NULL CHECK (stock_quantity IS NULL OR stock_quantity >= 0),
  in_stock boolean NOT NULL DEFAULT true,
  is_published boolean NOT NULL DEFAULT true,
  is_featured boolean NOT NULL DEFAULT false,
  tag text NOT NULL DEFAULT '',
  tags text[] NOT NULL DEFAULT '{}'::text[],
  seo_title text NOT NULL DEFAULT '',
  seo_description text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_products_category ON public.products (category_id);
CREATE INDEX IF NOT EXISTS idx_products_published_featured ON public.products (is_published, is_featured);
CREATE INDEX IF NOT EXISTS idx_products_created_at ON public.products (created_at DESC);

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public reads published products" ON public.products;
CREATE POLICY "Public reads published products"
  ON public.products
  FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR public.is_admin());

DROP POLICY IF EXISTS "Admins insert products" ON public.products;
CREATE POLICY "Admins insert products"
  ON public.products
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins update products" ON public.products;
CREATE POLICY "Admins update products"
  ON public.products
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins delete products" ON public.products;
CREATE POLICY "Admins delete products"
  ON public.products
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- -----------------------------------------------------------------------------
-- 5. Business settings table (singleton row id = 1)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.business_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  business_name text NOT NULL DEFAULT 'A.I.D AUTO KEY STORE',
  whatsapp_number text NOT NULL DEFAULT '',
  whatsapp_display text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  location text NOT NULL DEFAULT 'Nigeria',
  website_url text NOT NULL DEFAULT 'aidautokeystore.com',
  currency_symbol text NOT NULL DEFAULT '₦',
  currency_code text NOT NULL DEFAULT 'NGN',
  hero_eyebrow text NOT NULL DEFAULT 'Automotive Keys & Programming Hardware',
  hero_headline text NOT NULL DEFAULT 'The Right Key. The Right Fit.',
  hero_description text NOT NULL DEFAULT 'Quality automotive keys and accessories, with compatibility assistance to help you find the right solution for your vehicle.',
  hero_image_url text NOT NULL DEFAULT '/images/hero-key.jpg',
  hero_image_storage_path text NULL,
  delivery_info text NOT NULL DEFAULT 'Delivery covers Nigeria and selected West African countries. Fees depend on location and are confirmed before dispatch.',
  payment_info text NOT NULL DEFAULT 'There is no online card checkout on this website. Payment on delivery is available where supported; otherwise arrangements are confirmed on WhatsApp prior to dispatch.',
  contact_intro text NOT NULL DEFAULT 'Reach out directly on WhatsApp for compatibility questions, bulk enquiries, or delivery details.',
  delivery_countries text[] NOT NULL DEFAULT ARRAY['Nigeria', 'Ghana', 'Benin Republic', 'Togo', 'Côte d''Ivoire', 'Niger']::text[],
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_settings_updated_at ON public.business_settings;
CREATE TRIGGER trg_settings_updated_at
  BEFORE UPDATE ON public.business_settings
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.business_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public reads business settings" ON public.business_settings;
CREATE POLICY "Public reads business settings"
  ON public.business_settings
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins insert business settings" ON public.business_settings;
CREATE POLICY "Admins insert business settings"
  ON public.business_settings
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins update business settings" ON public.business_settings;
CREATE POLICY "Admins update business settings"
  ON public.business_settings
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- -----------------------------------------------------------------------------
-- 6. Enquiries & WhatsApp Orders log (PII protected: admins only)
--    Public submissions happen strictly via public.submit_enquiry() RPC below.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.enquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ref_code text NOT NULL UNIQUE,
  enquiry_type text NOT NULL CHECK (enquiry_type IN ('order', 'compatibility', 'contact')),
  status text NOT NULL DEFAULT 'pending_whatsapp'
    CHECK (status IN ('pending_whatsapp', 'confirmed', 'dispatched', 'completed', 'cancelled')),
  customer_name text NOT NULL DEFAULT '',
  customer_phone text NOT NULL DEFAULT '',
  country text NOT NULL DEFAULT '',
  state_region text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  vehicle_info text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  -- Snapshot array of { product_id, name, sku, qty, unit_price }
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  subtotal numeric(12, 2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_enquiries_created_at ON public.enquiries (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_enquiries_status ON public.enquiries (status);

DROP TRIGGER IF EXISTS trg_enquiries_updated_at ON public.enquiries;
CREATE TRIGGER trg_enquiries_updated_at
  BEFORE UPDATE ON public.enquiries
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;

-- Zero anon/public SELECT, INSERT, UPDATE, DELETE policies on enquiries!
DROP POLICY IF EXISTS "Admins read enquiries" ON public.enquiries;
CREATE POLICY "Admins read enquiries"
  ON public.enquiries
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins update enquiries" ON public.enquiries;
CREATE POLICY "Admins update enquiries"
  ON public.enquiries
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins delete enquiries" ON public.enquiries;
CREATE POLICY "Admins delete enquiries"
  ON public.enquiries
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- -----------------------------------------------------------------------------
-- 7. Server-validated public RPC: submit_enquiry
--    Computes authoritative item names, SKUs, unit prices & subtotal from DB.
--    Always sets status = 'pending_whatsapp'. Never exposes PII back.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.submit_enquiry(
  p_enquiry_type text,
  p_customer_name text DEFAULT '',
  p_customer_phone text DEFAULT '',
  p_country text DEFAULT '',
  p_state_region text DEFAULT '',
  p_city text DEFAULT '',
  p_address text DEFAULT '',
  p_vehicle_info text DEFAULT '',
  p_notes text DEFAULT '',
  p_items jsonb DEFAULT '[]'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ref text;
  v_items jsonb := '[]'::jsonb;
  v_subtotal numeric(12, 2) := 0;
  v_entry jsonb;
  v_prod record;
  v_qty integer;
  v_created timestamptz;
BEGIN
  IF p_enquiry_type NOT IN ('order', 'compatibility', 'contact') THEN
    RAISE EXCEPTION 'Invalid enquiry type';
  END IF;

  IF p_enquiry_type = 'order' THEN
    IF length(trim(coalesce(p_customer_name, ''))) = 0 OR length(trim(coalesce(p_customer_phone, ''))) = 0 THEN
      RAISE EXCEPTION 'Customer name and phone are required for orders';
    END IF;
    IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
      RAISE EXCEPTION 'Order must contain at least one item';
    END IF;

    FOR v_entry IN SELECT value FROM jsonb_array_elements(p_items)
    LOOP
      v_qty := greatest(1, least(999, coalesce((v_entry->>'qty')::integer, 1)));
      SELECT id, name, sku, price, is_published, in_stock
      INTO v_prod
      FROM public.products
      WHERE id = v_entry->>'product_id' AND is_published = true;

      IF NOT FOUND THEN
        RAISE EXCEPTION 'Product % not found or unavailable', coalesce(v_entry->>'product_id', 'unknown');
      END IF;

      v_subtotal := v_subtotal + (v_prod.price * v_qty);
      v_items := v_items || jsonb_build_object(
        'product_id', v_prod.id,
        'name', v_prod.name,
        'sku', v_prod.sku,
        'qty', v_qty,
        'unit_price', v_prod.price
      );
    END LOOP;
  END IF;

  v_ref := 'AID-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  INSERT INTO public.enquiries (
    ref_code, enquiry_type, status,
    customer_name, customer_phone, country, state_region, city, address,
    vehicle_info, notes, items, subtotal
  )
  VALUES (
    v_ref, p_enquiry_type, 'pending_whatsapp',
    left(trim(coalesce(p_customer_name, '')), 120),
    left(trim(coalesce(p_customer_phone, '')), 40),
    left(trim(coalesce(p_country, '')), 80),
    left(trim(coalesce(p_state_region, '')), 80),
    left(trim(coalesce(p_city, '')), 80),
    left(trim(coalesce(p_address, '')), 250),
    left(trim(coalesce(p_vehicle_info, '')), 240),
    left(trim(coalesce(p_notes, '')), 1000),
    v_items,
    v_subtotal
  )
  RETURNING ref_code, created_at INTO v_ref, v_created;

  RETURN jsonb_build_object(
    'ref_code', v_ref,
    'subtotal', v_subtotal,
    'items', v_items,
    'created_at', v_created
  );
END;
$$;

REVOKE ALL ON FUNCTION public.submit_enquiry(text, text, text, text, text, text, text, text, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_enquiry(text, text, text, text, text, text, text, text, text, jsonb) TO anon, authenticated;

-- -----------------------------------------------------------------------------
-- 8. Public RPC: get_best_selling_product_ids
--    Returns rows ONLY when real completed orders exist in enquiries.
--    Exposes zero customer PII.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_best_selling_product_ids(p_limit integer DEFAULT 4)
RETURNS TABLE (product_id text, units_sold bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    item->>'product_id' AS product_id,
    SUM(COALESCE((item->>'qty')::integer, 0))::bigint AS units_sold
  FROM public.enquiries e
  CROSS JOIN LATERAL jsonb_array_elements(e.items) AS item
  JOIN public.products p ON p.id = item->>'product_id' AND p.is_published = true
  WHERE e.enquiry_type = 'order'
    AND e.status = 'completed'
  GROUP BY item->>'product_id'
  HAVING SUM(COALESCE((item->>'qty')::integer, 0)) > 0
  ORDER BY units_sold DESC
  LIMIT GREATEST(1, LEAST(12, p_limit));
$$;

REVOKE ALL ON FUNCTION public.get_best_selling_product_ids(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_best_selling_product_ids(integer) TO anon, authenticated;

-- -----------------------------------------------------------------------------
-- 9. Storage Bucket & Policies for persistent product/category/hero images
-- -----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-media',
  'product-media',
  true,
  5242880, -- 5 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

DROP POLICY IF EXISTS "Public reads product media" ON storage.objects;
CREATE POLICY "Public reads product media"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'product-media');

DROP POLICY IF EXISTS "Admins upload product media" ON storage.objects;
CREATE POLICY "Admins upload product media"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'product-media' AND public.is_admin());

DROP POLICY IF EXISTS "Admins update product media" ON storage.objects;
CREATE POLICY "Admins update product media"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (bucket_id = 'product-media' AND public.is_admin())
  WITH CHECK (bucket_id = 'product-media' AND public.is_admin());

DROP POLICY IF EXISTS "Admins delete product media" ON storage.objects;
CREATE POLICY "Admins delete product media"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'product-media' AND public.is_admin());
