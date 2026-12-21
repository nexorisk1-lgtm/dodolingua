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
