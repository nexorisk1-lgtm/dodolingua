# Cours 29 — Demander une information (v3_a1_13_1)
def POST(steps):
    for s in steps:
        for key in ('tokens', 'expected_tokens', 'distractors'):
            for t in s['c'].get(key, []) or []:
                if t.get('text', '').lower() in ('this', 'that', 'these', 'those'): t['color'] = 'yellow'
        ex = s['c'].get('example')
        if ex:
            for t in ex.get('tokens', []):
                if t.get('text', '').lower() in ('this', 'that', 'these', 'those'): t['color'] = 'yellow'
    return steps

DIALOG = """
## ÉCRAN 0 — Dialogue — Le matin
- Contexte : Quelqu'un te demande ce que tu manges le matin. | 🍞❓
- Question : **What do you eat in the morning?** | Qu'est-ce que tu manges le matin ?
- Oui : 🟦 **I** · 🟥 **eat** · 🟩 **bread** · 🟨 **in the morning** | Je mange du pain le matin.
- Non : 🟦 **I** · 🟥 **eat** · 🟩 **an apple** · 🟨 **in the morning** | Je mange une pomme le matin.
- Explication : Pour répondre à **What**, on dit la chose : **bread**, **an apple**.
"""
