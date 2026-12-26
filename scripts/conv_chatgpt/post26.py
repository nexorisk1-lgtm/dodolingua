"""Retours de Raïssa du 26/12 (cours 12 et 13), appliqués à tous les cours 12 à 42 quand c'est une règle générale."""
import re

ORD = ['première', 'deuxième', 'troisième', 'quatrième', 'cinquième', 'sixième', 'septième', 'huitième']
NAMES = {'tom', 'emma', 'mia', 'ben', 'lily', 'lina', 'leo', 'nina', 'sam', 'lena', 'max', 'anna', 'paul'}
FR_SAME = {'table', 'football', 'page', 'photo', 'orange', 'bus', 'tennis', 'pizza', 'chocolat', 'radio', 'piano', 'zoo', 'taxi', 'menu', 'film'}
FR_STOP = {'est', 'une', 'des', 'les', 'pour', 'par', 'dans', 'avec', 'pas', 'son', 'ses', 'mon', 'qui', 'que', 'sur', 'nom', 'mot',
           'ici', 'tel', 'quel', 'bon', 'fin', 'on', 'il', 'elle', 'a', 'de', 'le', 'la', 'un', 'en', 'ce', 'du', 'au', 'et', 'ou', 'se'}
PLURAL_RX = re.compile(r"^(These|Those) are\b|^There are\b|\b(two|three|four|five|many|a few)\b|^(The|My|Your|His|Her|Our|Their) \w+s are\b", re.I)


def _title_plain(t):
    t = re.sub(r"\s+", " ", t or '').strip()
    return t[:1].lower() + t[1:] if t else t


def _bold_words(text, words):
    """Met en gras (voix anglaise) les mots anglais pas encore en gras."""
    parts = re.split(r"(\*\*[^*]+\*\*|\[\[[^\]]+\]\]|\+\+[^+]+\+\+|\([^()]*\)|«[^»]*»)", text)
    for i, p in enumerate(parts):
        if p.startswith(('**', '[[', '++', '(', '«')):
            continue
        for w in words:
            p = re.sub(r"(?<![\w*'’-])(" + re.escape(w) + r")(?![\w*'’-])", r"**\1**", p, flags=re.I)
        parts[i] = p
    return ''.join(parts)


def _list_lines(t):
    """« Mots à apprendre par cœur : **a** …, **b** …, et **c** … » → une ligne avec tiret par mot."""
    m = re.match(r"^(.*?par cœur\s*:)\s*(.+)$", t, re.S)
    if not m or '\n- ' in t:
        return t
    body, tail = (m.group(2).split('\nAttention', 1) + [None])[:2]
    tail = ('\nAttention' + tail) if tail is not None else ''
    items = re.split(r",\s+(?:et\s+)?(?=\*\*)", body.strip())
    if len(items) < 2:
        return t
    items = [it.strip().rstrip('.') for it in items]
    return m.group(1) + '\n' + '\n'.join('- ' + it for it in items) + tail


def _voyelles(t):
    t = re.sub(r"\bune voyelle\b(?! \()", "une voyelle (a, e, i, o, u)", t, count=1)
    t = re.sub(r"\bd'une consonne\b(?! \()", "d'une consonne (b, c, d, f, l…)", t, count=1)
    return t


def generic(steps):
    form_i = 0
    vocab = set()
    for st in steps:
        for v in re.findall(r"\*\*([A-Za-z']+)\*\*", __import__('json').dumps(st['c'], ensure_ascii=False)):
            if len(v) >= 3 and v.lower() not in FR_STOP | NAMES | FR_SAME:
                vocab.add(v.lower())
    for st in steps:
        c, typ = st['c'], st['type']
        title = c.get('title_fr') or ''
        a = c.get('audio_intro') or ''
        # 1. La voix off cite la forme étudiée
        m = re.match(r"^Voyons maintenant la (\w+) forme\.$", a)
        if typ == 'intro' and m and title:
            c['audio_intro'] = f"Voyons maintenant la {m.group(1)} forme : {_title_plain(title)}."
        # 2. Écrans « Attention » : la voix annonce le sujet de l'écran
        if typ == 'intro' and title.startswith('Attention') and a in ('Attention, ne confonds pas.', ''):
            rest = title.split(':', 1)[1].strip() if ':' in title else ''
            if rest:
                c['audio_intro'] = f"Attention : {rest[:1].lower() + rest[1:]}" + ('' if rest.endswith(('?', '.')) else '.')
        # 3. Pluriel : plusieurs images
        if typ == 'repeat' and isinstance(c.get('media'), dict) and c['media'].get('emoji') and not c['media'].get('image'):
            e = c['media']['emoji']
            if PLURAL_RX.search(c.get('audio_full') or '') and len(e) <= 3:
                c['media']['emoji'] = e * 3
        # 4. Listes « par cœur » : un mot par ligne, avec tiret
        for r in c.get('rules', []) or []:
            if r.get('text_fr') and 'par cœur' in r['text_fr']:
                r['text_fr'] = _list_lines(r['text_fr'])
        # 5. Erreurs fréquentes : les mots anglais (même faux) en gras, pour que la voix anglaise les lise
        if typ == 'intro' and title.startswith('Erreur'):
            rules = c.get('rules', []) or []
            wrong = ' '.join(re.findall(r"\*\*([^*]+)\*\*", rules[0].get('text_fr', ''))) if rules else ''
            words = {w for w in re.findall(r"[A-Za-z']+", wrong) if len(w) >= 3 and w.lower() not in FR_STOP | NAMES | FR_SAME}
            for r in rules[1:]:
                t = r.get('text_fr', '')
                if t.startswith('Pourquoi'):
                    ws = {w.lower() for w in words} | vocab
                    r['text_fr'] = _bold_words(t, sorted(ws, key=len, reverse=True))
        # 5 bis. Majuscule au début de chaque pavé
        for r in c.get('rules', []) or []:
            x = r.get('text_fr') or ''
            if x[:1].islower():
                r['text_fr'] = x[0].upper() + x[1:]
        # 6. Voyelle / consonne : on donne des exemples de lettres
        if typ in ('intro', 'pattern'):
            for r in c.get('rules', []) or []:
                if r.get('text_fr'):
                    r['text_fr'] = _voyelles(r['text_fr'])
            if c.get('note_fr'):
                c['note_fr'] = _voyelles(c['note_fr'])
        # 7. Jamais « prochain cours » : on donne le nom du cours
        for k in ('audio_intro', 'note_fr'):
            if isinstance(c.get(k), str) and re.search(r"prochain cours|cours suivant", c[k]):
                st.setdefault('_warn', []).append('prochain cours')
    return steps


def _rule(st, i):
    return st['c']['rules'][i]


def course12(steps):
    for st in steps:
        c = st['c']; t = c.get('title_fr') or ''
        t2 = (t.replace("Structure : ajouter [[-s::esse]]", "Structure : le pluriel avec [[-s::esse]]")
               .replace("Structure : ajouter [[-es::e, esse]]", "Structure : le pluriel avec [[-es::e, esse]]")
               .replace("Structure : remplacer [[-y::i grec]] par [[-ies::i, e, esse]]", "Structure : le pluriel avec [[-ies::i, e, esse]]")
               .replace("Ajouter [[-s::esse]]", "Le pluriel avec [[-s::esse]]")
               .replace("Ajouter [[-es::e, esse]]", "Le pluriel avec [[-es::e, esse]]")
               .replace("Remplacer [[-y::i grec]] par [[-ies::i, e, esse]]", "Le pluriel avec [[-ies::i, e, esse]]"))
        if t2 != t:
            c['title_fr'] = t2
            if (c.get('audio_intro') or '').startswith('Voyons maintenant la'):
                c['audio_intro'] = re.sub(r" : .*$", f" : {_title_plain(t2)}.", c['audio_intro'])
        for r in c.get('rules', []) or []:
            x = r.get('text_fr', '')
            x = x.replace("**bus** (bus)", "**bus** (autobus)")
            if x.startswith("Quand un nom se termine par un [[y::i grec]] précédé d'une consonne"):
                x = ("Quand un nom se termine par un [[y::i grec]] précédé d'une consonne (b, c, d, f, l…), on remplace le [[y::i grec]] par [[-ies::i, e, esse]] au pluriel.\n"
                     "Par exemple, dans **baby** (bébé), la lettre juste avant le [[y::i grec]] est un b : c'est une consonne.\n"
                     "Dans **family** (famille), la lettre avant le [[y::i grec]] est un l : c'est aussi une consonne.\n"
                     "Avec la structure complète, ça donne :")
            if x.startswith("Écoute **box** (boîte), puis **boxes**"):
                x = ("Écoute **box** (boîte) au singulier, puis **boxes** (boîtes) au pluriel.\n"
                     "Au pluriel, on entend une syllabe de plus, « iz », à la fin du mot.")
            if x.startswith("Écoute la différence entre **baby** (bébé) et **key** (clé)."):
                x = ("Écoute la différence entre **baby** (bébé) et **key** (clé).\n"
                     "Dans **key** (clé), la lettre avant le [[y::i grec]] est un e : c'est une voyelle (a, e, i, o, u).\n"
                     "Dans ce cas, on garde le [[y::i grec]] et on ajoute [[-s::esse]] à la fin du mot.\n"
                     "**Key** (clé) au singulier devient **keys** (clés) au pluriel.")
            if x.startswith("Quelques noms ne suivent pas ces règles"):
                x = ("Quelques noms ne suivent pas ces règles.\n"
                     "Par exemple, **child** (enfant) au singulier devient **children** (enfants) au pluriel.\n"
                     "Et **man** (homme) au singulier devient **men** (hommes) au pluriel.\n"
                     "Tu les verras dans le cours « Les pluriels spéciaux ».")
            r['text_fr'] = x
        if t.startswith('Attention : montrer une seule chose'):
            c['audio_intro'] = "Attention : ne confonds pas le verbe être au singulier et au pluriel."
        if t.startswith('Attention : les noms qui ne suivent pas'):
            c['audio_intro'] = "Attention aux pluriels spéciaux."
        if st['type'] == 'pattern' and t == 'Récap : le pluriel des noms':
            c['audio_intro'] = "Voici les différentes formes du pluriel. Touche chaque ligne pour entendre."
            for row in c.get('pattern_rows', []):
                if row.get('fr') == 'ça veut dire bus':
                    row['fr'] = 'ça veut dire autobus'
            c['note_fr'] = ("Regarde la fin du nom pour savoir s'il faut ajouter [[-s::esse]], ajouter [[-es::e, esse]], ou changer le [[y::i grec]] en [[-ies::i, e, esse]].\n"
                            "N'oublie pas : après une voyelle (a, e, i, o, u), comme dans **key** (clé), le [[y::i grec]] ne change pas : on ajoute seulement [[-s::esse]].")
    return steps


def course13(steps):
    for st in steps:
        c = st['c']; t = c.get('title_fr') or ''
        for r in c.get('rules', []) or []:
            x = r.get('text_fr', '')
            x = x.replace("**lives** (il vies, elle vies)", "**lives** (vies)")
            x = x.replace("quand on parle de plusieurs personnes ou de plusieurs parties du corps",
                          "quand on parle de plusieurs personnes, plusieurs animaux, ou plusieurs parties du corps")
            for a, b, fa, fb in [("woman", "women", "femme", "femmes"), ("child", "children", "enfant", "enfants"), ("wife", "wives", "épouse", "épouses")]:
                old = f"Écoute **{a}** ({fa}) et **{b}** ({fb})."
                if x.startswith(old):
                    x = x.replace(old, f"Écoute la différence : **{a}** ({fa}) au singulier devient **{b}** ({fb}) au pluriel.\n", 1).replace("\n ", "\n")
            x = re.sub(r"(?:\s*Attention : )?[Bb]eaucoup d'autres (?:mots|noms) en (?:\[\[-?f[^\]]*\]\]|-?f) prennent (?:juste|seulement) (?:un )?(?:\[\[-?s[^\]]*\]\]|-?s)[^.]*\.",
                       "\nAttention : en dehors de cette liste, les autres noms en [[-f::èfe]] prennent seulement [[-s::esse]] à la fin.\nPar exemple : **roof** (toit) au singulier devient **roofs** (toits) au pluriel.", x)
            r['text_fr'] = x
        if t.startswith('Attention : pluriel régulier ou pluriel spécial'):
            c['rules'] = [
                {'icon': '🔹', 'text_fr': "Le pluriel régulier", 'examples_en': [], 'examples_fr': []},
                {'icon': '', 'text_fr': "En général, pour former le pluriel, on ajoute [[-s::esse]].\nPar exemple : **book** (livre) au singulier devient **books** (livres) au pluriel.", 'examples_en': [], 'examples_fr': []},
                {'icon': '', 'text_fr': "**These are books.** (Ce sont des livres, près de toi.)", 'examples_en': [], 'examples_fr': []},
                {'icon': '🔹', 'text_fr': "Le pluriel spécial", 'examples_en': [], 'examples_fr': []},
                {'icon': '', 'text_fr': "Le mot change : une lettre, ou le mot entier.\nPar exemple : **man** (homme) au singulier devient **men** (hommes) au pluriel.\n**Child** (enfant) au singulier devient **children** (enfants) au pluriel.", 'examples_en': [], 'examples_fr': []},
                {'icon': '', 'text_fr': "Ou le mot ne change pas.\nPar exemple : **sheep** (mouton) au singulier reste **sheep** (moutons) au pluriel.", 'examples_en': [], 'examples_fr': []},
                {'icon': '', 'text_fr': "Pour savoir s'il y en a un ou plusieurs, écoute le verbe **to be** (être) : au singulier, **is** (est), au pluriel, **are** (sont).\n**That is a sheep.** (C'est un mouton, là-bas.)\n**Those are sheep.** (Ce sont des moutons, là-bas.)", 'examples_en': [], 'examples_fr': []},
            ]
        if st['type'] == 'pattern' and t == 'Récap : les pluriels spéciaux':
            c['audio_intro'] = "Voici les différentes formes des pluriels spéciaux. Touche chaque ligne pour entendre."
            c['note_fr'] = "Ces noms ne suivent pas la règle : il faut les apprendre par cœur."
    return steps


def apply(n, steps):
    if n == 12:
        course12(steps)
    if n == 13:
        course13(steps)
    return generic(steps)
