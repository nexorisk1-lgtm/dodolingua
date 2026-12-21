# Cours 30 — Demander un lieu (v3_a1_13_2)
RX = [(r"\(Qu'est-ce que le sac \?\)", "(C'est quoi, le sac ?)")]

import importlib.util as _iu3, os as _os3
_sp3 = _iu3.spec_from_file_location('swimrx', _os3.path.join(_os3.path.dirname(__file__), '_swim_rx.py')); _m3 = _iu3.module_from_spec(_sp3); _sp3.loader.exec_module(_m3)
RX = list(globals().get('RX', [])) + _m3.RX_SWIM

import importlib.util as _iu2, os as _os2
_sp2 = _iu2.spec_from_file_location('toyrx', _os2.path.join(_os2.path.dirname(__file__), '_toy_rx.py')); _m2 = _iu2.module_from_spec(_sp2); _sp2.loader.exec_module(_m2)
RX = list(globals().get('RX', [])) + _m2.RX_TOY

DIALOG = """
## ÉCRAN 0 — Dialogue — La clé
- Contexte : Quelqu'un cherche la clé. | 🔑❓
- Question : **Where is the key?** | Où est la clé ?
- Oui : 🟦 **The key** · 🟥 **is** · 🟨 **in** · 🟩 **the bag** | La clé est dans le sac.
- Non : 🟦 **The key** · 🟥 **is** · 🟨 **on** · 🟩 **the table** | La clé est sur la table.
- Explication : Pour répondre à **Where**, on dit le lieu : **in the bag**, **on the table**.
"""
