-- v10.8 — Portraits des partenaires de conversation (Coach → Discuter / Surprends-moi).
-- Dossier public en lecture seule. Les 7 fichiers ont été envoyés le 13/12/2026 avec une
-- autorisation d'envoi temporaire (accord de Raïssa), supprimée aussitôt après.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('partners', 'partners', true, 1048576, array['image/jpeg'])
on conflict (id) do nothing;
