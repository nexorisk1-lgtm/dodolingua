"""Applique les corrections d'un cours (fixes/NN.py), convertit, écrit out/NN.json + out/NN.sql"""
import re, json, sys, importlib.util, os
sys.path.insert(0, os.path.dirname(__file__))
from conv import convert
from common import RX_COMMON

TOPIC = {11: '04_2', 12: '05_1', 13: '05_2', 14: '06_1', 15: '06_2', 16: '06_3', 17: '07_1', 18: '07_2', 19: '08_1', 20: '08_2',
         21: '08_3', 22: '09_1', 23: '10_1', 24: '10_2', 25: '10_3', 26: '11_1', 27: '12_1', 28: '12_2', 29: '13_1', 30: '13_2',
         31: '13_3', 32: '13_4', 33: '13_5', 34: '14_1', 35: '15_1', 36: '15_2', 37: '15_3', 38: '15_4', 39: '16_1', 40: '17_1',
         41: '18_1', 42: '18_2', 43: '18_3'}
HDR = re.compile(r'^\s*(?:#+\s*)?(?:\*\*)?ÉCRAN\s+(\d+)\s*[—–-]', re.M)


def split(text):
    pos = [(m.start(), int(m.group(1))) for m in HDR.finditer(text)]
    head = text[:pos[0][0]] if pos else text
    blocks = []
    for i, (p, n) in enumerate(pos):
        end = pos[i + 1][0] if i + 1 < len(pos) else len(text)
        blocks.append([n, text[p:end]])
    return head, blocks


def build(n):
    base = os.path.dirname(__file__)
    text = open(f'{base}/src/{n}.txt').read().replace('’', "'")
    fx = None
    fp = f'{base}/fixes/{n}.py'
    if os.path.exists(fp):
        spec = importlib.util.spec_from_file_location(f'fix{n}', fp)
        fx = importlib.util.module_from_spec(spec); spec.loader.exec_module(fx)
    if fx and hasattr(fx, 'SOURCE'):
        text = open(f'{base}/{fx.SOURCE}').read().replace('’', "'")
    head, blocks = split(text)
    if fx and not hasattr(fx, 'SOURCE'):
        for a, b in getattr(fx, 'REPL', []):
            hits = sum(blk[1].count(a) for blk in blocks)
            if hits == 0:
                print(f'  !! cours {n} : remplacement introuvable : {a[:70]}')
            for blk in blocks:
                blk[1] = blk[1].replace(a, b)
        if hasattr(fx, 'DIALOG'):
            for blk in blocks:
                if re.search(r'ÉCRAN\s+\d+\s*[—–-]\s*Bilan', blk[1].strip().split('\n')[0], re.I):
                    blk[1] = '\n' + fx.DIALOG.strip('\n') + '\n\n' + blk[1].lstrip('\n')
                    break
            else:
                print(f'  !! cours {n} : écran Bilan introuvable pour le dialogue')
        drop = set(getattr(fx, 'DROP', []))
        ins = getattr(fx, 'INSERT_BEFORE', {})
        new = []
        for num, t in blocks:
            if num in ins:
                for extra in (ins[num] if isinstance(ins[num], list) else [ins[num]]):
                    new.append([0, extra.strip('\n') + '\n\n'])
            if num not in drop:
                new.append([num, t])
        blocks = new
    src = head + ''.join(t for _, t in blocks)
    steps = convert(src)
    RXS = RX_COMMON + (list(fx.RX) if fx and hasattr(fx, 'RX') else [])
    if RXS:
        def walk(x):
            if isinstance(x, str):
                for a, b in RXS:
                    x = re.sub(a, b, x)
                return x
            if isinstance(x, list): return [walk(v) for v in x]
            if isinstance(x, dict): return {k: walk(v) for k, v in x.items()}
            return x
        steps = walk(steps)
    # Listes « Six … à retrouver » : retirées (Raïssa 21/12 : une liste doit éclaircir)
    LISTE = re.compile(r"^(?:Six|Cinq|Quatre|Dix|\d+) [a-zéè]+ à (?:retrouver|retenir)\b")
    for st in steps:
        rs = st['c'].get('rules')
        if rs and st['c'].get('title_fr') != 'Récap':
            st['c']['rules'] = [r for r in rs if not LISTE.match(r.get('text_fr', ''))]
    # Récap fait de listes (« À retrouver ») : une ligne par forme, avec l'exemple de la structure
    for k, st in enumerate(steps):
        c = st['c']
        _non = [r for r in c.get('rules') or [] if r.get('icon') != '💡'] if c.get('rules') else []
        _liste = _non and all(re.search(r' — \*\*', r['text_fr']) and not re.search(r'[.?!]\*\*', r['text_fr']) for r in _non)
        if st['type'] == 'intro' and c.get('title_fr') == 'Récap' and c.get('rules') and ('retrouver' in c['rules'][0].get('text_fr', '') or _liste or getattr(fx, 'RECAP_AUTO', False)) and n != 11:
            lines = []
            for j, s2 in enumerate(steps[:k]):
                c2 = s2['c']
                if s2['type'] == 'intro' and c2.get('formula') and (c2.get('example') or c2.get('examples')):
                    ex = (c2.get('examples') or [c2['example']])[0]
                    disc = next((steps[i]['c'].get('title_fr') for i in range(j - 1, -1, -1) if steps[i]['type'] == 'intro' and not steps[i]['c'].get('formula')), '')
                    lab = disc or c2.get('title_fr', '').replace('Structure : ', '')
                    lab = lab[:1].upper() + lab[1:]
                    lines.append({'icon': '🔹', 'text_fr': f"{lab} :\nPar exemple : **{ex['en']}** ({ex['fr']})", 'examples_en': [], 'examples_fr': []})
            tips = [r for r in c['rules'] if r.get('icon') == '💡' and not re.match(r'^(Repères|Bases|Mots|Six)', r['text_fr'])]
            c['rules'] = lines + tips
    # Bienvenue aérée (Raïssa 21/12) : une phrase par ligne
    if steps and steps[0]['type'] == 'intro':
        from bienv_trad import fix as _trad
        for r in steps[0]['c'].get('rules', []):
            t = r['text_fr']
            def _cut(m):
                return '\n' if t[:m.start()].count('**') % 2 == 0 else m.group(0)
            r['text_fr'] = _trad(re.sub(r'(?:(?<=[.!])|(?<=[.!?]\)))\s+(?=(?:\*\*|\+\+|\[\[)?[A-ZÀ-Ý])', _cut, t))
    # Attention / À ne pas confondre / astuces 💡 : chaque mot anglais en gras traduit (Raïssa 24/12)
    from bienv_trad import fix as _trad2
    for st in steps[1:]:
        c = st['c']
        if st['type'] != 'intro': continue
        att = 'confondre' in (c.get('title_fr') or '').lower() or (c.get('title_fr') or '').startswith('Attention')
        for r in c.get('rules', []) or []:
            if (att or r.get('icon') == '💡') and r.get('text_fr'):
                r['text_fr'] = _trad2(r['text_fr'], 'v3_a1_' + TOPIC.get(n, ''))
    # Bienvenue modèle du 26/12 (Raïssa) : pavés 1 à 3 réécrits
    from bienvenue_v2 import B as _B2
    if n in _B2 and steps and steps[0]['type'] == 'intro':
        _r = steps[0]['c']['rules']
        for _i, _t in enumerate(_B2[n]): _r[_i]['text_fr'] = _t
    from tok_sync import sync as _sync
    for st in steps: _sync(st['c'], st['type'])
    if fx and hasattr(fx, 'POST'):
        steps = fx.POST(steps)
    import post26 as _p26
    steps = _p26.apply(n, steps) if n >= 11 else steps
    tid = f'v3_a1_{TOPIC[n]}'
    json.dump(steps, open(f'{base}/out/{n}.json', 'w'), ensure_ascii=False, indent=1)
    arr = [{'topic_id': tid, 'position': i, 'type': s['type'], 'c': s['c']} for i, s in enumerate(steps, 1)]
    json.dump(arr, open(f'{base}/out/{n}_qc.json', 'w'), ensure_ascii=False)
    return tid, steps


if __name__ == '__main__':
    for a in sys.argv[1:]:
        tid, st = build(int(a))
        print(a, tid, len(st), 'étapes')
