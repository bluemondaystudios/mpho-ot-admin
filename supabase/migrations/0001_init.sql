-- Mpho Lefophane OT — practice admin schema
-- Run in Supabase → SQL Editor (or `supabase db push`).
--
-- Security model: this database holds health information (POPIA special
-- personal information). Every table has Row Level Security enabled and only
-- users listed in public.staff can read or write anything. Creating an auth
-- user is NOT enough to get access — add them to staff as well (see bottom).

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Staff allow-list
-- ---------------------------------------------------------------------------
create table public.staff (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  full_name  text,
  role       text not null default 'admin' check (role in ('admin', 'therapist', 'reception')),
  created_at timestamptz not null default now()
);

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.staff where user_id = auth.uid());
$$;

-- ---------------------------------------------------------------------------
-- Practice settings (single row, id = 1)
-- ---------------------------------------------------------------------------
create table public.practice_settings (
  id                   int primary key default 1 check (id = 1),
  practice_name        text not null default 'Mpho Lefophane Occupational Therapy',
  practitioner_name    text default 'Mpho Lefophane',
  qualification        text default 'B.OT',
  hpcsa_number         text,
  practice_number      text,
  vat_number           text,
  address              text,
  phone                text,
  email                text,
  bank_name            text,
  bank_account_name    text,
  bank_account_number  text,
  bank_branch_code     text,
  invoice_prefix       text not null default 'INV-',
  next_invoice_number  int  not null default 1,
  payment_terms_days   int  not null default 30,
  invoice_footer       text,
  updated_at           timestamptz not null default now()
);
insert into public.practice_settings (id) values (1);

-- ---------------------------------------------------------------------------
-- Services / tariff catalogue
-- ---------------------------------------------------------------------------
create table public.services (
  id                    uuid primary key default gen_random_uuid(),
  name                  text not null,
  tariff_code           text,
  default_duration_min  int  not null default 60,
  default_price         numeric(10,2) not null default 0,
  active                boolean not null default true,
  created_at            timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Clients
-- ---------------------------------------------------------------------------
create table public.clients (
  id                      uuid primary key default gen_random_uuid(),
  first_name              text not null,
  last_name               text not null,
  preferred_name          text,
  date_of_birth           date,
  sex                     text,
  id_number               text,
  phone                   text,
  email                   text,
  address                 text,
  -- Paediatric clients
  guardian_name           text,
  guardian_relationship   text,
  guardian_phone          text,
  guardian_email          text,
  school                  text,
  grade                   text,
  -- Clinical
  referral_source         text,
  referring_practitioner  text,
  diagnosis               text,
  icd10_codes             text,
  -- Billing
  payment_method          text not null default 'private' check (payment_method in ('private', 'medical_aid', 'other')),
  medical_aid_scheme      text,
  medical_aid_plan        text,
  medical_aid_number      text,
  main_member_name        text,
  main_member_id_number   text,
  dependant_code          text,
  -- Admin
  status                  text not null default 'active' check (status in ('active', 'waitlist', 'discharged')),
  consent_popia           boolean not null default false,
  consent_date            date,
  notes                   text,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);
create index clients_name_idx on public.clients (last_name, first_name);

-- ---------------------------------------------------------------------------
-- Appointments
-- ---------------------------------------------------------------------------
create table public.appointments (
  id                uuid primary key default gen_random_uuid(),
  client_id         uuid not null references public.clients (id) on delete cascade,
  service_id        uuid references public.services (id) on delete set null,
  starts_at         timestamptz not null,
  ends_at           timestamptz not null,
  location_type     text not null default 'rooms' check (location_type in ('rooms', 'home', 'school', 'work', 'virtual', 'other')),
  location_address  text,
  status            text not null default 'scheduled' check (status in ('scheduled', 'confirmed', 'completed', 'cancelled', 'no_show')),
  notes             text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index appointments_starts_idx on public.appointments (starts_at);
create index appointments_client_idx on public.appointments (client_id);

-- ---------------------------------------------------------------------------
-- Session notes (SOAP)
-- ---------------------------------------------------------------------------
create table public.session_notes (
  id              uuid primary key default gen_random_uuid(),
  client_id       uuid not null references public.clients (id) on delete cascade,
  appointment_id  uuid references public.appointments (id) on delete set null,
  session_date    date not null default current_date,
  subjective      text,
  objective       text,
  assessment      text,
  plan            text,
  goals           text,
  created_by      uuid default auth.uid() references auth.users (id),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index session_notes_client_idx on public.session_notes (client_id, session_date desc);

-- ---------------------------------------------------------------------------
-- Invoices
-- ---------------------------------------------------------------------------
create table public.invoices (
  id              uuid primary key default gen_random_uuid(),
  invoice_number  text not null unique,
  client_id       uuid not null references public.clients (id) on delete restrict,
  issue_date      date not null default current_date,
  due_date        date,
  status          text not null default 'draft' check (status in ('draft', 'issued', 'paid', 'void')),
  bill_to         text not null default 'client' check (bill_to in ('client', 'medical_aid')),
  amount_paid     numeric(10,2) not null default 0,
  paid_at         date,
  notes           text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index invoices_client_idx on public.invoices (client_id);

create table public.invoice_items (
  id              uuid primary key default gen_random_uuid(),
  invoice_id      uuid not null references public.invoices (id) on delete cascade,
  appointment_id  uuid references public.appointments (id) on delete set null,
  service_date    date,
  description     text not null,
  tariff_code     text,
  icd10_codes     text,
  quantity        numeric(10,2) not null default 1,
  unit_price      numeric(10,2) not null default 0,
  position        int not null default 0
);
create index invoice_items_invoice_idx on public.invoice_items (invoice_id);

-- Atomically allocate the next invoice number (e.g. INV-0001).
create or replace function public.next_invoice_number()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  n int;
  p text;
begin
  if not public.is_staff() then
    raise exception 'not authorised';
  end if;
  update public.practice_settings
     set next_invoice_number = next_invoice_number + 1
   where id = 1
  returning next_invoice_number - 1, invoice_prefix into n, p;
  return p || lpad(n::text, 4, '0');
end;
$$;

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger touch before update on public.practice_settings for each row execute function public.touch_updated_at();
create trigger touch before update on public.clients           for each row execute function public.touch_updated_at();
create trigger touch before update on public.appointments      for each row execute function public.touch_updated_at();
create trigger touch before update on public.session_notes     for each row execute function public.touch_updated_at();
create trigger touch before update on public.invoices          for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security: staff only, everywhere
-- ---------------------------------------------------------------------------
alter table public.staff             enable row level security;
alter table public.practice_settings enable row level security;
alter table public.services          enable row level security;
alter table public.clients           enable row level security;
alter table public.appointments      enable row level security;
alter table public.session_notes     enable row level security;
alter table public.invoices          enable row level security;
alter table public.invoice_items     enable row level security;

create policy "staff can read staff" on public.staff for select using (public.is_staff());

create policy "staff only" on public.practice_settings for all using (public.is_staff()) with check (public.is_staff());
create policy "staff only" on public.services          for all using (public.is_staff()) with check (public.is_staff());
create policy "staff only" on public.clients           for all using (public.is_staff()) with check (public.is_staff());
create policy "staff only" on public.appointments      for all using (public.is_staff()) with check (public.is_staff());
create policy "staff only" on public.session_notes     for all using (public.is_staff()) with check (public.is_staff());
create policy "staff only" on public.invoices          for all using (public.is_staff()) with check (public.is_staff());
create policy "staff only" on public.invoice_items     for all using (public.is_staff()) with check (public.is_staff());

revoke execute on function public.next_invoice_number() from anon;

-- ---------------------------------------------------------------------------
-- Starter service catalogue (edit prices/codes in the app under Settings)
-- ---------------------------------------------------------------------------
insert into public.services (name, default_duration_min, default_price) values
  ('Initial assessment',                      90, 0),
  ('Follow-up therapy session',               60, 0),
  ('School readiness assessment',            120, 0),
  ('Home modification assessment',           120, 0),
  ('Functional capacity evaluation',         180, 0),
  ('Report writing',                          60, 0);

-- ---------------------------------------------------------------------------
-- AFTER creating your login (Authentication → Users → Add user), grant access:
--
--   insert into public.staff (user_id, full_name)
--   select id, 'Mpho Lefophane' from auth.users where email = 'you@example.com';
-- ---------------------------------------------------------------------------
