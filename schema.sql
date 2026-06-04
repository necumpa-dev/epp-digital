-- ============================================================
-- EPP DIGITAL — Schema PostgreSQL para Supabase
-- Ejecutar en: Supabase Dashboard → SQL Editor
-- ============================================================

-- Extensión para UUIDs
create extension if not exists "uuid-ossp";

-- ============================================================
-- 1. USUARIOS (extiende auth.users de Supabase)
-- ============================================================
create table if not exists public.usuarios (
  id          uuid primary key references auth.users(id) on delete cascade,
  nombre      text not null,
  email       text not null unique,
  rol         text not null check (rol in ('admin', 'supervisor', 'almacenero')),
  avatar_url  text,
  created_at  timestamptz default now()
);

-- RLS
alter table public.usuarios enable row level security;
create policy "usuarios_self_read" on public.usuarios
  for select using (auth.uid() = id);
create policy "usuarios_admin_all" on public.usuarios
  for all using (
    exists (select 1 from public.usuarios u where u.id = auth.uid() and u.rol = 'admin')
  );

-- ============================================================
-- 2. ÁREAS
-- ============================================================
create table if not exists public.areas (
  id          uuid primary key default uuid_generate_v4(),
  nombre      text not null unique,
  codigo      text not null unique,
  responsable text,
  created_at  timestamptz default now()
);

alter table public.areas enable row level security;
create policy "areas_all_autenticados" on public.areas
  for all using (auth.role() = 'authenticated');

-- ============================================================
-- 3. TRABAJADORES
-- ============================================================
create table if not exists public.trabajadores (
  id             uuid primary key default uuid_generate_v4(),
  dni            varchar(8) not null unique,
  nombres        text not null,
  apellidos      text not null,
  cargo          text not null,
  area_id        uuid references public.areas(id),
  activo         boolean default true,
  foto_url       text,
  talla_casco    varchar(5),
  talla_chaleco  varchar(5),
  talla_zapatos  varchar(5),
  created_at     timestamptz default now()
);

alter table public.trabajadores enable row level security;
create policy "trabajadores_autenticados" on public.trabajadores
  for all using (auth.role() = 'authenticated');

-- Índices
create index if not exists idx_trabajadores_dni on public.trabajadores(dni);
create index if not exists idx_trabajadores_activo on public.trabajadores(activo);

-- ============================================================
-- 4. CATÁLOGO DE EPP
-- ============================================================
create table if not exists public.epp_catalogo (
  id              uuid primary key default uuid_generate_v4(),
  codigo          varchar(20) not null unique,
  nombre          text not null,
  descripcion     text,
  categoria       text not null check (categoria in (
                    'cabeza','ojos_cara','respiratorio','manos',
                    'pies','cuerpo','auditivo','caidas'
                  )),
  tiene_talla     boolean default false,
  vida_util_dias  integer,
  imagen_url      text,
  activo          boolean default true,
  created_at      timestamptz default now()
);

alter table public.epp_catalogo enable row level security;
create policy "epp_catalogo_autenticados" on public.epp_catalogo
  for all using (auth.role() = 'authenticated');

-- ============================================================
-- 5. INVENTARIO
-- ============================================================
create table if not exists public.inventario (
  id            uuid primary key default uuid_generate_v4(),
  epp_id        uuid not null unique references public.epp_catalogo(id),
  stock_actual  integer not null default 0 check (stock_actual >= 0),
  stock_minimo  integer not null default 5,
  stock_maximo  integer not null default 100,
  ubicacion     text,
  updated_at    timestamptz default now()
);

alter table public.inventario enable row level security;
create policy "inventario_autenticados" on public.inventario
  for all using (auth.role() = 'authenticated');

-- ============================================================
-- 6. ENTREGAS
-- ============================================================
create table if not exists public.entregas (
  id              uuid primary key default uuid_generate_v4(),
  folio           text unique,  -- generado por trigger: EPP-YYYY-NNNNN
  trabajador_id   uuid not null references public.trabajadores(id),
  registrado_por  uuid not null references public.usuarios(id),
  fecha_entrega   timestamptz not null default now(),
  estado          text not null default 'pendiente'
                    check (estado in ('pendiente','firmado','anulado')),
  firma_url       text,
  foto_url        text,
  observaciones   text,
  created_at      timestamptz default now()
);

alter table public.entregas enable row level security;
create policy "entregas_autenticados" on public.entregas
  for all using (auth.role() = 'authenticated');

create index if not exists idx_entregas_trabajador on public.entregas(trabajador_id);
create index if not exists idx_entregas_fecha on public.entregas(fecha_entrega);
create index if not exists idx_entregas_estado on public.entregas(estado);

-- ============================================================
-- 7. DETALLE DE ENTREGA
-- ============================================================
create table if not exists public.entrega_detalle (
  id          uuid primary key default uuid_generate_v4(),
  entrega_id  uuid not null references public.entregas(id) on delete cascade,
  epp_id      uuid not null references public.epp_catalogo(id),
  cantidad    integer not null check (cantidad > 0),
  talla       varchar(5)
);

alter table public.entrega_detalle enable row level security;
create policy "detalle_autenticados" on public.entrega_detalle
  for all using (auth.role() = 'authenticated');

-- ============================================================
-- 8. ÓRDENES DE REPOSICIÓN
-- ============================================================
create table if not exists public.ordenes_reposicion (
  id                   uuid primary key default uuid_generate_v4(),
  epp_id               uuid not null references public.epp_catalogo(id),
  cantidad_solicitada  integer not null,
  cantidad_recibida    integer,
  estado               text not null default 'pendiente'
                         check (estado in ('pendiente','aprobada','recibida','cancelada')),
  generada_automatico  boolean default false,
  proveedor            text,
  fecha_estimada       date,
  fecha_recepcion      timestamptz,
  created_at           timestamptz default now()
);

alter table public.ordenes_reposicion enable row level security;
create policy "ordenes_autenticados" on public.ordenes_reposicion
  for all using (auth.role() = 'authenticated');

-- ============================================================
-- 9. MOVIMIENTOS DE INVENTARIO
-- ============================================================
create table if not exists public.movimientos_inventario (
  id               uuid primary key default uuid_generate_v4(),
  epp_id           uuid not null references public.epp_catalogo(id),
  tipo             text not null check (tipo in ('ingreso','egreso','ajuste')),
  cantidad         integer not null,
  stock_anterior   integer not null,
  stock_nuevo      integer not null,
  referencia_id    uuid,
  referencia_tipo  text,
  usuario_id       uuid not null references public.usuarios(id),
  created_at       timestamptz default now()
);

alter table public.movimientos_inventario enable row level security;
create policy "movimientos_autenticados" on public.movimientos_inventario
  for all using (auth.role() = 'authenticated');

-- ============================================================
-- TRIGGERS
-- ============================================================

-- Trigger 1: Generar folio único EPP-YYYY-NNNNN
create or replace function generar_folio()
returns trigger language plpgsql as $$
declare
  anio  text := to_char(now(), 'YYYY');
  seq   integer;
begin
  select count(*) + 1 into seq
  from public.entregas
  where extract(year from created_at) = extract(year from now());

  new.folio := 'EPP-' || anio || '-' || lpad(seq::text, 5, '0');
  return new;
end;
$$;

drop trigger if exists tr_generar_folio on public.entregas;
create trigger tr_generar_folio
  before insert on public.entregas
  for each row execute function generar_folio();

-- Trigger 2: Descontar stock al insertar detalle de entrega
create or replace function descontar_stock()
returns trigger language plpgsql as $$
declare
  stock_ant integer;
begin
  select stock_actual into stock_ant
  from public.inventario where epp_id = new.epp_id;

  if stock_ant < new.cantidad then
    raise exception 'Stock insuficiente para %: disponible %, solicitado %',
      new.epp_id, stock_ant, new.cantidad;
  end if;

  update public.inventario
  set stock_actual = stock_actual - new.cantidad,
      updated_at   = now()
  where epp_id = new.epp_id;

  -- Registrar movimiento
  insert into public.movimientos_inventario
    (epp_id, tipo, cantidad, stock_anterior, stock_nuevo,
     referencia_id, referencia_tipo, usuario_id)
  select
    new.epp_id, 'egreso', new.cantidad, stock_ant,
    stock_ant - new.cantidad,
    new.entrega_id, 'entrega',
    e.registrado_por
  from public.entregas e where e.id = new.entrega_id;

  return new;
end;
$$;

drop trigger if exists tr_descontar_stock on public.entrega_detalle;
create trigger tr_descontar_stock
  after insert on public.entrega_detalle
  for each row execute function descontar_stock();

-- Trigger 3: Generar orden de reposición automática
create or replace function verificar_stock_minimo()
returns trigger language plpgsql as $$
begin
  if new.stock_actual <= new.stock_minimo then
    -- Solo crear si no hay orden pendiente para este EPP
    if not exists (
      select 1 from public.ordenes_reposicion
      where epp_id = new.epp_id
        and estado in ('pendiente','aprobada')
    ) then
      insert into public.ordenes_reposicion
        (epp_id, cantidad_solicitada, generada_automatico)
      values (
        new.epp_id,
        new.stock_maximo - new.stock_actual,
        true
      );
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists tr_verificar_stock on public.inventario;
create trigger tr_verificar_stock
  after update of stock_actual on public.inventario
  for each row execute function verificar_stock_minimo();

-- Trigger 4: updated_at automático en inventario
create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists tr_updated_at_inventario on public.inventario;
create trigger tr_updated_at_inventario
  before update on public.inventario
  for each row execute function set_updated_at();

-- ============================================================
-- DATOS INICIALES
-- ============================================================

-- Áreas de ejemplo
insert into public.areas (nombre, codigo) values
  ('Operaciones', 'OPE'),
  ('Logística', 'LOG'),
  ('Seguridad SSOMA', 'SSO'),
  ('Administración', 'ADM'),
  ('Ingeniería Civil', 'ING')
on conflict do nothing;

-- Catálogo EPP
insert into public.epp_catalogo (codigo, nombre, categoria, tiene_talla, vida_util_dias) values
  ('CSC-I',   'Casco de seguridad industrial', 'cabeza', false, 1825),
  ('LEN-T',   'Lentes de seguridad transparentes', 'ojos_cara', false, 365),
  ('LEN-O',   'Lentes de seguridad oscuros', 'ojos_cara', false, 365),
  ('MSC-N95',  'Mascarilla respiratoria N95', 'respiratorio', false, 1),
  ('GNT-NIT',  'Guantes de nitrilo', 'manos', true, 30),
  ('GNT-CUE',  'Guantes de cuero reforzado', 'manos', true, 90),
  ('ZPT-PUN',  'Zapato de punta de acero', 'pies', true, 365),
  ('BOT-CAU',  'Bota de caucho', 'pies', true, 365),
  ('CHV-REF',  'Chaleco reflectivo', 'cuerpo', true, 730),
  ('ARC-SOL',  'Arnés de seguridad completo', 'caidas', false, 1825),
  ('TAP-AUD',  'Tapón auditivo (par)', 'auditivo', false, 30),
  ('OPE-ARC',  'Orejeras de arco', 'auditivo', false, 365)
on conflict do nothing;

-- Inventario inicial
insert into public.inventario (epp_id, stock_actual, stock_minimo, stock_maximo, ubicacion)
select id, 50, 10, 100, 'Almacén A'
from public.epp_catalogo
on conflict do nothing;

-- ============================================================
-- FUNCIÓN HELPER: Estadísticas para dashboard
-- ============================================================
create or replace function get_dashboard_stats()
returns json language plpgsql security definer as $$
declare
  result json;
begin
  select json_build_object(
    'entregas_hoy',    (select count(*) from public.entregas
                        where fecha_entrega::date = current_date and estado = 'firmado'),
    'entregas_semana', (select count(*) from public.entregas
                        where fecha_entrega >= date_trunc('week', now()) and estado = 'firmado'),
    'trabajadores_activos', (select count(*) from public.trabajadores where activo = true),
    'items_bajo_stock', (select count(*) from public.inventario
                         where stock_actual <= stock_minimo),
    'ordenes_pendientes', (select count(*) from public.ordenes_reposicion where estado = 'pendiente')
  ) into result;
  return result;
end;
$$;
