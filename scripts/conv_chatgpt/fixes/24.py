# Cours 24 — Dire qu'il y en a beaucoup (v3_a1_10_2) : « It has a lot of water » → « The cat has a lot of water »
REPL = [("**QCM** — Tu parles du chat. « Il a beaucoup d'eau. »", "**QCM** — Le chat a beaucoup d'eau.")]
RX = [(r"\bIt has (a lot water|many water|a lot of water)\b", r"The cat has \1"), (r"Sens voulu : il a beaucoup d'eau", "Sens voulu : le chat a beaucoup d'eau"), (r"\(Il a beaucoup d'eau\.\)", "(Le chat a beaucoup d'eau.)")]
