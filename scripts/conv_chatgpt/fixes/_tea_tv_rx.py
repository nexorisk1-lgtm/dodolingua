# Parcours juste à temps (24/12) : TV (V33) et thé / eau (V37) pas encore appris dans G14 à G18 ; finish → watch
RX_TT = [
 (r"\bwatching TV\b", "watching the birds"), (r"\bwatches TV\b", "watches the birds"), (r"\bwatch TV\b", "watch the birds"), (r"\bWatch TV\b", "Watch the birds"),
 (r"\bwatchs TV\b", "watchs the birds"), (r"\bwatchies TV\b", "watchies the birds"),
 (r"\bla télé\b", "les oiseaux"), (r"\bLa télé\b", "Les oiseaux"),
 (r"\bdrinking (?:tea|water)\b", "eating an apple"), (r"\bdrinks (?:tea|water)\b", "eats an apple"), (r"\bdrink (?:tea|water)\b", "eat an apple"), (r"\bdrinkes (?:tea|water)\b", "eates an apple"),
 (r"en train de boire (?:du thé|de l'eau)", "en train de manger une pomme"), (r"boire (?:du thé|de l'eau)", "manger une pomme"),
 (r"\bboivent (?:du thé|de l'eau)", "mangent une pomme"), (r"\bbuvons (?:du thé|de l'eau)", "mangeons une pomme"), (r"\bbuvez (?:du thé|de l'eau)", "mangez une pomme"),
 (r"\bbois (?:du thé|de l'eau)", "mange une pomme"), (r"\bboit (?:du thé|de l'eau)", "mange une pomme"),
 (r"\bne boit pas de thé\b", "ne mange pas de pomme"), (r"\bne bois pas de thé\b", "ne mange pas de pomme"), (r"\bne boivent pas de thé\b", "ne mangent pas de pomme"),
 (r"\btea\b", "an apple"), (r"\bTV\b", "the birds"), (r"📺", "🐦"), (r"🍵|☕", "🍎"),
 (r"dev\('finish', 'finir', 'finishes', 'il finit, elle finit'\)", "dev('watch', 'regarder', 'watches', 'il regarde, elle regarde')"),
 (r"\*\*finishes\*\*", "**watches**"), (r"\*\*finish\*\* \(finir\)", "**watch** (regarder)"),
]

# 25/12 : thé pas encore appris → « eat an apple » ; le verbe drink devient eat partout dans le cours pour rester d'accord avec la phrase.
# TV pas encore appris → « the birds » : on garde watch (utile pour la règle -es).
RX_TT = [
 (r"Boire du thé", "Manger une pomme"), (r"boire du thé", "manger une pomme"), (r"Fais semblant de boire", "Fais semblant de manger"), (r"Emma boire", "Emma manger"),
] + RX_TT + [
 (r"\bdrinking\b", "eating"), (r"\bDrinking\b", "Eating"), (r"\bdrinks\b", "eats"), (r"\bDrinks\b", "Eats"), (r"\bdrink\b", "eat"), (r"\bDrink\b", "Eat"),
 (r"en train de boire", "en train de manger"), (r"\bil boit, elle boit\b", "il mange, elle mange"), (r"« bois » devient « buvons »", "« mange » devient « mangeons »"),
 (r"\bJe bois\b", "Je mange"), (r"\bje bois\b", "je mange"), (r"\bElle boit\b", "Elle mange"), (r"\bIl boit\b", "Il mange"), (r"\bboit\b", "mange"), (r"\bbois\b", "mange"),
 (r"\bbuvons\b", "mangeons"), (r"\bboivent\b", "mangent"), (r"\bbuvez\b", "mangez"), (r"\bBoire\b", "Manger"), (r"\bboire\b", "manger"),
]
