# Cours 18 — Parler d'une habitude ou de maintenant (v3_a1_07_2)
# Les 3 écrans d'écriture du -ing sont passés au cours 17 ; sitting = être assis ; plan → put.
DROP = [6, 7, 8, 9, 10, 11]
REPL = [
 ("En français, « je joue » peut parler d'une habitude ou de ce que tu fais en ce moment. En anglais, on choisit la forme du verbe selon ce qu'on veut dire.",
  "En français, « je joue » peut parler d'une habitude ou de ce que tu fais en ce moment. En anglais, on choisit la forme du verbe selon ce qu'on veut dire. Ces deux formes s'appellent le ++présent simple++ et le ++présent continu++."),
 ("Les trois formes du verbe to be (être)\n", "Les trois formes du verbe **to be** :\n"),
 ("ou it is (ça, avec le verbe être).", "ou **it is** (il est ou elle est, pour une chose ou un animal)."),
 ("sit (s'asseoir) → sitting (en train de s'asseoir)", "sit (s'asseoir) → sitting (être assis)"),
 ("plan (préparer un plan) → planning (en train de préparer un plan)", "put (poser) → putting (en train de poser)"),
]
RX = [(r"\*\*sitting\*\* \(en train de s'asseoir\)", "**sitting** (être assis)"), (r"\*\*planning\*\* \([^)]*\)", "**putting** (en train de poser)"), (r"\bplanning\b", "putting")]
