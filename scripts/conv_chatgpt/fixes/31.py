
# Vocabulaire du parcours A1 (21/12)
RX = list(globals().get('RX', [])) + [
 (r"\bthe concert\b", "the dinner"), (r"\bThe concert\b", "The dinner"), (r"le concert", "le dîner"), (r"du concert", "du dîner"),
 (r"\bthe match\b", "the game"), (r"\bThe match\b", "The game"), (r"le match", "le jeu"), (r"du match", "du jeu"), (r"un seul match", "un seul jeu"),
 (r"\bthe party\b", "the lesson"), (r"\bThe party\b", "The lesson"), (r"la fête", "le cours"), (r"La fête", "Le cours"), (r"de la fête", "du cours"),
 (r"\bthe test\b", "the exam"), (r"\bThe test\b", "The exam"), (r"le contrôle", "l'examen"), (r"du contrôle", "de l'examen"), (r"que l'examen", "que l'examen"),
]

DIALOG = """
## ÉCRAN 0 — Dialogue — Le cours
- Contexte : Quelqu'un te demande quand est le cours. | 📅❓
- Question : **When is the lesson?** | Quand est-ce que le cours a lieu ?
- Oui : 🟦 **The lesson** · 🟥 **is** · 🟨 **on Monday** | Le cours a lieu lundi.
- Non : 🟦 **The lesson** · 🟥 **is** · 🟨 **at nine o'clock** | Le cours a lieu à neuf heures.
- Explication : Pour répondre à **When**, on dit le moment : un jour avec **on**, une heure avec **at**.
"""
