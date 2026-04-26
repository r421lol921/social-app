-- Creates a public profiles table that is linked to Supabase auth users.
-- Each row corresponds to one atproto account (identified by its DID).
-- RLS ensures users can only access their own profile data.

create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  atproto_did text unique,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id);

create policy "profiles_delete_own"
  on public.profiles for delete
  using (auth.uid() = id);

-- Auto-create a profile row whenever a new Supabase user is created.
-- Uses security definer so it bypasses RLS (runs as table owner).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, atproto_did)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'atproto_did', null)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();
