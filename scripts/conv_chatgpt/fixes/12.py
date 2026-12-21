# Cours 12 — Parler de plusieurs choses (v3_a1_05_1)
# Corrections notées : phrase is/are complète (automatique), un seul récap (lignes validées « au singulier devient… au pluriel »),
# pièges réalistes (pas « bookes », « cates », « doges »), renvoi au cours « Les pluriels spéciaux ».
import json, os

REPL = [
 ("on utilise le pluriel. Par exemple, book (livre) au singulier devient books (livres) au pluriel.",
  "on utilise le pluriel. Par exemple, book (livre) au singulier devient books (livres) au pluriel. En grammaire, ces deux formes s'appellent le ++singulier++ et le ++pluriel++."),
 ("On place le démonstratif en premier, le verbe au pluriel au milieu, et le nom au pluriel à la fin.",
  "On place le ++démonstratif++ en premier, puis le verbe **to be** au pluriel, **are** (sont), et le nom au pluriel à la fin."),
 ("Écoute box (boîte) et boxes (boîtes). Tape une fois pour box (boîte), et deux fois pour boxes (boîtes). Avec boxes (boîtes), on entend une syllabe de plus.",
  "Écoute **box** (boîte), puis **boxes** (boîtes) : au pluriel, on entend une syllabe de plus, « iz »."),
 ("* ❌ These are bookes. (Sens voulu : ce sont des livres, ici.) — Bookes est une forme incorrecte pour « livres ». Pour book (livre), on ajoute -s pour obtenir books (livres).",
  "* ❌ These is books. (Sens voulu : ce sont des livres, ici.) — Il y a plusieurs livres."),
 ("* ❌ Those are cates. (Sens voulu : ce sont des chats, là-bas.) — Cates est une forme incorrecte pour « chats ». Pour cat (chat), on ajoute -s.",
  "* ❌ That are cats. (Sens voulu : ce sont des chats, là-bas.) — That (ce…-là) montre une seule chose. Pour plusieurs chats là-bas, on utilise those (ces…-là)."),
 ("* ❌ These are doges. (Sens voulu : ce sont des chiens, ici.) — Doges est une forme incorrecte pour « chiens ». Le pluriel de dog (chien) est dogs (chiens), avec -s.",
  "* ❌ These is dogs. (Sens voulu : ce sont des chiens, ici.) — Il y a plusieurs chiens."),
]

INSERT_BEFORE = {12: """
## ÉCRAN 0 — Attention — Les noms qui ne suivent pas ces règles
- Texte affiché : Quelques noms ne suivent pas ces règles, comme **child** (enfant), **man** (homme), ou **sheep** (mouton). Tu les verras dans le cours « Les pluriels spéciaux ».
"""}

PAT = json.load(open(os.path.join(os.path.dirname(__file__), '..', 'patterns_valides.json')))
M = {"mode_complete": True, "mode_speaking": True, "lesson_format_version": "v6"}


def POST(steps):
    p18 = dict(PAT['v3_a1_05_1_18'])
    rows = list(p18['pattern_rows'])
    def row(s, m, fr):
        return {"fr": f"ça veut dire {fr}", "verb": "", "marker": m, "subject": s, "subject_color": "blue",
                "marker_label_fr": "au pluriel", "subject_label_fr": "au singulier"}
    rows.insert(2, row('cat', 'cats', 'chat'))
    rows.insert(3, row('toy', 'toys', 'jouet'))
    rows.insert(6, row('dish', 'dishes', 'assiette'))
    p18['pattern_rows'] = rows
    p18['note_fr'] = "Regarde la fin du nom pour savoir s'il faut ajouter juste un [[s::esse]], ajouter [[es::e, esse]], ou changer le [[y::i grec]] en [[ies::i, e, esse]]. Après une voyelle, comme dans **toy**, le [[y::i grec]] reste."
    out = []
    done = False
    for s in steps:
        if s['type'] == 'intro' and s['c'].get('title_fr') == 'Récap':
            if not done:
                out.append({'type': 'pattern', 'c': {**p18, **M}})
                out.append({'type': 'pattern', 'c': {**PAT['v3_a1_05_1_19'], **M}})
                done = True
            continue
        out.append(s)
    return out
