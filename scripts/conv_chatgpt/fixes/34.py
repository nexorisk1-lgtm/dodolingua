
import importlib.util as _iu3, os as _os3
_sp3 = _iu3.spec_from_file_location('swimrx', _os3.path.join(_os3.path.dirname(__file__), '_swim_rx.py')); _m3 = _iu3.module_from_spec(_sp3); _sp3.loader.exec_module(_m3)
RX = list(globals().get('RX', [])) + _m3.RX_SWIM

DIALOG = """
## ÉCRAN 0 — Dialogue — Demain
- Contexte : Quelqu'un te demande ton projet pour demain. | 📅❓
- Question : **Are you going to work tomorrow?** | Est-ce que tu vas travailler demain ?
- Oui : 🟦 **Yes, I** · 🟥 **am** · 🟪 **going to** · 🟥 **work** | Oui, je vais travailler.
- Non : 🟦 **No, I** · 🟥 **am not** · 🟪 **going to** · 🟥 **work** | Non, je ne vais pas travailler.
- Explication : Pour un projet, on dit **I am going to**, puis la base du verbe.
"""
