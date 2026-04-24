-- 004_create_social.sql
-- Follows + notifications. Supports both instant follows (public profiles)
-- and request/accept flow (private profiles).

create table if not exists public.follows (
  id uuid primary key default gen_random_uuid(),
  follower_id uuid not null references auth.users(id) on delete cascade,
  following_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'accepted' check (status in ('pending','accepted')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (follower_id, following_id),
  check (follower_id <> following_id)
);

drop trigger if exists follows_set_updated_at on public.follows;
create trigger follows_set_updated_at
  before update on public.follows
  for each row execute function public.set_updated_at();

alter table public.follows enable row level security;

-- Either participant (follower or following) can see the row.
drop policy if exists "follows_select_participant" on public.follows;
create policy "follows_select_participant"
  on public.follows for select
  using (auth.uid() = follower_id or auth.uid() = following_id);

-- Only the follower can create their own follow / request.
drop policy if exists "follows_insert_as_follower" on public.follows;
create policy "follows_insert_as_follower"
  on public.follows for insert
  with check (auth.uid() = follower_id);

-- The following_id (target user) can update status (accept/reject request).
-- The follower can also update (e.g. cancel a pending request) — we
-- handle that by allowing either side to update, but the check constraint
-- keeps status valid.
drop policy if exists "follows_update_participant" on public.follows;
create policy "follows_update_participant"
  on public.follows for update
  using (auth.uid() = follower_id or auth.uid() = following_id);

-- Either participant can unfollow / remove follower.
drop policy if exists "follows_delete_participant" on public.follows;
create policy "follows_delete_participant"
  on public.follows for delete
  using (auth.uid() = follower_id or auth.uid() = following_id);

create index if not exists follows_follower_idx on public.follows (follower_id);
create index if not exists follows_following_idx on public.follows (following_id);

-- Maintain denormalised counters on profiles so feeds can avoid counting
-- rows on every render.
create or replace function public.update_follow_counts()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (tg_op = 'INSERT' and new.status = 'accepted') then
    update public.profiles set following_count = following_count + 1 where id = new.follower_id;
    update public.profiles set follower_count = follower_count + 1 where id = new.following_id;
  elsif (tg_op = 'UPDATE' and old.status = 'pending' and new.status = 'accepted') then
    update public.profiles set following_count = following_count + 1 where id = new.follower_id;
    update public.profiles set follower_count = follower_count + 1 where id = new.following_id;
  elsif (tg_op = 'DELETE' and old.status = 'accepted') then
    update public.profiles set following_count = greatest(following_count - 1, 0) where id = old.follower_id;
    update public.profiles set follower_count = greatest(follower_count - 1, 0) where id = old.following_id;
  end if;
  return coalesce(new, old);
end;
$$;

drop trigger if exists follows_counts_trigger on public.follows;
create trigger follows_counts_trigger
  after insert or update or delete on public.follows
  for each row execute function public.update_follow_counts();

-- ========================================================================
-- Notifications: feed for follow requests, accepts, club invites, etc.
-- ========================================================================
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  type text not null check (type in (
    'follow_request',
    'follow_accepted',
    'new_follower',
    'club_invite',
    'club_joined',
    'club_new_post',
    'system'
  )),
  reference_id uuid,
  reference_type text,
  message text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.notifications enable row level security;

drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own"
  on public.notifications for select using (auth.uid() = user_id);

-- Anyone can create a notification targeting another user as long as they
-- set themselves as actor_id. This powers things like "user A requested
-- to follow user B".
drop policy if exists "notifications_insert_as_actor" on public.notifications;
create policy "notifications_insert_as_actor"
  on public.notifications for insert with check (
    auth.uid() = actor_id or actor_id is null
  );

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own"
  on public.notifications for update using (auth.uid() = user_id);

drop policy if exists "notifications_delete_own" on public.notifications;
create policy "notifications_delete_own"
  on public.notifications for delete using (auth.uid() = user_id);

create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);
