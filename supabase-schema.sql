-- Ordered Supabase schema for safe migration

-- Ensure pgcrypto for gen_random_uuid()
create extension if not exists pgcrypto;

-- ---------------------------
-- Tables
-- ---------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete cascade,
  name text not null,
  detail text not null,
  cost numeric(10, 2) not null check (cost > 0),
  quantity integer not null default 0 check (quantity >= 0),
  total_quantity integer not null default 0 check (total_quantity >= 0),
  image text,
  product_code text,
  oferta_producto boolean not null default false,
  porcentaje_descuento numeric(5, 2) not null default 0 check (porcentaje_descuento >= 0 and porcentaje_descuento <= 100),
  costo_descuento numeric(10, 2) not null default 0 check (costo_descuento >= 0),
  porcentaje_descuento_personalizado numeric(5, 2) not null default 0 check (porcentaje_descuento_personalizado >= 0 and porcentaje_descuento_personalizado <= 100),
  costo_descuento_personalizado numeric(10, 2) not null default 0 check (costo_descuento_personalizado >= 0),
  personalizado boolean not null default false,
  created_at timestamptz not null default now(),
  unique (category_id, name)
);

create table if not exists public.subproducts (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  name text not null,
  detail text not null,
  cost numeric(10,2) not null check (cost > 0),
  quantity integer not null default 0 check (quantity >= 0),
  image text,
  oferta_subproducto boolean not null default false,
  porcentaje_descuento numeric(5, 2) not null default 0 check (porcentaje_descuento >= 0 and porcentaje_descuento <= 100),
  costo_descuento numeric(10, 2) not null default 0 check (costo_descuento >= 0),
  porcentaje_descuento_personalizado numeric(5, 2) not null default 0 check (porcentaje_descuento_personalizado >= 0 and porcentaje_descuento_personalizado <= 100),
  costo_descuento_personalizado numeric(10, 2) not null default 0 check (costo_descuento_personalizado >= 0),
  personalizado boolean not null default false,
  sub_index integer not null,
  subproduct_code text not null,
  created_at timestamptz not null default now(),
  unique (product_id, name),
  unique (subproduct_code)
);

-- Page views: store simple page visit events for analytics
create table if not exists public.page_views (
  id uuid primary key default gen_random_uuid(),
  page text not null,
  viewed_at timestamptz not null default now(),
  meta jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_page_views_viewed_at on public.page_views (viewed_at);

-- Allow public read/insert for lightweight anonymous tracking (adjust policies in production)
grant select, insert on public.page_views to anon, authenticated;

-- ---------------------------
-- Sequences
-- ---------------------------
create sequence if not exists public.products_seq;

-- ---------------------------
-- Functions
-- ---------------------------
-- Compute total quantity for product (used before insert/update to set NEW.total_quantity)
create or replace function public.compute_product_total_quantity()
returns trigger language plpgsql as $$
begin
  NEW.total_quantity := coalesce(NEW.quantity, 0) + coalesce((select sum(quantity) from public.subproducts where product_id = NEW.id), 0);
  return NEW;
end;
$$;

-- Generate product_code using the products_seq
create or replace function public.generate_product_code()
returns trigger language plpgsql as $$
begin
  if coalesce(NEW.product_code, '') = '' then
    NEW.product_code := 'CP' || to_char(nextval('public.products_seq'), '00000') || '-000';
  end if;
  return NEW;
end;
$$;

-- Generate subproduct fields (sub_index and subproduct_code) before insert
create or replace function public.generate_subproduct_fields()
returns trigger language plpgsql as $$
declare
  max_idx integer;
  parent_code text;
begin
  if NEW.sub_index is null then
    select coalesce(max(sub_index), 0) into max_idx from public.subproducts where product_id = NEW.product_id;
    NEW.sub_index := max_idx + 1;
  end if;

  select product_code into parent_code from public.products where id = NEW.product_id;
  if parent_code is null then
    raise exception 'Parent product % has no product_code', NEW.product_id;
  end if;
  NEW.subproduct_code := regexp_replace(parent_code, '-000$', '-' || to_char(NEW.sub_index, '000'));
  return NEW;
end;
$$;

-- Update parent product total_quantity after subproduct changes
create or replace function public.update_parent_product_total_quantity()
returns trigger language plpgsql as $$
declare
  v_product_id uuid;
begin
  if (TG_OP = 'DELETE') then
    v_product_id := OLD.product_id;
  else
    v_product_id := NEW.product_id;
  end if;

  update public.products
  set total_quantity = quantity + coalesce((select sum(s.quantity) from public.subproducts s where s.product_id = v_product_id), 0)
  where id = v_product_id;

  if (TG_OP = 'DELETE') then
    return OLD;
  else
    return NEW;
  end if;
end;
$$;

-- ---------------------------
-- Triggers
-- ---------------------------
drop trigger if exists trg_generate_product_code on public.products;
create trigger trg_generate_product_code
before insert on public.products
for each row
execute function public.generate_product_code();

drop trigger if exists trg_compute_product_total_quantity on public.products;
create trigger trg_compute_product_total_quantity
before insert or update on public.products
for each row
execute function public.compute_product_total_quantity();

drop trigger if exists trg_generate_subproduct_fields on public.subproducts;
create trigger trg_generate_subproduct_fields
before insert on public.subproducts
for each row
execute function public.generate_subproduct_fields();

drop trigger if exists trg_update_product_total_quantity_after_insert on public.subproducts;
create trigger trg_update_product_total_quantity_after_insert
after insert on public.subproducts
for each row
execute function public.update_parent_product_total_quantity();

drop trigger if exists trg_update_product_total_quantity_after_update on public.subproducts;
create trigger trg_update_product_total_quantity_after_update
after update on public.subproducts
for each row
execute function public.update_parent_product_total_quantity();

drop trigger if exists trg_update_product_total_quantity_after_delete on public.subproducts;
create trigger trg_update_product_total_quantity_after_delete
after delete on public.subproducts
for each row
execute function public.update_parent_product_total_quantity();

-- ---------------------------
-- Row Level Security (RLS) and Policies
-- ---------------------------
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.subproducts enable row level security;

-- Remove legacy description columns if present
alter table public.categories drop column if exists description;
alter table public.products drop column if exists description;
alter table public.subproducts drop column if exists description;

-- Public read policies
drop policy if exists "Public can read categories" on public.categories;
create policy "Public can read categories"
on public.categories for select
to anon, authenticated
using (true);

drop policy if exists "Public can read products" on public.products;
create policy "Public can read products"
on public.products for select
to anon, authenticated
using (true);

drop policy if exists "Public can read subproducts" on public.subproducts;
create policy "Public can read subproducts"
on public.subproducts for select
to anon, authenticated
using (true);

-- Authenticated write policies
drop policy if exists "Authenticated users can insert categories" on public.categories;
create policy "Authenticated users can insert categories"
on public.categories for insert
to authenticated
with check (true);

drop policy if exists "Authenticated users can update categories" on public.categories;
create policy "Authenticated users can update categories"
on public.categories for update
to authenticated
using (true)
with check (true);

drop policy if exists "Authenticated users can delete categories" on public.categories;
create policy "Authenticated users can delete categories"
  on public.categories for delete
  to authenticated
  using (true);

drop policy if exists "Authenticated users can insert products" on public.products;
create policy "Authenticated users can insert products"
on public.products for insert
to authenticated
with check (true);

drop policy if exists "Authenticated users can update products" on public.products;
create policy "Authenticated users can update products"
on public.products for update
to authenticated
using (true)
with check (true);

drop policy if exists "Authenticated users can delete products" on public.products;
create policy "Authenticated users can delete products"
on public.products for delete
to authenticated
using (true);

drop policy if exists "Authenticated users can insert subproducts" on public.subproducts;
create policy "Authenticated users can insert subproducts"
on public.subproducts for insert
to authenticated
with check (true);

drop policy if exists "Authenticated users can update subproducts" on public.subproducts;
create policy "Authenticated users can update subproducts"
on public.subproducts for update
to authenticated
using (true)
with check (true);

drop policy if exists "Authenticated users can delete subproducts" on public.subproducts;
create policy "Authenticated users can delete subproducts"
on public.subproducts for delete
to authenticated
using (true);

-- ---------------------------
-- Grants
-- ---------------------------
grant select on public.categories, public.products, public.subproducts to anon, authenticated;
grant insert, update on public.categories, public.products, public.subproducts to authenticated;
grant delete on public.products, public.subproducts, public.categories to authenticated;

-- ---------------------------
-- Backfills and maintenance (safe to run after schema creation)
-- ---------------------------
-- Backfill existing products with product_code in strict incremental format
with ordered_products as (
  select id,
         row_number() over (order by created_at, id) as rn
  from public.products
)
update public.products p
set product_code = 'CP' || to_char(o.rn, '00000') || '-000'
from ordered_products o
where p.id = o.id;

-- Backfill existing subproducts with sequential sub_index and subproduct_code per product
with ordered_subproducts as (
  select id,
         product_id,
         row_number() over (partition by product_id order by created_at, id) as rn
  from public.subproducts
)
update public.subproducts s
set sub_index = o.rn,
    subproduct_code = regexp_replace(p.product_code, '-000$', '-' || to_char(o.rn, '000'))
from ordered_subproducts o
join public.products p on p.id = o.product_id
where s.id = o.id;

-- Ensure sequence starts after the last assigned product numeric portion
DO $$
declare
  maxnum int;
begin
  select max((substring(product_code from '^CP([0-9]+)-000$'))::int) into maxnum
    from public.products where product_code ~ '^CP[0-9]{5}-000$';
  if maxnum is null then
    maxnum := 0;
  end if;
  perform setval('public.products_seq', maxnum + 1, false);
end$$;

-- Backfill product total_quantity from existing products and subproducts
update public.products p
set total_quantity = coalesce(p.quantity, 0) + coalesce((select sum(quantity) from public.subproducts where product_id = p.id), 0);

-- Note about concurrency
-- The trigger that generates sub_index uses a MAX(sub_index) lookup per product. In high-concurrency environments
-- consider using an advisory lock per product or generating subproduct codes in the application to avoid race conditions.
------------------------------
ALTER TABLE public.categories
ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT '';


-- 1) Columnas necesarias
alter table public.products
  add column if not exists product_code text,
  add column if not exists personalizado boolean not null default false,
  add column if not exists costo_personalizado numeric(10,2) not null default 0 check (costo_personalizado >= 0);

alter table public.subproducts
  add column if not exists sub_index integer not null default 0,
  add column if not exists subproduct_code text,
  add column if not exists personalizado boolean not null default false,
  add column if not exists costo_personalizado numeric(10,2) not null default 0 check (costo_personalizado >= 0);

-- 2) Secuencia para productos
create sequence if not exists public.products_seq;

-- 3) Función para generar product_code
create or replace function public.generate_product_code()
returns trigger language plpgsql as $$
begin
  if coalesce(NEW.product_code, '') = '' then
    NEW.product_code := 'CP' || to_char(nextval('public.products_seq'), '00000') || '-000';
  end if;
  return NEW;
end;
$$;

-- 4) Función para generar subproducto
create or replace function public.generate_subproduct_fields()
returns trigger language plpgsql as $$
declare
  max_idx integer;
  parent_code text;
begin
  if NEW.sub_index is null or NEW.sub_index = 0 then
    select coalesce(max(sub_index), 0) into max_idx
      from public.subproducts
     where product_id = NEW.product_id;
    NEW.sub_index := max_idx + 1;
  end if;

  select product_code into parent_code
    from public.products
   where id = NEW.product_id;

  if parent_code is null then
    raise exception 'Parent product % has no product_code', NEW.product_id;
  end if;

  NEW.subproduct_code := regexp_replace(parent_code, '-000$', '-' || to_char(NEW.sub_index, '000'));
  return NEW;
end;
$$;

-- 5) Triggers
drop trigger if exists trg_generate_product_code on public.products;
create trigger trg_generate_product_code
before insert on public.products
for each row
execute function public.generate_product_code();

drop trigger if exists trg_generate_subproduct_fields on public.subproducts;
create trigger trg_generate_subproduct_fields
before insert on public.subproducts
for each row
execute function public.generate_subproduct_fields();



-- Productos existentes
with ordered_products as (
  select id,
         row_number() over (order by created_at, id) as rn
  from public.products
)
update public.products p
set product_code = 'CP' || to_char(o.rn, '00000') || '-000'
from ordered_products o
where p.id = o.id;

-- Subproductos existentes
with ordered_subproducts as (
  select id,
         product_id,
         row_number() over (partition by product_id order by created_at, id) as rn
  from public.subproducts
)
update public.subproducts s
set sub_index = o.rn,
    subproduct_code = regexp_replace(p.product_code, '-000$', '-' || to_char(o.rn, '000'))
from ordered_subproducts o
join public.products p on p.id = o.product_id
where s.id = o.id;


do $$
declare
  maxnum int;
begin
  select max((substring(product_code from '^CP([0-9]+)-000$'))::int)
    into maxnum
    from public.products
   where product_code ~ '^CP[0-9]{5}-000$';

  if maxnum is null then
    maxnum := 0;
  end if;

  perform setval('public.products_seq', maxnum + 1, false);
end
$$;

