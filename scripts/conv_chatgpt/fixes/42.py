# Cours 42 — Dire qu'on aime faire (v3_a1_18_2)
# Corrections notées : l'écriture du -ing est apprise au cours 17 → un seul écran « Rappel » (au lieu de 6 écrans + 3 erreurs) ;
# Bienvenue juste ; astuce sans cartes.
DROP = [10, 11, 12, 13, 14, 15, 20, 21, 22]
RAPPEL = """
## ÉCRAN 0 — Rappel — Écrire le verbe en -ing
- Texte affiché : Tu as appris à écrire le verbe en -ing dans le cours « Dire ce qu'on fait maintenant ». Le plus souvent, on ajoute -ing. Si le verbe finit par un **e** muet, le **e** disparaît. Pour certains verbes courts, on double la dernière lettre.
- Exemples à retenir : **read** (lire) → **reading**, **dance** (danser) → **dancing**, **write** (écrire) → **writing**, **swim** (nager) → **swimming**, et **run** (courir) → **running**.
- Avec la structure complète, ça donne :
  - **She likes dancing.** | Elle aime danser.
  - **We love swimming.** | Nous adorons nager.
"""
INSERT_BEFORE = {16: RAPPEL}
REPL = [
 ("Pour écrire le verbe de l'activité, tu apprendras trois changements courants.", "Tu reverras aussi comment s'écrit le verbe en -ing."),
 ("- Astuce : Sur deux cartes, écris **Ben likes swimming.** (Ben aime nager.) et **Ben loves swimming.** (Ben adore nager.) Retourne la carte qui décrit le goût le plus fort. L'activité est la même sur les deux cartes.",
  "- Astuce : Écoute **Ben likes swimming.** (Ben aime nager.) puis **Ben loves swimming.** (Ben adore nager.) Seul le verbe de goût change : **love** dit un goût plus fort."),
 ("  - **À retenir pour l'écriture.** Deux changements utiles à reconnaître : **lie** (s'allonger) → **lying** (s'allonger), et **tie** (attacher) → **tying** (attacher). Dans ces mots, la fin IE devient Y devant -ing.\n", ""),
]
def POST(steps):
    for s in steps:
        if s['type'] == 'intro' and s['c'].get('title_fr') == 'Récap':
            s['c']['rules'] = [r for r in s['c']['rules'] if not any(k in r['text_fr'] for k in ('Changer IE', 'Enlever le', 'Doubler la dernière', 'Garder la base'))]
    return steps

# Vocabulaire du parcours A1 (21/12)
RX = list(globals().get("RX", [])) + [(r"\bsinging\b", "drawing"), (r"\bsing\b", "draw"), (r"\bchanter\b", "dessiner"), (r"\bchante\b", "dessine"), (r"\bskating\b", "swimming"), (r"\bpatiner\b", "nager"), (r"\bkniting\b", "seweing"), (r"\bknitting\b", "sewing"), (r"\btricoter\b", "coudre"), (r"\bbakeing\b", "cookeing"), (r"\bbaking\b", "cooking"), (r"\bbake\b", "cook"), (r"faire des gâteaux", "cuisiner"), (r"\bclaping\b", "danceing"), (r"\bclapping\b", "dancing"), (r"\bclap\b", "dance"), (r"\bapplaudir\b", "danser"), (r"\bGrandad\b", "Grandfather"), (r"\bgrandad\b", "grandfather"), (r"\bPapi\b", "Grand-père"), (r"\bpapi\b", "grand-père"), (r"writing letters", "writing books"), (r"écrire des lettres", "écrire des livres"), (r"🎤", "🎨"), (r"⛸️", "🏊"), (r"🧶", "🪡")]
import importlib.util as _iu2, os as _os2
_sp2 = _iu2.spec_from_file_location('toyrx', _os2.path.join(_os2.path.dirname(__file__), '_toy_rx.py')); _m2 = _iu2.module_from_spec(_sp2); _sp2.loader.exec_module(_m2)
RX = list(globals().get('RX', [])) + _m2.RX_TOY
RX = list(globals().get("RX", [])) + [(r"\*\*swim\*\* \(nager\) → \*\*swimming\*\*", "**run** (courir) → **running**"), (r"\bclaping\b", "runing"), (r"\bclap\b", "run"), (r"\bsing\b", "draw")]
RX = list(globals().get("RX", [])) + [(r"\*\*Claping\*\* \(forme incorrecte pour « danse", "**Danceing** (forme incorrecte pour « danse"), (r"\bClaping\b", "Danceing"), (r"\bKniting\b", "Seweing"), (r"\bBakeing\b", "Cookeing"), (r"\bClap\b", "Dance"), (r"\bSing\b", "Draw")]
RX = list(globals().get("RX", [])) + [
 (r"\*\*Seweing\*\* \(forme incorrecte pour « coudre »\) garde un seul T\. Dans \*\*sewing\*\* \(coudre\), on écrit deux T\.", "**Seweing** (forme incorrecte pour « coudre ») ajoute un E. On écrit **sewing** (coudre) : la base **sew**, puis **ing**."),
 (r"\*\*Cookeing\*\* \(forme incorrecte pour « faire de la pâtisserie »\) garde le E de \*\*cook\*\* \(faire de la pâtisserie\)\. La forme est \*\*cooking\*\* \(faire de la pâtisserie\)\.", "**Cookeing** (forme incorrecte pour « cuisiner ») ajoute un E. On écrit **cooking** (cuisiner) : la base **cook**, puis **ing**."),
 (r"faire de la pâtisserie", "cuisiner"),
]
RX = list(globals().get("RX", [])) + [(r"Dans le bloc de l'activité, écris deux T avant -ing\.", "Dans le bloc de l'activité, on écrit **sewing** : la base **sew**, puis **ing**, sans E.")]
RECAP_AUTO = True

DIALOG = """
## ÉCRAN 0 — Dialogue — Cuisiner
- Contexte : Quelqu'un te demande ce que tu aimes faire. | 🍳❓
- Question : **Do you like cooking?** | Est-ce que tu aimes cuisiner ?
- Oui : 🟦 **Yes, I** · 🟥 **like** · 🟩 **cooking** | Oui, j'aime cuisiner.
- Non : 🟦 **No, I** · 🟪 **do not** · 🟥 **like** · 🟩 **cooking** | Non, je n'aime pas cuisiner.
- Explication : Après **like**, l'activité prend [[ing::i, enne, dji]] : **cooking**.
"""
