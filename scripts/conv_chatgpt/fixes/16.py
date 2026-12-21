# Cours 16 — Poser une question simple (v3_a1_06_3)
REPL = [("On les appelle des auxiliaires.", "Ces mots s'appellent des ++auxiliaires++.")]
REPL += [("QCM — Tu parles d'un chat sans préciser si c'est un mâle ou une femelle. « Est-ce que ça joue ? »", "QCM — Tu parles de ton chat. « Est-ce qu'il joue ? »")]
RX = [(r"est-ce que ça joue", "est-ce qu'il joue"), (r"Est-ce que ça joue", "Est-ce qu'il joue"), (r"« il », « elle » ou « ça »", "« il » ou « elle »")]

DIALOG = """
## ÉCRAN 0 — Dialogue — Du thé ?
- Contexte : Quelqu'un te demande si tu bois du thé. | 🍵❓
- Question : **Do you drink tea?** | Est-ce que tu bois du thé ?
- Oui : 🟦 **Yes, I** · 🟥 **drink** · 🟩 **tea** | Oui, je bois du thé.
- Non : 🟦 **No, I** · 🟪 **do not** · 🟥 **drink** · 🟩 **tea** | Non, je ne bois pas de thé.
- Explication : Pour répondre, on reprend le verbe : **I drink tea**, ou **I do not drink tea**.
"""
