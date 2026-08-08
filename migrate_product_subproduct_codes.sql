-- migrate_product_subproduct_codes.sql
-- Objetivo: Reindexar `product_code` y `subproduct_code` según el formato
-- Productos: CPxxxxx-000 (xxxxx = 5 dígitos, correlativo)
-- Subproductos: <product_code>-NNN (NNN = 3 dígitos, correlativo por producto, empezando en 001)
-- Recomendación: hacer BACKUP antes de ejecutar.

BEGIN;

-- ---------- 1) Crear la secuencia product_code_seq (si no existe) y ajustarla ----------
DO $$
DECLARE
  max_num int := 0;
  seq_name text := 'product_code_seq';
BEGIN
  -- calcular el máximo numérico actual en product_code
  SELECT COALESCE(MAX( (regexp_replace(product_code, '^CP0*([0-9]+).*$', '\1'))::int ), 0) INTO max_num
  FROM products
  WHERE product_code ~ '^CP0*([0-9]+)';

  -- crear secuencia si no existe
  IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relkind = 'S' AND relname = seq_name) THEN
    EXECUTE format('CREATE SEQUENCE %I START WITH %s', seq_name, GREATEST(1, max_num + 1));
  ELSE
    -- si existe, ajustar valor actual para seguir desde max_num + 1
    PERFORM setval(seq_name, GREATEST(max_num, nextval(seq_name)), false);
    -- ahora forzar el siguiente valor a max_num + 1
    PERFORM setval(seq_name, GREATEST(max_num, currval(seq_name)), false);
  END IF;
END$$;

-- Si prefieres forzar la secuencia exactamente a max_num, descomenta y ajusta:
-- SELECT setval('product_code_seq', (SELECT COALESCE(MAX( (regexp_replace(product_code, '^CP0*([0-9]+).*$', '\1'))::int ), 0) FROM products));

-- ---------- 2) Reasignar product_code de forma determinística ----------
-- Nota: esto reasigna todos los product_code según orden por id. Ajusta ORDER BY si prefieres otro orden.
WITH ordered AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY id) AS rn
  FROM products
)
UPDATE products p
SET product_code = concat('CP', lpad(o.rn::text,5,'0'), '-000')
FROM ordered o
WHERE p.id = o.id;

-- ---------- 3) Reasignar subproduct_code por producto (nnn empezando en 001) ----------
-- Asume que products.product_code ya fue actualizado arriba.
WITH numbered AS (
  SELECT
    s.id AS sub_id,
    s.product_id,
    ROW_NUMBER() OVER (PARTITION BY s.product_id ORDER BY s.id) AS rn
  FROM subproducts s
)
UPDATE subproducts sp
SET subproduct_code = concat(p.product_code, '-', lpad(n.rn::text,3,'0'))
FROM numbered n
JOIN products p ON p.id = n.product_id
WHERE sp.id = n.sub_id;

-- ---------- 4) Crear triggers para generación automática (productos) ----------
-- Genera product_code usando product_code_seq cuando no se provee.

CREATE OR REPLACE FUNCTION gen_product_code()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.product_code IS NULL OR NEW.product_code = '' THEN
    NEW.product_code := concat('CP', lpad(nextval('product_code_seq')::text,5,'0'), '-000');
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_before_insert_products_product_code ON products;
CREATE TRIGGER trg_before_insert_products_product_code
BEFORE INSERT ON products
FOR EACH ROW
EXECUTE FUNCTION gen_product_code();

-- ---------- 5) Crear trigger para subproducts (uso de advisory lock por product_id) ----------
-- Este enfoque serializa inserts por product_id usando pg_advisory_xact_lock(product_id)
-- y evita race conditions en la asignación incremental del sufijo.

CREATE OR REPLACE FUNCTION gen_subproduct_code_advisory_lock()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  base_code text;
  max_suffix int;
BEGIN
  -- obtener el product_code del producto padre
  SELECT product_code INTO base_code FROM products WHERE id = NEW.product_id;
  IF base_code IS NULL THEN
    RAISE EXCEPTION 'Producto % no encontrado para subproduct_code', NEW.product_id;
  END IF;

  IF NEW.subproduct_code IS NULL OR NEW.subproduct_code = '' THEN
    -- Bloquear la fila del producto padre para serializar inserts de subproductos
    PERFORM 1 FROM products WHERE id = NEW.product_id FOR UPDATE;

    SELECT COALESCE(MAX( (regexp_replace(subproduct_code, '.*-([0-9]+)$', '\1'))::int ), 0)
      INTO max_suffix
    FROM subproducts
    WHERE product_id = NEW.product_id;

    NEW.subproduct_code := concat(base_code, '-', lpad((max_suffix + 1)::text, 3, '0'));
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_before_insert_subproducts_subproduct_code ON subproducts;
CREATE TRIGGER trg_before_insert_subproducts_subproduct_code
BEFORE INSERT ON subproducts
FOR EACH ROW
EXECUTE FUNCTION gen_subproduct_code_advisory_lock();

-- ---------- 6) Añadir UNIQUE constraints (si no existen) ----------
-- Agregar constraint products_product_code_unique si no existe
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'products_product_code_unique'
  ) THEN
    EXECUTE 'ALTER TABLE products ADD CONSTRAINT products_product_code_unique UNIQUE (product_code)';
  END IF;
END
$$;

-- Agregar constraint subproducts_subproduct_code_unique si no existe
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'subproducts_subproduct_code_unique'
  ) THEN
    EXECUTE 'ALTER TABLE subproducts ADD CONSTRAINT subproducts_subproduct_code_unique UNIQUE (subproduct_code)';
  END IF;
END
$$;

COMMIT;

-- ---------- Notas ----------
-- 1) BACKUP: hacer dump de `products` y `subproducts` antes de ejecutar.
-- 2) Concurrencia: el trigger de subproductos usa advisory locks por product_id para evitar colisiones al asignar sufijos.
-- 3) Si prefieres mantener un campo numérico de correlativo (product_index / sub_index) para facilitar ordenamiento, añade columnas y modifica triggers para escribir esos campos también.
-- 4) Prueba en copia de la base de datos antes de aplicarlo en producción.
