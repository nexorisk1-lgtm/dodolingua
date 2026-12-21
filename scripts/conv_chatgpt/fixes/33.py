
DIALOG = """
## ÉCRAN 0 — Dialogue — Fatigué ?
- Contexte : Quelqu'un te trouve fatigué. | 😴❓
- Question : **Why are you tired?** | Pourquoi es-tu fatigué ?
- Oui : 🟪 **Because** · 🟦 **I** · 🟥 **work** · 🟨 **every day** | Parce que je travaille tous les jours.
- Non : 🟪 **Because** · 🟦 **I** · 🟪 **do not** · 🟥 **sleep** | Parce que je ne dors pas.
- Explication : Pour répondre à **Why**, on commence par **Because** (parce que).
"""

import importlib.util as _iu4, os as _os4
_sp4 = _iu4.spec_from_file_location('outrx', _os4.path.join(_os4.path.dirname(__file__), '_out_rx.py')); _m4 = _iu4.module_from_spec(_sp4); _sp4.loader.exec_module(_m4)
RX = list(globals().get('RX', [])) + _m4.RX_OUT
