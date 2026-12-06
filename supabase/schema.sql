create table if not exists public.booking_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 100),
  contact text not null check (char_length(btrim(contact)) between 1 and 160),
  service text not null check (service in ('Everyday tailoring', 'Suit or formalwear', 'Occasion wear', 'Fabric consultation')),
  preferred_date date,
  note text not null default '' check (char_length(note) <= 1200),
  created_at timestamptz not null default now()
);

alter table public.booking_requests enable row level security;
revoke all on table public.booking_requests from anon, authenticated;
grant all on table public.booking_requests to service_role;
create policy booking_requests_service_role_insert
  on public.booking_requests for insert to service_role with check (true);
