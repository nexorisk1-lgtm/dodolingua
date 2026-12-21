# Cours 25 — Compter les objets et matières (v3_a1_10_3) : explications « waters » et « a tea » simplifiées
REPL = [
 ("Pose deux tasses devant toi. Touche-les du doigt en comptant. Si tu peux montrer chaque tasse séparément, tu peux compter les tasses directement.",
  "Pose-toi la question : est-ce que je peux dire « une, deux, trois » ? Pour des tasses, oui : on les compte directement, **two cups** (deux tasses). Pour de l'eau, non."),
 ("— **Waters** ne désigne pas le liquide dans cette phrase. On garde **water** (eau), sans marque du pluriel.",
  "— **Water** (eau) ne se compte pas : il ne prend pas de [[s::esse]]."),
 ("— **A** (un ou une) peut désigner une consommation quand on commande. Ici, la phrase nomme simplement la boisson **tea** (thé).",
  "— **Tea** (thé) ne se compte pas : on ne met pas **a** (un) devant. On dit **Lina drinks tea.**"),
 ("— On compte **glasses** (verres). Leur contenu reste **water** (eau).", "— On compte les **glasses** (verres). **Water** (eau) ne se compte pas : il ne prend pas de [[s::esse]]."),
 ("🟩 **waters** ne convient pas pour « eau » ici : on compte les verres et **water** (eau) garde sa forme.", "🟩 **waters**. **Water** (eau) ne se compte pas : il ne prend pas de [[s::esse]]."),
]

import importlib.util as _iu2, os as _os2
_sp2 = _iu2.spec_from_file_location('toyrx', _os2.path.join(_os2.path.dirname(__file__), '_toy_rx.py')); _m2 = _iu2.module_from_spec(_sp2); _sp2.loader.exec_module(_m2)
RX = list(globals().get('RX', [])) + _m2.RX_TOY

DIALOG = """
## ÉCRAN 0 — Dialogue — Une bouteille d'eau ?
- Contexte : Il fait chaud. Quelqu'un a soif. | 💧❓
- Question : **Do you have a bottle of water?** | Est-ce que tu as une bouteille d'eau ?
- Oui : 🟦 **Yes, I** · 🟥 **have** · 🟩 **a bottle of water** | Oui, j'ai une bouteille d'eau.
- Non : 🟦 **No, I** · 🟪 **do not** · 🟥 **have** · 🟩 **a bottle of water** | Non, je n'ai pas de bouteille d'eau.
- Explication : L'eau ne se compte pas : on compte la bouteille, **a bottle of water**.
"""
