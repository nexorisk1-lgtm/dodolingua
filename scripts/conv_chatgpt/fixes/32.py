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
