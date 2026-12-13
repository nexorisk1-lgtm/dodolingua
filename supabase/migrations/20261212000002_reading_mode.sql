-- v10.4 — Parcours lecteur / non-lecteur
alter table public.user_preferences add column if not exists reading_mode text check (reading_mode in ('lecteur','oral'));
comment on column public.user_preferences.reading_mode is 'lecteur = sait lire ; oral = parcours 100 % voix (non-lecteur). null = pas encore demandé.';
