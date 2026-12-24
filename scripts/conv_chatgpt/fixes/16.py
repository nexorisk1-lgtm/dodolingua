# Cours 16 — Poser une question simple (v3_a1_06_3)
REPL = [("On les appelle des auxiliaires.", "Ces mots s'appellent des ++auxiliaires++.")]
REPL += [("QCM — Tu parles d'un chat sans préciser si c'est un mâle ou une femelle. « Est-ce que ça joue ? »", "QCM — Tu parles de ton chat. « Est-ce qu'il joue ? »")]
RX = [(r"est-ce que ça joue", "est-ce qu'il joue"), (r"Est-ce que ça joue", "Est-ce qu'il joue"), (r"« il », « elle » ou « ça »", "« il » ou « elle »")]

DIALOG = """
## ÉCRAN 0 — Dialogue — Tous les jours ?
- Contexte : Quelqu'un te demande si tu travailles tous les jours. | 💼❓
- Question : **Do you work every day?** | Est-ce que tu travailles tous les jours ?
- Oui : 🟦 **Yes, I** · 🟥 **work** · 🟩 **every day** | Oui, je travaille tous les jours.
- Non : 🟦 **No, I** · 🟪 **do not** · 🟥 **work** · 🟩 **every day** | Non, je ne travaille pas tous les jours.
- Explication : Pour répondre, on reprend le verbe : **I work every day**, ou **I do not work every day**.
"""

import importlib.util as _iu9, os as _os9
_sp9 = _iu9.spec_from_file_location('ttrx', _os9.path.join(_os9.path.dirname(__file__), '_tea_tv_rx.py')); _m9 = _iu9.module_from_spec(_sp9); _sp9.loader.exec_module(_m9)
RX = list(globals().get('RX', [])) + _m9.RX_TT
