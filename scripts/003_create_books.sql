-- 003_create_books.sql
-- Books / PDFs uploaded by users + reading progress + favorites/likes.

create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  author text default '',
  genre text default '',
  cover_url text,
  pdf_url text,
  total_pages integer default 0,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists books_set_updated_at on public.books;
create trigger books_set_updated_at
  before update on public.books
  for each row execute function public.set_updated_at();

alter table public.books enable row level security;

-- Users see their own books. Public visibility of other users' libraries
-- is gated by the same privacy rules as profiles.
drop policy if exists "books_select_visible" on public.books;
create policy "books_select_visible"
  on public.books for select
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.profiles p
      where p.id = books.user_id
        and (
          p.private_mode = false
          or exists (
            select 1 from public.follows f
            where f.follower_id = auth.uid()
              and f.following_id = p.id
              and f.status = 'accepted'
          )
        )
    )
  );

drop policy if exists "books_insert_own" on public.books;
create policy "books_insert_own"
  on public.books for insert
  with check (auth.uid() = user_id);

drop policy if exists "books_update_own" on public.books;
create policy "books_update_own"
  on public.books for update
  using (auth.uid() = user_id);

drop policy if exists "books_delete_own" on public.books;
create policy "books_delete_own"
  on public.books for delete
  using (auth.uid() = user_id);

create index if not exists books_user_idx on public.books (user_id);
create index if not exists books_genre_idx on public.books (genre);

-- ========================================================================
-- Reading progress: per-user per-book pages read, time spent, last-read.
-- Drives the "Most Read" ranking and the focus-stats dashboard.
-- ========================================================================
create table if not exists public.reading_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  pages_read integer not null default 0,
  total_time_ms bigint not null default 0,
  last_read_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, book_id)
);

drop trigger if exists reading_progress_set_updated_at on public.reading_progress;
create trigger reading_progress_set_updated_at
  before update on public.reading_progress
  for each row execute function public.set_updated_at();

alter table public.reading_progress enable row level security;

drop policy if exists "reading_progress_select_own" on public.reading_progress;
create policy "reading_progress_select_own"
  on public.reading_progress for select using (auth.uid() = user_id);

drop policy if exists "reading_progress_insert_own" on public.reading_progress;
create policy "reading_progress_insert_own"
  on public.reading_progress for insert with check (auth.uid() = user_id);

drop policy if exists "reading_progress_update_own" on public.reading_progress;
create policy "reading_progress_update_own"
  on public.reading_progress for update using (auth.uid() = user_id);

drop policy if exists "reading_progress_delete_own" on public.reading_progress;
create policy "reading_progress_delete_own"
  on public.reading_progress for delete using (auth.uid() = user_id);

create index if not exists reading_progress_user_idx on public.reading_progress (user_id);
create index if not exists reading_progress_book_idx on public.reading_progress (book_id);

-- ========================================================================
-- Favorites / liked books. A user can like their own books AND any book
-- they can currently see (respecting RLS on books).
-- ========================================================================
create table if not exists public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, book_id)
);

alter table public.favorites enable row level security;

drop policy if exists "favorites_select_own" on public.favorites;
create policy "favorites_select_own"
  on public.favorites for select using (auth.uid() = user_id);

drop policy if exists "favorites_insert_own" on public.favorites;
create policy "favorites_insert_own"
  on public.favorites for insert with check (auth.uid() = user_id);

drop policy if exists "favorites_delete_own" on public.favorites;
create policy "favorites_delete_own"
  on public.favorites for delete using (auth.uid() = user_id);

create index if not exists favorites_user_idx on public.favorites (user_id);
