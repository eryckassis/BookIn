-- 006_create_storage_buckets.sql
-- Public Supabase Storage buckets for user avatars, book covers, and PDFs.

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('book-covers', 'book-covers', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('book-pdfs', 'book-pdfs', true)
on conflict (id) do nothing;

-- Storage RLS: anyone can read public buckets. Writes are scoped to the
-- authenticated owner based on folder prefix (<uid>/...).
do $$
begin
  -- Avatars
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and policyname = 'avatars_read_public'
  ) then
    create policy "avatars_read_public"
      on storage.objects for select
      using (bucket_id = 'avatars');
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and policyname = 'avatars_insert_own'
  ) then
    create policy "avatars_insert_own"
      on storage.objects for insert
      with check (
        bucket_id = 'avatars'
        and auth.uid()::text = (storage.foldername(name))[1]
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and policyname = 'avatars_update_own'
  ) then
    create policy "avatars_update_own"
      on storage.objects for update
      using (
        bucket_id = 'avatars'
        and auth.uid()::text = (storage.foldername(name))[1]
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and policyname = 'avatars_delete_own'
  ) then
    create policy "avatars_delete_own"
      on storage.objects for delete
      using (
        bucket_id = 'avatars'
        and auth.uid()::text = (storage.foldername(name))[1]
      );
  end if;

  -- Book covers
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and policyname = 'book_covers_read_public'
  ) then
    create policy "book_covers_read_public"
      on storage.objects for select
      using (bucket_id = 'book-covers');
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and policyname = 'book_covers_write_own'
  ) then
    create policy "book_covers_write_own"
      on storage.objects for insert
      with check (
        bucket_id = 'book-covers'
        and auth.uid()::text = (storage.foldername(name))[1]
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and policyname = 'book_covers_update_own'
  ) then
    create policy "book_covers_update_own"
      on storage.objects for update
      using (
        bucket_id = 'book-covers'
        and auth.uid()::text = (storage.foldername(name))[1]
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and policyname = 'book_covers_delete_own'
  ) then
    create policy "book_covers_delete_own"
      on storage.objects for delete
      using (
        bucket_id = 'book-covers'
        and auth.uid()::text = (storage.foldername(name))[1]
      );
  end if;

  -- Book PDFs
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and policyname = 'book_pdfs_read_public'
  ) then
    create policy "book_pdfs_read_public"
      on storage.objects for select
      using (bucket_id = 'book-pdfs');
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and policyname = 'book_pdfs_write_own'
  ) then
    create policy "book_pdfs_write_own"
      on storage.objects for insert
      with check (
        bucket_id = 'book-pdfs'
        and auth.uid()::text = (storage.foldername(name))[1]
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and policyname = 'book_pdfs_update_own'
  ) then
    create policy "book_pdfs_update_own"
      on storage.objects for update
      using (
        bucket_id = 'book-pdfs'
        and auth.uid()::text = (storage.foldername(name))[1]
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and policyname = 'book_pdfs_delete_own'
  ) then
    create policy "book_pdfs_delete_own"
      on storage.objects for delete
      using (
        bucket_id = 'book-pdfs'
        and auth.uid()::text = (storage.foldername(name))[1]
      );
  end if;
end $$;
