-- 005_create_book_clubs.sql
-- Book clubs: groups, membership, discussions feed, collective progress.

create table if not exists public.book_clubs (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text default '',
  cover_url text,
  current_book_id uuid references public.books(id) on delete set null,
  target_pages integer default 0,
  is_private boolean not null default false,
  member_count integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists book_clubs_set_updated_at on public.book_clubs;
create trigger book_clubs_set_updated_at
  before update on public.book_clubs
  for each row execute function public.set_updated_at();

alter table public.book_clubs enable row level security;

-- Membership table needs to exist before the club select policy can
-- reference it. We create the full set of objects then wire policies.
create table if not exists public.club_members (
  club_id uuid not null references public.book_clubs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','moderator','member')),
  pages_read integer not null default 0,
  joined_at timestamptz not null default now(),
  primary key (club_id, user_id)
);

alter table public.club_members enable row level security;

-- ========================================================================
-- Book clubs RLS.
-- Public clubs are visible to everyone; private clubs only to members.
-- ========================================================================
drop policy if exists "book_clubs_select_visible" on public.book_clubs;
create policy "book_clubs_select_visible"
  on public.book_clubs for select using (
    is_private = false
    or creator_id = auth.uid()
    or exists (
      select 1 from public.club_members cm
      where cm.club_id = book_clubs.id
        and cm.user_id = auth.uid()
    )
  );

drop policy if exists "book_clubs_insert_own" on public.book_clubs;
create policy "book_clubs_insert_own"
  on public.book_clubs for insert with check (auth.uid() = creator_id);

drop policy if exists "book_clubs_update_creator_or_mod" on public.book_clubs;
create policy "book_clubs_update_creator_or_mod"
  on public.book_clubs for update using (
    auth.uid() = creator_id
    or exists (
      select 1 from public.club_members cm
      where cm.club_id = book_clubs.id
        and cm.user_id = auth.uid()
        and cm.role in ('owner','moderator')
    )
  );

drop policy if exists "book_clubs_delete_creator" on public.book_clubs;
create policy "book_clubs_delete_creator"
  on public.book_clubs for delete using (auth.uid() = creator_id);

-- ========================================================================
-- club_members RLS.
-- Members can see the full roster of their clubs. Anyone can see the
-- roster of a public club. Owner/mod can kick members.
-- ========================================================================
drop policy if exists "club_members_select_visible" on public.club_members;
create policy "club_members_select_visible"
  on public.club_members for select using (
    user_id = auth.uid()
    or exists (
      select 1 from public.book_clubs bc
      where bc.id = club_members.club_id
        and (bc.is_private = false or bc.creator_id = auth.uid())
    )
    or exists (
      select 1 from public.club_members me
      where me.club_id = club_members.club_id
        and me.user_id = auth.uid()
    )
  );

-- A user can insert their own membership (join), OR an owner/mod can
-- insert someone else.
drop policy if exists "club_members_insert_self_or_owner" on public.club_members;
create policy "club_members_insert_self_or_owner"
  on public.club_members for insert with check (
    auth.uid() = user_id
    or exists (
      select 1 from public.club_members cm
      where cm.club_id = club_members.club_id
        and cm.user_id = auth.uid()
        and cm.role in ('owner','moderator')
    )
  );

-- Users update their own pages_read. Owner/mod can change roles.
drop policy if exists "club_members_update_self_or_owner" on public.club_members;
create policy "club_members_update_self_or_owner"
  on public.club_members for update using (
    auth.uid() = user_id
    or exists (
      select 1 from public.club_members cm
      where cm.club_id = club_members.club_id
        and cm.user_id = auth.uid()
        and cm.role in ('owner','moderator')
    )
  );

-- Users can leave; owner/mod can kick.
drop policy if exists "club_members_delete_self_or_owner" on public.club_members;
create policy "club_members_delete_self_or_owner"
  on public.club_members for delete using (
    auth.uid() = user_id
    or exists (
      select 1 from public.club_members cm
      where cm.club_id = club_members.club_id
        and cm.user_id = auth.uid()
        and cm.role in ('owner','moderator')
    )
  );

create index if not exists club_members_user_idx on public.club_members (user_id);
create index if not exists club_members_club_idx on public.club_members (club_id);

-- Keep book_clubs.member_count in sync.
create or replace function public.update_club_member_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (tg_op = 'INSERT') then
    update public.book_clubs set member_count = member_count + 1 where id = new.club_id;
  elsif (tg_op = 'DELETE') then
    update public.book_clubs set member_count = greatest(member_count - 1, 0) where id = old.club_id;
  end if;
  return coalesce(new, old);
end;
$$;

drop trigger if exists club_members_count_trigger on public.club_members;
create trigger club_members_count_trigger
  after insert or delete on public.club_members
  for each row execute function public.update_club_member_count();

-- Auto-insert the creator as owner when a club is created.
create or replace function public.add_club_creator_as_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.club_members (club_id, user_id, role)
  values (new.id, new.creator_id, 'owner')
  on conflict (club_id, user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists book_clubs_add_owner_trigger on public.book_clubs;
create trigger book_clubs_add_owner_trigger
  after insert on public.book_clubs
  for each row execute function public.add_club_creator_as_owner();

-- ========================================================================
-- club_discussions: posts / feed inside a club.
-- ========================================================================
create table if not exists public.club_discussions (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.book_clubs(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  content text not null,
  quoted_page integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists club_discussions_set_updated_at on public.club_discussions;
create trigger club_discussions_set_updated_at
  before update on public.club_discussions
  for each row execute function public.set_updated_at();

alter table public.club_discussions enable row level security;

-- Visibility: same rules as club itself.
drop policy if exists "club_discussions_select_members_or_public" on public.club_discussions;
create policy "club_discussions_select_members_or_public"
  on public.club_discussions for select using (
    exists (
      select 1 from public.book_clubs bc
      where bc.id = club_discussions.club_id
        and (
          bc.is_private = false
          or bc.creator_id = auth.uid()
          or exists (
            select 1 from public.club_members cm
            where cm.club_id = bc.id and cm.user_id = auth.uid()
          )
        )
    )
  );

drop policy if exists "club_discussions_insert_member" on public.club_discussions;
create policy "club_discussions_insert_member"
  on public.club_discussions for insert with check (
    auth.uid() = author_id
    and exists (
      select 1 from public.club_members cm
      where cm.club_id = club_discussions.club_id
        and cm.user_id = auth.uid()
    )
  );

drop policy if exists "club_discussions_update_author" on public.club_discussions;
create policy "club_discussions_update_author"
  on public.club_discussions for update using (auth.uid() = author_id);

drop policy if exists "club_discussions_delete_author_or_mod" on public.club_discussions;
create policy "club_discussions_delete_author_or_mod"
  on public.club_discussions for delete using (
    auth.uid() = author_id
    or exists (
      select 1 from public.club_members cm
      where cm.club_id = club_discussions.club_id
        and cm.user_id = auth.uid()
        and cm.role in ('owner','moderator')
    )
  );

create index if not exists club_discussions_club_idx on public.club_discussions (club_id, created_at desc);
