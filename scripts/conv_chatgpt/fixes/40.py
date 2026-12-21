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
