# Cours 17 — Dire ce qu'on fait maintenant (v3_a1_07_1)
# Corrections notées : nom « présent continu » ; les 3 règles d'écriture du -ing (rédigées dans le cours 18) viennent ici.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from build import split
_t = open(os.path.join(os.path.dirname(__file__), '..', 'src', '18.txt')).read().replace('’', "'")
_h, _b = split(_t)
ING = [t for n, t in _b if 6 <= n <= 11]
ING = [x.replace("sit (s'asseoir)\tsitting (en train de s'asseoir)", "sit (s'asseoir)\tsitting (être assis)")
        .replace("plan (préparer un plan)\tplanning (en train de préparer un plan)", "put (poser)\tputting (en train de poser)") for x in ING]
REPL = [
 ("On appelle cette forme le présent en -ing.", "Cette forme s'appelle le ++présent continu++."),
 ("Il y a 3 formes : avec am, avec is, et avec are. Ce sont trois formes du verbe to be (être).",
  "Il y a 3 formes : avec **am**, avec **is**, et avec **are**. Ce sont trois formes du verbe **to be**. Ensuite, tu apprendras à écrire le verbe en -ing : on ajoute -ing, on enlève le [[e::e]] final, ou on double la dernière lettre."),
 ("parle du chat avec it (ça). « Il est en train de jouer. »", "parle du chat avec **it**. « Il est en train de jouer. »"),
]
INSERT_BEFORE = {8: ING}

import importlib.util as _iu, os as _os
_sp=_iu.spec_from_file_location('ingrx', _os.path.join(_os.path.dirname(__file__), '_ing_rx.py')); _m=_iu.module_from_spec(_sp); _sp.loader.exec_module(_m)
RX = list(globals().get('RX', [])) + _m.RX_ING

POST = _m.drop_rows



import importlib.util as _iu9, os as _os9
_sp9 = _iu9.spec_from_file_location('ttrx', _os9.path.join(_os9.path.dirname(__file__), '_tea_tv_rx.py')); _m9 = _iu9.module_from_spec(_sp9); _sp9.loader.exec_module(_m9)
RX = list(globals().get('RX', [])) + _m9.RX_TT

def _oral_now(steps, en="I am writing now.", fr="Je suis en train d'écrire.", emo="✍️"):
    k = next(i for i, x in enumerate(steps) if x['type'] == 'repeat' and 'Dis la phrase' in (x['c'].get('audio_intro') or ''))
    steps.insert(k, {'type': 'repeat', 'c': {'media': {'emoji': emo}, 'audio_fr': fr, 'audio_full': en,
        'audio_intro': "Regarde l'image. Dis ce que tu fais maintenant.", 'mode_complete': True, 'mode_speaking': True, 'lesson_format_version': 'v6'}})
    return steps
_post0 = POST
POST = lambda steps: _oral_now(_post0(steps))
