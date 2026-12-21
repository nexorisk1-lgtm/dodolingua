# Vocabulaire du parcours A1 (21/12) pour les cours du présent continu (17, 18)
RX_ING = [
 (r"\btake \(prendre\)", "create (créer)"), (r"\btaking \(en train de prendre\)", "creating (en train de créer)"),
 (r"\bTake \(prendre\)", "Create (créer)"), (r"\btakeing\b", "createing"), (r"\btaking\b", "creating"), (r"\btake\b", "create"),
 (r"\bdance\b", "drive"), (r"\bDance\b", "Drive"), (r"\bdancing\b", "driving"), (r"\bdanceing\b", "driveing"), (r"\bDanceing\b", "Driveing"),
 (r"\bdanser\b", "conduire"),
 (r"\bsmile\b", "come"), (r"\bSmile\b", "Come"), (r"\bsmiling\b", "coming"), (r"\bsmileing\b", "comeing"), (r"\bSmileing\b", "Comeing"),
 (r"\bsourire\b", "venir"),
 (r"\bswim\b", "run"), (r"\bSwim\b", "Run"), (r"\bswimming\b", "running"), (r"\bswiming\b", "runing"), (r"\bSwiming\b", "Runing"),
 (r"\bnager\b", "courir"), (r"le m de run", "le n de run"), (r"double le m\b", "double le n"),
 (r"\bsit \(s'asseoir\)", "get up (se lever)"), (r"\bsitting \((?:en train de s'asseoir|être assis)\)", "getting up (en train de se lever)"),
 (r"\bsitting\b", "getting up"), (r"\bsit\b", "get up"),
 (r"\bshop \(faire des courses\)", "stop (s'arrêter)"), (r"\bshopping \(en train de faire des courses\)", "stopping (en train de s'arrêter)"),
 (r"making a cake", "making a box"), (r"makeing a cake", "makeing a box"), (r"make a cake", "make a box"),
 (r"un gâteau", "une boîte"), (r"\bcake\b", "box"), (r"\bgâteau\b", "boîte"),
 (r"Six formes à retenir|Six verbes à retrouver|Six formes à retrouver", "Formes à retenir"),
]

RX_ING += [(r"Pour \*\*retrouver (\w+)\*\*", r"Pour retrouver **\1**")]

def drop_rows(steps):
    """retire les lignes de liste avec des verbes pas encore appris (shop, put, plan)"""
    import re
    for st in steps:
        rs = st['c'].get('rules')
        if rs:
            st['c']['rules'] = [r for r in rs if not re.search(r"\b(shopping|putting|planning)\b", r.get('text_fr', ''))]
    return steps
