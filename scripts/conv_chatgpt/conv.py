"""Convertit un cours rédigé par ChatGPT (texte) en étapes DodoLingua v6 (grammar_steps.content_json)."""
import re, json, sys

COL = {'🟦': 'blue', '🟥': 'red', '🟩': 'green', '🟨': 'yellow', '🟪': 'purple',
       'bleu': 'blue', 'rouge': 'red', 'vert': 'green', 'jaune': 'yellow', 'violet': 'purple'}
COLRE = r'(?:🟦|🟥|🟩|🟨|🟪)'
COLWORD = re.compile(r'\b(bleu|rouge|vert|jaune|violet)\b', re.I)
M = {"mode_complete": True, "mode_speaking": True, "lesson_format_version": "v6"}
FRSTOP = set('le la les de du des je tu il elle nous vous ils elles un une et ou en au aux se ce sa ta ma mon ton son est pas sur ici avec pour dans par qui que quoi'.split())
TERMS = [r"auxiliaires? modal", r"compléments? d'objet", r"compléments? de lieu", r"adjectifs? possessifs?", r"pronoms? possessifs?",
         r"mots? interrogatifs?", r"mots? de quantité", r"présent simple", r"présent continu", r"démonstratifs?",
         r"auxiliaires?", r"prétérit", r"impératif", r"gérondif", r"comparatifs?", r"superlatifs?", r"articles? définis?",
         r"articles? indéfinis?", r"prépositions?", r"conjonctions?", r"verbes? irréguliers?", r"verbes? réguliers?"]


def norm(s):
    s = s.replace('’', "'").replace('‘', "'").replace('🔊', '').replace('\u00a0', ' ').replace('\u202f', ' ')
    s = s.replace('****', '')
    s = re.sub(r' +', ' ', s)
    s = re.sub(r' *\t *', '\t', s)
    s = re.sub(r"\*\*([^*]{2,40}?) ?:\*\*", r"\1 :", s)
    return s.strip()


def strip_b(s):
    return s.replace('**', '').strip()


# ---------- découpage ----------
def screens(text):
    text = text.replace('\r', '')
    out = []
    cur = None
    for line in text.split('\n'):
        m = re.match(r'^\s*(?:#+\s*)?(\*\*)?ÉCRAN\s+(\d+)\s*[—–-]\s*([^—–]+?)\s*[—–]\s*(.*?)\s*$', line)
        if m:
            t3 = m.group(4)
            if m.group(1) and t3.endswith('**'): t3 = t3[:-2]
            m = (m, t3)
        if m:
            mm, t3 = m
            cur = {'n': int(mm.group(2)), 'type': mm.group(3).strip(), 'title': norm(t3), 'lines': []}
            out.append(cur); continue
        if cur is not None:
            cur['lines'].append(line)
    return out


LABELS = re.compile(r"^(?:\*\*)?(Texte affiché|Voix|Autre exemple|Exemple décomposé|Exemples?|Formule|Astuce|QCM|Puzzle|Phrase française|Mots attendus|Blocs attendus|À placer|Pièges?|Pourquoi ?\?|La bonne phrase(?: est)?)\s*:?\s*(?:\*\*(?=\s|$))?\s*(?:[:—–]\s*)?(.*)$", re.I | re.S)


def clean_lines(lines):
    res = []
    for l in lines:
        l = norm(l)
        l = re.sub(r'^>\s?', '', l).strip()
        l = re.sub(r'^(?:[-*•]\s+)+', '', l).strip()
        if not l or re.fullmatch(r'[-|: ]+', l) or l in ('---',):
            continue
        if l.startswith('↵') and res:
            res[-1] = res[-1] + '\n' + l.lstrip('↵ ').strip()
            continue
        res.append(l)
    return res


# ---------- mise en gras de l'anglais (ancien format sans **) ----------
import glob as _glob, os as _os
_GV = set()
for _f in _glob.glob(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), 'src', '*.txt')):
    for _m in re.finditer(r'\*\*([^*]+)\*\*(?= \(|\s*\|)', open(_f).read()):
        for _w in re.findall(r"[A-Za-z][A-Za-z']*", _m.group(1)):
            _GV.add(_w.lower())
    _txt = open(_f).read().replace('’', "'")
    for _l in _txt.split('\n'):
        _l2 = _l.replace('🔊', '').replace('**', '')
        if _l2.count('|') == 1 and ('**' in _l.split('|')[0] or '🔊' in _l):
            _GV.update(w.lower() for w in re.findall(r"[A-Za-z][A-Za-z']*", _l2.split(' | ')[0]))
        _m2 = re.search(r'(✅|❌)\s*(.+?)\s\(', _l2)
        if _m2:
            _GV.update(w.lower() for w in re.findall(r"[A-Za-z][A-Za-z']*", _m2.group(2)))
_GV -= set('le la les de du des je tu il elle nous vous ils elles un une et ou en au aux se ce sa ta ma mon ton est pas sur ici avec pour dans par qui que quoi bloc verbe sujet base nom'.split())


def build_vocab(scr):
    V = set(_GV)
    def addsent(s):
        for w in re.findall(r"[A-Za-z][A-Za-z']*", strip_b(s)):
            V.add(w.lower())
    for s in scr:
        for l in s['lines']:
            l2 = norm(l)
            if ' | ' in l2:
                addsent(l2.split(' | ')[0])
            m = re.search(r'(✅|❌)\s*(.+?)\s\(', l2)
            if m: addsent(m.group(2))
            if '[' not in l2:
                for m in re.finditer(COLRE + r'\s*([A-Za-z][A-Za-z\' ]*?)\s*\(', l2):
                    addsent(m.group(1))
            if '\t' in l and (COLWORD.search(l) or re.search(COLRE, l)):
                c = l.split('\t')
                if c and re.fullmatch(r"[A-Za-z' ?.!,-]+", c[0].strip()): addsent(c[0])
    return V


def bold_english(s, V):
    if not V:
        return s
    if '**' in s:
        parts = re.split(r'(\*\*[^*]+\*\*)', s)
        return ''.join(p if (p.startswith('**') or '**' in p) else bold_english(p, V) for p in parts)
    toks = re.split(r'(\s+)', s)
    words = [t for t in toks]
    out = []
    i = 0
    # repère les positions "X (" : on remonte depuis chaque "(" les mots anglais
    parts = re.split(r'(\s\()', s)
    res = ''
    for k, p in enumerate(parts):
        if p == ' (' and res:
            # cherche une suite de mots anglais à la fin de res
            m = re.search(r"(?:(?<=\s)|(?<=^)|(?<=[«(]))((?:[A-Za-z][A-Za-z'-]*[.?!,]?(?:\s|$))*[A-Za-z][A-Za-z'-]*[.?!,]?)$", res)
            if m:
                seq = m.group(1)
                ws = seq.split()
                keep = []
                for w in reversed(ws):
                    bare = re.sub(r"[.?!,]", '', w).lower()
                    if (bare in V or re.fullmatch(r"[a-z]{2,}(ing|ed)", bare)) and (bare not in FRSTOP or len(keep) > 0 or len(ws) == 1 or True):
                        if bare in FRSTOP and not keep:
                            # mot ambigu seul juste avant la parenthèse : on le garde seulement s'il est anglais connu
                            keep.append(w); continue
                        keep.append(w)
                    else:
                        break
                keep = list(reversed(keep))
                # retire les mots français ambigus en tête
                while keep and re.sub(r"[.?!,]", '', keep[0]).lower() in FRSTOP and len(keep) > 1 and keep[0][0].islower() and re.sub(r"[.?!,]", '', keep[0]).lower() not in ('a', 'on', 'is'):
                    keep = keep[1:]
                if keep:
                    n = len(' '.join(keep))
                    res = res[:len(res) - n] + '**' + ' '.join(keep) + '**'
        res += p
    # phrases anglaises complètes sans parenthèse : rien
    return res


# ---------- texte français ----------
def frfix(s):
    s = re.sub(r"\*\*([Ll]e )?[Vv]erbe (to \w+)\*\*", lambda m: (m.group(1) or '') + 'verbe **' + m.group(2) + '**', s)
    s = re.sub(r"\bprès de soi\b", 'près de toi', s)
    s = re.sub(r"\bloin de soi\b", 'loin de toi', s)
    s = re.sub(r"\bde soi\b", 'de toi', s)
    s = re.sub(r"\ble verbe être\b", 'le verbe **to be**', s)
    s = re.sub(r"\b[Vv]erbe to be\b", lambda m: m.group(0).replace('to be', '**to be**'), s)
    s = s.replace('****', '')
    # lettres dites par la voix française (règle Raïssa : [[affiché::dit]])
    if '[[' not in s:
        s = re.sub(r"(?<![\w*\[])-ies\b", "[[-ies::i, e, esse]]", s)
        s = re.sub(r"(?<![\w*\[])-es\b", "[[-es::e, esse]]", s)
        s = re.sub(r"(?<![\w*\[])-s\b", "[[-s::esse]]", s)
        s = re.sub(r"(?<![\w*\[])-sh\b", "[[-sh::esse, hache]]", s)
        s = re.sub(r"(?<![\w*\[])-ch\b", "[[-ch::cé, hache]]", s)
        s = re.sub(r"(?<![\w*\[])-x\b", "[[-x::ixe]]", s)
        s = re.sub(r"(?<![\w*\[])-y\b", "[[-y::i grec]]", s)
        s = re.sub(r"(?<![\w*\[])-ves\b", "[[-ves::v, e, esse]]", s)
        s = re.sub(r"(?<![\w*\[])-fe\b", "[[-fe::èfe, e]]", s)
        s = re.sub(r"(?<![\w*\[])-f\b", "[[-f::èfe]]", s)
        s = re.sub(r"\b(le|un|du|en) y\b", r"\1 [[y::i grec]]", s)
        s = re.sub(r"\b(lettre|un|le) [sS]\b(?!')", r"\1 [[s::esse]]", s)
        s = re.sub(r"\bpar x\b", "par [[x::ixe]]", s)
        s = re.sub(r"\bpar sh\b", "par [[sh::esse, hache]]", s)
        s = re.sub(r"\bpar ch\b", "par [[ch::cé, hache]]", s)
    # un mot qui ne change pas « reste », il ne « devient » pas
    s = re.sub(r"(\*\*(\w+)\*\*(?: \([^)]*\))? au singulier) devient (\*\*\2\*\*)", r"\1 reste \3", s, flags=re.I)
    s = re.sub(r"([.!?] )(une seule|plusieurs) ", lambda m: m.group(1) + m.group(2)[0].upper() + m.group(2)[1:] + ' ', s)
    s = re.sub(r"\*\*to be\*\* \(être\)", '**to be**', s)
    s = re.sub(r"\*\*to be \(être\)\*\*", '**to be**', s)
    s = re.sub(r"\(\*\*", '(', s)
    s = re.sub(r"\s+([.,])", r'\1', s)
    s = s.replace('…', '…')
    return s.strip()


NAMES = set('emma lina tom mia nina sam leo ben lily lena eva max anna zoe noah ella jack grandad'.split())


def fix_bold(s):
    """Gras = anglais (voix anglaise). Un terme français en gras devient ++terme++ (voix française)."""
    def rep(m):
        span = m.group(1); after = s[m.end():m.end() + 2]
        if span.startswith('-'):
            return span
        ws = re.findall(r"[A-Za-zÀ-ÿ'’-]+", span)
        def _en1(w):
            wl = w.lower()
            if "'" in wl:
                return re.fullmatch(r"(?!(?:qu|d|l|j|c|n|s|m|t|quelqu|jusqu|lorsqu|puisqu)')[a-z]+(n't|'s|'m|'re|'ll|'ve|'d)", wl) is not None
            return len(wl) > 1 and (wl in _GV or wl in NAMES)
        anyen = any(_en1(w) for w in ws)
        # phrase française entière en gras (titre, consigne) : texte normal, voix française
        FRF = {'le', 'la', 'les', 'de', 'du', 'des', 'que', 'pour', 'une', 'un', 'est', 'et', 'tu', 'je', 'avec', 'sur', 'à', 'au', 'aux', 'ce', 'peut', 'on', 'nous', 'vous', 'il', 'elle', 'sont', 'a', 'par', 'dans', 'pas', 'ne', 'quand', 'qui', 'quoi', "l'", "d'", "s'"}
        ENF = {'the', 'is', 'are', 'you', 'i', 'he', 'she', 'we', 'they', 'it', 'do', 'does', 'to', 'of', 'my', 'your', 'when', 'what', 'who', 'where', 'why'}
        wl_ = [w.lower() for w in ws]
        if len(ws) >= 3 and sum(w in FRF or w.startswith(("l'", "d'", "s'", "qu'")) for w in wl_) >= 1 and not any(w in ENF for w in wl_):
            return span
        if after == ' (' and (anyen or not re.search(r'[À-ÿ]', span)):
            return m.group(0)
        if re.search(r'[.?!]$', span) and anyen:
            return m.group(0)
        if not ws:
            return m.group(0)
        def en(w):
            wl = w.lower().strip("'")
            return wl in _GV or wl in NAMES or re.fullmatch(r"[a-z]+n't|[a-z]+'(s|m|re|ll|ve|d)|i", wl) is not None or ((re.fullmatch(r"[a-z]{2,}(ing|ed)", wl) is not None) or (wl.endswith('s') and wl[:-1] in _GV))
        flags = [en(w) for w in ws]
        if all(flags):
            return m.group(0)
        if not any(flags):
            return '++' + span + '++'
        # français puis anglais : « verbe to have » → verbe **to have**
        k = len(flags)
        while k > 0 and flags[k - 1]:
            k -= 1
        if k < len(flags) and not any(flags[:k]):
            head = ' '.join(ws[:k]); tail = span[len(span) - len(' '.join(ws[k:])):] if span.endswith(ws[-1]) else ' '.join(ws[k:])
            return '++' + head + '++ **' + tail + '**' if head not in ('verbe', 'le verbe') else head + ' **' + tail + '**'
        return m.group(0)
    return re.sub(r'\*\*([^*]+)\*\*', rep, s)


def mark_terms(s):
    if '++' in s:
        parts = re.split(r'(\+\+[^+]+\+\+|\*\*[^*]+\*\*)', s)
        return ''.join(p if (p.startswith(('++', '**')) or '++' in p) else mark_terms(p) for p in parts)
    for t in TERMS:
        s = re.sub(r"(?<![+*\w])(" + t + r")(?![\w+*])", r'++\1++', s, flags=re.I)
    return s


def dedup_parens(texts):
    """Une parenthèse de traduction identique ne se répète pas dans la même étape (règle v12)."""
    seen = set()
    out = []
    for s in texts:
        def rep(m):
            key = (m.group(1).lower(), m.group(2))
            if key in seen and len(m.group(2)) > 18:
                return m.group(0)[:m.group(0).index(' (')]
            seen.add(key); return m.group(0)
        out.append(re.sub(r"\*\*([^*]+)\*\* \(([^()]+)\)", rep, s))
    return out


# ---------- analyse des éléments ----------
def parse_tokens(s):
    """« 🟦 **I** (je) · 🟥 **have** (j'ai) » ou « **We** (nous) — bleu · ... »"""
    s = re.sub(r'^(?:Mots attendus|Blocs attendus|À placer)\s*[:—–]\s*', '', s)
    toks = []
    for part in re.split(r'\s+·\s+', s.rstrip('.')):
        part = part.strip().rstrip('.')
        if not part or part in ('?', '**?**'):
            if toks: toks[-1]['text'] += '?'
            continue
        col = None
        m = re.match(r'^(' + COLRE + r')\s*', part)
        if m:
            col = COL[m.group(1)]; part = part[m.end():]
        m = re.search(r'[—–]\s*(bleu|rouge|vert|jaune|violet)\b', part, re.I)
        if m:
            col = COL[m.group(1).lower()]; part = part[:m.start()].strip()
        m = re.match(r'^\*\*(.+?)\*\*\s*(?:\(([^()]*)\))?', part) or re.match(r"^([A-Za-z][A-Za-z' ?!.,-]*?)\s*(?:\(([^()]*)\))?\s*$", part)
        if not m:
            continue
        w = m.group(1).strip().rstrip('.')
        toks.append({'text': w, 'color': col or 'green', 'tr': m.group(2)})
    return toks


def parse_option(l):
    ok = l.startswith('✅')
    l = l[1:].strip()
    m = re.match(r'^(?:\*\*)?(.+?)(?:\*\*)?\s*\((.*?)\)\s*[—–.]?\s*(.*)$', l)
    if not m:
        return {'text': strip_b(l), 'ok': ok, 'fr': '', 'expl': ''}
    en = strip_b(m.group(1)).strip()
    return {'text': en, 'ok': ok, 'fr': m.group(2).strip(), 'expl': m.group(3).strip()}


def parse_formula(l):
    toks = []
    for m in re.finditer(r'\[([^\]]+)\]', l):
        x = m.group(1).strip()
        col = None
        mm = re.match(r'^(' + COLRE + r')\s*', x)
        if mm:
            col = COL[mm.group(1)]; x = x[mm.end():]
        mm = re.search(r'\s*[—–]\s*(bleu|rouge|vert|jaune|violet)\s*$', x, re.I)
        if mm:
            col = COL[mm.group(1).lower()]; x = x[:mm.start()]
        if not col:
            continue
        x = x.strip()
        x = x[0].upper() + x[1:] if x and not x.startswith('**') else x
        toks.append({'text': x, 'color': col})
    return toks


def parse_decomp_line(l, header=False):
    """Une ligne de l'exemple décomposé → (mot, traduction, bloc, couleur)"""
    if '\t' in l or l.count('|') >= 3:
        cells = [c.strip() for c in (l.split('\t') if '\t' in l else l.strip('|').split('|'))]
        cells = [c for c in cells if c != '']
        if len(cells) < 3:
            return None
        colc = [i for i, c in enumerate(cells) if COLWORD.search(c) or re.search(COLRE, c)]
        if not colc:
            return None
        ci = colc[0]
        cm = COLWORD.search(cells[ci]) or re.search(COLRE, cells[ci])
        col = COL.get(cm.group(0).lower(), COL.get(cm.group(0)))
        w = strip_b(cells[0])
        bloc = cells[1] if ci != 1 else ''
        tr = cells[ci + 1] if ci + 1 < len(cells) else ''
        return (w, tr, bloc, col)
    cm = COLWORD.search(l)
    em = re.search(COLRE, l)
    if not cm and not em:
        return None
    col = COL[cm.group(1).lower()] if cm else COL[em.group(0)]
    m = re.match(r'^\*\*(.+?)\*\*\s*(?:\(([^()]*)\))?\s*[—–:]\s*(.*)$', l)
    if not m:
        return None
    w, tr, rest = m.group(1), m.group(2) or '', m.group(3)
    segs = [x.strip(' .') for x in re.split(r'\s[—–]\s', rest)]
    bloc = ''
    for x in segs:
        if COLWORD.fullmatch(x.strip()) or re.fullmatch(COLRE, x.strip()):
            continue
        if not bloc:
            bloc = x.split(':')[0].strip()
        elif not tr:
            tr = x
    return (w, tr, bloc, col)


def parse_example_pair(l):
    if ' | ' not in l:
        return None
    a, b = l.split(' | ', 1)
    a = strip_b(a).strip(); b = b.strip()
    if not re.search(r'[A-Za-z]', a):
        return None
    return (a, b)


def inline_example(l):
    m = re.match(r'^(?:✅\s*)?\*\*(.+?)\*\*\s*\(([^()]+)\)\.?\s*$', l)
    if m:
        return (m.group(1).strip(), m.group(2).strip())
    return None


# ---------- génération ----------
EMO = [('study', '📚'), ('studies', '📚'), ('wife', '👩'), ('wives', '👩'), ('leaf', '🍃'), ('leaves', '🍃'), ('knife', '🔪'), ('family', '👪'), ('families', '👪'), ('glass', '🥛'), ('baby', '👶'), ('banana', '🍌'), ('orange', '🍊'), ('bed', '🛏️'), ('sofa', '🛋️'), ('pig', '🐖'), ('cow', '🐄'), ('horse', '🐎'), ('monkey', '🐒'), ('tiger', '🐅'), ('elephant', '🐘'), ('chicken', '🐓'), ('duck', '🦆'), ('lion', '🦁'), ('television', '📺'), ('tv', '📺'), ('book', '📚'), ('babies', '👶'), ('city', '🏙️'), ('cities', '🏙️'), ('dish', '🍽️'), ('children', '🧒'), ('men', '👨'), ('women', '👩'), ('people', '👥'), ('feet', '🦶'), ('teeth', '🦷'), ('mice', '🐁'), ('cat', '🐈'), ('dog', '🐕'), ('tea', '🍵'), ('milk', '🥛'), ('water', '💧'), ('apple', '🍎'),
       ('bread', '🍞'), ('cake', '🎂'), ('car', '🚗'), ('bus', '🚌'), ('school', '🏫'), ('home', '🏠'), ('house', '🏠'),
       ('ball', '⚽'), ('football', '⚽'), ('tennis', '🎾'), ('music', '🎵'), ('sing', '🎤'), ('song', '🎤'), ('dance', '💃'),
       ('swim', '🏊'), ('run', '🏃'), ('read', '📖'), ('write', '✍️'), ('draw', '🎨'), ('cook', '🍳'), ('eat', '🍽️'),
       ('drink', '🥤'), ('work', '💼'), ('play', '🎲'), ('sleep', '😴'), ('box', '📦'), ('bag', '🎒'), ('pen', '🖊️'),
       ('cup', '☕'), ('door', '🚪'), ('window', '🪟'), ('baby', '👶'), ('child', '🧒'), ('man', '👨'), ('woman', '👩'),
       ('friend', '🧑‍🤝‍🧑'), ('mother', '👩'), ('father', '👨'), ('rice', '🍚'), ('egg', '🥚'), ('fish', '🐟'), ('bird', '🐦'),
       ('tree', '🌳'), ('flower', '🌸'), ('phone', '📱'), ('key', '🔑'), ('watch', '⌚'), ('chair', '🪑'), ('table', '🍽️'),
       ('morning', '🌅'), ('night', '🌙'), ('yesterday', '📅'), ('tomorrow', '📅'), ('monday', '📅'), ('where', '📍'),
       ('when', '⏰'), ('why', '❓'), ('who', '🧑'), ('what', '❓'), ('like', '❤️'), ('love', '😍'), ('please', '🙏'),
       ('garden', '🌷'), ('park', '🌳'), ('cheese', '🧀'), ('pizza', '🍕'), ('carrot', '🥕'), ('rabbit', '🐇'), ('sheep', '🐑'),
       ('mouse', '🐁'), ('tooth', '🦷'), ('foot', '🦶'), ('shoe', '👟'), ('toy', '🧸'), ('chocolate', '🍫'), ('soup', '🍲'),
       ('can', '💪'), ('have', '🤲'), ('has', '🤲'), ('go', '🚶'), ('went', '🚶'), ('walk', '🚶'), ('help', '🤝'), ('wait', '⏳'),
       ('sit', '🪑'), ('stop', '✋'), ('open', '📂'), ('close', '🔒')]


def emoji_for(en):
    w = re.findall(r"[a-z]+", en.lower())
    for k, e in EMO:
        for x in w:
            if x == k or x == k + 's' or x == k + 'es' or (len(k) > 3 and x.startswith(k)):
                return e
    return '💬'


def ex_tokens(en, decomp):
    """tokens colorés d'un exemple à partir de l'exemple décomposé"""
    if decomp:
        return [{'text': d[0], 'color': d[3]} for d in decomp]
    return None


def convert(text, title_course=''):
    scr = screens(text)
    V = build_vocab(scr)
    st_old = {'v': False}
    course_old = not text.lstrip().startswith('#')
    steps = []
    examples_all = []
    def add(ty, c):
        steps.append({'type': ty, 'c': {**c, **M}})
    def B(s):
        s = norm(s)
        if course_old:
            s = bold_english(s, V)
        return mark_terms(frfix(fix_bold(s)))
    err_i = 0
    last_disc = []
    first_qcm = True
    first_puz = True
    form_i = 0
    quiz_buf = []
    for s in scr:
        ty = s['type'].lower()
        st_old['v'] = not any('**' in l for l in s['lines'])
        old = st_old['v']
        L = clean_lines(s['lines'])
        title = B(s['title'])
        voice = None
        body = []
        for l in L:
            m = LABELS.match(l)
            if m and m.group(1).lower() == 'voix':
                voice = m.group(2) or None
                if not voice:
                    body.append('__VOIX__')
                continue
            body.append(l)
        # voix sur la ligne suivante
        if '__VOIX__' in body:
            i = body.index('__VOIX__')
            voice = body[i + 1] if i + 1 < len(body) else None
            del body[i:i + 2]
        if ty.startswith('bienvenue'):
            rules = []
            cur = None
            for l in body:
                m = LABELS.match(l)
                if m and m.group(1).lower() == 'texte affiché':
                    if m.group(2): body2 = m.group(2)
                    continue
                if l.startswith('Voici les') or l.startswith('👉'):
                    continue
                mm = re.match(r'^(?:\*\*)?(?:Pavé\s*(\d)\.?|(\d)️⃣)\s*(.*?)(?:\*\*)?\s*$', l, re.S)
                if mm:
                    rest = mm.group(3).strip()
                    # « **Pavé 1.** texte » : le texte suit
                    rest = re.sub(r'^\*\*\s*', '', rest)
                    cur = {'icon': f"{mm.group(1) or mm.group(2)}️⃣", 'parts': []}
                    rules.append(cur)
                    if l.startswith('**Pavé') or 'Pavé' in l:
                        if rest: cur['parts'].append(rest)
                    else:
                        cur['title'] = rest
                    continue
                if cur is not None:
                    cur['parts'].append(l)
            R = []
            for r in rules:
                txt = ' '.join(B(p) for p in r['parts'])
                R.append({'icon': r['icon'], 'text_fr': txt, 'examples_en': [], 'examples_fr': []})
            R.append({'icon': '👉', 'text_fr': 'Prêt ? On commence !', 'examples_en': [], 'examples_fr': []})
            add('intro', {'rules': R, 'title_fr': 'Bienvenue 👋', 'audio_intro': 'Bienvenue dans ce cours. Voici ce que tu vas apprendre.'})
        elif ty.startswith('découverte') or ty.startswith('rappel'):
            form_i += 1
            texts, exs, extra = [], [], []
            for l in body:
                m = LABELS.match(l)
                if m and m.group(1).lower() in ('texte affiché', 'exemples', 'exemple'):
                    if m.group(2) and not parse_example_pair(m.group(2)):
                        texts.append(m.group(2))
                    elif m.group(2):
                        exs.append(parse_example_pair(m.group(2)))
                    continue
                p = parse_example_pair(l) if (l.count('|') == 1) else None
                if p:
                    exs.append(p); continue
                if l.startswith('Avec la structure complète'):
                    continue
                if '\t' in l or l.count('|') >= 2:
                    cells = [c.strip() for c in (l.split('\t') if '\t' in l else l.strip('|').split('|')) if c.strip()]
                    if not any('**' in c or re.search(r'\(', c) for c in cells) and not old:
                        continue  # en-tête de tableau
                    if old and not any(re.search(r'\(', c) for c in cells):
                        continue
                    extra.append(' : '.join(cells)); continue
                if texts and not extra and not re.match(r'^(\*\*)?[A-ZÀ-Ü][^.]*\*\*$', l) and len(texts) < 3 and not l.endswith(':') and not l.startswith('**') and not re.match(r'^(Six|Mots|Groupes|Formes|Verbes|Noms|Dix|Liste|À retenir|Bloc)', l):
                    texts.append(l); continue
                if not texts:
                    texts.append(l); continue
                extra.append(l)
            exs = [e for e in exs if e]
            examples_all.extend(exs)
            _t = B(' '.join(texts))
            R = [{'icon': '🟥', 'text_fr': _t + (('\n' if '\n' in _t or len(_t) > 0 else ' ') + 'Avec la structure complète, ça donne :' if exs and 'structure complète' not in _t and 'Par exemple' not in _t else ''),
                  'examples_en': [e[0] for e in exs], 'examples_fr': [e[1] for e in exs]}]
            # listes : une règle par ligne (titres de liste fusionnés)
            buf = None
            for l in extra:
                if re.match(r'^\*\*[^*]+\*\*\s*:?$', l) or (l.endswith(':') and len(l) < 60):
                    buf = strip_b(l).rstrip(':').strip()
                    continue
                t = B(l)
                if buf:
                    t = buf + ' : ' + t; buf = None
                R.append({'icon': '📝', 'text_fr': t, 'examples_en': [], 'examples_fr': []})
            ordn = ['Première', 'Deuxième', 'Troisième', 'Quatrième', 'Cinquième', 'Sixième', 'Septième', 'Huitième']
            last_disc = exs
            add('intro', {'rules': R, 'title_fr': title, 'audio_intro': B(voice) if voice else (f"Voyons maintenant la {ordn[form_i-1].lower() if form_i <= 8 else 'forme suivante'} forme." if not ty.startswith('rappel') else 'Petit rappel.')})
        elif ty.startswith('structure'):
            formula, decomp, ex, astuce = [], [], None, []
            ex2 = None
            mode = None
            for l in body:
                m = LABELS.match(l)
                if m:
                    k = m.group(1).lower()
                    v = m.group(2)
                    if k == 'formule':
                        mode = 'f'
                        if v: formula = parse_formula(v)
                        continue
                    if k == 'exemple décomposé':
                        mode = 'd'
                        if v:
                            e = inline_example(v) or parse_example_pair(v)
                            if e: ex = e
                        continue
                    if k in ('exemple', 'exemples'):
                        mode = 'e'
                        if v:
                            ex = parse_example_pair(v) or inline_example(v) or ex
                        continue
                    if k == 'astuce':
                        mode = 'a'
                        if v: astuce.append(v)
                        continue
                    if k == 'autre exemple':
                        mode = None
                        ex2 = [x.strip() for x in (v or '').split(' | ')]
                        continue
                if mode == 'f' and not formula and '[' in l:
                    formula = parse_formula(l); continue
                if mode == 'e' and not ex:
                    ex = parse_example_pair(l) or inline_example(l)
                    if ex: continue
                if mode == 'd' or (mode == 'e' and ex):
                    d = parse_decomp_line(l)
                    if d:
                        decomp.append(d); mode = 'd'; continue
                    if not ex:
                        ex = parse_example_pair(l) or inline_example(l)
                        if ex: continue
                    if re.match(r'^(Mot|\*\*Mot)', l):
                        continue
                    if l.startswith('**?**') or l.startswith('?'):
                        continue
                    if mode == 'd':
                        continue
                if mode == 'a':
                    astuce.append(l)
            if not ex and decomp:
                en = ' '.join(d[0] for d in decomp)
                ex = (en, '')
            if ex:
                examples_all.append(ex)
            if decomp:
                toks = [{'text': d[0], 'color': d[3], 'meaning_fr': norm(strip_b(d[1])) or None} for d in decomp]
                for t in toks:
                    if not t['meaning_fr']: t.pop('meaning_fr')
                add('discover_text', {'tokens': toks, 'audio_fr': ex[1] if ex else '', 'title_fr': ex[1].rstrip('.') if ex and ex[1] else title,
                                      'audio_full': ex[0] if ex else '', 'audio_intro': 'Décortiquons la phrase ensemble.' if ex and re.search(r'[.?!]$', strip_b(ex[0])) else 'Décortiquons la forme ensemble.'})
            c = {'rules': [], 'title_fr': 'Structure : ' + title[0].lower() + title[1:] if title and not title.startswith('**') else 'Structure : ' + title, 'audio_intro': B(voice) if voice else 'Voici la structure.'}
            if astuce:
                c['rules'].append({'icon': '💡', 'text_fr': B(' '.join(astuce)), 'examples_en': [], 'examples_fr': []})
            if ex:
                c['example'] = {'en': ex[0], 'fr': ex[1], 'tokens': [{'text': d[0], 'color': d[3]} for d in decomp] if decomp else []}
            if ex and ex2 and len(ex2) == 3 and decomp:
                # 2 exemples décomposés (Raïssa 21/12) : « Exemple avec these » puis « Exemple avec those »
                w2 = re.findall(r"[A-Za-z']+", strip_b(ex2[1]))
                if len(w2) == len(decomp):
                    e1 = c.pop('example')
                    lab = lambda en: 'Exemple avec **' + re.findall(r"[A-Za-z']+", strip_b(en))[0].lower() + '** :'
                    e2 = {'en': strip_b(ex2[1]), 'fr': ex2[2], 'tokens': [{'text': w, 'color': d[3]} for w, d in zip(w2, decomp)]}
                    e1['label_fr'] = lab(e1['en']); e2['label_fr'] = lab(e2['en'])
                    c['examples'] = [e1, e2]
            if formula:
                _cap = lambda x: re.sub(r'^((?:\+\+|\*\*)?)([a-zà-ÿ])', lambda m: m.group(1) + m.group(2).upper(), x)
                c['formula'] = {'tokens': [{'text': _cap(B(t['text'])), 'color': t['color']} for t in formula], 'separator': '+'}
            add('intro', c)
            if ex:
                add('repeat', {'media': {'emoji': emoji_for(ex[0])}, 'audio_fr': ex[1], 'title_fr': 'Écoute et répète', 'audio_full': ex[0], 'audio_intro': ''})
            for e2 in (last_disc or []):
                if e2 and ex and strip_b(e2[0]) != strip_b(ex[0]) and e2[1]:
                    add('repeat', {'media': {'emoji': emoji_for(e2[0])}, 'audio_fr': e2[1], 'title_fr': 'Écoute et répète', 'audio_full': strip_b(e2[0]), 'audio_intro': ''})
                    break
        elif ty.startswith('erreur'):
            bad, why, good = None, [], None
            mode = None
            for l in body:
                m = LABELS.match(l)
                if m:
                    k = m.group(1).lower()
                    if k.startswith('pourquoi'):
                        mode = 'w'
                        if m.group(2): why.append(m.group(2))
                        continue
                    if k.startswith('la bonne phrase'):
                        mode = 'g'
                        v = m.group(2)
                        if v:
                            good = inline_example(v) or parse_example_pair(v) or inline_example('**' + strip_b(v.split(' (')[0]) + '** (' + v.split(' (', 1)[1]) if ' (' in v else None
                        continue
                    if k == 'texte affiché':
                        if m.group(2): l = m.group(2)
                        else: continue
                if '❌' in l and not bad:
                    bad = l.replace('C\'est une erreur.', '').strip()
                    if 'C\'est une erreur' in l or True:
                        pass
                    continue
                if l.startswith("C'est une erreur"):
                    continue
                if mode == 'w':
                    why.append(l); continue
                if mode == 'g' and not good:
                    good = inline_example(l) or parse_example_pair(l)
                    if not good and ' (' in l:
                        g = l.lstrip('✅ ').strip()
                        good = (strip_b(g.split(' (')[0]), g.split(' (', 1)[1].rstrip('.').rstrip(')'))
                    continue
            badt = B(bad.lstrip('❌ ').strip()) if bad else ''
            badt = re.sub(r"\s*C'est une erreur[^.]*\.", '', badt).strip()
            badt = re.sub(r"\s*\((?:Sens voulu|sens voulu)[^)]*\)", '', badt).strip()
            R = [{'icon': '❌', 'text_fr': badt + " C'est une erreur.", 'examples_en': [], 'examples_fr': []},
                 {'icon': '🔍', 'text_fr': 'Pourquoi ? ' + B(' '.join(why)), 'examples_en': [], 'examples_fr': []}]
            if good:
                R.append({'icon': '✅', 'text_fr': 'La bonne phrase est :', 'examples_en': [strip_b(good[0])], 'examples_fr': [good[1]]})
            EI = ['Voici une erreur fréquente des francophones.', 'Voilà un autre exemple d\'erreur.', 'Et encore une erreur fréquente.']
            add('intro', {'rules': R, 'title_fr': 'Erreur fréquente : ' + title[0].lower() + title[1:] if title else 'Erreur fréquente', 'audio_intro': EI[min(err_i, 2)]})
            err_i += 1
        elif ty.startswith('dialogue'):
            D = {}
            for l in body:
                k, _, v = l.partition(':')
                D[k.strip().lstrip('-*• ').strip().lower()] = v.strip()
            def pair(v):
                a, _, b = v.partition(' | ')
                return a.strip(), b.strip()
            ctx, emo = pair(D.get('contexte', ''))
            qen, qfr = pair(D.get('question', ''))
            oen, ofr = pair(D.get('oui', ''))
            nen, nfr = pair(D.get('non', ''))
            ot, nt = parse_tokens(oen), parse_tokens(nen)
            full = lambda t: ' '.join(x['text'] for x in t) + '.'
            add('dialog', {'context_fr': B(ctx), 'context_emoji': emo, 'audio_intro': 'Voici un mini-dialogue.',
                           'question_en': strip_b(qen), 'question_fr': qfr,
                           'answer_tokens': [{'text': x['text'], 'color': x['color']} for x in ot], 'answer_en_full': full(ot), 'answer_fr': ofr,
                           'answer_neg_tokens': [{'text': x['text'], 'color': x['color']} for x in nt], 'answer_neg_en_full': full(nt), 'answer_neg_fr': nfr,
                           'explanation_fr': B(D.get('explication', ''))})
        elif ty.startswith('qcm') or ty.startswith('quiz'):
            prompt, opts = None, []
            for l in body:
                m = LABELS.match(l)
                if m and m.group(1).lower() in ('qcm',):
                    if m.group(2): prompt = m.group(2)
                    continue
                if m and m.group(1).lower() == 'texte affiché':
                    if m.group(2): prompt = prompt or m.group(2)
                    continue
                if l.startswith('✅') or l.startswith('❌'):
                    opts.append(parse_option(l)); continue
                if prompt is None:
                    prompt = l
                elif not opts:
                    prompt += ' ' + l
            good = next((o for o in opts if o['ok']), None)
            O = []
            for o in opts:
                d = {'text': o['text'], 'correct': o['ok']}
                if not o['ok']:
                    d['explanation_fr'] = B(o['expl'])
                O.append(d)
            ctx = B(prompt or '')
            isq = ty.startswith('quiz')
            (lambda t, c: quiz_buf.append({'type': t, 'c': {**c, **M, **({'title_fr': 'Quiz éclair', 'mode_complete': True, 'mode_speaking': True, 'audio_intro': "Petit quiz éclair pour finir. Touche le haut-parleur à côté de chaque réponse pour l'écouter, puis touche la bonne réponse." if not quiz_buf else 'Écoute chaque réponse, puis touche la bonne.'})}}) if isq else add(t, c))('recognition', {'options': O, 'title_fr': title, 'audio_full': good['text'] if good else '', 'context_fr': ctx,
                                'audio_intro': ("Faisons quelques exercices. Touche le haut-parleur à côté de chaque réponse pour l'écouter en anglais. Ensuite, touche la bonne réponse." if first_qcm else 'Choisis la bonne réponse.'),
                                'question_fr': 'Quelle phrase correspond ?',
                                'explanation_fr': B(good['expl']) if good and good['expl'] else (f"La bonne réponse est **{good['text']}**" + (f" ({good['fr']})." if good and good['fr'] else '.') if good else '')})
            if not isq: first_qcm = False
        elif ty.startswith('puzzle'):
            fr, exp, pieges = None, [], []
            mode = None
            for l in body:
                m = LABELS.match(l)
                if m:
                    k = m.group(1).lower()
                    v = m.group(2)
                    if k in ('phrase française', 'puzzle'):
                        if v: fr = v
                        continue
                    if k in ('mots attendus', 'blocs attendus', 'à placer'):
                        exp = parse_tokens(v); continue
                    if k.startswith('piège'):
                        mode = 'p'
                        if v: pieges.append(v)
                        continue
                if mode == 'p':
                    pieges.append(l)
            D = []
            pieges = [x.strip() for p in pieges for x in re.split(r'\s(?=(?:🟦|🟥|🟩|🟨|🟪)\s)', p) if x.strip()]
            for p in pieges:
                mm = re.match(r'^(' + COLRE + r')?\s*(?:\*\*(.+?)\*\*|([A-Za-z][A-Za-z\']*(?: [a-z]+)?))\s*(?:\(([^()]*)\))?\s*(?:[—–]\s*(bleu|rouge|vert|jaune|violet))?\s*[.—–:]?\s*(.*)$', p)
                if not mm:
                    continue
                col = COL[mm.group(1)] if mm.group(1) else (COL[mm.group(5).lower()] if mm.group(5) else 'green')
                w = (mm.group(2) or mm.group(3)).strip().rstrip('.')
                expl = mm.group(6).strip()
                if mm.group(4) and not expl.startswith('**'):
                    pass
                if expl and expl[0].islower():
                    expl = f"**{w}**" + (f" ({mm.group(4)})" if mm.group(4) else '') + ' ' + expl
                D.append({'text': w, 'color': col, 'explanation_fr': B(expl) if expl else ''})
            exp_toks = [{'text': t['text'], 'color': t['color']} for t in exp]
            target = ' '.join(t['text'] for t in exp_toks)
            target = target[0].upper() + target[1:] if target else target
            if target and not re.search(r'[.?!]$', target) and re.search(r'[.?!]$', norm(fr or '')):
                target += '.'
            frs = norm(fr or '')
            add('tap_build', {'audio_intro': ('Construis la phrase. Touche les mots dans l\'ordre.' if first_puz else 'Construis la phrase suivante.'),
                              'distractors': D, 'audio_target': target, 'audio_target_fr': frs,
                              'expected_tokens': exp_toks, 'explanation_fr': ''})
            first_puz = False
        elif ty.startswith('bilan'):
            ach = []
            for l in body:
                m = LABELS.match(l)
                if m and m.group(1).lower() == 'texte affiché':
                    if m.group(2): ach.append(m.group(2))
                    continue
                ach.append(l)
            ach = [B(a) for a in ach if a and not a.startswith('Bravo')]
            steps_bilan = {'title_fr': 'Empreinte mentale', 'audio_intro': 'Bravo ! Tu as terminé ce cours.', 'achievements': ach}
            # « Dis la phrase en anglais » juste avant le bilan
            seen = set()
            picks = []
            for e in examples_all:
                if e and e[0] not in seen and e[1]:
                    seen.add(e[0]); picks.append(e)
            prs = [picks[i:i + 2] for i in range(0, len(picks), 2)]
            first = [pr[i % 2] if len(pr) > i % 2 else pr[0] for i, pr in enumerate(prs)]
            picks = (first + [e for e in reversed(picks) if e not in first])[:6]
            for e in picks:
                add('repeat', {'media': {'emoji': emoji_for(e[0])}, 'audio_fr': e[1], 'audio_full': e[0], 'audio_intro': f"{e[1]} Dis la phrase en anglais."})
            if not quiz_buf:
                # pas de Quiz éclair écrit : les 4 derniers QCM passent en fin de cours (comme les cours validés)
                qi = [k for k, x in enumerate(steps) if x['type'] == 'recognition' and not x['c'].get('dis_le')]
                if len(qi) >= 8:
                    for j, k in enumerate(qi[-4:]):
                        q = dict(steps[k]['c'])
                        q.update({'title_fr': 'Quiz éclair', 'audio_intro': "Petit quiz éclair pour finir. Touche le haut-parleur à côté de chaque réponse pour l'écouter, puis touche la bonne réponse." if j == 0 else 'Écoute chaque réponse, puis touche la bonne.'})
                        quiz_buf.append({'type': 'recognition', 'c': q})
                    for k in reversed(qi[-4:]):
                        del steps[k]
            # au plus 6 QCM avant les puzzles (Raïssa : environ 10 QCM en tout, quiz éclair compris)
            qi = [k for k, x in enumerate(steps) if x['type'] == 'recognition']
            if len(qi) > 6:
                def _key(k):
                    ok = next((o['text'] for o in steps[k]['c']['options'] if o['correct']), '')
                    return set(re.findall(r"[a-z]{3,}", ok.lower())) - {'the', 'this', 'that', 'these', 'those', 'are', 'not', 'and'}
                keep, used = [], set()
                spread = [qi[round(j * (len(qi) - 1) / 5)] for j in range(6)]
                for k in spread + [k for k in qi if k not in spread]:
                    if len(keep) < 6 and not (_key(k) & used):
                        keep.append(k); used |= _key(k)
                for k in qi:
                    if len(keep) < 6 and k not in keep:
                        keep.append(k)
                keep = set(keep)
                first_intro = steps[qi[0]]['c'].get('audio_intro')
                for k in reversed(qi):
                    if k not in keep:
                        del steps[k]
                k0 = next(k for k, x in enumerate(steps) if x['type'] == 'recognition')
                steps[k0]['c']['audio_intro'] = first_intro
            steps.extend(quiz_buf)
            add('validation_final', steps_bilan)
        else:  # Attention, Récap, En raccourci, autres
            R = []
            trows = []
            exs = []
            buf = None
            for l in body:
                m = LABELS.match(l)
                if m and m.group(1).lower() == 'texte affiché':
                    if m.group(2): R.append(B(m.group(2)))
                    continue
                if m and m.group(1).lower() in ('exemples', 'exemple'):
                    if m.group(2):
                        p = parse_example_pair(m.group(2))
                        if p: exs.append(p)
                    continue
                if m and m.group(1).lower() == 'astuce':
                    R.append('💡 ' + B(m.group(2) or ''))
                    continue
                p = parse_example_pair(l) if l.count('|') == 1 else None
                if p:
                    exs.append(p); continue
                if '\t' in l or l.count('|') >= 2:
                    cells = [c.strip() for c in (l.split('\t') if '\t' in l else l.strip('|').split('|')) if c.strip()]
                    if not any(re.search(r'\(', c) or '**' in c for c in cells):
                        continue
                    if ty.startswith('récap'):
                        trows.append(cells); continue
                    R.append(B(' : '.join(cells))); continue
                R.append(B(l))
            if ty.startswith('récap') and trows:
                # Récap (Raïssa 21/12) : pas de tableau ; une ligne par forme, avec un exemple ; la règle en 💡
                ex_row = next((r for r in trows if len(r) >= 3 and re.search(r'[.?!]\**\s*(\(|$)', r[1])), None)
                forms = [k for k, r in enumerate(R) if not r.startswith('💡') and ('**' in r)]
                if not forms:
                    data = [r for r in trows if len(r) >= 2 and re.search(r'[.?!]\**\s*(\(|$)', r[1])]
                    if data:
                        R = [B(r[0].rstrip(' :')) + ' :\nPar exemple : ' + ' et '.join(B(x) for x in r[1:]) for r in data] + R
                    else:
                        d2 = [r for r in trows if len(r) >= 2 and any('**' in x or '(' in x for x in r[1:])]
                        R = [B(r[0].rstrip(' :')) + ' : ' + B(r[1]) + ('.\nPar exemple : ' + B(r[2]).rstrip('.') + '.' if len(r) > 2 else '.') for r in d2] + R
                elif ex_row:
                    for j, k in enumerate(forms[:len(ex_row) - 1]):
                        R[k] = R[k] + '\nPar exemple : ' + B(ex_row[j + 1])
                R = [r if (('**' in r and not re.match(r"^(Dans les deux cas|Dans tous les cas|À retenir|Attention|Astuce|Après le bloc)", r)) or r.startswith('💡')) else '💡 ' + r for r in R]
            if ty.startswith('récap'):
                # listes d'exemples trop longues : 2 exemples suffisent (Raïssa : chaque élément doit éclaircir)
                def _trim(r):
                    m = re.match(r'^(.*? — )(.*)$', r, re.S)
                    if not m: return r
                    head = m.group(1).replace('++', '')
                    body = re.sub(r"(?<![*\w])([A-Za-z][A-Za-z' ]*[A-Za-z]) \(", r"**\1** (", m.group(2)) if '**' not in m.group(2) else m.group(2)
                    r = head + body
                    m = re.match(r'^(.*? — )(.*)$', r, re.S)
                    items = re.findall(r'\*\*[^*]+\*\*(?: \([^)]*\))?', m.group(2))
                    if len(items) >= 4:
                        end = m.group(2).find(items[-1]) + len(items[-1])
                        rest = m.group(2)[end:]
                        if re.match(r'^\s*\.', rest) or not rest.strip():
                            return m.group(1) + items[0] + ' et ' + items[1] + '.' + re.sub(r'^\s*\.', '', rest)
                    return r
                R = [_trim(r) for r in R]
                R = [re.sub(r'(?<=[.!])\s+(?=(?:\*\*)?[A-ZÀ-Ý])', '\n', r) for r in R]
            rules = []
            for r in R:
                icon = '🔹'
                if r.startswith('💡 '):
                    icon = '💡'; r = r[2:].strip()
                    r = r[:1].upper() + r[1:] if r[:1].islower() else r
                rules.append({'icon': icon, 'text_fr': r, 'examples_en': [], 'examples_fr': []})
            if exs:
                rules.append({'icon': '🔊', 'text_fr': 'Écoute :', 'examples_en': [e[0] for e in exs], 'examples_fr': [e[1] for e in exs]})
            if ty.startswith('récap'):
                tt = 'Récap'
                ai = voice or 'Voici le récapitulatif du cours. Touche chaque phrase pour l\'entendre.'
            elif 'raccourci' in ty or 'raccourci' in title.lower():
                tt = 'En raccourci'
                ai = voice or 'À l\'oral, on raccourcit souvent ces mots.'
            else:
                tt = 'Attention : ' + title[0].lower() + title[1:] if ty.startswith('attention') and title else title
                ai = voice or 'Attention, ne confonds pas.'
            add('intro', {'rules': rules, 'title_fr': tt, 'audio_intro': ai})
    # phrase is / are complète (règle Raïssa) quand la seule différence est is <-> are
    PL = "Il y a plusieurs choses, personnes, ou animaux : on utilise le verbe **to be** au pluriel, **are** (sont), et pas le verbe **to be** au singulier, **is** (est)."
    SG = "Il y a une seule chose, une seule personne, ou un seul animal : on utilise le verbe **to be** au singulier, **is** (est), et pas le verbe **to be** au pluriel, **are** (sont)."
    def isare(bad, good):
        b = re.findall(r"[a-z']+", bad.lower()); g = re.findall(r"[a-z']+", good.lower())
        if len(b) != len(g): return None
        d = [(x, y) for x, y in zip(b, g) if x != y]
        if d == [('is', 'are')]: return PL
        if d == [('are', 'is')]: return SG
        return None
    for st in steps:
        c = st['c']
        if st['type'] == 'recognition':
            good = next((o['text'] for o in c['options'] if o['correct']), '')
            for o in c['options']:
                if not o['correct']:
                    r = isare(o['text'], good)
                    if r: o['explanation_fr'] = r
        if st['type'] == 'tap_build':
            ex = [t['text'].lower() for t in c['expected_tokens']]
            for d in c['distractors']:
                if d['text'].lower() == 'is' and 'are' in ex: d['explanation_fr'] = PL
                if d['text'].lower() == 'are' and 'is' in ex: d['explanation_fr'] = SG
        if st['type'] == 'intro' and c.get('rules') and c['rules'][0]['icon'] == '❌' and len(c['rules']) > 2 and c['rules'][2]['examples_en']:
            mb = re.search(r'\*\*(.+?)\*\*', c['rules'][0]['text_fr'])
            if mb:
                r = isare(mb.group(1), c['rules'][2]['examples_en'][0])
                if r: c['rules'][1]['text_fr'] = 'Pourquoi ? ' + r
        if c.get('title_fr'):
            c['title_fr'] = c['title_fr'].replace('++', '')
    # parenthèses répétées dans une même étape
    for st in steps:
        c = st['c']
        if 'rules' in c:
            tx = dedup_parens([r['text_fr'] for r in c['rules']])
            for r, t in zip(c['rules'], tx): r['text_fr'] = t
        if 'options' in c:
            tx = dedup_parens([o.get('explanation_fr', '') for o in c['options']])
            for o, t in zip(c['options'], tx):
                if 'explanation_fr' in o: o['explanation_fr'] = t
    return steps


if __name__ == '__main__':
    st = convert(open(sys.argv[1]).read())
    json.dump(st, open(sys.argv[2], 'w'), ensure_ascii=False, indent=1)
    print(len(st), 'étapes')
