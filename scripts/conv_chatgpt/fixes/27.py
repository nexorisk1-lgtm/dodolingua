# Cours 27 — Dire où est une chose (v3_a1_12_1)
# Corrections notées : les erreurs « fausses seulement dans la situation » sont retirées (déjà en QCM) ;
# vraies erreurs ajoutées (under of, behind of) ; astuces sans geste ; pas « côte à côte ».
DROP = [14, 15, 16, 18]
ERR = """
### ÉCRAN 0 — Erreur — Ajouter « de » après under
❌ **The cat is under of the table.** (Sens voulu : le chat est sous la table.) C'est une erreur.

**Pourquoi ?** En français, on peut dire « en dessous de ». En anglais, **under** (sous) se met directement devant **the table** (la table), sans **of**.

**La bonne phrase est :** **The cat is under the table.** (Le chat est sous la table.)

### ÉCRAN 0 — Erreur — Ajouter « de » après behind
❌ **The dog is behind of the door.** (Sens voulu : le chien est derrière la porte.) C'est une erreur.

**Pourquoi ?** **Behind** (derrière) se met directement devant **the door** (la porte), sans **of**.

**La bonne phrase est :** **The dog is behind the door.** (Le chien est derrière la porte.)
"""
INSERT_BEFORE = {17: ERR}
REPL = [
 ("**Astuce** — Pose un stylo sur un livre. Demande-toi quel objet porte l'autre. Celui qui porte le stylo vient après **on** (sur).",
  "**Astuce** — Demande-toi quel objet porte l'autre. Celui qui porte, ici le livre, vient après **on** (sur)."),
 ("### ÉCRAN 8 — Découverte — Situer côte à côte", "### ÉCRAN 8 — Découverte — Situer l'un à côté de l'autre"),
 ("### ÉCRAN 25 — QCM — Deux personnes côte à côte", "### ÉCRAN 25 — QCM — Deux personnes l'une à côté de l'autre"),
]
RX = [(r"Place deux livres côte à côte et écarte-les légèrement\. Tu peux toujours utiliser", "Deux livres posés l'un près de l'autre, même sans se toucher : on peut toujours utiliser")]

import importlib.util as _iu2, os as _os2
_sp2 = _iu2.spec_from_file_location('toyrx', _os2.path.join(_os2.path.dirname(__file__), '_toy_rx.py')); _m2 = _iu2.module_from_spec(_sp2); _sp2.loader.exec_module(_m2)
RX = list(globals().get('RX', [])) + _m2.RX_TOY

DIALOG = """
## ÉCRAN 0 — Dialogue — Où sont les clés ?
- Contexte : Quelqu'un cherche ses clés. | 🔑❓
- Question : **Is the key in the bag?** | Est-ce que la clé est dans le sac ?
- Oui : 🟦 **Yes, the key** · 🟥 **is** · 🟨 **in** · 🟩 **the bag** | Oui, la clé est dans le sac.
- Non : 🟦 **No, the key** · 🟥 **is not** · 🟨 **in** · 🟩 **the bag** | Non, la clé n'est pas dans le sac.
- Explication : **In** (dans) dit que la clé est à l'intérieur du sac.
"""
