# cours 21

import importlib.util as _iu2, os as _os2
_sp2 = _iu2.spec_from_file_location('toyrx', _os2.path.join(_os2.path.dirname(__file__), '_toy_rx.py')); _m2 = _iu2.module_from_spec(_sp2); _sp2.loader.exec_module(_m2)
RX = list(globals().get('RX', [])) + _m2.RX_TOY

DIALOG = """
## ÉCRAN 0 — Dialogue — Un stylo ?
- Contexte : Quelqu'un te demande un stylo. | 🖊️❓
- Question : **Do you have a pen?** | Est-ce que tu as un stylo ?
- Oui : 🟦 **Yes, I** · 🟥 **have** · 🟩 **a pen** | Oui, j'ai un stylo.
- Non : 🟦 **No, I** · 🟪 **do not** · 🟥 **have** · 🟩 **a pen** | Non, je n'ai pas de stylo.
- Explication : Pour répondre, on reprend **have** : **I have a pen**, ou **I do not have a pen**.
"""
