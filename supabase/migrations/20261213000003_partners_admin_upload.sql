-- v10.12 — Seuls les administrateurs connectés peuvent ajouter / remplacer les images des partenaires.
drop policy if exists "partners admin insert" on storage.objects;
drop policy if exists "partners admin update" on storage.objects;
drop policy if exists "partners admin select" on storage.objects;
create policy "partners admin insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'partners' and exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin));
create policy "partners admin update" on storage.objects for update to authenticated
  using (bucket_id = 'partners' and exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin))
  with check (bucket_id = 'partners' and exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin));
create policy "partners admin select" on storage.objects for select to authenticated
  using (bucket_id = 'partners' and exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin));
