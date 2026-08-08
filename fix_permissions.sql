-- fix_permissions.sql
-- Script único para resolver el error 42501 de permiso denegado en schema public.
-- Ejecutar en Supabase SQL editor o psql con conexión al proyecto.

DO $$
BEGIN
  EXECUTE 'GRANT USAGE ON SCHEMA public TO anon';
  EXECUTE 'GRANT USAGE ON SCHEMA public TO authenticated';
  EXECUTE 'GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon, authenticated';
  EXECUTE 'GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated';
  EXECUTE 'ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO anon, authenticated';
  EXECUTE 'ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO anon, authenticated';

  PERFORM 1;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'Ocurrió un error al aplicar los permisos: %', SQLERRM;
END$$;

DO $$
BEGIN
  -- Create page_views table if it does not exist (safe for re-run)
  BEGIN
    EXECUTE '
      CREATE TABLE IF NOT EXISTS public.page_views (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        page text NOT NULL,
        viewed_at timestamptz NOT NULL DEFAULT now(),
        meta jsonb,
        created_at timestamptz NOT NULL DEFAULT now()
      )';
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'No se pudo crear la tabla page_views (quizá ya existe o falta permiso): %', SQLERRM;
  END;

  -- Create index on viewed_at to speed range queries
  BEGIN
    EXECUTE 'CREATE INDEX IF NOT EXISTS idx_page_views_viewed_at ON public.page_views (viewed_at)';
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'No se pudo crear índice idx_page_views_viewed_at: %', SQLERRM;
  END;

  -- Enable RLS (safe if already enabled)
  BEGIN
    EXECUTE 'ALTER TABLE public.page_views ENABLE ROW LEVEL SECURITY';
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'No se pudo activar RLS en page_views (posible falta de permisos): %', SQLERRM;
  END;

EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'Error creando page_views y objetos asociados: %', SQLERRM;
END$$;

DO $$
BEGIN
  CREATE SEQUENCE IF NOT EXISTS public.products_seq;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'No se pudo asegurar la secuencia products_seq: %', SQLERRM;
END$$;

DO $$
BEGIN
  ALTER TABLE public.categories
    ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT '';
  ALTER TABLE public.products
    ADD COLUMN IF NOT EXISTS product_code text,
    ADD COLUMN IF NOT EXISTS personalizado boolean NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS porcentaje_descuento_personalizado numeric(5, 2) NOT NULL DEFAULT 0 check (porcentaje_descuento_personalizado >= 0 and porcentaje_descuento_personalizado <= 100),
    ADD COLUMN IF NOT EXISTS costo_descuento_personalizado numeric(10, 2) NOT NULL DEFAULT 0 check (costo_descuento_personalizado >= 0),
    ADD COLUMN IF NOT EXISTS costo_personalizado numeric(10, 2) NOT NULL DEFAULT 0 check (costo_personalizado >= 0);
  ALTER TABLE public.subproducts
    ADD COLUMN IF NOT EXISTS sub_index integer NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS subproduct_code text,
    ADD COLUMN IF NOT EXISTS personalizado boolean NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS porcentaje_descuento_personalizado numeric(5, 2) NOT NULL DEFAULT 0 check (porcentaje_descuento_personalizado >= 0 and porcentaje_descuento_personalizado <= 100),
    ADD COLUMN IF NOT EXISTS costo_descuento_personalizado numeric(10, 2) NOT NULL DEFAULT 0 check (costo_descuento_personalizado >= 0),
    ADD COLUMN IF NOT EXISTS costo_personalizado numeric(10, 2) NOT NULL DEFAULT 0 check (costo_personalizado >= 0);
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'No se pudieron aplicar los cambios de esquema recientes: %', SQLERRM;
END$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'categories'
      AND policyname = 'Public can read categories'
  ) THEN
    EXECUTE 'CREATE POLICY "Public can read categories" ON public.categories FOR SELECT TO anon, authenticated USING (true)';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'products'
      AND policyname = 'Public can read products'
  ) THEN
    EXECUTE 'CREATE POLICY "Public can read products" ON public.products FOR SELECT TO anon, authenticated USING (true)';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'subproducts'
      AND policyname = 'Public can read subproducts'
  ) THEN
    EXECUTE 'CREATE POLICY "Public can read subproducts" ON public.subproducts FOR SELECT TO anon, authenticated USING (true)';
  END IF;
END$$;

DO $$
BEGIN
  -- Ensure grants for the new page_views table
  BEGIN
    EXECUTE 'GRANT SELECT, INSERT ON public.page_views TO anon, authenticated';
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'No se pudo aplicar GRANT a page_views: %', SQLERRM;
  END;

  -- Create public read policy for page_views if missing
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'page_views' AND policyname = 'Public can read page_views'
  ) THEN
    EXECUTE 'CREATE POLICY "Public can read page_views" ON public.page_views FOR SELECT TO anon, authenticated USING (true)';
  END IF;

  -- Create insert policy for page_views to allow anonymous tracking (adjust for production)
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'page_views' AND policyname = 'Public can insert page_views'
  ) THEN
    EXECUTE 'CREATE POLICY "Public can insert page_views" ON public.page_views FOR INSERT TO anon, authenticated WITH CHECK (true)';
  END IF;

EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'No se pudieron aplicar permisos/policies para page_views: %', SQLERRM;
END$$;
