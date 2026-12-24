
# Vocabulaire du parcours A1 (21/12)
RX = list(globals().get('RX', [])) + [
 (r"\bthe concert\b", "the dinner"), (r"\bThe concert\b", "The dinner"), (r"le concert", "le dîner"), (r"du concert", "du dîner"),
 (r"\bthe match\b", "the game"), (r"\bThe match\b", "The game"), (r"le match", "le jeu"), (r"du match", "du jeu"), (r"un seul match", "un seul jeu"),
 (r"\bthe party\b", "breakfast"), (r"\bThe party\b", "Breakfast"), (r"de la fête", "du petit déjeuner"), (r"la fête", "le petit déjeuner"), (r"La fête", "Le petit déjeuner"),
 (r"\bthe test\b", "the exam"), (r"\bThe test\b", "The exam"), (r"le contrôle", "l'examen"), (r"du contrôle", "de l'examen"), (r"que l'examen", "que l'examen"),
]

DIALOG = """
## ÉCRAN 0 — Dialogue — Le dîner
- Contexte : Quelqu'un te demande quand est le dîner. | 🍽️❓
- Question : **When is the dinner?** | Quand est le dîner ?
- Oui : 🟦 **The dinner** · 🟥 **is** · 🟨 **on Monday** | Le dîner a lieu lundi.
- Non : 🟦 **The dinner** · 🟥 **is** · 🟨 **at seven o'clock** | Le dîner a lieu à sept heures.
- Explication : Pour répondre à **When**, on dit le moment : un jour avec **on**, une heure avec **at**.
"""
RX = list(globals().get("RX", [])) + [(r"\bthe lesson\b", "breakfast"), (r"\bThe lesson\b", "Breakfast"), (r"le cours a lieu", "le petit déjeuner a lieu"), (r"est-ce que le cours", "est-ce que le petit déjeuner"), (r"\ble cours\b", "le petit déjeuner"), (r"\bLe cours\b", "Le petit déjeuner")]
