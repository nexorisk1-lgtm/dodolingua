# Cours 26 — Dire ce qu'il y a (v3_a1_11_1) : astuce de l'écran 9 remplacée
REPL = [("**Astuce** — Écoute la différence entre « il n'y a pas de chiens » et « il n'y a pas deux chiens ». La première phrase dit qu'il n'y en a aucun. La seconde laisse ouverte la possibilité qu'il y en ait un.",
         "**Astuce** — Dans une phrase avec **not**, on dit **any** à la place de **some** : **There are some dogs.** (Il y a des chiens.) devient **There are not any dogs.** (Il n'y a pas de chiens.)")]

import importlib.util as _iu2, os as _os2
_sp2 = _iu2.spec_from_file_location('toyrx', _os2.path.join(_os2.path.dirname(__file__), '_toy_rx.py')); _m2 = _iu2.module_from_spec(_sp2); _sp2.loader.exec_module(_m2)
RX = list(globals().get('RX', [])) + _m2.RX_TOY

DIALOG = """
## ÉCRAN 0 — Dialogue — Un chien ?
- Contexte : Quelqu'un entend un bruit dans le jardin. | 🐕❓
- Question : **Is there a dog?** | Est-ce qu'il y a un chien ?
- Oui : 🟦 **Yes,** · 🟦 **there** · 🟥 **is** · 🟩 **a dog** | Oui, il y a un chien.
- Non : 🟦 **No,** · 🟦 **there** · 🟥 **is not** · 🟩 **a dog** | Non, il n'y a pas de chien.
- Explication : Pour une seule chose, on dit **there is**, ou **there is not**.
"""
