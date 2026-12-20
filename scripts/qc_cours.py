"""Contrôle qualité automatique DodoLingua — charte + checklist (retours Raïssa jusqu'au 20/12)."""
import json, re, sys, collections

arr = json.load(open(sys.argv[1] if len(sys.argv) > 1 else 'a1.json'))
YELLOW_WORDS = re.compile(r'^(a|an|the|my|your|his|her|its|our|their|this|that|these|those)$', re.I)
issues = collections.defaultdict(list)

def add(a, code, msg):
    issues[a['topic_id']].append((a['position'], code, msg[:160]))

def texts(c):
    out = []
    def walk(x, k=''):
        if isinstance(x, str): out.append((k, x))
        elif isinstance(x, dict):
            for kk, v in x.items(): walk(v, kk)
        elif isinstance(x, list):
            for v in x: walk(v, k)
    walk(c); return out

for a in arr:
    c = a['c']; p = a['position']; title = c.get('title_fr') or ''
    T = texts(c)
    alltxt = ' '.join(t for _, t in T)
    # 1. formule générique
    f = (c.get('formula') or {}).get('tokens') or []
    for t in f:
        if re.fullmatch(r'\s*\*\*[^*]+\*\*\s*', t.get('text', '')):
            add(a, 'FORMULE_EN', f"case de formule en anglais : {t['text']}")
    # 2. couleurs : petits mots devant le nom en jaune
    for key in ('tokens', 'expected_tokens', 'distractors', 'answer_tokens'):
        for t in c.get(key) or []:
            if YELLOW_WORDS.match(t.get('text', '')) and t.get('color') not in ('yellow', None):
                add(a, 'COULEUR', f"« {t['text']} » en {t.get('color')} (doit être jaune)")
    for ex in ([c['example']] if c.get('example') else []) + (c.get('examples') or []):
        for t in ex.get('tokens') or []:
            if YELLOW_WORDS.match(t.get('text', '')) and t.get('color') != 'yellow':
                add(a, 'COULEUR', f"exemple : « {t['text']} » en {t.get('color')}")
    for r in c.get('pattern_rows') or []:
        if YELLOW_WORDS.match(r.get('subject', '')) and r.get('subject_color') != 'yellow':
            add(a, 'COULEUR', f"pattern : « {r['subject']} » pas en jaune")
    # 3. deux mots séparés de même couleur côte à côte (découverte)
    if a['type'] == 'discover_text':
        tk = c.get('tokens') or []
        for i in range(len(tk) - 1):
            if tk[i].get('color') == tk[i+1].get('color'):
                add(a, 'MEME_COULEUR', f"« {tk[i]['text']} » et « {tk[i+1]['text']} » même couleur")
    # 4. formulations interdites
    for k, t in T:
        if 'côte à côte' in t: add(a, 'COTE_A_COTE', t)
        if re.search(r'[Vv]oici (les )?(\w+ )?mots', t) and a['type'] == 'pattern': add(a, 'PATTERN_MOTS', t)
        if re.search(r'un son [a-z]\b', t): add(a, 'LIAISON', t)
        if 'le cours précédent' in t: add(a, 'COURS_PRECEDENT', t)
        if re.search(r'Première fois\.', t): add(a, 'PREMIERE_FOIS', t)
        if re.search(r'(sans|avec) la chose', t): add(a, 'LA_CHOSE', t)
        if re.search(r'vu dans un autre cours|vus dans un autre cours', t): add(a, 'VU_AUTRE_COURS', t)
        if re.search(r'\b[A-Z]{3,}\b', re.sub(r'\*\*', '', t)) and k not in ('icon',): add(a, 'MAJUSCULES', t)
        if 'Flashcard' in t or 'flashcard' in t: add(a, 'FLASHCARD', t)
        if re.search(r'Il y a (deux|trois|quatre) (formes|choses|usages)[^.]*, puis ', t): add(a, 'PUIS', t)
        if re.search(r'— (cette phrase est incorrecte|[^.]*c\'est incorrect)', t): add(a, 'ERREUR_FORMAT', t)
        if k == 'audio_intro' and re.search(r'\*\*\w+\*\* ou \*\*\w+\*\* tout seul', t): add(a, 'TOUT_SEUL', t)
        if re.search(r"\bOn dit \*\*(a|an|the)\*\*", t) or re.search(r'Il manque \*\*(a|an|the)\*\*', t): add(a, 'ARTICLE_NON_NOMME', t)
    # 5. erreurs fréquentes : pavé 1 « C'est une erreur. »
    if title.startswith('Erreur'):
        r0 = (c.get('rules') or [{}])[0].get('text_fr', '')
        if "C'est une erreur" not in r0: add(a, 'ERREUR_FORMAT', r0)
    # 6. Bienvenue
    if p == 1:
        rules = c.get('rules') or []
        if len(rules) > 1 and re.search(r'Tu vas apprendre[^.]*\*\*', rules[1].get('text_fr', '')):
            add(a, 'BIENVENUE_ANGLAIS', rules[1]['text_fr'])
        if not re.search(r"(s'appelle|s'appellent|fait partie des|font partie des)", alltxt):
            add(a, 'BIENVENUE_TERME', 'pas de nom scolaire (« ces mots s\'appellent… »)')
        for r in rules:
            tx = r.get('text_fr', '')
            if tx.startswith('La structure simple') and re.search(r'(le mot qui|la personne qui)(?! \()', tx) and '++' not in tx:
                add(a, 'STRUCTURE_SANS_TERME', tx)
    # 7. QCM : chaque mauvaise réponse a une explication
    for o in c.get('options') or []:
        if not o.get('correct') and not o.get('explanation_fr') and not c.get('explanation_fr'):
            add(a, 'QCM_SANS_EXPLICATION', o.get('text', ''))
    # 8. périphrase sans nom entre parenthèses
    for k, t in T:
        m = re.search(r"([Ll]e mot qui dit [^.,:(]{3,40}|[Ll]a personne qui (fait|reçoit) l'action)(?! \()", t)
        if m and '++' not in t[m.end():m.end()+30]: add(a, 'PERIPHRASE', m.group(0))
    # 9. pattern : voix
    if a['type'] == 'pattern':
        ai = c.get('audio_intro', '')
        if re.search(r'^Voici (les )?\*\*', ai): add(a, 'PATTERN_VOIX', ai)

json.dump({k: v for k, v in issues.items()}, open('issues.json', 'w'), ensure_ascii=False, indent=0)
cnt = collections.Counter(code for v in issues.values() for _, code, _ in v)
print('TOTAL', sum(cnt.values()), dict(cnt.most_common()))
for tid in sorted(issues):
    print(tid, collections.Counter(code for _, code, _ in issues[tid]).most_common())
