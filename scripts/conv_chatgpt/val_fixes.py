"""Ajustements des cours validés G02-G10 (arbitrage A validé le 24/12) : mots manipulés avant leur leçon
remplacés par des mots déjà appris. La règle, la structure et l'ordre des étapes ne changent pas."""
import json, re, sys

FIX = {
 2: [  # prénom et âge à la place de happy / tired / ready / French
  (r"\bShe is happy\b", "She is nine"), (r"\bShe are happy\b", "She are nine"), (r"\bShe am happy\b", "She am nine"), (r"\bShe happy\b", "She nine"),
  (r"\bHe is happy\b", "He is eleven"), (r"\bHe am happy\b", "He am eleven"), (r"\bHe are happy\b", "He are eleven"),
  (r"\bI am happy\b", "I am ten"), (r"\bYou are happy\b", "You are nine"), (r"\bYou is happy\b", "You is nine"), (r"\bYou am happy\b", "You am nine"),
  (r"\bThey are ready\b", "They are twelve"), (r"\bThey is ready\b", "They is twelve"), (r"\bThey am ready\b", "They am twelve"),
  (r"\bWe are ready\b", "We are ten"), (r"\bWe is ready\b", "We is ten"), (r"\bWe am ready\b", "We am ten"), (r"\bI am ready\b", "I am Lina"),
  (r"\bHe is tired\b", "He is twelve"), (r"\bHe am tired\b", "He am twelve"), (r"\bHe are tired\b", "He are twelve"),
  (r"\bShe is tired\b", "She is eleven"), (r"\bI am tired\b", "I am ten"), (r"\bI is tired\b", "I is ten"), (r"\bI are tired\b", "I are ten"),
  (r"\bI am French\b", "I am Emma"), (r"\bShe is French\b", "She is Emma"), (r"\bHe is French\b", "He is Tom"), (r"\bYou are French\b", "You are Tom"),
  (r"Elle est heureuse", "Elle a neuf ans"), (r"Il est heureux", "Il a onze ans"), (r"Je suis heureux", "J'ai dix ans"), (r"Tu es heureux", "Tu as neuf ans"),
  (r"Ils, ou elles, sont prêts", "Ils, ou elles, ont douze ans"), (r"Nous sommes prêts", "Nous avons dix ans"), (r"Je suis prêt", "Je suis Lina"),
  (r"Il est fatigué", "Il a douze ans"), (r"Elle est fatiguée", "Elle a onze ans"), (r"Je suis fatigué", "J'ai dix ans"),
  (r"Je suis français", "Je suis Emma"), (r"Elle est française", "C'est Emma"), (r"Il est français", "C'est Tom"), (r"Tu es français", "Tu es Tom"),
  (r"\*\*happy\*\* \(heureux, heureuse\)|\*\*happy\*\* \(heureuse\)|\*\*happy\*\* \(heureux\)", "**nine** (neuf ans)"),
  (r"\*\*tired\*\* \(fatigué\)|\*\*tired\*\* \(fatiguée\)", "**twelve** (douze ans)"), (r"\*\*ready\*\* \(prêts?\)", "**ten** (dix ans)"),
  (r"\*\*French\*\* \(français\)|\*\*French\*\* \(française\)", "**Emma** (Emma)"),
  (r"\bhappy\b", "nine"), (r"\btired\b", "twelve"), (r"\bready\b", "ten"), (r"\bFrench\b", "Emma"),
  (r"😊|😄|🙂", "🎂"), (r"😴|🥱", "🎂"), (r"🇫🇷", "🙋"),
 ],
 3: [  # ready → tired (appris juste avant G03)
  (r"\bready\b", "tired"), (r"prêts\b", "fatigués"), (r"prêt\b", "fatigué"), (r"prête\b", "fatiguée"),
 ],
 5: [  # verbes déjà appris (call, see), sans -s de la 3e personne (appris en G14)
  (r"\bHe helps me\b", "They call me"), (r"\bHe helps I\b", "They call I"), (r"\bHe me helps\b", "They me call"),
  (r"Ton père t'aide", "Tes parents t'appellent"), (r"Il m'aide", "Ils m'appellent"),
  (r"\bShe helps us\b", "They call us"), (r"\bShe helps we\b", "They call we"), (r"\bShe us helps\b", "They us call"),
  (r"Une professeure vous aide, ton ami et toi", "Tes amis vous appellent, ton ami et toi"), (r"Elle nous aide", "Ils nous appellent"),
  (r"\bShe greets us\b", "We see them"), (r"Elle nous salue", "Nous les voyons"),
  (r"\bI understand you\b", "I see you"), (r"Je te comprends", "Je te vois"),
  (r"\bI love her\b", "I see her"), (r"Je l'aime \(une femme\)", "Je la vois (une femme)"),
  (r"\bWe need it\b", "We see it"), (r"\bI need it\b", "I see it"), (r"Nous en avons besoin \(de la chose\)", "Nous le voyons (la chose)"), (r"J'en ai besoin \(un téléphone\)", "Je le vois (un téléphone)"),
  (r"\bI help them\b", "I call them"), (r"Je les aide", "Je les appelle"),
  (r"\bI help her\b", "I call her"), (r"Je l'aide \(une femme\)", "Je l'appelle (une femme)"), (r"Je l'aide", "Je l'appelle"),
  (r"\*\*help\*\* \(aider\)", "**call** (appeler)"), (r"\*\*greet\*\* \(saluer\)", "**see** (voir)"),
  (r"\bhelps\b", "calls"), (r"\bhelp\b", "call"), (r"\bgreets\b", "sees"),
 ],
 6: [  # objets déjà appris ; car reste (V19 avancée juste avant G06)
  (r"\bOur houses\b", "Our bags"), (r"\bOur house\b", "Our bag"), (r"\bTheir house\b", "Their bag"), (r"\bThem house\b", "Them bag"),
  (r"Nos maisons", "Nos sacs"), (r"Notre maison", "Notre sac"), (r"la maison de tes voisins", "le sac de tes voisins"), (r"la maison de ta famille", "le sac de ta famille"),
  (r"\bMy shoes\b", "My pens"), (r"Mes chaussures", "Mes stylos"), (r"\bHis coat\b", "His phone"), (r"Son manteau, à lui", "Son téléphone, à lui"),
  (r"\bHer glasses\b", "Her keys"), (r"Ses lunettes, à elle", "Ses clés, à elle"),
  (r"\bIts engine\b", "Its key"), (r"Son moteur, à la voiture", "Sa clé, à la voiture"),
  (r"\bTheir suitcases\b", "Their bags"), (r"Leurs valises", "Leurs sacs"),
  (r"\bYour jacket\b", "Your pen"), (r"\bYou jacket\b", "You pen"), (r"\bMy jacket\b", "My pen"), (r"la veste de ton ami", "le stylo de ton ami"),
  (r"\bHis shoes\b", "His keys"), (r"\bHim shoes\b", "Him keys"), (r"\bHe shoes\b", "He keys"), (r"des chaussures de ton oncle", "des clés de ton oncle"),
  (r"\bIts wheel\b", "Its colour"), (r"\bIt wheel\b", "It colour"), (r"\bHer wheel\b", "Her colour"), (r"la roue d'un vélo", "la couleur d'un vélo"),
  (r"\bhouses\b", "bags"), (r"\bhouse\b", "bag"), (r"\bmaison\b", "sac"), (r"🏠", "👜"), (r"👟", "🖊️"), (r"🧥", "📱"), (r"👓", "🔑"), (r"🧳", "👜"),
 ],
 7: [
  (r"\bThe suitcases are\b", "The bags are"), (r"\bThe theirs suitcases are\b", "The theirs bags are"), (r"Les valises sont à tes amis", "Les sacs sont à tes amis"),
  (r"\bThis coat is his\b", "This phone is his"), (r"Ce manteau est à lui", "Ce téléphone est à lui"),
  (r"\bThe shoes (are|is)\b", r"The pens \1"), (r"Tu reconnais tes chaussures", "Tu reconnais tes stylos"),
  (r"\bThis jacket (is|are)\b", r"This pen \1"), (r"Tu rends sa veste à une amie", "Tu rends son stylo à une amie"),
  (r"\bsuitcases\b", "bags"), (r"\bcoat\b", "phone"), (r"\bshoes\b", "pens"), (r"\bjacket\b", "pen"),
  (r"\bvalises\b", "sacs"), (r"\bmanteau\b", "téléphone"), (r"\bchaussures\b", "stylos"), (r"\bveste\b", "stylo"),
  (r"🧳", "👜"), (r"🧥", "📱"), (r"👟", "🖊️"),
 ],
 8: [  # a / an avec des mots déjà appris
  (r"\bIt is ((?:an? )?)eye\b", r"He is \1uncle"), (r"C'est un œil", "C'est un oncle"),
  (r"\bIt is ((?:an? )?)arm\b", r"She is \1aunt"), (r"C'est un bras", "C'est une tante"),
  (r"\bIt is ((?:an? )?)umbrella\b", r"It is \1old phone"), (r"C'est un parapluie", "C'est un vieux téléphone"),
  (r"\bIt is ((?:an? )?)elephant\b", r"It is \1old car"), (r"C'est un éléphant", "C'est une vieille voiture"),
  (r"\bapple\b", "oven"), (r"C'est une pomme", "C'est un four"), (r"une pomme", "un four"),
  (r"\begg\b", "address"), (r"C'est un œuf", "C'est une adresse"), (r"un œuf", "une adresse"),
  (r"\bactor\b", "engineer"), (r"Il est acteur", "Il est ingénieur"), (r"\bartist\b", "engineer"), (r"Il est artiste", "Il est ingénieur"),
  (r"\bcake\b", "cup"), (r"C'est un gâteau", "C'est une tasse"),
  (r"\bMy dad is a cook\b", "My brother is a teacher"), (r"Mon papa est cuisinier", "Mon frère est professeur"),
  (r"\bfarmer\b", "doctor"), (r"Il est agriculteur", "Il est médecin"), (r"\bdentist\b", "nurse"), (r"Ma sœur est dentiste", "Ma sœur est infirmière"),
  (r"\bumbrella\b", "old phone"), (r"\belephant\b", "old car"), (r"\beye\b", "uncle"), (r"\barm\b", "aunt"),
  (r"🍎", "♨️"), (r"🥚", "🏠"), (r"☂️", "📱"), (r"🐘", "🚗"), (r"🎨", "👷"), (r"🎭", "👷"), (r"🎂|🍰", "☕"), (r"👨‍🍳", "👨‍🏫"), (r"👁️", "👨"), (r"💪", "👩"), (r"👨‍🌾", "👨‍⚕️"), (r"🦷", "👩‍⚕️"),
 ],
 9: [  # sun, sky, moon gardés (choses uniques), présentés avec image et voix ; le reste remplacé
  (r"\bThe dog is big\b", "The bag is big"), (r"\bA dog is big\b", "A bag is big"), (r"Le chien est gros", "Le sac est gros"), (r"\bThe dog is here\b", "The bag is here"), (r"Le chien est ici", "Le sac est ici"),
  (r"\bThe cat is (black|small)\b", r"The phone is \1"), (r"\bA cat is small\b", "A phone is small"), (r"\bIt is the cat\b", "It is the phone"),
  (r"Le chat est noir", "Le téléphone est noir"), (r"Le chat est petit", "Le téléphone est petit"), (r"ce chat, c'est un chat", "ce téléphone, c'est un téléphone"), (r"ce chat", "ce téléphone"),
  (r"\bapple\b", "oven"), (r"une pomme", "un four"), (r"C'est une pomme", "C'est un four"), (r"\begg\b", "oven"), (r"C'est un œuf", "C'est un four"),
  (r"\b(A door|The door|Door) is open\b", r"\1 is red"), (r"La porte de ta maison est ouverte", "La porte de ta maison est rouge"),
  (r"\b(A sea|The sea) (is|are) blue\b", r"\1 \2 blue"), (r"\bsea\b", "car"), (r"La mer est bleue", "La voiture est bleue"),
  (r"\bThe moon is round\b", "The moon is white"), (r"La lune est ronde", "La lune est blanche"), (r"\bround\b", "white"),
  (r"\bdogs\b", "bags"), (r"\bdog\b", "bag"), (r"\bcat\b", "phone"), (r"\bchien\b", "sac"), (r"\bchat\b", "téléphone"),
  (r"🐶|🐕", "👜"), (r"🐱|🐈", "📱"), (r"🍎", "♨️"), (r"🥚", "♨️"), (r"🌊", "🚗"),
 ],
 10: [
  (r"\b(This|That) tree (is )?tall\b", lambda m: f"{m.group(1)} car {m.group(2) or ''}big"), (r"Cet arbre-là est grand", "Cette voiture-là est grande"),
  (r"\bThis is tea hot\b", "This is cup hot"), (r"\b(This|That) tea is hot\b", r"\1 cup is hot"), (r"Ce thé-ci est chaud\. Tu tiens la tasse", "Cette tasse-ci est chaude. Tu la tiens"),
  (r"\bThis is my dad\b", "This is my brother"), (r"Voici mon papa", "Voici mon frère"),
  (r"\b(This|That) shoe (is|are) red\b", r"\1 pen \2 red"), (r"Cette chaussure-ci est rouge\. Elle est près de toi", "Ce stylo-ci est rouge. Il est près de toi"),
  (r"\btree\b", "car"), (r"\btea\b", "cup"), (r"\bdad\b", "brother"), (r"\bshoe\b", "pen"), (r"🌳", "🚗"), (r"🍵", "☕"), (r"👟", "🖊️"),
 ],
}

def walk(o, fn):
    if isinstance(o, dict): return {k: walk(v, fn) for k, v in o.items()}
    if isinstance(o, list): return [walk(v, fn) for v in o]
    if isinstance(o, str): return fn(o)
    return o

def apply(n):
    st = json.load(open(f'out/val_{n}.json'))
    def fn(s):
        for a, b in FIX.get(n, []):
            s = re.sub(a, b, s)
        return s
    new = [{'type': x['type'], 'c': walk(x['c'], fn)} for x in st]
    json.dump(new, open(f'out/val_{n}_new.json', 'w'), ensure_ascii=False)
    return st, new

if __name__ == '__main__':
    for n in [int(a) for a in sys.argv[1:]]:
        old, new = apply(n)
        ch = sum(1 for a, b in zip(old, new) if a != b)
        print(n, ch, 'étapes modifiées')
