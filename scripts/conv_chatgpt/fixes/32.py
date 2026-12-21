# Cours 32 — Demander une personne (v3_a1_13_4) : « complément » → « la personne qui reçoit l'action »
RX = [(r"\*\*The book\*\* \(le livre\) est le complément", "**The book** (le livre) est ce que la personne lit"),
      (r"\bdu \+\+complément\+\+", "de la personne qui reçoit l'action (le ++complément++)"),
      (r"\bcomplément, si besoin", "personne qui reçoit l'action, si besoin"),
      (r"garder la personne qui fait l'action dans la question", "garder le sujet dans la question"),
      (r"Trouver la personne qui fait l'action", "Trouver le sujet")]
def POST(steps):
    for s in steps:
        for key in ('tokens', 'expected_tokens', 'distractors'):
            for t in s['c'].get(key, []) or []:
                if t.get('text', '').lower() in ('this', 'that', 'these', 'those'): t['color'] = 'yellow'
        ex = s['c'].get('example')
        if ex:
            for t in ex.get('tokens', []):
                if t.get('text', '').lower() in ('this', 'that', 'these', 'those'): t['color'] = 'yellow'
        for t in s['c'].get('tokens', []) or []:
            if t.get('meaning_fr') == 'complément': t['meaning_fr'] = "la personne qui reçoit l'action"
    return steps

# Vocabulaire du parcours A1 (21/12) : live, invite, visit ne sont pas appris → work, call, help
RX = list(globals().get('RX', [])) + [
 (r"\blives\b", "works"), (r"\blive\b", "work"), (r"\bLive\b", "Work"),
 (r"il habite, elle habite", "il travaille, elle travaille"), (r"\bhabite\b", "travaille"), (r"\bhabiter\b", "travailler"),
 (r"L'habitant de la maison", "La personne qui travaille ici"),
 (r"\binvites\b", "calls"), (r"\binvite\b(?= ?\(inviter|\?|\*\*|\.|,| \(elle)", "call"), (r"\(inviter\)", "(appeler)"),
 (r"Qui est-ce qu'Emma invite", "Qui est-ce qu'Emma appelle"), (r"qui est-ce qu'Emma invite", "qui est-ce qu'Emma appelle"),
 (r"La personne qu'Emma invite", "La personne qu'Emma appelle"), (r"elle invite, avec Emma", "elle appelle, avec Emma"),
 (r"\bvisits\b", "helps"), (r"\bvisit\b", "help"), (r"\(rendre visite à\)", "(aider)"), (r"il rend visite, elle rend visite", "il aide, elle aide"),
 (r"[Àà] qui est-ce qu'ils rendent visite", lambda m: ("Q" if m.group(0)[0] == "À" else "q") + "ui est-ce qu'ils aident"),
]

DIALOG = """
## ÉCRAN 0 — Dialogue — Qui est-ce ?
- Contexte : Quelqu'un montre une personne loin de toi. | 🧑❓
- Question : **Who is that?** | Qui est-ce ?
- Oui : 🟨 **That** · 🟥 **is** · 🟩 **my brother** | C'est mon frère.
- Non : 🟨 **That** · 🟥 **is** · 🟩 **my friend** | C'est mon ami.
- Explication : Pour répondre à **Who**, on dit la personne : **my brother**, **my friend**.
"""
