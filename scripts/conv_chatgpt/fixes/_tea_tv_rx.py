# Parcours juste à temps (24/12) : TV (V33) et thé / eau (V37) pas encore appris dans G14 à G18 ; finish → watch
RX_TT = [
 (r"\bwatching TV\b", "reading a book"), (r"\bwatches TV\b", "reads a book"), (r"\bwatch TV\b", "read a book"), (r"\bWatch TV\b", "Read a book"),
 (r"\bwatchs TV\b", "reads a book"), (r"\bwatchies TV\b", "readies a book"),
 (r"en train de regarder la télé", "en train de lire un livre"), (r"regarder la télé", "lire un livre"), (r"regardent la télé", "lisent un livre"),
 (r"regardons la télé", "lisons un livre"), (r"regardez la télé", "lisez un livre"), (r"regardes la télé", "lis un livre"), (r"regarde la télé", "lit un livre"),
 (r"\bdrinking (?:tea|water)\b", "eating an apple"), (r"\bdrinks (?:tea|water)\b", "eats an apple"), (r"\bdrink (?:tea|water)\b", "eat an apple"), (r"\bdrinkes (?:tea|water)\b", "eates an apple"),
 (r"en train de boire (?:du thé|de l'eau)", "en train de manger une pomme"), (r"boire (?:du thé|de l'eau)", "manger une pomme"),
 (r"\bboivent (?:du thé|de l'eau)", "mangent une pomme"), (r"\bbuvons (?:du thé|de l'eau)", "mangeons une pomme"), (r"\bbuvez (?:du thé|de l'eau)", "mangez une pomme"),
 (r"\bbois (?:du thé|de l'eau)", "mange une pomme"), (r"\bboit (?:du thé|de l'eau)", "mange une pomme"),
 (r"\bne boit pas de thé\b", "ne mange pas de pomme"), (r"\bne bois pas de thé\b", "ne mange pas de pomme"), (r"\bne boivent pas de thé\b", "ne mangent pas de pomme"),
 (r"\btea\b", "an apple"), (r"\bTV\b", "a book"), (r"📺", "📖"), (r"🍵|☕", "🍎"),
 (r"dev\('finish', 'finir', 'finishes', 'il finit, elle finit'\)", "dev('watch', 'regarder', 'watches', 'il regarde, elle regarde')"),
 (r"\*\*finishes\*\*", "**watches**"), (r"\*\*finish\*\* \(finir\)", "**watch** (regarder)"),
]
