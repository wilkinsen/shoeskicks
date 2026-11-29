-- ==========================================
-- SHOESKICKS DATABASE
-- ==========================================

create extension if not exists pgcrypto;

-- ==========================================
-- 1. PROFILES
-- ==========================================

create table if not exists public.profiles (
  id uuid primary key references auth.users(id)
    on delete cascade,

  full_name text,
  phone text,

  created_at timestamptz not null default now()
);

-- ==========================================
-- 2. BRANCHES
-- ==========================================

create table if not exists public.branches (
  id uuid primary key default gen_random_uuid(),

  name text not null,
  address text,
  phone text,

  is_active boolean not null default true,

  created_at timestamptz not null default now()
);

-- ==========================================
-- 3. SERVICES
-- ==========================================

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),

  name text not null unique,
  price integer not null check (price >= 0),

  estimated_days_min integer not null default 1,
  estimated_days_max integer not null default 3,

  is_active boolean not null default true,
  sort_order integer not null default 0
);

-- ==========================================
-- 4. BOOKINGS
-- ==========================================

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),

  booking_code text unique not null
    default (
      'SK-' ||
      upper(substr(encode(gen_random_bytes(6),'hex'),1,10))
    ),

  user_id uuid not null references auth.users(id)
    on delete cascade,

  branch_id uuid not null references public.branches(id),
  service_id uuid not null references public.services(id),

  customer_name text not null,
  customer_phone text not null,

  shoe_brand_model text not null,
  shoe_material text,

  quantity integer not null
    check (quantity between 1 and 10),

  preferred_date date not null,
  preferred_time text,

  notes text,
  photo_path text,

  unit_price integer not null,
  total_price integer not null,

  estimated_days_min integer not null default 1,
  estimated_days_max integer not null default 3,

  estimated_completion_date date,

  status text not null default 'Menunggu Konfirmasi',

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists bookings_user_created_idx
on public.bookings(user_id, created_at desc);

-- ==========================================
-- 5. VALIDASI HARGA DAN ESTIMASI
-- ==========================================

create or replace function public.set_booking_estimate()
returns trigger
language plpgsql
as $$
declare
  svc public.services%rowtype;
begin

  select *
  into svc
  from public.services
  where id = new.service_id
    and is_active = true;

  if not found then
    raise exception 'Layanan tidak tersedia.';
  end if;

  if not exists (
    select 1
    from public.branches
    where id = new.branch_id
      and is_active = true
  ) then
    raise exception 'Cabang tidak tersedia.';
  end if;

  new.unit_price := svc.price;
  new.total_price := svc.price * new.quantity;

  new.estimated_days_min := svc.estimated_days_min;
  new.estimated_days_max := svc.estimated_days_max;

  new.status := 'Menunggu Konfirmasi';

  if new.estimated_completion_date is null then
    new.estimated_completion_date :=
      current_date + greatest(svc.estimated_days_max, 1);
  end if;

  new.updated_at := now();

  return new;
end;
$$;

drop trigger if exists bookings_set_estimate
on public.bookings;

create trigger bookings_set_estimate
before insert or update on public.bookings
for each row
execute function public.set_booking_estimate();

-- ==========================================
-- 6. AUTO CREATE PROFILE
-- ==========================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin

  insert into public.profiles (id, full_name)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name'
  )
  on conflict (id)
  do update set full_name = excluded.full_name;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created
on auth.users;

create trigger on_auth_user_created
after insert on auth.users
for each row
execute procedure public.handle_new_user();

-- ==========================================
-- 7. DEFAULT SERVICES
-- ==========================================

insert into public.services (
  name,
  price,
  estimated_days_min,
  estimated_days_max,
  sort_order
)
values
  ('Fast Cleaning',35000,1,1,1),
  ('Deep Cleaning',60000,2,3,2),
  ('Whitening Treatment',55000,2,4,3),
  ('Unyellowing Treatment',75000,3,5,4),
  ('Suede & Nubuck Care',65000,2,4,5),
  ('Leather Care',70000,2,4,6)

on conflict(name)
do update set
  price = excluded.price,
  estimated_days_min = excluded.estimated_days_min,
  estimated_days_max = excluded.estimated_days_max,
  sort_order = excluded.sort_order;

-- ==========================================
-- 8. ROW LEVEL SECURITY
-- ==========================================

alter table public.profiles enable row level security;
alter table public.branches enable row level security;
alter table public.services enable row level security;
alter table public.bookings enable row level security;

drop policy if exists "profile read own"
on public.profiles;

create policy "profile read own"
on public.profiles
for select
to authenticated
using (auth.uid() = id);

drop policy if exists "profile update own"
on public.profiles;

create policy "profile update own"
on public.profiles
for update
to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

drop policy if exists "active branches readable"
on public.branches;

create policy "active branches readable"
on public.branches
for select
to anon, authenticated
using (is_active = true);

drop policy if exists "active services readable"
on public.services;

create policy "active services readable"
on public.services
for select
to anon, authenticated
using (is_active = true);

drop policy if exists "customer reads own bookings"
on public.bookings;

create policy "customer reads own bookings"
on public.bookings
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "customer creates own bookings"
on public.bookings;

create policy "customer creates own bookings"
on public.bookings
for insert
to authenticated
with check (auth.uid() = user_id);

-- ==========================================
-- 9. STORAGE FOTO SEPATU
-- ==========================================

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'shoe-photos',
  'shoe-photos',
  false,
  5242880,
  array['image/jpeg','image/png','image/webp']
)
on conflict(id)
do update set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types =
    array['image/jpeg','image/png','image/webp'];

drop policy if exists "customer uploads own shoe photos"
on storage.objects;

create policy "customer uploads own shoe photos"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'shoe-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "customer reads own shoe photos"
on storage.objects;

create policy "customer reads own shoe photos"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'shoe-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);