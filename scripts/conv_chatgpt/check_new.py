import json, sys
from vocab_check import words, stem, IRR, FUNC
LB = {int(k): set(v) for k, v in json.load(open('learned_new.json')).items()}
EXTRA = {'kies', 'o\'clock', 'piece'}
def check(n, f=None):
    st = json.load(open(f or f'out/{n}.json'))
    L = LB[n]; lw = set(); [lw.update(x.split()) for x in L]
    bad = []
    for w in sorted(words(st)):
        if w in FUNC or w in EXTRA: continue
        c = stem(w) | ({IRR[w]} if w in IRR else set())
        if c & (L | lw): continue
        bad.append(w)
    return bad
if __name__ == '__main__':
    for a in sys.argv[1:]:
        n = int(a.replace('val_', ''))
        print(a, ' '.join(check(n, f'out/{a}.json')))
