# Cours 15 — Dire ce qu'on ne fait pas (v3_a1_06_2)
# Corrections notées : écran « En raccourci » (don't / doesn't), « phrase affirmative » → « la phrase sans not » (commun),
# nom scolaire « négation » dans Bienvenue.
REPL = [
 ("QCM — Tu parles d'un chat sans préciser si c'est un mâle ou une femelle. « Ça ne joue pas. »", "QCM — Tu parles de ton chat. « Il ne joue pas. »"),
 ("* ✅ It does not play. (Ça ne joue pas.)", "* ✅ It does not play. (Il ne joue pas.)"),
 ("Quand on dit qu'une action n'a pas lieu, on utilise la négation.",
  "Quand on dit qu'une action n'a pas lieu, on utilise **not** (pas). En grammaire, cela s'appelle la ++négation++."),
]
RACC = """
## ÉCRAN 0 — En raccourci — En raccourci
- Texte affiché : À l'oral, on raccourcit souvent ces deux blocs. **do not** (ne… pas) devient **don't**. **does not** (ne… pas) devient **doesn't**.
- **I do not drink tea.** | Je ne bois pas de thé.
- **I don't drink tea.** | Je ne bois pas de thé.
- **She does not work.** | Elle ne travaille pas.
- **She doesn't work.** | Elle ne travaille pas.
- Les deux formes veulent dire la même chose. Dans les exercices, on garde la forme longue.
"""
INSERT_BEFORE = {36: RACC}
RX = [(r"(?<!\*)\bdo not et does not\b", "**do not** et **does not**")]
RX += [(r"Sens voulu : ça ne joue pas", "Sens voulu : il ne joue pas"), (r"Parler d'un chat avec « ça »", "Parler du chat avec « it »")]
