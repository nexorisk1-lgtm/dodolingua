-- v10.12 — Sécurité : un utilisateur ne peut pas se donner lui-même les droits d'administrateur.
create or replace function public.protect_is_admin() returns trigger language plpgsql as $$
begin
  if new.is_admin is distinct from old.is_admin
     and coalesce(auth.role(), '') <> 'service_role'
     and current_user not in ('postgres', 'supabase_admin') then
    raise exception 'is_admin non modifiable';
  end if;
  return new;
end $$;
drop trigger if exists trg_protect_is_admin on public.profiles;
create trigger trg_protect_is_admin before update on public.profiles
  for each row execute function public.protect_is_admin();
drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles for update
  using (auth.uid() = id) with check (auth.uid() = id);
