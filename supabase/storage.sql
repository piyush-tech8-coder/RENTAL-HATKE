-- =============================================================================
-- Rental Hatke — Supabase Storage Bucket & Policies (Local Guide & Shop Photos)
-- =============================================================================
-- Creates a public bucket `guide-media` for Phase 5 place/shop photos.
-- Anyone can view images; only authenticated admins / service role upload them.
-- =============================================================================

insert into storage.buckets (id, name, public)
values ('guide-media', 'guide-media', true)
on conflict (id) do update set public = true;

-- Public read access to all objects inside `guide-media`
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'Public read guide-media'
  ) then
    create policy "Public read guide-media"
      on storage.objects for select
      using (bucket_id = 'guide-media');
  end if;
end $$;
