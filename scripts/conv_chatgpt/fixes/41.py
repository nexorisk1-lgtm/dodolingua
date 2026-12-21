# Cours 41 — Dire ce qu'on aime (v3_a1_18_1) : pas de « troisième personne du singulier » (commun) ; pas de forme d'insistance
REPL = [("  - ❌ **Nina does like rice.** (Nina aime bien le riz.) **Does** après **Nina** (Nina) sert ici à insister. Pour demander son goût, place **Does** avant le prénom.",
         "  - ❌ **Nina likes rice.** (Nina aime le riz.) Cette phrase donne le goût de Nina, ce n'est pas une question. Pour demander, commence par **Does** : **Does Nina like rice?**")]
RX = [(r"verbe de goût avec \*\*he\*\*, \*\*she\*\*, \*\*it\*\*, ou un prénom", "verbe de goût avec [[s::esse]]")]

# Vocabulaire du parcours A1 (21/12)
RX = list(globals().get("RX", [])) + [(r"\brabbits\b", "horses"), (r"\brabbit\b", "horse"), (r"\bThe rabbit\b", "The horse"), (r"\blapins\b", "chevaux"), (r"\blapin\b", "cheval"), (r"🐇|🐰", "🐎")]
import importlib.util as _iu2, os as _os2
_sp2 = _iu2.spec_from_file_location('toyrx', _os2.path.join(_os2.path.dirname(__file__), '_toy_rx.py')); _m2 = _iu2.module_from_spec(_sp2); _sp2.loader.exec_module(_m2)
RX = list(globals().get('RX', [])) + _m2.RX_TOY
RECAP_AUTO = True

DIALOG = """
## ÉCRAN 0 — Dialogue — La pizza
- Contexte : Quelqu'un prépare le dîner. | 🍕❓
- Question : **Do you like pizza?** | Est-ce que tu aimes la pizza ?
- Oui : 🟦 **Yes, I** · 🟥 **like** · 🟩 **pizza** | Oui, j'aime la pizza.
- Non : 🟦 **No, I** · 🟪 **do not** · 🟥 **like** · 🟩 **pizza** | Non, je n'aime pas la pizza.
- Explication : Pour répondre, on reprend **like** : **I like pizza**, ou **I do not like pizza**.
"""
