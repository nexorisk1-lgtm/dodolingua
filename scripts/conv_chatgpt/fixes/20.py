# Cours 20 — Dire ce qu'on n'a pas (v3_a1_08_2)
REPL = [("C'est la négation du verbe to have (avoir) au présent simple.", "En grammaire, cela s'appelle la ++négation++ du verbe **to have** (avoir), au ++présent simple++.")]

import importlib.util as _iu2, os as _os2
_sp2 = _iu2.spec_from_file_location('toyrx', _os2.path.join(_os2.path.dirname(__file__), '_toy_rx.py')); _m2 = _iu2.module_from_spec(_sp2); _sp2.loader.exec_module(_m2)
RX = list(globals().get('RX', [])) + _m2.RX_TOY
