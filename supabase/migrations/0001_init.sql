-- Naam Jap: cloud schema with Row Level Security.
-- Every row belongs to one user. Policies restrict each user to their own rows.

create table if not exists public.mantras (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  text text not null check (char_length(text) between 1 and 120),
  description text not null default '' check (char_length(description) <= 300),
  description_hi text,
  is_custom boolean not null default false,
  is_favourite boolean not null default false,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  primary key (user_id, id)
);

create table if not exists public.jap_records (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  mantra_id text not null,
  record_date date not null,
  count integer not null check (count >= 0),
  started_at timestamptz,
  last_at timestamptz,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  primary key (user_id, id)
);

-- Used by the pull query: "rows changed since my last sync".
create index if not exists jap_records_user_updated_idx on public.jap_records (user_id, updated_at);
create index if not exists mantras_user_updated_idx on public.mantras (user_id, updated_at);

alter table public.mantras enable row level security;
alter table public.jap_records enable row level security;

create policy "mantras: owner can read" on public.mantras
  for select using (auth.uid() = user_id);
create policy "mantras: owner can insert" on public.mantras
  for insert with check (auth.uid() = user_id);
create policy "mantras: owner can update" on public.mantras
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "mantras: owner can delete" on public.mantras
  for delete using (auth.uid() = user_id);

create policy "records: owner can read" on public.jap_records
  for select using (auth.uid() = user_id);
create policy "records: owner can insert" on public.jap_records
  for insert with check (auth.uid() = user_id);
create policy "records: owner can update" on public.jap_records
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "records: owner can delete" on public.jap_records
  for delete using (auth.uid() = user_id);
