import json, re, sys
P = open('/home/claude/dodolingua/docs/PARCOURS_A1_chatgpt_v2.md').read()
learned = {}; cur = set(); prio = {}
# Ajustements du parcours (Claude, 21/12) : leçons avancées juste avant G14, sinon le présent simple n'a ni moments, ni verbes, ni boissons
EARLY = {'V26': 14, 'V27': 14, 'V28': 14, 'V33': 14, 'V37': 14, 'V38': 14, 'V44': 14}
early_rows = {14: {'play', 'home'}}  # mots absents du parcours, ajoutés à V24-V25
for l in P.split('\n'):
    m = re.match(r'\| (\d{3}) \| Vocabulaire \| (V\d+) — .*?\| (.*?) \|', l)
    if m and m[2] in EARLY:
        early_rows.setdefault(EARLY[m[2]], set()).update(w.lower() for w in re.findall(r'\*\*(.+?)\*\*', m[3]))
for l in P.split('\n'):
    mg = re.match(r'\| \d{3} \| Grammaire \| G(\d+)', l)
    if mg and int(mg[1]) in early_rows:
        cur |= early_rows[int(mg[1])]
    m = re.match(r'\| (\d{3}) \| (\w+) \| (.*?) \| (.*?) \| (.*?) \|', l)
    if not m: continue
    if m[2] == 'Vocabulaire':
        for w in re.findall(r'\*\*(.+?)\*\*', m[4]): cur.add(w.lower())
    if m[2] == 'Grammaire':
        g = int(re.search(r'G(\d+)', m[3])[1])
        learned[g] = set(cur)
        prio[g] = [w.lower() for w in re.findall(r'\*\*(.+?)\*\*', m[5])]
# fautes britanniques : les remplaçants
for g in learned:
    learned[g] |= {'mum', 'flat', 'rubber', 'lorry', 'jumper', 'trousers', 'holiday', 'favourite', 'biscuit', 'sweets'} & learned[g]
FUNC = set('''i you he she it we they me him her us them my your his its our their mine yours hers ours theirs
a an the this that these those am is are was were be been being not do does did don't doesn't didn't have has had
can can't cannot will won't would could should shall may must going to of in on at under behind next near between
from with without for by about above below into out up down over and or but so because if when where what who why
how which whose there here some any much many little few lot lots no yes not too very more most than as one ones
let let's please ok all every each other another just also only now then today always often sometimes never usually
'm 're 's isn't aren't wasn't weren't hasn't haven't hadn't i'm you're he's she's it's we're they're there's
like likes'''.split())
def stem(w):
    c = {w}
    for suf, rep in [('ies', 'y'), ('es', ''), ('s', ''), ('ed', ''), ('ed', 'e'), ('ing', ''), ('ing', 'e'), ('ied', 'y'), ('er', ''), ('est', ''), ('ly', '')]:
        if w.endswith(suf) and len(w) > len(suf) + 1: c.add(w[:-len(suf)] + rep)
    for x in list(c):
        if len(x) > 2 and x[-1] == x[-2] and x[-1] not in 'aeiou': c.add(x[:-1])
    return c
IRR = {'goes': 'go', 'does': 'do', 'has': 'have', 'children': 'child', 'men': 'man', 'women': 'woman', 'feet': 'foot', 'teeth': 'tooth', 'mice': 'mouse', 'people': 'people',
       'went': 'go', 'ate': 'eat', 'saw': 'see', 'made': 'make', 'took': 'take', 'came': 'come', 'drank': 'drink', 'wrote': 'write',
       'read': 'read', 'bought': 'buy', 'gave': 'give', 'got': 'get', 'had': 'have', 'did': 'do', 'said': 'say', 'told': 'tell',
       'knew': 'know', 'thought': 'think', 'found': 'find', 'slept': 'sleep', 'ran': 'run', 'swam': 'swim', 'sat': 'sit', 'sang': 'sing',
       'better': 'good', 'best': 'good', 'worse': 'bad', 'worst': 'bad', 'taller': 'tall', 'bigger': 'big'}
NAMES = {'emma', 'tom', 'lina', 'noah', 'sam', 'ben', 'leo', 'lily', 'mia', 'nina', 'eva', 'lena', 'anna', 'max', 'lucy', 'jack', 'paul', 'sara', 'zoe', 'leo'}
FUNC |= NAMES
def words(st):
    t = json.dumps(st, ensure_ascii=False).replace('\\n', ' ')
    en = set()
    for s in st:
        c = s['c']
        for k in ('audio_full', 'audio_target', 'question_en', 'answer_en_full', 'answer_neg_en_full'):
            if c.get(k): en.add(c[k])
        for o in c.get('options', []): en.add(o['text'])
        for r in c.get('rules', []):
            for e in r.get('examples_en', []) or []: en.add(e)
        for e in ([c['example']] if c.get('example') else []) + c.get('examples', []): en.add(e.get('en', ''))
    for b in re.findall(r'\*\*(.+?)\*\*', t): en.add(b)
    W = set()
    for e in en:
        for w in re.findall(r"[A-Za-z][A-Za-z']*", e): W.add(w.lower())
    return W
def check(n):
    st = json.load(open(f'out/{n}.json'))
    L = learned.get(n, set())
    lw = set(); [lw.update(x.split()) for x in L]
    bad = []
    for w in sorted(words(st)):
        if w in FUNC: continue
        cands = stem(w) | ({IRR[w]} if w in IRR else set())
        if cands & (L | lw): continue
        bad.append(w)
    return bad
if __name__ == '__main__':
    for n in [int(x) for x in sys.argv[1:]]:
        b = check(n); print(n, len(b), ' '.join(b))
