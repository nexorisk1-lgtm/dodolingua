"""Remet d'accord les morceaux (puzzle, décortiquer) avec la phrase anglaise, après un changement de mot (Raïssa 25/12)."""
import re
W = {'drink': 'eat', 'drinks': 'eats', 'drinking': 'eating', 'watch': 'read', 'watches': 'reads', 'watching': 'reading',
     'cake': 'bread', 'letters': 'books'}
M = {('eat', 'boire'): 'manger', ('eat', 'bois'): 'mange', ('eats', 'boit'): 'mange', ('eating', 'en train de boire'): 'en train de manger',
     ('reads', 'regarde'): 'lit', ('reading', 'en train de regarder'): 'en train de lire', ('read', 'regarder'): 'lire',
     ('an apple', 'du thé'): 'une pomme', ('an apple', 'thé'): 'une pomme', ('a book', 'la télé'): 'un livre'}
FR = [(r"\btu mange\b", "tu manges")]
def _n(s): return re.sub(r"[^a-z' ]", "", (s or '').lower()).split()
def sync(c, typ):
    key = 'expected_tokens' if typ == 'tap_build' else 'tokens' if typ == 'discover_text' else None
    sent = c.get('audio_target') if typ == 'tap_build' else c.get('audio_full')
    if key and c.get(key) and sent:
        toks = c[key]; words = set(_n(sent))
        if _n(' '.join(t['text'] for t in toks)) != _n(sent):
            for t in toks:
                w = t['text'].strip('?.!,'); tail = t['text'][len(w):]
                if w.lower() in W and W[w.lower()] in words and w.lower() not in words:
                    t['text'] = W[w.lower()] + tail
        for t in toks:
            m = t.get('meaning_fr')
            if m and (t['text'].strip('?.!,'), m) in M: t['meaning_fr'] = M[(t['text'].strip('?.!,'), m)]
    for k in ('audio_fr', 'audio_target_fr', 'context_fr'):
        if isinstance(c.get(k), str):
            for a, b in FR: c[k] = re.sub(a, b, c[k])
    return c
