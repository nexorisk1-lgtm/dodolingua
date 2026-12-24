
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

# Parcours 24/12 : because est appris juste après (G56). Ici, l'élève l'entend et le reconnaît, mais ne le produit pas.
_Q_REP = [("Why are you tired?", "Pourquoi es-tu fatigué ?", "😴"), ("Why is the cat in the house?", "Pourquoi le chat est-il dans la maison ?", "🐈")]
_Q_PUZ = [("Why is she in the house?", "Pourquoi est-elle dans la maison ?",
           [("Why", "yellow"), ("is", "red"), ("she", "blue"), ("in the house", "green")], ("are", "red", "Il y a une seule personne : on utilise **is** (est), et pas **are** (sont).")),
          ("Why does he study here?", "Pourquoi étudie-t-il ici ?",
           [("Why", "yellow"), ("does", "purple"), ("he", "blue"), ("study", "red"), ("here", "green")], ("studies", "red", "Après **does**, le verbe reprend sa base : **study**, sans [[ies::i, e, esse]]."))]
def _no_because(steps):
    r = p = 0
    for s in steps:
        c = s['c']
        if s['type'] == 'repeat' and (c.get('audio_full') or '').startswith('Because') and r < len(_Q_REP):
            en, fr, emo = _Q_REP[r]; r += 1
            c.update({'audio_full': en, 'audio_fr': fr, 'media': {'emoji': emo}})
        if s['type'] == 'tap_build' and (c.get('audio_target') or '').startswith('Because') and p < len(_Q_PUZ):
            en, fr, toks, (dt, dc, de) = _Q_PUZ[p]; p += 1
            c.update({'audio_target': en, 'audio_target_fr': fr, 'expected_tokens': [{'text': t, 'color': k} for t, k in toks],
                      'distractors': [{'text': dt, 'color': dc, 'explanation_fr': de}]})
    return steps
_post_prev = globals().get('POST', lambda st: st)
POST = lambda steps: _no_because(_post_prev(steps))
