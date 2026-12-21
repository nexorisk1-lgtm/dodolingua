# Règles de rédaction appliquées à TOUS les cours (retours de Raïssa)
RX_COMMON = [
 (r"\(ne… pas", "(ne pas"), (r"\(ce…-là, plus loin\)", "(cela, plus loin)"), (r"\(ce…-ci, près de toi\)", "(ceci, près de toi)"),
 (r"Utilise « ça »\.", "Utilise **it** (il ou elle)."), (r"\*\*verbes réguliers\*\*", "++verbes réguliers++"),
 (r"« il », « elle » ou « ça »", "« il » ou « elle »"), (r"\bde lui, d'elle, ou de ça\b", "de lui, ou d'elle"),
 (r"\(ne… pas\)", "(ne pas)"), (r"\btelevision\b", "TV"), (r"\bTelevision\b", "TV"),
 (r"\*\*([Ee]xemple), ", r"\1, **"),
 # traductions des démonstratifs, comme le cours 11 validé (21/12) : pas de « … », those = ces, là-bas
 (r"\(ces…-ci\)|\(ces\.\.\.-ci\)", "(ces-ci)"),
 (r"\(ces…-là\)|\(ces\.\.\.-là\)|\(ces-là\)", "(ces, là-bas)"),
 (r"\(ce…-ci\)|\(cet…-ci\)|\(cette…-ci\)", "(ceci)"),
 (r"\(ce…-là\)|\(cet…-là\)|\(cette…-là\)", "(cela)"),
 (r"^ces…-ci$", "ces-ci"), (r"^ces…-là$|^ces-là$", "ces, là-bas"), (r"^ce…-ci$|^cet…-ci$|^cette…-ci$", "ceci"), (r"^ce…-là$|^cet…-là$|^cette…-là$", "cela"),
 (r"\b([Cc]es [a-zàâçéèêëîïôûù]+)-là\b", r"\1 là-bas"),
 (r"\b(Ce sont (?:des|mes|tes|ses|nos|vos|leurs) [^,.()]{1,30}), ici\b", r"\1, près de toi"),
 (r"\b(ce sont (?:des|mes|tes|ses|nos|vos|leurs) [^,.()]{1,30}), ici\b", r"\1, près de toi"),
 (r"\(ça, avec le verbe \*\*to be\*\*\)", "(il est, elle est, pour une chose ou un animal)"),
 (r"\bde lui, d'elle, ou de ça\b", "de lui, ou d'elle"),
 (r"(?<!\*)\bit \(ça\)", "**it** (il ou elle, pour une chose ou un animal)"),
 (r"\bto \*\*(\w+)\*\*", r"**to \1**"),
 (r"\*\*have\*\* \(ai\)", "**have** (j'ai)"),
 (r"\bchez soi\b", 'chez toi'),
 (r"(?<!\*)\b(Do|do) et (Does|does)\b", r"**\1** et **\2**"),
 (r"\*\*it\*\* \(ça\)", "**it** (il ou elle, pour une chose ou un animal)"),
 (r"\*\*It\*\* \(ça\)", "**It** (il ou elle, pour une chose ou un animal)"),
 (r",? (?:la|qui est la) marque de l'infinitif(?: dans \*\*to \w+\*\* \([^)]*\))?", ''),
 (r"\bl'infinitif\b", 'la forme du dictionnaire'),
 (r"\binfinitif\b", 'forme du dictionnaire'),
 (r"\b(?:dans |s'utilise dans |de )?la phrase affirmative\b", 'dans la phrase sans **not**'),
 (r"\bphrase affirmative\b", 'phrase sans **not**'),
 (r"\bNot marque la négation", "**Not** (pas) marque la négation"),
 (r"\bsans to\b", 'sans **to**'),
 (r"(?<!\*)\bDo et does\b", '**Do** et **does**'),
 (r"dans dans la phrase", 'dans la phrase'),
 (r"\b(?:à |de )?la troisième personne du singulier\b", 'avec **he**, **she**, **it**, ou un prénom'),
 (r"\btroisième personne du singulier\b", 'avec **he**, **she**, **it**, ou un prénom'),
]

VERBS3 = ['works', 'drinks', 'plays', 'watches', 'studies', 'goes', 'eats', 'reads', 'sleeps', 'teaches', 'washes', 'likes',
          'loves', 'cooks', 'walks', 'runs', 'swims', 'sings', 'dances', 'writes', 'draws', 'speaks', 'lives', 'wants', 'needs',
          'makes', 'takes', 'gets', 'says', 'sees', 'comes', 'opens', 'closes', 'helps', 'waits', 'listens', 'catches', 'fixes',
          'cries', 'tries', 'carries', 'tidies', 'does', 'has', 'jumps', 'knows', 'buys', 'finishes', 'starts', 'stops']
import re as _re
def _v3(m):
    w, fr = m.group(1), m.group(2)
    if ' ' in fr or fr.startswith(('il ', 'elle ')) or w.lower() not in VERBS3:
        return m.group(0)
    return f"**{w}** (il {fr}, elle {fr})" if not fr[0] in 'aeiouéèêh' else f"**{w}** (il {fr}, elle {fr})"
RX_COMMON.append((r"\*\*([A-Za-z]+)\*\* \(([a-zéèêàùç']+)\)", _v3))
