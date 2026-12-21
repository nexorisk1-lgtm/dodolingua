# Cours 13 — Les pluriels spéciaux (v3_a1_05_2)
# Corrections notées : listes complètes par forme (mouse, goose, deer, mots en -ves), « reste » (automatique),
# verbe to be dans le pavé 3, nom scolaire, récap avec les lignes validées « au singulier devient… au pluriel ».
import json, os

def L(pairs):
    out = []
    for s, sf, p, pf in pairs:
        if s == p:
            out.append(f"**{s}** ({sf}) au singulier reste **{p}** ({pf}) au pluriel")
        else:
            out.append(f"**{s}** ({sf}) au singulier devient **{p}** ({pf}) au pluriel")
    return ', '.join(out[:-1]) + ', et ' + out[-1] + '.'

V1 = [('man', 'homme', 'men', 'hommes'), ('woman', 'femme', 'women', 'femmes'), ('foot', 'pied', 'feet', 'pieds'),
      ('tooth', 'dent', 'teeth', 'dents'), ('mouse', 'souris', 'mice', 'souris'), ('goose', 'oie', 'geese', 'oies')]
V2 = [('child', 'enfant', 'children', 'enfants'), ('person', 'personne', 'people', 'personnes')]
V3 = [('leaf', 'feuille', 'leaves', 'feuilles'), ('knife', 'couteau', 'knives', 'couteaux'), ('wife', 'épouse', 'wives', 'épouses'),
      ('life', 'vie', 'lives', 'vies'), ('wolf', 'loup', 'wolves', 'loups'), ('shelf', 'étagère', 'shelves', 'étagères'), ('half', 'moitié', 'halves', 'moitiés')]
V4 = [('sheep', 'mouton', 'sheep', 'moutons'), ('fish', 'poisson', 'fish', 'poissons'), ('deer', 'cerf', 'deer', 'cerfs')]

# Vocabulaire du parcours A1 (21/12) : knife n'est pas appris → wife (dans la liste « par cœur », knife reste)
REPL = [
 ("knives", "wives"), ("knifes", "wifes"), ("Knifes", "Wifes"), ("knife", "wife"), ("Knife", "Wife"),
 ("couteaux", "épouses"), ("couteau", "épouse"), ("Couteau", "Épouse"),
 ("On appelle ces formes des pluriels spéciaux.", "Ces formes s'appellent les ++pluriels spéciaux++."),
 ("on place le démonstratif en premier, le verbe au pluriel au milieu, et le nom au pluriel à la fin.",
  "on place le ++démonstratif++ en premier, puis le verbe **to be** au pluriel, **are** (sont), et le nom au pluriel à la fin."),
 ("et foot (pied) au singulier devient feet (pieds) au pluriel.",
  "et foot (pied) au singulier devient feet (pieds) au pluriel.\nMots à apprendre par cœur : " + L(V1)),
 ("person (personne) au singulier devient people (personnes) au pluriel.",
  "person (personne) au singulier devient people (personnes) au pluriel.\nMots à apprendre par cœur : " + L(V2)),
 ("et wife (épouse) au singulier devient wives (épouses) au pluriel.",
  "et wife (épouse) au singulier devient wives (épouses) au pluriel.\nMots à apprendre par cœur : " + L(V3) + " Attention : beaucoup d'autres noms en [[-f::èfe]] prennent juste un [[s::esse]], comme **roof** (toit), qui devient **roofs** (toits)."),
 ("quand on parle de plusieurs poissons ensemble.",
  "quand on parle de plusieurs poissons ensemble.\nMots à apprendre par cœur : " + L(V4)),
]

PAT = json.load(open(os.path.join(os.path.dirname(__file__), '..', 'patterns_valides.json')))
M = {"mode_complete": True, "mode_speaking": True, "lesson_format_version": "v6"}


def POST(steps):
    p = dict(PAT['v3_a1_05_2_18'])
    rows = []
    for s, sf, pl, pf in V1 + V2 + V3 + V4:
        r = {"fr": f"ça veut dire {sf}", "verb": "", "marker": pl, "subject": s, "subject_color": "blue",
             "marker_label_fr": "au pluriel", "subject_label_fr": "au singulier"}
        if s == pl:
            r['link_fr'] = 'reste'
        rows.append(r)
    p['pattern_rows'] = rows
    out, done = [], False
    for s in steps:
        if s['type'] == 'intro' and s['c'].get('title_fr') == 'Récap':
            if not done:
                out.append({'type': 'pattern', 'c': {**p, **M}})
                out.append({'type': 'pattern', 'c': {**PAT['v3_a1_05_2_19'], **M}})
                done = True
            continue
        out.append(s)
    return out

DIALOG = """
## ÉCRAN 0 — Dialogue — Des enfants là-bas
- Contexte : Quelqu'un montre des enfants loin de toi. | 🧒🧒❓
- Question : **Are those your children?** | Est-ce que ce sont tes enfants ?
- Oui : 🟩 **Yes,** · 🟨 **those** · 🟥 **are** · 🟩 **my children** | Oui, ce sont mes enfants.
- Non : 🟩 **No,** · 🟨 **those** · 🟥 **are not** · 🟩 **my children** | Non, ce ne sont pas mes enfants.
- Explication : Le pluriel de **child** (enfant) est **children** (enfants), sans [[s::esse]].
"""
