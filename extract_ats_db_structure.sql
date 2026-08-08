-- Script para extraer estructura de tablas y columnas de ats_db (esquema public)
-- Ejecutar en PostgreSQL sobre la base de datos ats_db.

WITH pk_cols AS (
  SELECT
    n.nspname AS schema_name,
    c.relname AS table_name,
    a.attname AS column_name
  FROM pg_index i
  JOIN pg_class c ON c.oid = i.indrelid
  JOIN pg_namespace n ON n.oid = c.relnamespace
  JOIN unnest(i.indkey) WITH ORDINALITY AS cols(attnum, ord) ON TRUE
  JOIN pg_attribute a ON a.attrelid = c.oid AND a.attnum = cols.attnum
  WHERE i.indisprimary
),
fk_cols AS (
  SELECT
    n.nspname AS schema_name,
    c.relname AS table_name,
    a.attname AS column_name
  FROM pg_constraint con
  JOIN pg_class c ON c.oid = con.conrelid
  JOIN pg_namespace n ON n.oid = c.relnamespace
  JOIN unnest(con.conkey) WITH ORDINALITY AS cols(attnum, ord) ON TRUE
  JOIN pg_attribute a ON a.attrelid = c.oid AND a.attnum = cols.attnum
  WHERE con.contype = 'f'
)

SELECT
  c.table_schema AS esquema,
  c.table_name AS tabla,
  COALESCE(ts.tablespace_name, 'default') AS tabla_tablespace,
  c.column_name AS campo,
  c.data_type AS tipo_dato,
  c.is_nullable AS es_nullable,
  COALESCE(pgcol.description, 'Sin descripción') AS descripcion,
  CASE WHEN pk.column_name IS NOT NULL THEN 'X' ELSE '' END AS tiene_pk,
  CASE WHEN fk.column_name IS NOT NULL THEN 'X' ELSE '' END AS tiene_fk
FROM information_schema.columns c
JOIN information_schema.tables t
  ON t.table_schema = c.table_schema
  AND t.table_name = c.table_name
LEFT JOIN (
    SELECT
      c.relname AS table_name,
      n.nspname AS schema_name,
      CASE
        WHEN c.reltablespace = 0 THEN 'default'
        ELSE ts.spcname
      END AS tablespace_name
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    LEFT JOIN pg_tablespace ts ON ts.oid = c.reltablespace
    WHERE c.relkind = 'r'
      AND n.nspname = 'public'
  ) ts
  ON ts.schema_name = c.table_schema
  AND ts.table_name = c.table_name
LEFT JOIN pg_catalog.pg_description pgcol
  ON pgcol.objoid = (
       SELECT pc.oid
       FROM pg_class pc
       JOIN pg_namespace pn ON pn.oid = pc.relnamespace
       WHERE pc.relname = c.table_name
         AND pn.nspname = c.table_schema
       LIMIT 1
     )
  AND pgcol.objsubid = c.ordinal_position
LEFT JOIN pk_cols pk
  ON pk.schema_name = c.table_schema
  AND pk.table_name = c.table_name
  AND pk.column_name = c.column_name
LEFT JOIN fk_cols fk
  ON fk.schema_name = c.table_schema
  AND fk.table_name = c.table_name
  AND fk.column_name = c.column_name
WHERE c.table_schema = 'public'
  AND t.table_type = 'BASE TABLE'
ORDER BY c.table_name, c.ordinal_position;
