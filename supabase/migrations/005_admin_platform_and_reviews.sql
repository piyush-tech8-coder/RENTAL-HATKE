-- =============================================================================
-- Rental Hatke — 005: admin platform + reviews with photos + moderation
-- =============================================================================
-- Safe to re-run. Run AFTER 001-004 in the Supabase SQL Editor.
-- =============================================================================

-- 1) Vendors: WhatsApp contact + internal notes
alter table public.providers
  add column if not exists whatsapp_number text,
  add column if not exists notes text;

-- 2) Reviews: photos + moderation status.
--    Existing reviews are kept visible ('approved'); new ones start as 'pending'.
alter table public.reviews
  add column if not exists photos text[] not null default '{}',
  add column if not exists status text not null default 'approved';

alter table public.reviews alter column status set default 'pending';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'reviews_status_check'
  ) then
    alter table public.reviews
      add constraint reviews_status_check
      check (status in ('pending', 'approved', 'rejected'));
  end if;
end $$;

create index if not exists idx_reviews_status_created
  on public.reviews (status, created_at desc);

-- Public sees approved reviews only; signed-in users may add their own pending review.
drop policy if exists "Public read reviews" on public.reviews;
drop policy if exists "Public read approved reviews" on public.reviews;
create policy "Public read approved reviews"
  on public.reviews for select using (status = 'approved');

drop policy if exists "Authenticated users insert own reviews" on public.reviews;
create policy "Authenticated users insert own reviews"
  on public.reviews for insert
  to authenticated
  with check (auth.uid() = user_id and status = 'pending');

-- 3) Storage buckets for listing photos (admin uploads) and review photos (user uploads).
--    Both are public-read; uploads happen only through the server API (service role).
insert into storage.buckets (id, name, public)
values ('listing-photos', 'listing-photos', true),
       ('review-photos', 'review-photos', true)
on conflict (id) do update set public = true;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and policyname = 'Public read listing-photos'
  ) then
    create policy "Public read listing-photos"
      on storage.objects for select using (bucket_id = 'listing-photos');
  end if;
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and policyname = 'Public read review-photos'
  ) then
    create policy "Public read review-photos"
      on storage.objects for select using (bucket_id = 'review-photos');
  end if;
end $$;
