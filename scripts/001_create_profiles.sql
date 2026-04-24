-- 001_create_profiles.sql
-- Profile table mirrors auth.users and stores user-editable data
-- (bio, avatar, verified badge, privacy toggle, display name, etc).

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  display_name text,
  bio text default '',
  avatar_url text,
  cover_url text,
  verified boolean not null default false,
  private_mode boolean not null default false,
  follower_count integer not null default 0,
  following_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Keep updated_at in sync on UPDATE.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- RLS: everyone can read non-private profiles; only owner can update.
alter table public.profiles enable row level security;

drop policy if exists "profiles_select_public_or_owner" on public.profiles;
create policy "profiles_select_public_or_owner"
  on public.profiles for select
  using (
    -- Non-private profiles are visible to everyone (including anon).
    private_mode = false
    -- Owner always sees their own profile.
    or auth.uid() = id
    -- Accepted follower of a private profile can see it.
    or exists (
      select 1 from public.follows f
      where f.follower_id = auth.uid()
        and f.following_id = profiles.id
        and f.status = 'accepted'
    )
  );

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id);

drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_delete_own"
  on public.profiles for delete
  using (auth.uid() = id);

create index if not exists profiles_username_idx on public.profiles (username);
