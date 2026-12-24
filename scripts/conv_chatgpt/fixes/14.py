# Cours 14 — Parler de ses habitudes (v3_a1_06_1)
# Corrections notées : au moins 6 verbes par forme, go/goes et do/does « à retenir », pas « infinitif »,
# mots à une seule traduction simple (pas « wash = se laver, dans l'exemple »), it = il ou elle (pas « ça »).

def dev(a, af, b, bf):
    return f"**{a}** ({af}) devient **{b}** ({bf})"

D2 = """
## ÉCRAN 0 — Découverte — Utiliser la base du verbe
- Texte affiché : Avec **I** (je), **you** (tu ou vous), **we** (nous), et **they** (ils ou elles), on utilise le verbe à sa base : **work** (travailler), sans **to**. Pour dire « je travaille », on dit **I work.** (Je travaille.)
- Verbes à retenir : **work** (travailler), **drink** (boire), **play** (jouer), **eat** (manger), **read** (lire), et **sleep** (dormir).
- Avec la structure complète, ça donne :
  - **I work every day.** | Je travaille tous les jours.
  - **They drink tea every morning.** | Ils boivent du thé tous les matins.
"""
D4 = """
## ÉCRAN 0 — Découverte — Ajouter -s
- Texte affiché : Avec **he** (il), **she** (elle), et **it** (il ou elle, pour une chose ou un animal), on ajoute **toujours** quelque chose au verbe. Le plus souvent, c'est un [[s::esse]].
- Verbes à retenir : """ + ', '.join([dev('work', 'travailler', 'works', 'il travaille, elle travaille'), dev('drink', 'boire', 'drinks', 'il boit, elle boit'), dev('play', 'jouer', 'plays', 'il joue, elle joue'), dev('eat', 'manger', 'eats', 'il mange, elle mange'), dev('read', 'lire', 'reads', 'il lit, elle lit')]) + ', et ' + dev('sleep', 'dormir', 'sleeps', 'il dort, elle dort') + """.
- Avec la structure complète, ça donne :
  - **She works every day.** | Elle travaille tous les jours.
  - **He drinks tea every morning.** | Il boit du thé tous les matins.
"""
D6 = """
## ÉCRAN 0 — Découverte — Ajouter -es
- Texte affiché : Avec **he** (il), **she** (elle), et **it**, on ajoute [[es::e, esse]] aux verbes qui finissent par [[ch::cé, hache]], [[sh::esse, hache]], [[s::esse]], [[x::ixe]], ou [[o::o]].
- Verbes à retenir : """ + ', '.join([dev('watch', 'regarder', 'watches', 'il regarde, elle regarde'), dev('teach', 'enseigner', 'teaches', 'il enseigne, elle enseigne'), dev('brush', 'brosser', 'brushes', 'il brosse, elle brosse'), dev('watch', 'regarder', 'watches', 'il regarde, elle regarde')]) + ', et ' + dev('dress', 'habiller', 'dresses', 'il habille, elle habille') + """.
- À retenir : """ + dev('go', 'aller', 'goes', 'il va, elle va') + ', et ' + dev('do', 'faire', 'does', 'il fait, elle fait') + """.
- Avec la structure complète, ça donne :
  - **He watches TV every evening.** | Il regarde la télé tous les soirs.
  - **Tom teaches children.** | Tom enseigne aux enfants.
"""
D8 = """
## ÉCRAN 0 — Découverte — Remplacer -y par -ies
- Texte affiché : Avec **he** (il), **she** (elle), et **it**, si le verbe finit par [[y::i grec]] avec une consonne juste avant, on remplace le [[y::i grec]] par [[ies::i, e, esse]]. Dans **study** (étudier), la lettre juste avant le [[y::i grec]] est un [[d::dé]].
- Verbes à retenir : """ + dev('study', 'étudier', 'studies', 'il étudie, elle étudie') + ', et ' + dev('try', 'essayer', 'tries', 'il essaie, elle essaie') + """.
- Avec la structure complète, ça donne :
  - **She studies every day.** | Elle étudie tous les jours.
  - **He studies every evening.** | Il étudie tous les soirs.
"""
R15 = """
## ÉCRAN 0 — Récap — Récap
- Voix : Voici les verbes pour parler de tes habitudes. Touche chaque ligne pour entendre.
- Avec **I**, **you**, **we**, et **they** : la base du verbe. **work** (travailler), **drink** (boire), **play** (jouer), **eat** (manger), **read** (lire), et **sleep** (dormir).
- Avec **he**, **she**, et **it**, on ajoute [[s::esse]] : **works**, **drinks**, **plays**, **eats**, **reads**, et **sleeps**.
- Avec **he**, **she**, et **it**, on ajoute [[es::e, esse]] : **watches**, **teaches**, **brushes**, et **dresses**. À retenir : **goes** (il va, elle va) et **does** (il fait, elle fait).
- Avec **he**, **she**, et **it**, le [[y::i grec]] devient [[ies::i, e, esse]] : **studies** et **tries**.
- Exemples : **I work every day.** (Je travaille tous les jours.) **She works every day.** (Elle travaille tous les jours.)
"""
Q24 = """
## ÉCRAN 0 — QCM — Enseigner avec « il »
**QCM** — Tom enseigne aux enfants.
- ❌ **Tom teachs children.** (Sens voulu : Tom enseigne aux enfants.) — **Teach** (enseigner) finit par [[ch::cé, hache]] : on ajoute [[es::e, esse]], **teaches**.
- ❌ **Tom teach children.** (Sens voulu : Tom enseigne aux enfants.) — Avec Tom, comme avec **he** (il), on ajoute **toujours** quelque chose au verbe : **teaches**.
- ✅ **Tom teaches children.** (Tom enseigne aux enfants.)
"""

DROP = [2, 4, 6, 8, 15, 24, 34]
Q34 = """
## ÉCRAN 0 — QCM — Parler du chat avec « it »
**QCM** — Tu parles de ton chat. « Il boit de l'eau tous les matins. »
- ✅ **It drinks water every morning.** (Il boit de l'eau tous les matins.)
- ❌ **It drink water every morning.** (Sens voulu : il boit de l'eau tous les matins.) — Avec **it** (il ou elle, pour une chose ou un animal), on ajoute **toujours** un [[s::esse]] au verbe : **drinks**.
- ❌ **He drinks water every morning.** (Sens voulu : il boit de l'eau tous les matins.) — **He** (il) est pour un garçon ou un homme. Pour un animal, on dit **it**.
"""
INSERT_BEFORE = {2: D2, 4: D4, 6: D6, 8: D8, 15: R15, 24: Q24, 34: Q34}

REPL = [
 ("Écoute watch (regarder) et watches (regarde). Tape une fois pour watch (regarder), et deux fois pour watches (regarde). Essaie maintenant avec go (aller) et goes (va). Tu tapes une seule fois pour chacun, même si goes (va) s'écrit aussi avec -es.",
  "Écoute **watch** (regarder), puis **watches** (il regarde, elle regarde) : on entend une syllabe de plus, « iz ». Avec **go** (aller) et **goes** (il va, elle va), on n'entend pas de syllabe en plus."),
]

RX = [
 (r",? (?:la|qui est la) marque de l'infinitif(?: dans \*\*to \w+\*\* \([^)]*\))?", ''),
 (r" est la forme avec to\b", ", c'est la forme du dictionnaire"),
 (r" contient to\b", ", c'est la forme du dictionnaire"),
 (r"\*\*it\*\* \(ça\)", "**it** (il ou elle, pour une chose ou un animal)"),
 (r"\(ça\)", "(il ou elle)"),
 (r"infinitif", 'forme du dictionnaire'),
]

VERBS3 = ['works', 'drinks', 'plays', 'watches', 'studies', 'goes', 'eats', 'reads', 'sleeps', 'teaches', 'washes']
RX += [(r"\*\*(%s)\*\* \(((?!il |elle )[^()]+?)\)" % '|'.join(VERBS3), lambda m: f"**{m.group(1)}** (il {m.group(2)}, elle {m.group(2)})" if ' ' not in m.group(2) else m.group(0)),
       (r"\*\*(Works|Drinks|Plays|Watches|Studies|Goes|Watchs|Studys)\*\* \(((?!il |elle )[^()]+?)\)", lambda m: f"**{m.group(1)}** (il {m.group(2)}, elle {m.group(2)})" if ' ' not in m.group(2) else m.group(0))]
REPL += [("ÉCRAN 35 — QCM — Changer la personne qui fait l'action", "ÉCRAN 35 — QCM — Changer le sujet")]

import importlib.util as _iu9, os as _os9
_sp9 = _iu9.spec_from_file_location('ttrx', _os9.path.join(_os9.path.dirname(__file__), '_tea_tv_rx.py')); _m9 = _iu9.module_from_spec(_sp9); _sp9.loader.exec_module(_m9)
RX = list(globals().get('RX', [])) + _m9.RX_TT
