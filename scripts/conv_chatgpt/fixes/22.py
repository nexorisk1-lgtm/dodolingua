# Cours 22 — Dire ce qu'on peut faire (v3_a1_09_1)
# Corrections notées : ajouter la question Can you…? et le sens « pouvoir » ; piège « You can not swim » remplacé par une vraie erreur.
REPL = [
 ("Can sert ici à exprimer une capacité. C'est un mot qui aide le verbe à dire ce que tu sais faire. On l'appelle un auxiliaire modal.",
  "**Can** veut dire « savoir » (une capacité) ou « pouvoir », comme dans **I can come.** (Je peux venir.) C'est un mot qui aide le verbe. Il s'appelle un ++auxiliaire modal++."),
 ("Il y a 2 formes : can (savoir faire) et cannot (ne pas savoir faire).",
  "Il y a 3 formes : **can** (savoir, pouvoir), **cannot** (ne pas savoir, ne pas pouvoir), et la question **Can you…?** (Est-ce que tu sais… ? Est-ce que tu peux… ?)."),
 ("* ❌ You can not swim. (Sens voulu : tu ne sais pas nager.) — Can not correspond au sens voulu ici, mais pour cette négation, la forme écrite du cours est cannot (tu ne sais pas), en un seul mot.",
  "* ❌ You do not can swim. (Sens voulu : tu ne sais pas nager.) — Avec can, on n'ajoute pas do not. La négation est cannot, en un seul mot."),
]
Q = """
## ÉCRAN 0 — Découverte — Poser une question avec can
- Texte affiché : Pour demander si quelqu'un sait ou peut faire quelque chose, on met **Can** au début, puis le sujet, puis la base du verbe. On n'utilise pas **do**.
- Six questions à retenir : **Can you swim?** (Est-ce que tu sais nager ?), **Can she dance?** (Est-ce qu'elle sait danser ?), **Can he read?** (Est-ce qu'il sait lire ?), **Can we play?** (Est-ce que nous pouvons jouer ?), **Can they come?** (Est-ce qu'ils peuvent venir ?), et **Can I help?** (Est-ce que je peux aider ?).
- Avec la structure complète, ça donne :
  - **Can you swim?** | Est-ce que tu sais nager ?
  - **Can I help?** | Est-ce que je peux aider ?

## ÉCRAN 0 — Structure — La question avec can
- Formule : [++auxiliaire modal++ — violet] + [sujet — bleu] + [base du verbe — rouge] + [information, si besoin — vert] ?
- Exemple décomposé : **Can she dance?** (Est-ce qu'elle sait danser ?)
  - **Can** (est-ce que… sait) — auxiliaire modal — violet.
  - **she** (elle) — sujet — bleu.
  - **dance** (danser) — base du verbe — rouge.
- Astuce : Pour répondre, on reprend **can** : **Yes, I can.** (Oui, je sais.) ou **No, I cannot.** (Non, je ne sais pas.)
"""
E = """
## ÉCRAN 0 — Erreur — Ajouter do dans la question
- Texte affiché : ❌ **Do you can swim?** (Sens voulu : est-ce que tu sais nager ?) C'est une erreur.
- Pourquoi ? **Can** suffit pour poser la question : on le met au début, sans **do**.
- La bonne phrase est **Can you swim?** (Est-ce que tu sais nager ?)
"""
QCM = """
## ÉCRAN 0 — QCM — Demander à un ami
**QCM** — Est-ce que tu sais nager ?
- ✅ **Can you swim?** (Est-ce que tu sais nager ?)
- ❌ **Do you can swim?** (Sens voulu : est-ce que tu sais nager ?) — **Can** suffit pour poser la question : on ne met pas **do**.
- ❌ **You can swim?** (Sens voulu : est-ce que tu sais nager ?) — Dans la question, **can** passe devant le sujet : **Can you…?**

## ÉCRAN 0 — QCM — Demander la permission
**QCM** — Est-ce que je peux aider ?
- ❌ **Can I to help?** (Sens voulu : est-ce que je peux aider ?) — Après **can**, on met la base du verbe, sans **to** : **help**.
- ✅ **Can I help?** (Est-ce que je peux aider ?)
- ❌ **Do I can help?** (Sens voulu : est-ce que je peux aider ?) — Avec **can**, on n'ajoute pas **do**.
"""
PUZ = """
## ÉCRAN 0 — Puzzle — Une question à Emma
**Phrase française** — Est-ce qu'Emma sait danser ?
**Blocs attendus** — 🟪 **Can** (est-ce que… sait) · 🟦 **Emma** (Emma) · 🟥 **dance** (danser) · ?
**Pièges** :
- 🟥 **dances** (elle danse). Après **can**, le verbe garde sa base, même avec Emma.
- 🟪 **Does** (est-ce que). Avec **can**, on n'ajoute pas **does**.
"""
INSERT_BEFORE = {6: Q, 8: E, 30: QCM, 36: PUZ}

RX = list(globals().get('RX', [])) + [(r"\bswims\b", "drives"), (r"\bswim\b", "drive"), (r"\bSwim\b", "Drive"), (r"\bSwims\b", "Drives"), (r"\bswimming\b", "driving"), (r"\bnager\b", "conduire"), (r"\bnage\b", "conduit"), (r"\bnages\b", "conduis"), (r"🏊", "🚗")]

DIALOG = """
## ÉCRAN 0 — Dialogue — Conduire ?
- Contexte : Quelqu'un te demande si tu sais conduire. | 🚗❓
- Question : **Can you drive?** | Est-ce que tu sais conduire ?
- Oui : 🟦 **Yes, I** · 🟪 **can** · 🟥 **drive** | Oui, je sais conduire.
- Non : 🟦 **No, I** · 🟪 **cannot** · 🟥 **drive** | Non, je ne sais pas conduire.
- Explication : Pour répondre, on reprend **can** ou **cannot**, puis la base du verbe.
"""
