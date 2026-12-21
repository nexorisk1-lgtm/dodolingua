# Cours 40 — Construire une phrase simple (v3_a1_17_1)
# Corrections notées : pièges réalistes (ordre du français), « complément d'objet » seulement dans les formules et Bienvenue.
import re
DROP = [9]
REPL = [
 ("  - ❌ **Nina opens box the.** (Sens voulu : Nina ouvre la boîte.) **The** (la) est à l'envers dans le groupe. Mets l'article devant **box** (boîte) et garde le groupe entier après le verbe.",
  "  - ❌ **Opens Nina the box.** (Sens voulu : Nina ouvre la boîte.) Dans une phrase qui donne une information, on commence par qui fait l'action, **Nina**, puis le verbe."),
 ("  - ❌ **Sam reads book his.** (Sens voulu : Sam lit son livre.) **His** (son) se place devant **book** (livre). Le groupe suit l'action de lire.",
  "  - ❌ **Reads Sam his book.** (Sens voulu : Sam lit son livre.) On commence par qui fait l'action, **Sam**, puis le verbe **reads** (Sam lit)."),
 ("  - ❌ **They play the garden in.** (Sens voulu : ils jouent dans le jardin.) **In** (dans) ouvre le groupe de lieu. Place-le devant **the garden** (le jardin).",
  "  - ❌ **They in the garden play.** (Sens voulu : ils jouent dans le jardin.) Le lieu se met après le verbe : **They play in the garden.**"),
 ("  - ❌ **I work home at.** (Sens voulu : je travaille à la maison.) **At** (à, dans ce groupe) ouvre **at home** (à la maison). Garde les deux mots dans cet ordre après le verbe.",
  "  - ❌ **Work I at home.** (Sens voulu : je travaille à la maison.) On commence par qui fait l'action, **I** (je), puis le verbe **work** (je travaille)."),
]

def _simple(t):
    t = re.sub(r"(le |du |un |Ce |ce )\+\+complément d'objet\+\+", lambda m: {'le ': 'ce sur quoi porte l\'action ', 'du ': 'de ce que la personne fait ', 'un ': 'ce sur quoi porte l\'action ', 'Ce ': 'Ce mot ', 'ce ': 'ce mot '}[m.group(1)], t)
    t = re.sub(r"\+\+complément d'objet\+\+", "ce sur quoi porte l'action", t)
    t = re.sub(r"  +", ' ', t)
    t = re.sub(r"\+\+complément de lieu\+\+", 'le lieu', t)
    t = re.sub(r"\bCe complément\b", 'Ce mot', t)
    t = re.sub(r"\bce complément\b", 'ce mot', t)
    return t

def POST(steps):
    for s in steps:
        c = s['c']
        if s['type'] == 'recognition':
            for o in c['options']:
                if 'explanation_fr' in o: o['explanation_fr'] = _simple(o['explanation_fr'])
            c['explanation_fr'] = _simple(c.get('explanation_fr', ''))
        if s['type'] == 'tap_build':
            for d in c['distractors']: d['explanation_fr'] = _simple(d['explanation_fr'])
        if s['type'] == 'intro':
            for r in c.get('rules', []):
                if r['icon'] in ('❌', '🔍', '💡', '🔹'): r['text_fr'] = _simple(r['text_fr'])
    return steps

# Vocabulaire du parcours A1 (21/12)
RX = list(globals().get("RX", [])) + [(r"\bcatches the ball\b", "reads the book"), (r"\bcatch the ball\b", "read the book"), (r"\bcatches\b", "reads"), (r"attrape le ballon", "lit le livre"), (r"\(Sam attrape\)", "(Sam lit)"), (r"\bthe ball\b", "the book"), (r"\bThe ball\b", "The book"), (r"le ballon", "le livre"), (r"\bthe cake\b", "the bread"), (r"le gâteau", "le pain")]
import importlib.util as _iu4, os as _os4
_sp4 = _iu4.spec_from_file_location('outrx', _os4.path.join(_os4.path.dirname(__file__), '_out_rx.py')); _m4 = _iu4.module_from_spec(_sp4); _sp4.loader.exec_module(_m4)
RX = list(globals().get('RX', [])) + _m4.RX_OUT
import importlib.util as _iu2, os as _os2
_sp2 = _iu2.spec_from_file_location('toyrx', _os2.path.join(_os2.path.dirname(__file__), '_toy_rx.py')); _m2 = _iu2.module_from_spec(_sp2); _sp2.loader.exec_module(_m2)
RX = list(globals().get('RX', [])) + _m2.RX_TOY
RX = list(globals().get("RX", [])) + [(r"\bWe wait here\b", "We work here"), (r"Nous attendons ici", "Nous travaillons ici"), (r"\bwaits\b", "works"), (r"\bwait\b", "work"), (r"\bsings? a song\b", lambda m: "reads a book" if m.group(0).startswith("sings") else "read a book"), (r"\bsing\b", "read"), (r"une chanson", "un livre"), (r"\bchantent\b", "lisent"), (r"\bchante\b", "lit"), (r"\bsong\b", "book")]
RECAP_AUTO = True
RX = list(globals().get("RX", [])) + [(r"\battend ici\b", "travaille ici"), (r"\battendons ici\b", "travaillons ici"), (r"\battendre\b", "travailler"), (r"\battend\b", "travaille")]

DIALOG = """
## ÉCRAN 0 — Dialogue — Où lis-tu ?
- Contexte : Quelqu'un te demande où tu lis. | 📖❓
- Question : **Where do you read?** | Où est-ce que tu lis ?
- Oui : 🟦 **I** · 🟥 **read** · 🟨 **in the garden** | Je lis dans le jardin.
- Non : 🟦 **I** · 🟥 **read** · 🟨 **here** | Je lis ici.
- Explication : Le lieu vient après le verbe : **I read in the garden**.
"""
RX = list(globals().get("RX", [])) + [(r"\battendons\b", "travaillons")]
