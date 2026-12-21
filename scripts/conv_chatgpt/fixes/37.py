# cours 37

# Vocabulaire du parcours A1 (21/12)
RX = list(globals().get("RX", [])) + [(r"\ba cake\b", "a box"), (r"un gâteau", "une boîte")]
import importlib.util as _iu2, os as _os2
_sp2 = _iu2.spec_from_file_location('toyrx', _os2.path.join(_os2.path.dirname(__file__), '_toy_rx.py')); _m2 = _iu2.module_from_spec(_sp2); _sp2.loader.exec_module(_m2)
RX = list(globals().get('RX', [])) + _m2.RX_TOY
