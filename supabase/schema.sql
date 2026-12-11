-- Rulează integral în Supabase > SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.employees (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.absences (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees(id) on delete cascade,
  type text not null check (type in ('CO','CP','CM','ZLP','cp')),
  start_date date not null,
  end_date date not null,
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);
create table if not exists public.holiday_periods (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  year integer not null,
  start_date date,
  end_date date,
  priority uuid[] not null default '{}',
  unique(name, year),
  check (start_date is null or end_date is null or end_date >= start_date)
);
create table if not exists public.settings (
  id integer primary key check (id=1),
  rotation_anchor_date date not null default date '2026-01-01',
  rotation_anchor_shift text not null default 'Zi' check (rotation_anchor_shift in ('Zi','Noapte'))
);
insert into public.settings(id) values(1) on conflict(id) do nothing;

alter table public.employees enable row level security;
alter table public.absences enable row level security;
alter table public.holiday_periods enable row level security;
alter table public.settings enable row level security;

-- Citire publică; modificări doar pentru utilizatorul al cărui e-mail este setat mai jos.
-- Înlocuiește adminul@exemplu.ro cu adresa ta reală.
create policy "public read employees" on public.employees for select using (true);
create policy "admin insert employees" on public.employees for insert to authenticated
  with check (lower((auth.jwt()->>'email')) = 'adminul@exemplu.ro');
create policy "admin update employees" on public.employees for update to authenticated
  using (lower((auth.jwt()->>'email')) = 'adminul@exemplu.ro')
  with check (lower((auth.jwt()->>'email')) = 'bogdanadochiei@gmail.com');
create policy "admin delete employees" on public.employees for delete to authenticated
  using (lower((auth.jwt()->>'email')) = 'bogdanadochiei@gmail.com');

create policy "public read absences" on public.absences for select using (true);
create policy "admin insert absences" on public.absences for insert to authenticated
  with check (lower((auth.jwt()->>'email')) = 'bogdanadochiei@gmail.com');
create policy "admin update absences" on public.absences for update to authenticated
  using (lower((auth.jwt()->>'email')) = 'bogdanadochiei@gmail.com')
  with check (lower((auth.jwt()->>'email')) = 'bogdanadochiei@gmail.com');
create policy "admin delete absences" on public.absences for delete to authenticated
  using (lower((auth.jwt()->>'email')) = 'bogdanadochiei@gmail.com');

create policy "public read holidays" on public.holiday_periods for select using (true);
create policy "admin insert holidays" on public.holiday_periods for insert to authenticated
  with check (lower((auth.jwt()->>'email')) = 'bogdanadochiei@gmail.com');
create policy "admin update holidays" on public.holiday_periods for update to authenticated
  using (lower((auth.jwt()->>'email')) = 'bogdanadochiei@gmail.com')
  with check (lower((auth.jwt()->>'email')) = 'bogdanadochiei@gmail.com');
create policy "admin delete holidays" on public.holiday_periods for delete to authenticated
  using (lower((auth.jwt()->>'email')) = 'bogdanadochiei@gmail.com');

create policy "public read settings" on public.settings for select using (true);
create policy "admin update settings" on public.settings for update to authenticated
  using (lower((auth.jwt()->>'email')) = 'bogdanadochiei@gmail.com')
  with check (lower((auth.jwt()->>'email')) = 'bogdanadochiei@gmail.com');
create policy "admin insert settings" on public.settings for insert to authenticated
  with check (lower((auth.jwt()->>'email')) = 'bogdanadochiei@gmail.com');
