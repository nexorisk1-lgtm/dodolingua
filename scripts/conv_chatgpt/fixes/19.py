# Cours 19 — Parler de ce qu'on a (v3_a1_08_1) ; has = il a, elle a (automatique) ; « l'article a »
REPL = [("On utilise le verbe to have (avoir) pour parler, par exemple, de ce qu'on possède ou d'un animal qu'on a chez soi.",
         "On utilise le verbe **to have** (avoir) pour parler, par exemple, de ce qu'on possède ou d'un animal qu'on a chez toi. Ses deux formes au ++présent simple++ s'appellent **have** et **has**."),
        ("On met un petit mot devant le nom si besoin, comme a (un ou une).", "On met l'++article++ **a** (un ou une) devant le nom si besoin.")]

import importlib.util as _iu2, os as _os2
_sp2 = _iu2.spec_from_file_location('toyrx', _os2.path.join(_os2.path.dirname(__file__), '_toy_rx.py')); _m2 = _iu2.module_from_spec(_sp2); _sp2.loader.exec_module(_m2)
RX = list(globals().get('RX', [])) + _m2.RX_TOY
