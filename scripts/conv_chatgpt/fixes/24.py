# Cours 24 — Dire qu'il y en a beaucoup (v3_a1_10_2) : « It has a lot of water » → « The cat has a lot of water »
REPL = [("**QCM** — Tu parles du chat. « Il a beaucoup d'eau. »", "**QCM** — Le chat a beaucoup d'eau.")]
RX = [(r"\bIt has (a lot water|many water|a lot of water)\b", r"The cat has \1"), (r"Sens voulu : il a beaucoup d'eau", "Sens voulu : le chat a beaucoup d'eau"), (r"\(Il a beaucoup d'eau\.\)", "(Le chat a beaucoup d'eau.)")]

import importlib.util as _iu2, os as _os2
_sp2 = _iu2.spec_from_file_location('toyrx', _os2.path.join(_os2.path.dirname(__file__), '_toy_rx.py')); _m2 = _iu2.module_from_spec(_sp2); _sp2.loader.exec_module(_m2)
RX = list(globals().get('RX', [])) + _m2.RX_TOY

DIALOG = """
## ÉCRAN 0 — Dialogue — Beaucoup de livres ?
- Contexte : Quelqu'un regarde ta bibliothèque. | 📚❓
- Question : **Do you have many books?** | Est-ce que tu as beaucoup de livres ?
- Oui : 🟦 **Yes, I** · 🟥 **have** · 🟨 **many** · 🟩 **books** | Oui, j'ai beaucoup de livres.
- Non : 🟦 **No, I** · 🟪 **do not** · 🟥 **have** · 🟨 **many** · 🟩 **books** | Non, je n'ai pas beaucoup de livres.
- Explication : Les livres se comptent : on dit **many books**.
"""
