-- Onio schema for Supabase (Postgres).
-- Apply this in the SQL editor, or with the database password / authenticated MCP.
-- Auth users live in auth.users. These tables hold warehouse data.

create table if not exists profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  onboarded boolean not null default false,
  lang text not null default 'en' check (lang in ('en', 'hi', 'mr')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists warehouses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  location text,
  storage text not null default 'ambient' check (storage in ('ambient', 'forced', 'cold')),
  created_at timestamptz not null default now()
);

create table if not exists warehouse_members (
  warehouse_id uuid not null references warehouses(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  name text not null,
  contact text not null,
  role text not null check (role in ('Owner', 'Supervisor', 'Field staff')),
  created_at timestamptz not null default now(),
  primary key (warehouse_id, contact)
);

create table if not exists devices (
  id text primary key,
  warehouse_id uuid references warehouses(id) on delete cascade,
  key_hash text not null,
  container_name text,
  variety text,
  load_kg integer,
  bay text,
  firmware text,
  last_seen timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists readings (
  id bigint generated always as identity primary key,
  device_id text not null references devices(id) on delete cascade,
  ts timestamptz not null default now(),
  t1 real,
  rh1 real,
  t2 real,
  rh2 real,
  h2s real,
  h2s_raw integer,
  rssi smallint,
  relays jsonb
);
create index if not exists readings_device_ts on readings (device_id, ts desc);

create table if not exists commands (
  id bigint generated always as identity primary key,
  device_id text not null references devices(id) on delete cascade,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  delivered_at timestamptz
);

create table if not exists alerts (
  id bigint generated always as identity primary key,
  device_id text not null references devices(id) on delete cascade,
  severity text not null check (severity in ('critical', 'warning', 'info')),
  title text not null,
  detail text,
  state text not null default 'open' check (state in ('open', 'acknowledged', 'resolved')),
  created_at timestamptz not null default now()
);

alter table profiles enable row level security;
alter table warehouses enable row level security;
alter table warehouse_members enable row level security;
alter table devices enable row level security;
alter table readings enable row level security;
alter table alerts enable row level security;
alter table commands enable row level security;

create policy "own profile" on profiles for select to authenticated using (auth.uid() = user_id);
create policy "update own profile" on profiles for update to authenticated using (auth.uid() = user_id);
create policy "insert own profile" on profiles for insert to authenticated with check (auth.uid() = user_id);

create policy "read own warehouses" on warehouses for select to authenticated using (
  owner_id = auth.uid()
  or exists (
    select 1 from warehouse_members m
    where m.warehouse_id = warehouses.id and m.user_id = auth.uid()
  )
);
create policy "insert own warehouses" on warehouses for insert to authenticated with check (owner_id = auth.uid());
create policy "update own warehouses" on warehouses for update to authenticated using (owner_id = auth.uid());

create policy "read warehouse members" on warehouse_members for select to authenticated using (
  exists (
    select 1 from warehouses w
    where w.id = warehouse_members.warehouse_id
      and (
        w.owner_id = auth.uid()
        or exists (
          select 1 from warehouse_members m
          where m.warehouse_id = w.id and m.user_id = auth.uid()
        )
      )
  )
);

create policy "read warehouse devices" on devices for select to authenticated using (
  exists (select 1 from warehouses w where w.id = devices.warehouse_id and w.owner_id = auth.uid())
);
create policy "read warehouse readings" on readings for select to authenticated using (
  exists (
    select 1 from devices d
    join warehouses w on w.id = d.warehouse_id
    where d.id = readings.device_id and w.owner_id = auth.uid()
  )
);
create policy "read warehouse alerts" on alerts for select to authenticated using (
  exists (
    select 1 from devices d
    join warehouses w on w.id = d.warehouse_id
    where d.id = alerts.device_id and w.owner_id = auth.uid()
  )
);
