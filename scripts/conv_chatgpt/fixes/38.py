# Cours 38 — Questions et négations au passé (v3_a1_15_4)
# Corrections notées : plus de « did (marque du passé) » répété ; pas de slept / swam / ran / sat (non appris) ;
# pas de forme d'insistance (We did swim) présentée comme fausse ; Bienvenue simplifié.
REPL = [
 ("On parle ici du prétérit. Le mot qui aide à faire la question ou à dire non s'appelle l'auxiliaire. La personne ou l'animal dont tu parles, c'est le sujet. La forme du dictionnaire sans le petit mot qui la précède, c'est la base du verbe. Une phrase qui dit non, c'est une négation.",
  "On parle ici du ++prétérit++. Pour poser la question ou dire non au passé, on utilise l'++auxiliaire++ **did**."),
 ("  - ❌ **We did swim.** (Nous avons bien nagé.) **Did** (marque du passé) seul ne veut pas dire « non ». Il faut le bloc **did not** (ne… pas, au passé).",
  "  - ❌ **We do not swim.** (Nous ne nageons pas.) **Do not** dit non au présent. Pour le passé, on utilise **did not** (ne… pas, au passé)."),
 ("  - ❌ **We did not swam.** (Sens voulu : nous n'avons pas nagé.) **Swam** (nous avons nagé) est la forme du passé. Ici, **did not** (ne… pas, au passé) est suivi de **swim** (nager).",
  "  - ❌ **We not swim.** (Sens voulu : nous n'avons pas nagé.) Il manque **did** : pour dire non au passé, on dit **did not**, puis la base du verbe **swim** (nager)."),
 ("  - ❌ **Did Mia slept?** (Sens voulu : est-ce que Mia a dormi ?) **Slept** (Mia a dormi) est déjà au passé. L'auxiliaire **Did** (marque du passé) appelle **sleep** (dormir).",
  "  - ❌ **Mia did sleep?** (Sens voulu : est-ce que Mia a dormi ?) Pour poser la question, **Did** se met au début, avant **Mia**."),
 ("  - ❌ **Nina did finish.** (Nina a bien fini.) **Did** (marque du passé) arrive après **Nina** (Nina). Pour poser la question, démarre avec l'auxiliaire.",
  "  - ❌ **Does Nina finish?** (Est-ce que Nina finit ?) **Does** pose la question au présent. Pour le passé, on commence par **Did**."),
 ("  - ❌ **Where did she ran?** (Sens voulu : où est-ce qu'elle a couru ?) **Ran** (elle a couru) marque le passé. Le mot **did** (marque du passé) suffit. Termine avec **run** (courir).",
  "  - ❌ **Where she did run?** (Sens voulu : où est-ce qu'elle a couru ?) Dans la question, **did** se met juste après **Where** (où), avant **she** (elle)."),
 ("  - ❌ **Where did we sat?** (Sens voulu : où est-ce que nous nous sommes assis ?) **Sat** (nous nous sommes assis) porte le passé. Après **did** (marque du passé) et **we** (nous), choisis **sit** (s'asseoir).",
  "  - ❌ **Where do we sit?** (Où est-ce que nous nous asseyons ?) **Do** pose la question au présent. Pour le passé, on dit **did**."),
 ("  - ❌ **We did read the book.** (Nous avons bien lu le livre.) **Did** (marque du passé) seul peut insister sur le fait qu'on a lu. Ajoute **not** (ne… pas) après lui pour dire que la lecture n'a pas eu lieu.",
  "  - ❌ **We not read the book.** (Sens voulu : nous n'avons pas lu le livre.) Il manque **did** : pour dire non au passé, on dit **did not**."),
]
RX = [(r"\*\*(Did|did)\*\* \(marque du passé\)", r"**\1**"), (r"\(marque du passé\)", "")]

# Vocabulaire du parcours A1 (21/12)
RX = list(globals().get("RX", [])) + [(r"\bbarked\b", "ran"), (r"\bbark\b", "run"), (r"\baboyer\b", "courir"), (r"\baboyé\b", "couru"), (r"\bsit\b", "sleep"), (r"\bs.asseoir\b", "dormir"), (r"\bthe cake\b", "the box"), (r"un gâteau|le gâteau", "la boîte")]
import importlib.util as _iu3, os as _os3
_sp3 = _iu3.spec_from_file_location('swimrx', _os3.path.join(_os3.path.dirname(__file__), '_swim_rx.py')); _m3 = _iu3.module_from_spec(_sp3); _sp3.loader.exec_module(_m3)
RX = list(globals().get('RX', [])) + _m3.RX_SWIM
import importlib.util as _iu2, os as _os2
_sp2 = _iu2.spec_from_file_location('toyrx', _os2.path.join(_os2.path.dirname(__file__), '_toy_rx.py')); _m2 = _iu2.module_from_spec(_sp2); _sp2.loader.exec_module(_m2)
RX = list(globals().get('RX', [])) + _m2.RX_TOY
RECAP_AUTO = True

DIALOG = """
## ÉCRAN 0 — Dialogue — Hier matin
- Contexte : Quelqu'un te demande ce que tu as mangé. | 🍞❓
- Question : **Did you eat bread?** | Est-ce que tu as mangé du pain ?
- Oui : 🟦 **Yes, I** · 🟥 **ate** · 🟩 **bread** | Oui, j'ai mangé du pain.
- Non : 🟦 **No, I** · 🟪 **did not** · 🟥 **eat** · 🟩 **bread** | Non, je n'ai pas mangé de pain.
- Explication : Avec **did not**, le verbe reprend sa base : **eat**, pas **ate**.
"""
