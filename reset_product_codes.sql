-- reset_product_codes.sql
-- Propósito: renumerar `product_code` y `subproduct_code` para que empiecen en 0,
-- y opcionalmente resetear la secuencia `public.products_seq`.
-- ATENCIÓN: Hacer backup antes de ejecutar. Ejecutar en ventana de mantenimiento.

-- 0) RECUERDA: Realizar backup fuera de la BD de producción antes de aplicar.
-- Ejemplo (local/psql): pg_dump -h <host> -U <user> -d <db> -Fc -f catalogo_backup.dump

BEGIN;

-- 1) Renumerar productos: product_code = CP00000-000, CP00001-000, ... (empieza en 0)
WITH ordered_products AS (
  SELECT id,
         row_number() OVER (ORDER BY created_at, id) - 1 AS rn0
  FROM public.products
)
UPDATE public.products p
SET product_code = 'CP' || to_char(o.rn0, '00000') || '-000'
FROM ordered_products o
WHERE p.id = o.id;

-- 2) Opcional: resetear la secuencia `public.products_seq` para que la próxima llamada a nextval
-- devuelva 0 (usar con precaución). Si prefieres que la próxima inserción sea max+1, usa la sección siguiente.
-- A) Forzar nextval = 0 (setear last_value=0 y is_called=false)
-- NOTE: some Postgres installations don't allow sequences to be set to 0 (minvalue = 1).
-- Instead of forcing the sequence to 0 (which can raise "value 0 is out of bounds"),
-- we update the generator function to format codes using `nextval(...) - 1` and set
-- the sequence to `maxnum+1` so the next produced code continues the series.

-- Safe sequence adjustment: set sequence so next nextval returns (maxnum+2),
-- so that `nextval(...) - 1` will produce `maxnum+1` (the next code number).
DO $$
declare
  maxnum int;
begin
  select max((substring(product_code from '^CP([0-9]+)-000$'))::int) into maxnum
    from public.products where product_code ~ '^CP[0-9]{5}-000$';
  if maxnum is null then maxnum := 0; end if;
  -- set sequence to maxnum+1 and mark called so nextval() returns maxnum+2
  perform setval('public.products_seq', maxnum + 1, true);
end$$;

-- B) Alternativa (recomendado si tienes datos renumerados): establecer la secuencia en el valor máximo actual
-- para que la próxima inserción devuelva max+1.
-- DO $$
-- DECLARE
--   maxnum int;
-- BEGIN
--   SELECT max((substring(product_code from '^CP([0-9]+)-000$'))::int) INTO maxnum
--     FROM public.products WHERE product_code ~ '^CP[0-9]{5}-000$';
--   IF maxnum IS NULL THEN maxnum := 0; END IF;
--   PERFORM setval('public.products_seq', maxnum, true);
-- END$$;

-- 3) Renumerar subproductos: sub_index empezando en 0 y actualizar subproduct_code acorde
WITH ordered_subproducts AS (
  SELECT id,
         product_id,
         row_number() OVER (PARTITION BY product_id ORDER BY created_at, id) - 1 AS rn0
  FROM public.subproducts
)
UPDATE public.subproducts s
SET sub_index = o.rn0,
    subproduct_code = regexp_replace(p.product_code, '-000$', '-' || to_char(o.rn0, '000'))
FROM ordered_subproducts o
JOIN public.products p ON p.id = o.product_id
WHERE s.id = o.id;

COMMIT;

-- 4) (Opcional) Reemplazo de la función generadora para que asigne sub_index comenzando en 0
-- CREATE OR REPLACE FUNCTION public.generate_subproduct_fields()
-- RETURNS trigger LANGUAGE plpgsql AS $$
-- DECLARE
--   max_idx integer;
--   parent_code text;
-- BEGIN
--   SELECT coalesce(max(sub_index), -1) INTO max_idx FROM public.subproducts WHERE product_id = NEW.product_id;
--   NEW.sub_index := max_idx + 1;
--
--   SELECT product_code INTO parent_code FROM public.products WHERE id = NEW.product_id;
--   IF parent_code IS NULL THEN
--     RAISE EXCEPTION 'Parent product % has no product_code', NEW.product_id;
--   END IF;
--
--   NEW.subproduct_code := regexp_replace(parent_code, '-000$', '-' || to_char(NEW.sub_index, '000'));
--   RETURN NEW;
-- END;
-- $$;

-- 5) Comprobaciones rápidas
-- SELECT product_code FROM public.products ORDER BY created_at, id LIMIT 20;
-- SELECT product_id, sub_index, subproduct_code FROM public.subproducts ORDER BY product_id, sub_index LIMIT 50;

-- FIN del script
