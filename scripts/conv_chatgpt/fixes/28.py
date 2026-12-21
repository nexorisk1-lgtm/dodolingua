# Cours 28 — Parler d'un moment (v3_a1_12_2) : on = pas de traduction ; « l'article the »
RX = [(r"Il manque \*\*the\*\*, l'article", "Il manque l'article **the**"), (r"Il manque \*\*(a|an|the)\*\*\b", r"Il manque l'article **\1**")]

REPL = [('**Formule** — [Sujet — bleu] + [Verbe — rouge] + [Groupe de temps — jaune : préposition de temps + repère de temps].\n\n**Exemple décomposé** — **Tom works on Friday.** (Tom travaille vendredi.) **Tom** (Tom) — sujet, bleu · **works** (il travaille) — verbe, rouge · **on Friday** (vendredi) — groupe de temps, jaune : **on** (le) + **Friday** (vendredi).\n\n', '**Formule** — [Sujet — bleu] + [Verbe — rouge] + [Groupe de temps — jaune].\n\n**Exemple décomposé** — **Tom works on Friday.** (Tom travaille vendredi.)\n\n- **Tom** (Tom) — sujet — bleu.\n- **works** (il travaille) — verbe — rouge.\n- **on Friday** (vendredi) — groupe de temps — jaune. Il contient **on** et **Friday** (vendredi).\n\n'), ("**Formule** — [Sujet — bleu] + [Verbe — rouge] + [Groupe de temps — jaune : préposition de temps + repère de temps].\n\n**Exemple décomposé** — **I study in the morning.** (J'étudie le matin.) **I** (je) — sujet, bleu · **study** (j'étudie) — verbe, rouge · **in the morning** (le matin) — groupe de temps, jaune : **in** (préposition du groupe), **the** (article de l'expression), **morning** (matin).\n\n", "**Formule** — [Sujet — bleu] + [Verbe — rouge] + [Groupe de temps — jaune].\n\n**Exemple décomposé** — **I study in the morning.** (J'étudie le matin.)\n\n- **I** (je) — sujet — bleu.\n- **study** (j'étudie) — verbe — rouge.\n- **in the morning** (le matin) — groupe de temps — jaune. Il contient **in**, **the**, et **morning** (matin).\n\n"), ('**We swim in summer.** | Nous nageons en été.', '**We walk in summer.** | Nous marchons en été.')]

import importlib.util as _iu3, os as _os3
_sp3 = _iu3.spec_from_file_location('swimrx', _os3.path.join(_os3.path.dirname(__file__), '_swim_rx.py')); _m3 = _iu3.module_from_spec(_sp3); _sp3.loader.exec_module(_m3)
RX = list(globals().get('RX', [])) + _m3.RX_SWIM

DIALOG = """
## ÉCRAN 0 — Dialogue — Le lundi
- Contexte : Quelqu'un te demande ton emploi du temps. | 📅❓
- Question : **Do you work on Monday?** | Est-ce que tu travailles le lundi ?
- Oui : 🟦 **Yes, I** · 🟥 **work** · 🟨 **on Monday** | Oui, je travaille le lundi.
- Non : 🟦 **No, I** · 🟪 **do not** · 🟥 **work** · 🟨 **on Monday** | Non, je ne travaille pas le lundi.
- Explication : Avec un jour, on utilise **on** : **on Monday**.
"""
