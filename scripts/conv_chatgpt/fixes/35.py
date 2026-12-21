
DIALOG = """
## ÉCRAN 0 — Dialogue — Hier
- Contexte : Quelqu'un t'a appelé hier soir. | 🏠❓
- Question : **Were you at home yesterday?** | Est-ce que tu étais à la maison hier ?
- Oui : 🟦 **Yes, I** · 🟥 **was** · 🟩 **at home** | Oui, j'étais à la maison.
- Non : 🟦 **No, I** · 🟥 **was not** · 🟩 **at home** | Non, je n'étais pas à la maison.
- Explication : Avec **I**, au passé, on dit **was**, ou **was not**.
"""

import importlib.util as _iu4, os as _os4
_sp4 = _iu4.spec_from_file_location('outrx', _os4.path.join(_os4.path.dirname(__file__), '_out_rx.py')); _m4 = _iu4.module_from_spec(_sp4); _sp4.loader.exec_module(_m4)
RX = list(globals().get('RX', [])) + _m4.RX_OUT
