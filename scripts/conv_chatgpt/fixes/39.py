# cours 39

# Vocabulaire du parcours A1 (21/12)
RX = list(globals().get("RX", [])) + [(r"my cake\b", "my bread"), (r"mon gâteau", "mon pain")]

# Vocabulaire du parcours A1 (21/12) : verbes pas encore appris → verbes appris
RX = list(globals().get("RX", [])) + [
 (r"\*\*jump\*\* \(sauter\)", "**run** (courir)"), (r"\*\*shout\*\* \(crier\)", "**talk** (parler)"), (r"\*\*sing\*\* \(chanter\)", "**read** (lire)"),
 (r"\*\*wait\*\* \(attendre\)", "**stop** (s'arrêter)"), (r"\*\*touch\*\* \(toucher\)", "**open** (ouvrir)"), (r"\*\*sit\*\* \(s'asseoir\)", "**get up** (se lever)"),
 (r"\*\*begin\*\* \(commencer\)", "**start** (commencer)"),
 (r"\bDo not touch the book\b", "Do not open the book"), (r"Ne touche pas le livre", "N'ouvre pas le livre"),
 (r"\bDo not touch the glass\b", "Do not drink the water"), (r"Ne touche pas le verre", "Ne bois pas l'eau"),
 (r"\bjumps\b", "runs"), (r"\bjump\b", "run"), (r"\bJump\b", "Run"), (r"Ne saute pas", "Ne cours pas"), (r"\bsaute\b", "cours"),
 (r"\bshouts\b", "talks"), (r"\bshout\b", "talk"), (r"\bShout\b", "Talk"), (r"Ne crie pas", "Ne parle pas"), (r"\bcrie\b", "parle"),
 (r"\bsings\b", "reads"), (r"\bsing\b", "read"), (r"\bSing\b", "Read"), (r"\bsong\b", "book"),
 (r"Chantons cette chanson", "Lisons ce livre"), (r"Chantons", "Lisons"), (r"cette chanson", "ce livre"), (r"une chanson", "un livre"),
 (r"\bPlease wait here\b", "Please stop here"), (r"Attends ici", "Arrête-toi ici"), (r"\bwaits\b", "stops"), (r"\bwait\b", "stop"), (r"\bWait\b", "Stop"),
 (r"\bbegin\b", "start"), (r"\bsit\b", "get up"),
 (r"🎤", "📖"),
]
RX = list(globals().get("RX", [])) + [(r"\btouch the cup\b", "open the box"), (r"Ne touche pas la tasse", "N'ouvre pas la boîte"), (r"\btouch\b", "open"), (r"(?<=\*\*)Sit(?= down)", "Get"), (r"\bSit down\b", "Get up"), (r"\bsit down\b", "get up")]
RECAP_AUTO = True
