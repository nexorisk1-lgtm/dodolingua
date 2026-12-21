# Intégration des cours rédigés par ChatGPT (21/12)

- `src/NN.txt` : le cours tel que rédigé (n° de l'appli).
- `fixes/NN.py` : corrections notées à la relecture (REPL, DROP, INSERT_BEFORE, RX, POST).
- `common.py` : règles appliquées à tous les cours (it = il ou elle, pas « infinitif », « la phrase sans not »…).
- `python3 build.py 11 12 …` → `out/NN.json` ; `python3 check.py …` et `scripts/qc_cours.py out/NN_qc.json` pour le contrôle.
- `python3 mklot.py lotX 11 12 …` → `public/imports/lotX.json`, importé dans Supabase par `net.http_get` (pg_net) puis
  `insert … on conflict (topic_id, position) do update`. Les anciennes versions sont dans le sujet `draft_archive_20261221`.
