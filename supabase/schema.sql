-- Onio schema for Supabase (Postgres). Run in the Supabase SQL editor.

create table if not exists warehouses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  location text,
  created_at timestamptz not null default now()
);

create table if not exists devices (
  id text primary key,                       -- e.g. KSH-1042
  warehouse_id uuid references warehouses(id) on delete cascade,
  key_hash text not null,                    -- sha256 of the device key
  container_name text,
  variety text,
  load_kg integer,
  bay text,                                  -- e.g. h1:0-2
  firmware text,
  last_seen timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists readings (
  id bigint generated always as identity primary key,
  device_id text not null references devices(id) on delete cascade,
  ts timestamptz not null default now(),
  t1 real, rh1 real,                         -- sensor 1
  t2 real, rh2 real,                         -- sensor 2
  h2s real, h2s_raw integer,
  rssi smallint,
  relays jsonb                               -- {"fan":true,"cooling":false,"uvc":true,"aux":false}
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
  severity text not null check (severity in ('critical','warning','info')),
  title text not null,
  detail text,
  state text not null default 'open' check (state in ('open','acknowledged','resolved')),
  created_at timestamptz not null default now()
);

create table if not exists profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'operator' check (role in ('admin','operator'))
);

-- Row level security: logged-in users read; only the server (service role) writes readings.
alter table devices  enable row level security;
alter table readings enable row level security;
alter table alerts   enable row level security;
alter table commands enable row level security;
alter table profiles enable row level security;

create policy "read devices"  on devices  for select to authenticated using (true);
create policy "read readings" on readings for select to authenticated using (true);
create policy "read alerts"   on alerts   for select to authenticated using (true);
create policy "own profile"   on profiles for select to authenticated using (auth.uid() = user_id);

-- Live updates in the dashboard
alter publication supabase_realtime add table readings, alerts;
