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
