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
