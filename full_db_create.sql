-- full_db_create.sql
-- Script combinado (idempotente) que crea esquema, triggers, funciones, secuencias,
-- políticas y realiza backfills/ajustes necesarios para `products` y `subproducts`.
-- Recomendación: ejecutar en un entorno de pruebas primero. Hacer backup antes.

BEGIN;

-- ---------------------------
-- Extensiones
-- ---------------------------
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ---------------------------
-- Tablas (creación segura)
-- ---------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  name text NOT NULL,
  detail text NOT NULL,
  cost numeric(10,2) NOT NULL CHECK (cost > 0),
  quantity integer NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  total_quantity integer NOT NULL DEFAULT 0 CHECK (total_quantity >= 0),
  image text,
  product_code text,
  oferta_producto boolean NOT NULL DEFAULT false,
  porcentaje_descuento numeric(5,2) NOT NULL DEFAULT 0 CHECK (porcentaje_descuento >= 0 AND porcentaje_descuento <= 100),
  costo_descuento numeric(10,2) NOT NULL DEFAULT 0 CHECK (costo_descuento >= 0),
  costo_personalizado numeric(10,2) NOT NULL DEFAULT 0 CHECK (costo_personalizado >= 0),
  porcentaje_descuento_personalizado numeric(5,2) NOT NULL DEFAULT 0 CHECK (porcentaje_descuento_personalizado >= 0 AND porcentaje_descuento_personalizado <= 100),
  costo_descuento_personalizado numeric(10,2) NOT NULL DEFAULT 0 CHECK (costo_descuento_personalizado >= 0),
  personalizado boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (category_id, name)
);

CREATE TABLE IF NOT EXISTS public.subproducts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  name text NOT NULL,
  detail text NOT NULL,
  cost numeric(10,2) NOT NULL CHECK (cost > 0),
  quantity integer NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  image text,
  oferta_subproducto boolean NOT NULL DEFAULT false,
  porcentaje_descuento numeric(5,2) NOT NULL DEFAULT 0 CHECK (porcentaje_descuento >= 0 AND porcentaje_descuento <= 100),
  costo_descuento numeric(10,2) NOT NULL DEFAULT 0 CHECK (costo_descuento >= 0),
  costo_personalizado numeric(10,2) NOT NULL DEFAULT 0 CHECK (costo_personalizado >= 0),
  porcentaje_descuento_personalizado numeric(5,2) NOT NULL DEFAULT 0 CHECK (porcentaje_descuento_personalizado >= 0 AND porcentaje_descuento_personalizado <= 100),
  costo_descuento_personalizado numeric(10,2) NOT NULL DEFAULT 0 CHECK (costo_descuento_personalizado >= 0),
  personalizado boolean NOT NULL DEFAULT false,
  sub_index integer NOT NULL DEFAULT 0,
  subproduct_code text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product_id, name),
  UNIQUE (subproduct_code)
);

-- ---------------------------
-- Asegurar columnas/compatibilidad (idempotente)
-- ---------------------------
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT '';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS product_code text,
  ADD COLUMN IF NOT EXISTS porcentaje_descuento_personalizado numeric(5,2) NOT NULL DEFAULT 0 CHECK (porcentaje_descuento_personalizado >= 0 AND porcentaje_descuento_personalizado <= 100),
  ADD COLUMN IF NOT EXISTS costo_descuento_personalizado numeric(10,2) NOT NULL DEFAULT 0 CHECK (costo_descuento_personalizado >= 0),
  ADD COLUMN IF NOT EXISTS costo_personalizado numeric(10,2) NOT NULL DEFAULT 0 CHECK (costo_personalizado >= 0),
  ADD COLUMN IF NOT EXISTS personalizado boolean NOT NULL DEFAULT false;
ALTER TABLE public.subproducts ADD COLUMN IF NOT EXISTS sub_index integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS subproduct_code text,
  ADD COLUMN IF NOT EXISTS porcentaje_descuento_personalizado numeric(5,2) NOT NULL DEFAULT 0 CHECK (porcentaje_descuento_personalizado >= 0 AND porcentaje_descuento_personalizado <= 100),
  ADD COLUMN IF NOT EXISTS costo_descuento_personalizado numeric(10,2) NOT NULL DEFAULT 0 CHECK (costo_descuento_personalizado >= 0),
  ADD COLUMN IF NOT EXISTS costo_personalizado numeric(10,2) NOT NULL DEFAULT 0 CHECK (costo_personalizado >= 0),
  ADD COLUMN IF NOT EXISTS personalizado boolean NOT NULL DEFAULT false;

-- ---------------------------
-- Secuencias
-- ---------------------------
CREATE SEQUENCE IF NOT EXISTS public.products_seq START 1;

-- Ajustar products_seq según máximo existente (no destructivo)
DO $$
DECLARE
  maxnum int;
BEGIN
  SELECT COALESCE(MAX((substring(product_code from '^CP([0-9]+)-000$'))::int), 0) INTO maxnum
  FROM public.products WHERE product_code ~ '^CP[0-9]{5}-000$';
  IF maxnum IS NULL THEN
    maxnum := 0;
  END IF;
  PERFORM setval('public.products_seq', GREATEST(maxnum, nextval('public.products_seq')), false);
END$$;

-- ---------------------------
-- Funciones (únicas, reemplazables)
-- ---------------------------
-- compute total quantity for product BEFORE insert/update
CREATE OR REPLACE FUNCTION public.compute_product_total_quantity()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.total_quantity := coalesce(NEW.quantity, 0) + coalesce((SELECT sum(quantity) FROM public.subproducts WHERE product_id = NEW.id), 0);
  RETURN NEW;
END;
$$;

-- generate product_code using products_seq if not provided
CREATE OR REPLACE FUNCTION public.generate_product_code()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF COALESCE(NEW.product_code, '') = '' THEN
    NEW.product_code := 'CP' || to_char(nextval('public.products_seq'), 'FM00000') || '-000';
  END IF;
  RETURN NEW;
END;
$$;

-- generate subproduct fields (sub_index and subproduct_code)
-- Uses row-level FOR UPDATE on parent product to serialize and avoid casting issues
CREATE OR REPLACE FUNCTION public.generate_subproduct_fields()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  max_idx integer;
  parent_code text;
BEGIN
  IF NEW.sub_index IS NULL OR NEW.sub_index = 0 THEN
    -- lock parent product row to serialize concurrent inserts for the same product
    PERFORM 1 FROM public.products WHERE id = NEW.product_id FOR UPDATE;

    SELECT COALESCE(MAX(sub_index), 0) INTO max_idx
      FROM public.subproducts
     WHERE product_id = NEW.product_id;
    NEW.sub_index := max_idx + 1;
  END IF;

  SELECT product_code INTO parent_code FROM public.products WHERE id = NEW.product_id;
  IF parent_code IS NULL THEN
    RAISE EXCEPTION 'Parent product % has no product_code', NEW.product_id;
  END IF;
  NEW.subproduct_code := regexp_replace(parent_code, '-000$', '-' || to_char(NEW.sub_index, 'FM000'));
  RETURN NEW;
END;
$$;

-- update parent product total_quantity AFTER changes to subproducts
CREATE OR REPLACE FUNCTION public.update_parent_product_total_quantity()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  v_product_id uuid;
BEGIN
  IF (TG_OP = 'DELETE') THEN
    v_product_id := OLD.product_id;
  ELSE
    v_product_id := NEW.product_id;
  END IF;

  UPDATE public.products
  SET total_quantity = quantity + COALESCE((SELECT SUM(s.quantity) FROM public.subproducts s WHERE s.product_id = v_product_id), 0)
  WHERE id = v_product_id;

  IF (TG_OP = 'DELETE') THEN
    RETURN OLD;
  ELSE
    RETURN NEW;
  END IF;
END;
$$;

-- ---------------------------
-- Triggers (recrear de forma segura)
-- ---------------------------
DROP TRIGGER IF EXISTS trg_generate_product_code ON public.products;
CREATE TRIGGER trg_generate_product_code
BEFORE INSERT ON public.products
FOR EACH ROW
EXECUTE FUNCTION public.generate_product_code();

DROP TRIGGER IF EXISTS trg_compute_product_total_quantity ON public.products;
CREATE TRIGGER trg_compute_product_total_quantity
BEFORE INSERT OR UPDATE ON public.products
FOR EACH ROW
EXECUTE FUNCTION public.compute_product_total_quantity();

DROP TRIGGER IF EXISTS trg_generate_subproduct_fields ON public.subproducts;
CREATE TRIGGER trg_generate_subproduct_fields
BEFORE INSERT ON public.subproducts
FOR EACH ROW
EXECUTE FUNCTION public.generate_subproduct_fields();

DROP TRIGGER IF EXISTS trg_update_product_total_quantity_after_insert ON public.subproducts;
CREATE TRIGGER trg_update_product_total_quantity_after_insert
AFTER INSERT ON public.subproducts
FOR EACH ROW
EXECUTE FUNCTION public.update_parent_product_total_quantity();

DROP TRIGGER IF EXISTS trg_update_product_total_quantity_after_update ON public.subproducts;
CREATE TRIGGER trg_update_product_total_quantity_after_update
AFTER UPDATE ON public.subproducts
FOR EACH ROW
EXECUTE FUNCTION public.update_parent_product_total_quantity();

DROP TRIGGER IF EXISTS trg_update_product_total_quantity_after_delete ON public.subproducts;
CREATE TRIGGER trg_update_product_total_quantity_after_delete
AFTER DELETE ON public.subproducts
FOR EACH ROW
EXECUTE FUNCTION public.update_parent_product_total_quantity();

-- ---------------------------
-- Row Level Security (RLS) and Policies
-- ---------------------------
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subproducts ENABLE ROW LEVEL SECURITY;

-- Public read policies (idempotente)
DROP POLICY IF EXISTS "Public can read categories" ON public.categories;
CREATE POLICY "Public can read categories"
  ON public.categories FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Public can read products" ON public.products;
CREATE POLICY "Public can read products"
  ON public.products FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Public can read subproducts" ON public.subproducts;
CREATE POLICY "Public can read subproducts"
  ON public.subproducts FOR SELECT
  TO anon, authenticated
  USING (true);

-- Authenticated write policies
DROP POLICY IF EXISTS "Authenticated users can insert categories" ON public.categories;
CREATE POLICY "Authenticated users can insert categories"
  ON public.categories FOR INSERT
  TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated users can update categories" ON public.categories;
CREATE POLICY "Authenticated users can update categories"
  ON public.categories FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated users can delete categories" ON public.categories;
CREATE POLICY "Authenticated users can delete categories"
  ON public.categories FOR DELETE
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can insert products" ON public.products;
CREATE POLICY "Authenticated users can insert products"
  ON public.products FOR INSERT
  TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated users can update products" ON public.products;
CREATE POLICY "Authenticated users can update products"
  ON public.products FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated users can delete products" ON public.products;
CREATE POLICY "Authenticated users can delete products"
  ON public.products FOR DELETE
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can insert subproducts" ON public.subproducts;
CREATE POLICY "Authenticated users can insert subproducts"
  ON public.subproducts FOR INSERT
  TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated users can update subproducts" ON public.subproducts;
CREATE POLICY "Authenticated users can update subproducts"
  ON public.subproducts FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated users can delete subproducts" ON public.subproducts;
CREATE POLICY "Authenticated users can delete subproducts"
  ON public.subproducts FOR DELETE
  TO authenticated
  USING (true);

-- ---------------------------
-- Grants
-- ---------------------------
GRANT SELECT ON public.categories, public.products, public.subproducts TO anon, authenticated;
GRANT INSERT, UPDATE ON public.categories, public.products, public.subproducts TO authenticated;
GRANT DELETE ON public.products, public.subproducts, public.categories TO authenticated;

-- ---------------------------
-- Backfills and maintenance (safe to run after schema creation)
-- ---------------------------
-- Backfill existing products product_code deterministically by created_at,id order
WITH ordered_products AS (
  SELECT id,
         row_number() OVER (ORDER BY created_at, id) AS rn
  FROM public.products
)
UPDATE public.products p
SET product_code = 'CP' || to_char(o.rn, 'FM00000') || '-000'
FROM ordered_products o
WHERE p.id = o.id;

-- Backfill existing subproducts: set sub_index and subproduct_code per product
WITH ordered_subproducts AS (
  SELECT id,
         product_id,
         row_number() OVER (PARTITION BY product_id ORDER BY created_at, id) AS rn
  FROM public.subproducts
)
UPDATE public.subproducts s
SET sub_index = o.rn,
    subproduct_code = regexp_replace(p.product_code, '-000$', '-' || to_char(o.rn, 'FM000'))
FROM ordered_subproducts o
JOIN public.products p ON p.id = o.product_id
WHERE s.id = o.id;

-- Ensure sequence starts after the last assigned product numeric portion
DO $$
DECLARE
  maxnum int;
BEGIN
  SELECT MAX((substring(product_code FROM '^CP([0-9]+)-000$'))::int) INTO maxnum
  FROM public.products WHERE product_code ~ '^CP[0-9]{5}-000$';
  IF maxnum IS NULL THEN
    maxnum := 0;
  END IF;
  PERFORM setval('public.products_seq', maxnum + 1, false);
END$$;

-- Backfill product total_quantity from existing products and subproducts
UPDATE public.products p
SET total_quantity = COALESCE(p.quantity, 0) + COALESCE((SELECT SUM(quantity) FROM public.subproducts WHERE product_id = p.id), 0);

-- ---------------------------
-- Constraints/Indexes idempotentes
-- ---------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'products_product_code_unique') THEN
    EXECUTE 'ALTER TABLE public.products ADD CONSTRAINT products_product_code_unique UNIQUE (product_code)';
  END IF;
END$$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'subproducts_subproduct_code_unique') THEN
    EXECUTE 'ALTER TABLE public.subproducts ADD CONSTRAINT subproducts_subproduct_code_unique UNIQUE (subproduct_code)';
  END IF;
END$$;

-- ---------------------------
-- Final commit
-- ---------------------------
COMMIT;

-- Notes:
-- - Este script es idempotente: se pueden ejecutar múltiples veces sin crear duplicados.
-- - En entornos con alta concurrencia podrías preferir mecanismos alternativos para asignar subproduct_code
--   (secuencia por producto, tabla de contadores o generación en la aplicación).
-- - Haz pruebas en copia antes de ejecutar en producción.
