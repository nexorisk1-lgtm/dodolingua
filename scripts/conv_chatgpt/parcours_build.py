"""Construit le parcours A1 « juste à temps » (Raïssa / ChatGPT, 24/12).
Chaque leçon de vocabulaire arrive juste avant le premier cours de grammaire qui utilise vraiment ses mots.
Sources : parcours ChatGPT v2 (leçons, unités), cours réels (G01-G42), réserves du parcours (G43-G58)."""
import json, re, collections
from vocab_check import words, stem, IRR, FUNC

P = open('/home/claude/dodolingua/docs/PARCOURS_A1_chatgpt_v2.md').read()
rows, unit, obj = [], None, {}
for l in P.split('\n'):
    m = re.match(r'### (Unité (\d+) — .*)', l)
    if m: unit = m[1]; continue
    m = re.match(r'\*\*Objectif\.\*\* (.*)', l)
    if m and unit: obj[unit] = m[1]
    m = re.match(r'\| (\d{3}) \| (\w+) \| (.*?) \| (.*?) \| (.*?) \|', l)
    if m: rows.append(dict(unit=unit, typ=m[2], title=m[3].replace('**', ''), cont=m[4], reuse=m[5]))

US = {'mom', 'eraser', 'apartment', 'truck', 'sweater', 'pants', 'vacation', 'favorite', 'cookie', 'candy', 'pajamas', 'movie', 'store', 'gas station', 'metro', 'soda'}
V, G, GU, VORD = {}, {}, {}, []
for i, r in enumerate(rows):
    code = r['title'].split(' —')[0]
    r['code'] = code; r['i'] = i
    if r['typ'] == 'Vocabulaire':
        ws = [w for w in re.findall(r'\*\*(.+?)\*\*', r['cont']) if w.lower() not in US]
        V[code] = dict(title=r['title'].split('— ', 1)[1], words=ws, unit=r['unit'], i=i); VORD.append(code)
    if r['typ'] == 'Grammaire':
        n = int(code[1:]); G[n] = dict(title=r['title'].split('— ', 1)[1], unit=r['unit'], reserve=[w for w in re.findall(r'\*\*(.+?)\*\*', r['reuse'])], i=i)
        GU.setdefault(r['unit'], []).append(n)
# Décisions validées (21/12 et 24/12)
G[56]['unit'] = G[33]['unit']  # because juste après why (24/12)
V['V24']['words'] += ['play', 'come back', 'every day', 'morning', 'evening']
V['V24']['words'] = list(dict.fromkeys(V['V24']['words']))
V['V25']['words'] += ['home', 'study']
V['V12']['words'] += ['grey', 'colour']
V['V08']['words'] += ['dad']
V['V38']['words'] += ['spring', 'summer', 'autumn', 'winter', "o'clock"]  # validé le 21/12
V['V60'] = dict(title='Verbes du quotidien (pour le passé en -ed)', words=['arrive', 'live', 'move', 'visit', 'plan', 'shop', 'drop', 'chat', 'clap', 'carry', 'cry', 'tidy', 'hurry', 'smile'], unit=None, i=G[36]['i'] - 0.5)
VORD.insert(next(k for k, v in enumerate(VORD) if V[v]['i'] > V['V60']['i']), 'V60')  # ajoutée le 21/12 (mots validés)
V['V26']['words'] = [w for w in V['V26']['words'] if w not in ('morning', 'evening')]
V['V44']['words'] = [w for w in V['V44']['words'] if w != 'study']
GSEQ = [n for n in range(1, 59) if n != 56]
GSEQ.insert(GSEQ.index(33) + 1, 56)
POS = {n: i for i, n in enumerate(GSEQ)}
VALIDES = set(range(1, 12))
SCENES = {
 15: (["Écouter et choisir : à l'école, Dodo demande qui est qui ; l'élève touche la bonne personne (teacher, waiter, student).",
       "Reconstituer, avec les couleurs : « Who is your teacher? » puis l'échange « Why are you sad? » → « Because I am tired. »",
       "Répondre à l'oral, avec un modèle : « Why are you happy? » → « Because I am with my friend. »"],
      ["Ce qu'il vérifie : Je peux demander qui fait quelque chose, demander pourquoi, et donner une raison simple.",
       "Écouter et choisir, sans répétition : la bonne image pour « Who works here? »",
       "Reconstituer, sans couleur : « Because I am hungry. »",
       "Répondre à l'oral, sans modèle : Dodo demande « Why are you tired? » ; l'élève donne une raison avec because."]),
 2: (["Écouter et choisir : Dodo présente trois enfants et dit leur âge ; l'élève touche la bonne fiche d'âge (9, 10, 12).",
      "Reconstituer, avec les couleurs : « I am ten. » et « She is nine. »",
      "Répondre à l'oral, avec un modèle : « Dis ton prénom. » → « I am Lina. » puis « Dis ton âge. » → « I am ten. »"],
     ["Ce qu'il vérifie : Je peux me présenter et comprendre un nombre de 1 à 20.",
      "Écouter et choisir, sans répétition : la fiche qui correspond à « He is twelve. »",
      "Reconstituer, sans couleur : « They are friends. »",
      "Répondre à l'oral, sans modèle : « Dis ton prénom et ton âge. »"]),
 5: (["Écouter et choisir : Dodo fait visiter la cuisine ; l'élève touche l'objet nommé (an oven, a cup, a table).",
      "Reconstituer, avec les couleurs : « It is an oven. » et « The cup is red. »",
      "Répondre à l'oral, avec un modèle : « Is it a cup? » → « It is a cup. »"],
     ["Ce qu'il vérifie : Je peux nommer une chose et dire à qui elle est, avec a, an ou the.",
      "Écouter et choisir, sans répétition : « an engineer » ou « a engineer » ?",
      "Reconstituer, sans couleur : « This bag is mine. »",
      "Répondre à l'oral, sans modèle : nommer 2 objets de la cuisine avec a ou an."]),
}  # G01 à G11 validés
OVERRIDE = {'V26': 17, 'V27': 17, 'V56': 54, 'V19': 6}  # unité 8 validée : now et les verbes du -ing avant G17

def used_words(n):
    f = f'/home/claude/conv/out/{"val_" if n <= 10 else ""}{n}.json'
    try:
        W = words(json.load(open(f)))
    except FileNotFoundError:
        return None
    S = set()
    for w in W: S |= stem(w) | ({IRR[w]} if w in IRR else set())
    return S
USED = {n: used_words(n) for n in G}
def hits(v, n):
    S = USED[n]
    if S is None:
        S = set(w.lower() for w in G[n]['reserve'])
    return [w for w in V[v]['words'] if w.lower() in S or (' ' in w and all(x in S for x in w.lower().split()))]

# 1. Placement : à sa place d'origine (thème de l'unité), sauf si un cours en a besoin plus tôt
#    (au moins 2 mots dans un cours ; dans un cours validé aussi, car on n'y touche pas).
#    Un seul mot utilisé plus tôt : on remplace ce mot dans le cours (cours non validé) ou on le signale (cours validé).
place, isolated, val_exc = {}, collections.defaultdict(list), collections.defaultdict(list)
for v in VORD:
    orig = 36 if v == 'V60' else int(next(rows[k]['code'] for k in range(V[v]['i'], len(rows)) if rows[k]['typ'] == 'Grammaire')[1:])
    H = {n: hits(v, n) for n in GSEQ}
    need2 = next((n for n in GSEQ if len(H[n]) >= 3 and USED[n] is not None), None)
    p = OVERRIDE.get(v, min([orig] + ([need2] if need2 else []), key=lambda x: POS[x]))
    place[v] = p
    V[v]['orig'] = orig
    V[v]['first_use'] = next((n for n in GSEQ if H[n] and POS[n] >= POS[p]), None)
    for n in GSEQ:
        if POS[n] < POS[p] and H[n]:
            (val_exc if n in VALIDES else isolated)[n].append((v, H[n]))
# 2. Pas plus de 3 leçons juste avant un cours. Le surplus va d'abord APRÈS ce cours s'il n'en a pas besoin,
#    sinon il avance d'un cours.
crowd = []
def needed(v, n): return any(hits(v, m) for m in range(n, n + 1))
for _ in range(80):
    by = collections.defaultdict(list)
    for v, pp in place.items(): by[pp].append(v)
    moved = False
    for pp, vs in sorted(by.items()):
        if len(vs) > 3:
            later = [v for v in vs if not needed(v, pp) and v not in OVERRIDE]
            if later:
                v0 = max(later, key=lambda v: V[v]['i']); place[v0] = GSEQ[POS[pp] + 1]; moved = True; break
            earlier = sorted(vs, key=lambda v: V[v]['i'])
            v0 = earlier[0]
            if POS[pp] > 0: place[v0] = GSEQ[POS[pp] - 1]; moved = True; break
    if not moved: break

# 3. Ordre final : unités de la grammaire ; leçons juste avant leur cours
learned_at, order = {}, []
cur = set()
for n in GSEQ:
    vs = sorted([v for v, p in place.items() if p == n], key=lambda v: V[v]['i'])
    for v in vs:
        order.append(('V', v, G[n]['unit'])); cur |= {w.lower() for w in V[v]['words']}
        for w in V[v]['words']: learned_at.setdefault(w.lower(), v)
    order.append(('G', n, G[n]['unit']))
UNITS = list(dict.fromkeys(G[n]['unit'] for n in GSEQ))
vunit = {}
for t, x, u in order:
    if t == 'V': vunit[x] = u

def unit_no(u): return int(re.search(r'Unité (\d+)', u)[1])

# Prérequis de grammaire dans les phrases anglaises des cours
PRE = [(r"\bbut\b", 55, 'but'), (r"\bbecause\b", 56, 'because'), (r"\bso\b", 54, 'so'), (r"\bcan(?:not|'t)?\b", 22, 'can'),
       (r"\bgoing to\b", 34, 'going to'), (r"\b(?:was|were)\b", 35, 'was / were'), (r"\bdid\b", 38, 'did'),
       (r"\bthere (?:is|are)\b", 26, 'there is / are'), (r"\b(?:many|much|a lot of)\b", 24, 'many / much'),
       (r"\b(?:in the (?:morning|evening|afternoon)|at (?:noon|night|\w+ o'clock)|on (?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday))\b", 28, 'in / at / on (moment)'),
       (r"\bwhere\b", 30, 'where'), (r"\bwhen\b", 31, 'when'), (r"\bwhy\b", 33, 'why'), (r"\blikes?\b", 41, 'like'),
       (r"\b(?:have|has)\b", 19, 'have / has'), (r"\b(?:do|does) not\b|\bdon't\b|\bdoesn't\b", 15, 'do not'), (r"^(?:Do|Does)\b", 16, 'Do / Does ?'),
       (r"\b(?:am|is|are) \w+ing\b", 17, 'présent continu')]
def english_sentences(n):
    f = f'/home/claude/conv/out/{"val_" if n <= 10 else ""}{n}.json'
    try: st = json.load(open(f))
    except FileNotFoundError: return []
    S = []
    for s in st:
        c = s['c']
        for k in ('audio_full', 'audio_target', 'question_en', 'answer_en_full', 'answer_neg_en_full'):
            if c.get(k): S.append(c[k])
        for o in c.get('options', []): S.append(o['text'])
    return S
def examples(n):
    f = f'/home/claude/conv/out/{"val_" if n <= 10 else ""}{n}.json'
    try: st = json.load(open(f))
    except FileNotFoundError: return []
    ex = [s['c'].get('audio_full') for s in st if s.get('type') == 'repeat' and 'Dis la phrase' in (s['c'].get('audio_intro') or '')]
    ex = [e for e in ex if e]
    if not ex:
        ex = [s['c']['audio_target'] for s in st if s['c'].get('audio_target')]
    return ex
def prereq(n):
    out = {}
    for s in english_sentences(n):
        for rx, g, lab in PRE:
            if POS[g] > POS[n] and re.search(rx, s, re.I):
                out.setdefault(lab + f' (G{g})', s)
    return out

# 4. Rendu
L = ['# Parcours A1 DodoLingua — version « juste à temps » (24/12, proposition)', '',
     '📗 vocabulaire · 📘 grammaire · 🔁 révision · ✅ checkpoint · ↩️ rappel d\'un mot appris au moins 2 unités plus tôt · ⚠️ à corriger', '',
     'Règles : une leçon de vocabulaire arrive juste avant le premier cours qui utilise vraiment ses mots ; 2 leçons d\'affilée au plus (3 si elles servent toutes le cours suivant) ; un cours réutilise tout le vocabulaire déjà vu, en priorité le plus récent, avec quelques mots anciens qu\'il fait retrouver.', '']
moves = []
for v in VORD:
    if v == 'V60': continue
    old = next(rows[k]['code'] for k in range(V[v]['i'], len(rows)) if rows[k]['typ'] == 'Grammaire')
    new = f'G{place[v]:02d}'
    if old != new: moves.append((v, old, new))
step = 0; done_units = set()
seen = set()
for u in UNITS:
    L += ['', f'## {u}', '', f'*{obj.get(u, "")}*', '']
    unit_v = [x for t, x, uu in order if t == 'V' and uu == u]
    for t, x, uu in order:
        if uu != u: continue
        step += 1
        if t == 'V':
            ws = V[x]['words']
            fu = V[x].get('first_use'); tag = '' if fu and POS[fu] - POS[place[x]] <= 3 else (f' *(premier vrai usage en grammaire : G{fu:02d} ; d\'ici là, mots repris dans les révisions)*' if fu else ' *(pas encore réutilisée par la grammaire : mots repris dans les révisions)*')
            L.append(f'{step}. 📗 **{x} — {V[x]["title"]}** — {", ".join(ws)}{tag}')
            seen |= {w.lower() for w in ws}
        else:
            n = x
            S = USED[n]
            un = unit_no(u)
            if S is None:
                cand = [w for w in G[n]['reserve'] if w.lower() in seen]
            else:
                cand = sorted({w for w in seen if (w in S or (' ' in w and all(y in S for y in w.split()))) and w not in FUNC})
            def origin(w): return learned_at.get(w.lower(), '?')
            def far(w):
                o = origin(w); return o in vunit and unit_no(vunit[o]) <= un - 2
            recent = [w for w in cand if origin(w) in unit_v or (origin(w) in vunit and unit_no(vunit[origin(w)]) >= un - 1)]
            old = [w for w in cand if far(w)]
            worked = (recent[:7] + old[:3])[:10]
            if len(worked) < 6: worked = (worked + [w for w in cand if w not in worked])[:6]
            res = list(dict.fromkeys(cand + [w for w in G[n]['reserve'] if w.lower() in seen]))[:25]
            if len(res) < 15:
                more = [w for w in sorted(seen) if w not in res and w not in FUNC]
                res = res + more[:15 - len(res)]
            fmt = lambda w: f"**{w}** ({origin(w)}{' ↩️' if far(w) else ''})"
            st = ' ✅ validé' if n in VALIDES else (' ⏳ refait' if 12 <= n <= 42 else ' ✍️ à écrire')
            L.append(f'{step}. 📘 **G{n:02d} — {G[n]["title"]}**{st}')
            L.append(f'   - Nouveau : la structure du cours' + (f' ; mots juste avant : {", ".join(v for v in unit_v if place[v] == n)}' if any(place[v] == n for v in unit_v) else ''))
            L.append(f'   - Mots travaillés ({len(worked)}) : ' + ', '.join(fmt(w) for w in worked))
            if [w for w in worked if far(w)]:
                L.append('   - Rappel actif : les mots ↩️ sont à faire retrouver dans un QCM ou un puzzle (pas seulement entendus).')
            L.append(f'   - Réserve ({len(res)}) : ' + ', '.join(res))
            def known(w):
                wl = w.lower()
                return wl in seen or any(x in seen for x in stem(wl)) or (wl.startswith('every ') ) or all(x in seen for x in wl.split())
            iso_l = [(v, [w for w in ws if not known(w)]) for v, ws in isolated.get(n, [])]
            iso_l = [(v, ws) for v, ws in iso_l if ws]
            if iso_l and n not in VALIDES and S is not None and n != 13:
                iso = '; '.join(f"{', '.join(ws)} ({v}, placée avant G{place[v]:02d})" for v, ws in iso_l)
                L.append(f'   - ⚠️ Mots pas encore appris à cette étape, à remplacer par un mot connu : {iso}')
            pr = prereq(n) if n not in VALIDES else {}
            if pr:
                L.append('   - ⚠️ Notion de grammaire pas encore apprise : ' + ' ; '.join(f'{k} dans « {s} »' for k, s in list(pr.items())[:4]))
    # révision et checkpoint
    gs = [x for t, x, uu in order if t == 'G' and uu == u]
    vw = [w for v in unit_v for w in V[v]['words']]
    usedU = set().union(*[USED[g] or set(w.lower() for w in G[g]['reserve']) for g in gs]) if gs else set()
    notyet = [w for w in vw if w.lower() not in usedU and w.lower() not in FUNC][:8]
    struct = ' ; '.join(G[g]['title'] for g in gs)
    step += 1
    L.append(f'{step}. 🔁 **Révision — mini-scène guidée** ({struct})')
    un_ = unit_no(u)
    def ok_sentence(e):
        return all(w.lower() in seen or any(x in seen for x in stem(w.lower())) or w.lower() in FUNC or w[0].isupper()
                   for w in re.findall(r"[A-Za-z][A-Za-z']*", e) if len(w) > 1)
    exs = [e for g in gs for e in examples(g) if ok_sentence(e)]
    uw = {w.lower() for v in unit_v for w in V[v]['words']}
    exs.sort(key=lambda e: -sum(w.lower() in uw for w in re.findall(r"[A-Za-z']+", e)))
    exs = list(dict.fromkeys(exs))
    sw = [w for v in unit_v for w in V[v]['words'][:2]][:5]
    if un_ in SCENES:
        rev, chk = SCENES[un_]
    else:
        e1, e2, e3, e4 = (exs + ['', '', '', ''])[:4]
        rev = [f"Écouter et choisir : Dodo raconte une petite scène ({obj.get(u, '')[:-1].lower().replace('je peux ', '')}) ; l'élève touche la bonne image" + (f" ({', '.join(sw)})." if sw else '.'),
               (f"Reconstituer, avec les couleurs : « {e1} »" + (f" et « {e2} »." if e2 else '.')) if e1 else "Reconstituer, avec les couleurs : 2 phrases de la scène, à écrire avec les mots de la réserve (cours pas encore écrit).",
               (f"Répondre à l'oral, avec un modèle : « {e2 or e1} »." if e1 else "Répondre à l'oral, avec un modèle : une phrase de la scène.")]
        chk = [f"Ce qu'il vérifie : {obj.get(u, '')}",
               (f"Écouter et choisir, sans répétition : la bonne image pour « {e3 or e1} »." if e1 else "Écouter et choisir, sans répétition : la bonne image pour une phrase de la scène."),
               (f"Reconstituer, sans couleur : « {e4 or e2 or e1} »." if e1 else "Reconstituer, sans couleur : une phrase de la scène."),
               "Répondre à l'oral, sans modèle : une question de la scène."]
    if un_ == 25:
        rev = rev + ["Rappel de because (appris en unité 15) : « I am happy because it is sunny. » ; l'élève relie deux idées avec and, but ou because."]
    for x in rev: L.append(f'   - {x}')
    if notyet:
        L.append(f"   - Mots de l'unité que la grammaire n'a pas encore réutilisés, à faire retrouver ici puis dans l'unité suivante : {', '.join(notyet)}")
    step += 1
    L.append(f'{step}. ✅ **Checkpoint — {u.split("— ", 1)[1]}** (même scène, moins d\'aide)')
    for x in chk: L.append(f'   - {x}')
    if 29 in gs:
        step += 1; L.append(f'{step}. 🏁 **Bilan de mi-parcours** (unités 1 à 13, G01 à G29)')
    if 58 in gs:
        step += 1; L.append(f'{step}. 🏁 **Bilan final A1**')

L += ['', '## Mots des cours validés (G01 à G11) qui arrivent plus tard dans le parcours', '', 'Ces cours ne changent pas. Les mots sont simplement découverts dans le cours, puis appris dans leur leçon.', '']
for n in sorted(val_exc):
    L.append(f'- G{n:02d} : ' + ' ; '.join(f"{', '.join(ws)} ({v})" for v, ws in val_exc[n]))
L += ['', '## Leçons déplacées par rapport au parcours ChatGPT v2', '', '| Leçon | Avant | Maintenant (juste avant) |', '|---|---|---|']
for v, o, nw in moves: L.append(f'| {v} {V[v]["title"]} | avant {o} | avant {nw} |')
open('/home/claude/out/Parcours A1 juste a temps.md', 'w').write('\n'.join(L) + '\n')
print('étapes', step, 'déplacées', len(moves))
cnt = collections.Counter(place.values()); print('max leçons avant un cours', max(cnt.values()))

# Export : mots appris avant chaque cours, dans le nouvel ordre (pour le contrôle des cours)
_lb, _cur = {}, set()
for t, x, u in order:
    if t == 'V': _cur |= {w.lower() for w in V[x]['words']}
    else: _lb[x] = sorted(_cur)
json.dump(_lb, open('/home/claude/conv/learned_new.json', 'w'))
