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
    rows.insert(3, row('key', 'keys', 'clé'))
    rows.insert(6, row('glass', 'glasses', 'verre'))
    p18['pattern_rows'] = rows
    p18['note_fr'] = "Regarde la fin du nom pour savoir s'il faut ajouter juste un [[s::esse]], ajouter [[es::e, esse]], ou changer le [[y::i grec]] en [[ies::i, e, esse]]. Après une voyelle, comme dans **key**, le [[y::i grec]] reste."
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

# Vocabulaire du parcours A1 (21/12) : city, dish, toy ne sont pas encore appris → family, glass, key
RX = [
 (r"\bThese are dishs\.", "These is glasses."),
 (r"\bdishs\b", "glass"), (r"\bDishs\b", "Glass"),
 (r"\bdishes\b", "glasses"), (r"\bdish\b", "glass"), (r"\bDish\b", "Glass"),
 (r"se termine par sh", "se termine par s"),
 (r"\bcitys\b", "familys"), (r"\bCitys\b", "Familys"), (r"\bcities\b", "families"), (r"\bcity\b", "family"), (r"\bCity\b", "Family"),
 (r"le t avant le y", "le l avant le y"), (r"la consonne t\b", "la consonne l"), (r"c'est un t\.", "c'est un l."),
 (r"\btoies\b", "kies"), (r"\bToies\b", "Kies"), (r"\btoys\b", "keys"), (r"\btoy\b", "key"), (r"\bToy\b", "Key"),
 (r"le o avant le y", "le e avant le y"), (r"est un o, une voyelle", "est un e, une voyelle"), (r"après le o\b", "après le e"),
 (r"une assiette", "un verre"), (r"\bassiettes\b", "verres"), (r"\bassiette\b", "verre"), (r"\bAssiettes?\b", "Verre"),
 (r"une ville", "une famille"), (r"\bvilles\b", "familles"), (r"\bville\b", "famille"), (r"\bVille\b", "Famille"),
 (r"sur une carte", "sur une photo"), (r"sur la carte", "sur la photo"),
 (r"un jouet", "une clé"), (r"\bjouets\b", "clés"), (r"\bjouet\b", "clé"), (r"\bJouets?\b", "Clé"),
 (r"plusieurs clés plus loin", "plusieurs clés plus loin"), (r"sur la table d'en face", "sur la table, loin de toi"),
 (r"🏙️", "👪"), (r"🍽️", "🥛"), (r"🧸", "🔑"),
]

DIALOG = """
## ÉCRAN 0 — Dialogue — Des boîtes là-bas
- Contexte : Quelqu'un montre des boîtes loin de toi. | 📦📦❓
- Question : **Are those your boxes?** | Est-ce que ce sont tes boîtes ?
- Oui : 🟩 **Yes,** · 🟨 **those** · 🟥 **are** · 🟩 **my boxes** | Oui, ce sont mes boîtes.
- Non : 🟩 **No,** · 🟨 **those** · 🟥 **are not** · 🟩 **my boxes** | Non, ce ne sont pas mes boîtes.
- Explication : Il y a plusieurs boîtes : on dit **boxes**, avec [[es::e, esse]], et le verbe **are**.
"""
