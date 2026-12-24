# Cours 18 — Parler d'une habitude ou de maintenant (v3_a1_07_2)
# Les 3 écrans d'écriture du -ing sont passés au cours 17 ; sitting = être assis ; plan → put.
DROP = [6, 7, 8, 9, 10, 11]
REPL = [
 ("Ce que tu veux dire\tForme à utiliser\tExemple\nL'action se répète.\tPrésent simple\tI play every day. (Je joue tous les jours.)\nL'action est en cours.\tPrésent continu : verbe to be (être) + verbe en -ing\tI am playing now. (Je suis en train de jouer maintenant.)\n\nPour retrouver la forme du verbe\n\n* Habitude, avec « je » ou « elle ». Work (travaille) et works (travaille) ; drink (bois) et drinks (boit) ; play (joue) et plays (joue) ; watch (regarde) et watches (regarde) ; study (étudie) et studies (étudie) ; go home (rentre à la maison) et goes home (rentre à la maison).\n* Action en cours. I am (je suis) ; he is (il est), she is (elle est), et it is (ça, avec le verbe être) ; you are (tu es ou vous êtes), we are (nous sommes), et they are (ils ou elles sont).\n\n",
  "* Pour une habitude, on utilise le présent simple : I play every day. (Je joue tous les jours.)\n* Pour une action en cours, on utilise le présent continu, avec le verbe to be et le verbe en -ing : I am playing now. (Je suis en train de jouer maintenant.)\n* Astuce : une expression de temps aide à choisir : every day (tous les jours) pour une habitude, now (maintenant) pour une action en cours.\n\n"),
 ("En français, « je joue » peut parler d'une habitude ou de ce que tu fais en ce moment. En anglais, on choisit la forme du verbe selon ce qu'on veut dire.",
  "En français, « je joue » peut parler d'une habitude ou de ce que tu fais en ce moment. En anglais, on choisit la forme du verbe selon ce qu'on veut dire. Ces deux formes s'appellent le ++présent simple++ et le ++présent continu++."),
 ("Les trois formes du verbe to be (être)\n", "Les trois formes du verbe **to be** :\n"),
 ("ou it is (ça, avec le verbe être).", "ou **it is** (il est ou elle est, pour une chose ou un animal)."),
 ("sit (s'asseoir) → sitting (en train de s'asseoir)", "sit (s'asseoir) → sitting (être assis)"),
 ("plan (préparer un plan) → planning (en train de préparer un plan)", "put (poser) → putting (en train de poser)"),
]
RX = [(r"\*\*sitting\*\* \(en train de s'asseoir\)", "**sitting** (être assis)"), (r"\*\*planning\*\* \([^)]*\)", "**putting** (en train de poser)"), (r"\bplanning\b", "putting")]

import importlib.util as _iu, os as _os
_sp=_iu.spec_from_file_location('ingrx', _os.path.join(_os.path.dirname(__file__), '_ing_rx.py')); _m=_iu.module_from_spec(_sp); _sp.loader.exec_module(_m)
RX = list(globals().get('RX', [])) + _m.RX_ING

POST = _m.drop_rows

DIALOG = """
## ÉCRAN 0 — Dialogue — Tous les soirs ?
- Contexte : Quelqu'un te demande ce que tu fais le soir. | 📖❓
- Question : **Do you read every evening?** | Est-ce que tu lis tous les soirs ?
- Oui : 🟦 **Yes, I** · 🟥 **read** · 🟩 **every evening** | Oui, je lis tous les soirs.
- Non : 🟦 **No, I** · 🟪 **do not** · 🟥 **read** · 🟩 **every evening** | Non, je ne lis pas tous les soirs.
- Explication : C'est une habitude : on utilise le présent simple, **I read every evening**.
"""

import importlib.util as _iu9, os as _os9
_sp9 = _iu9.spec_from_file_location('ttrx', _os9.path.join(_os9.path.dirname(__file__), '_tea_tv_rx.py')); _m9 = _iu9.module_from_spec(_sp9); _sp9.loader.exec_module(_m9)
RX = list(globals().get('RX', [])) + _m9.RX_TT

def _oral_now(steps, en="I am reading now.", fr="Je suis en train de lire.", emo="📖"):
    k = next(i for i, x in enumerate(steps) if x['type'] == 'repeat' and 'Dis la phrase' in (x['c'].get('audio_intro') or ''))
    steps.insert(k, {'type': 'repeat', 'c': {'media': {'emoji': emo}, 'audio_fr': fr, 'audio_full': en,
        'audio_intro': "Regarde l'image. Dis ce que tu fais maintenant.", 'mode_complete': True, 'mode_speaking': True, 'lesson_format_version': 'v6'}})
    return steps
_post0 = POST
POST = lambda steps: _oral_now(_post0(steps))
