-- v10.2 — Quota journalier atomique (audit_log n'accepte pas d'insert direct via RLS)
create or replace function public.consume_quota(p_action text, p_limit int)
returns boolean language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if auth.uid() is null then return false; end if;
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text || p_action));
  select count(*) into n from audit_log
   where user_id = auth.uid() and action = p_action and created_at >= date_trunc('day', now());
  if n >= p_limit then return false; end if;
  insert into audit_log(user_id, action) values (auth.uid(), p_action);
  return true;
end $$;
revoke all on function public.consume_quota(text, int) from public, anon;
grant execute on function public.consume_quota(text, int) to authenticated;
