# Checklist qualité — cours DodoLingua (tous niveaux : A1, A2, B1…)

Construite à partir des retours de Raïssa (14 et 15/12/2026). À passer AVANT de livrer un cours ou un lot :
par le vérificateur automatique (`check_course.py`) + par un testeur « contrôleur » + par Claude.
Un seul point rouge = le cours ne part pas.

## A. Voix (vaut pour toute l'appli — réglé dans `cleanForSpeech`, à revérifier à l'oreille)
- [ ] Aucun mot anglais tout en MAJUSCULES dans les textes (la voix épelle « W-H-O »). Écrire « Who is ».
- [ ] Aucune lettre seule lue « S majuscule » : écrire « un s ».
- [ ] Ponctuation jamais lue (parenthèses, virgules, points) ; une PAUSE autour des parenthèses et avant chaque « ou »
      (sinon « il ou elle » devient « ils ou elle »). Dans les textes : « il, ou elle », « tu, ou vous ».
- [ ] Jamais le mot « Flashcard » ; consignes courtes dites une seule fois : « À toi ! », « Touche le micro. ».
- [ ] Phrase à répéter : le français UNE fois, AVANT l'anglais ; jamais re-dit après l'anglais.
- [ ] Options en français lues avec la voix française (elles contiennent il/elle/les/des/un… ou un accent).

## B. Contenu
- [ ] Anglais britannique, naturel ; traductions justes ; genres variés (il / elle).
- [ ] Tableaux complets : toutes les personnes (I, you, he, she, it, we, they) ; « Who am I? » avec is/are ;
      them = eux, elles, ils ; dire ce qui ne change pas (« you et it ne changent pas »).
- [ ] Règle du s : « on ajoute **toujours** un s » avec he, she, it.
- [ ] Forme courte (we aren't, I'm…) jamais dans l'étape qui enseigne la forme longue ; seulement après « En raccourci ».
- [ ] Une liste de mots n'est pas une formule : « La liste » / « Il y a : », sans exemple (ou titre « À ne pas confondre avec … »).
- [ ] Notion utilisée seulement après le cours qui l'enseigne. Pas de doublon d'exercice (mêmes sujets, même phrase).
- [ ] Chaque QCM : une seule bonne réponse, des mauvaises plausibles, une explication courte (dite ET affichée), puis « Essaie encore ! ».
- [ ] (16/12) Le « Pourquoi ? » correspond À LA RÉPONSE CHOISIE, jamais une phrase générique : « Il manque **not** », « Avec **she**, on dit **is**, pas **are** », « Ici on dit **Who**, pas **What** (who = qui, une personne) », « Dans une question, **is** avant le sujet ». Automatique (`diagnoseEnglish`) ; si un cas n'est pas couvert, mettre un `explanation_fr` sur l'option.
- [ ] (16/12) Puzzle : une phrase incomplète (ex. « I am tired » au lieu de « I am not tired ») est corrigée aussi, avec ce qui manque.
- [ ] (16/12) Exemples : chaque forme montre toutes les personnes concernées (is not → he, **she**, it ; are not → **you**, we, they).
- [ ] (16/12) Pluriel toujours précisé : they = « ils, ou elles » ; « Au pluriel (**you**, **we**, **they**) et avec **I** (je) ».
- [ ] (16/12) Présenter une forme en 2 temps : « on commence par **Who am**. Avec le sujet, ça donne : **Who am I?** (Qui suis-je ?) ».
- [ ] (16/12) Rien n'est dit deux fois : la phrase d'intro ne répète pas la règle qui se déplie (sinon : intro = titre seul).
- [ ] Structure des explications : FORMAT VALIDÉ PAR RAÏSSA = celui du cours « Dire qui on est » (version initiale, 43 étapes) — ne pas en changer la forme sans son accord.

## C. Parcours non-lecteur (test en voix simulée, cours entier)
- [ ] Tout est dit ; rien n'attend un bouton écrit ; on sait où regarder (surbrillance qui suit la voix, lignes pas encore lues estompées).
- [ ] Toucher un élément pendant la lecture : on l'entend, puis la lecture reprend et la page avance seule.
- [ ] QCM : toucher = choisir et valider. Phrase à construire : validée dès que le NOMBRE DE MOTS est atteint (même fausse) ;
      1re erreur « Essaie encore ! », 2e erreur on continue.
- [ ] Micro : s'ouvre seul après « À toi ! » (bip), se ferme seul ; on réécoute SA voix ; Dodo dit « Bravo » ou « Presque » ;
      ✅ vert si juste, ❌ orange si faux ; 2 essais.
- [ ] Fin de leçon : Dodo + confettis ; « Le bouton bleu : la leçon suivante. Le bouton gris : refaire la leçon. »

## D. Affichage (iPhone)
- [ ] Tableaux : la traduction française a de la place (pas une colonne d'un mot par ligne).
- [ ] Cibles ≥ 44 px ; rien ne déborde à droite.

## E. Méthode
- [ ] Ne toucher QUE ce que Raïssa a demandé ; jamais remplacer un cours sans son « oui ».
- [ ] Nouvelle version = brouillon `draft_…` + bouton « 🆕 Nouvelle version à vérifier » ; l'ancienne n'est jamais effacée.

## F. Retours du 16/12 soir (cours 1)
- [ ] Aucun émoji lu ; « Je. » jamais lu « jeudi ».
- [ ] Voix d'intro = titre de l'écran.
- [ ] Mot seul : « On dit X pour y » (aussi après « La bonne réponse est : »).
- [ ] Découverte de mots : pavés empilés, un par mot.
- [ ] Répétition : un mot ou une phrase par exercice.
- [ ] they = « ils, ou elles, au pluriel ».
- [ ] « Dis-le en anglais » : charte des cours validés, rien dit deux fois.
- [ ] Simulation écrite de la voix + relecture non-lecteur AVANT livraison.


## G. Retours du 17/12 (voir compétence §12)
- [ ] « ça donne : » s'arrête aux deux points, l'exemple suit.
- [ ] Formule de question : « mot interrogatif ».
- [ ] Règle « … : » + mot seul : pas de « pour dire » dans le texte, la voix le dit.
- [ ] ❌ des erreurs fréquentes : « C'est une erreur. »
- [ ] Terme de grammaire nommé une fois dans « Bienvenue ».
- [ ] Traductions exactes (mine = le mien ; its = objet ou animal inconnu ; their = leur, ou leurs).

## H. Retours du 20/12
- [ ] Toute phrase anglaise est dite par la voix anglaise (écouter les « Erreur fréquente »).
- [ ] Singulier / pluriel : un exemple par pavé, étiquettes « Une seule chose » / « Plusieurs choses ».
- [ ] « devant un nom » / « seul, sans nom après » (pas « avec / sans la chose »).
- [ ] Chaque « Pourquoi ? » nomme le rôle du mot (sujet, pronom complément, adjectif possessif…).
- [ ] Choix séparés par « ou », jamais « puis ».
- [ ] Pas de 3e groupe inventé pour allonger : un cours peut être plus court.

## I. Retours du 20/12 soir (pluriels, démonstratifs) — voir compétence §18
- [ ] Récap singulier/pluriel : « dog au singulier devient dogs au pluriel, ça veut dire chien » (jamais « chien, chiens »).
- [ ] Formule : « verbe to be », jamais « verbe are ».
- [ ] Bienvenue : jamais « puis » dans la liste des formes, quelle que soit la tournure.
- [ ] « pour présenter une seule chose / plusieurs choses ».
- [ ] Aucune explication avec une règle non apprise ; exception = renvoi au cours qui la traite.
- [ ] « Par cœur » = liste des mots donnée.
- [ ] Puzzles et QCM : le « Pourquoi » donne toujours la raison.

## J. Retours de Raïssa du 21/12 (test du cours 11, à appliquer à tous les cours)
- [ ] Français irréprochable : majuscule en début de phrase et après un point, y compris dans les formules (« Démonstratif », « Nom au pluriel », « Verbe **to be** au pluriel », « Information ») ; le point vient APRÈS la parenthèse : « **These are books** (ce sont des livres). »
- [ ] Jamais de « … » dans une traduction : **these** (ces-ci, près de toi), **those** (ces-là, loin de toi).
- [ ] Texte aéré : une forme par ligne dans Bienvenue (« Première forme : … »), retour à la ligne plutôt qu'un gros pavé.
- [ ] Découverte : les étapes dans l'ordre (« on met **these**, puis le nom, puis le pluriel du verbe **to be**, **are** »), puis à la ligne « Avec la structure complète, ça donne : » et 2 exemples.
- [ ] Pas de liste « mots à retenir » sans raison : une liste doit éclaircir (mots par cœur, exceptions), sinon on l'enlève.
- [ ] Voix des écrans Structure : « Voici la structure de **these** avec un nom », jamais « Voici la structure. » seul.
- [ ] Erreurs fréquentes : la phrase fausse, « C'est une erreur. », « Pourquoi ? » puis une explication qui a du sens ; pas de « Sens voulu ».
- [ ] « Pourquoi ? » : on ne répète pas le mot choisi en tête (« **is** : … ») ; on commence directement par la raison, complète (« Ici, on utilise **these** parce que les pommes sont près de toi »).
- [ ] Attention : un seul losange par pavé (titre du pavé, puis les lignes).
- [ ] Exercices : des mots variés (pas toujours book, cup, pen) ; QCM pas trop nombreux (environ 10) ; au moins 2 exercices de prononciation par forme.
- [ ] Une forme = une seule structure. Si les formes 1 et 2 sont « démonstratif + nom », leurs exemples, répétitions et formules n'ont QUE le groupe nom (**These apples**), avec « Par exemple : ».
- [ ] Bienvenue, pavé des structures : une structure par ligne, une ligne par forme.
- [ ] Astuce d'une forme : elle reste dans la structure de cette forme. Un exemple d'une autre structure (ex. **These dogs are big**) va dans la forme qui l'enseigne.
- [ ] Toute structure utilisée dans les exercices (QCM, puzzle, quiz, dialogue) est enseignée comme une forme avant, avec sa formule. Sinon on ajoute la forme (ex. 4e forme « décrire » : démonstratif + nom + **are** + information).
- [ ] Explications des QCM légères : pas de glose ajoutée en double (« these : le démonstratif… », « are va avec you… »).
- [ ] Traductions naturelles qui montrent la distance : **those** = « ces, là-bas » (ces chiens là-bas), pas « ces chiens-là ».
- [ ] Vocabulaire : seulement des mots déjà appris AVANT ce cours dans le parcours A1 (`docs/PARCOURS_A1_chatgpt_v2.md`), en priorité la liste « mots à réutiliser » du cours. Pas de pluriel irrégulier (fish, strawberries…) avant le cours qui l'enseigne.
- [ ] Fin de cours comme les cours validés : puzzles → mini-dialogue → « Dis la phrase en anglais » (une par forme, près ET loin) → 4 « Quiz éclair » → bilan.
- [ ] Mots comme fat, thin, stupid, ugly : on les garde (utiles pour comprendre), mais dans les exercices on les met sur des objets ou des animaux, jamais pour se moquer d'une personne.
- [ ] Bienvenue : chaque mot anglais d'une forme a sa traduction (**These are** (ce sont, près de toi)) ; quand une forme marche avec these ET those, un exemple de chaque, à la ligne après « Par exemple : ».
- [ ] Structure d'une forme qui marche avec these ET those : la formule, puis DEUX exemples décomposés, chacun avec ses cases colorées (démonstratif, verbe, nom…) : « Exemple avec these » puis « Exemple avec those » (champ « Autre exemple » du convertisseur, qui construit `examples`).
- [ ] Récap : une ligne par forme (pas deux formes regroupées), et la règle à retenir en 💡 astuce, pas en losange.
- [ ] « Dis la phrase en anglais » : au moins une phrase par forme ; these ET those pour les formes qui ont les deux.
- [ ] Images : animaux entiers (🐈 🐕 🐁 🐇 🐖 🐄 🐎), jamais une tête seule (🐱 ressemblait à un rat) ; pas d'émoji trompeur (🍽️ pour « table ») : changer de mot si besoin.
- [ ] this = ceci, that = cela au singulier (comme le cours 10) ; those = « ces, là-bas » au pluriel.

## K. Parcours « juste à temps » (validé par Raïssa le 24/12)
- [ ] Vocabulaire contrôlé sur l'ordre du parcours consolidé (`docs/PARCOURS_A1_juste_a_temps.md`, outil `scripts/conv_chatgpt/check_new.py`), pas sur les numéros des leçons.
- [ ] Un mot pas encore appris : d'abord chercher un mot déjà appris. S'il n'y en a pas et que le mot est connu de tous (the sun, the moon, the sky), on le garde avec son image et sa traduction dans l'écran prévu par la maquette ; il sera révisé dans sa leçon. Jamais d'écran ajouté hors maquette (Raïssa, 24/12).
- [ ] Quelques mots anciens (↩️, au moins 2 unités plus tôt) reviennent volontairement, dans un QCM ou un puzzle où l'élève doit les retrouver.
- [ ] Une notion pas encore apprise peut être entendue et reconnue, jamais produite (ex. because en G33, produit à partir de G56).
- [ ] Pas de question au présent continu avant son cours : habitude = question avec Do ; action en cours = image + consigne orale « Dis ce que tu fais maintenant. »
- [ ] Pas de -s de la 3e personne produit avant G14.
- [ ] Cours validés : on garde la règle et la structure, mais on peut ajuster une phrase ou un exercice si le parcours le justifie, avec l'accord de Raïssa.
- [ ] Bienvenue : chaque mot anglais en gras a sa traduction entre parenthèses à sa première apparition dans le pavé, y compris **to be** (être), **is** (est), **are** (sont) dans la structure (rappel de Raïssa, 24/12). Contrôle automatique : BIENVENUE_TRAD.
- [ ] « Attention : ne pas confondre » et astuces 💡 : chaque mot anglais comparé a sa traduction (**a** (un, une), **the** (le, la, ou les)…), sinon on ne sait pas ce qu'on ne doit pas confondre (Raïssa, 24/12).
- [ ] Images : la lune en croissant 🌙 (la pleine lune 🌕 ressemble au soleil).
- [ ] Lune : dessin `/img/lune.svg` (croissant blanc sur ciel de nuit) via `media.image`, pas d'émoji (Raïssa, 24/12).
- [ ] Quand on remplace un mot dans un cours (25/12) : le changer PARTOUT dans le cours — phrase anglaise, traduction, morceaux du puzzle, mots à décortiquer et leur sens, explications, astuces, accords en français (le/la, un/une, il/elle, « du » et pas « de le »), et la lettre citée (« **oven** commence par une voyelle, o »). Contrôle automatique : `scripts/qc_cours.py` (MORCEAUX_PHRASE, QCM_PHRASE, LETTRE).
- [ ] Si le nouveau mot casse la règle enseignée (ex. watch → read perd le « -es »), garder le verbe et changer seulement l'objet (watch TV → watch the birds).

## L. Modèle « Bienvenue » (Raïssa, 26/12) — modèle de référence : `scripts/conv_chatgpt/bienvenue_v2.py`
- [ ] Pavé 1 : dire directement ce qu'on apprend DANS CE COURS (pas un rappel général) ; la règle générale ; le nom scolaire (« En classe, on appelle ça… ») ; les exceptions annoncées et renvoyées au cours qui les traite (nom du cours entre « »).
- [ ] Pavé 2 : « Il y a N formes : » puis une ligne par forme, nommée « Première forme… », « Deuxième forme… », « Troisième forme… »… ; pour chaque forme : quand on l'utilise (ex. « pour les noms qui finissent par… ») + « Par exemple : » sur sa propre ligne. Une seule forme → on le dit.
- [ ] Pavé 3 : la structure, bloc par bloc (« le sujet, puis…, puis… ») ; chaque nom scolaire de la formule expliqué avec un exemple (**these** ou **those** = les ++démonstratifs++) ; une phrase d'exemple traduite.
- [ ] Exemples de Bienvenue pris dans le cours (vocabulaire déjà appris), chaque mot anglais traduit.
- [ ] Après un changement de mot par règle automatique (swim → walk, shout → talk…) : vérifier aussi la traduction française (« We did not walk » ≠ « Nous n'avons pas nagé »).

## M. Retours du 26/12 (2e partie) — appliqués par `scripts/conv_chatgpt/post26.py`
- [ ] Bienvenue pavé 2 commence par « Pour <objectif>, il existe N formes : ». Les exceptions vont dans une ligne « 💡 Astuce : … Tu les verras dans le cours « Nom du cours ». » (jamais « prochain cours » : l'ordre peut changer).
- [ ] « voyelle » et « consonne » toujours avec des exemples de lettres : voyelle (a, e, i, o, u), consonne (b, c, d, f, l…).
- [ ] Le verbe to be est toujours nommé : « le verbe **to be** (être) au singulier, **is** (est) » / « au pluriel, **are** (sont) ».
- [ ] Exemples de pluriel : « **book** (livre) au singulier devient **books** (livres) au pluriel ».
- [ ] Voix off d'une forme : « Voyons maintenant la deuxième forme : <titre de la forme>. » Voix off d'un écran Attention : elle annonce le sujet (« Attention : … »).
- [ ] Image d'une phrase au pluriel : plusieurs images (📦📦📦), jamais une seule.
- [ ] Listes (mots à apprendre par cœur…) : un élément par ligne, avec un tiret ; chaque liste avec sa forme, jamais mélangée.
- [ ] Erreurs fréquentes : tout mot anglais, même faux (**mans**, **sheeps**), en gras pour être lu par la voix anglaise.
- [ ] Écran « Attention » à deux blocs : le losange 🔹 seulement sur le titre de chaque bloc ; la règle expliquée (« en général, on ajoute -s »), jamais « on applique une règle connue ».
- [ ] Majuscule au début de chaque pavé. Mot français lu de travers par la voix (« bus ») : utiliser un synonyme (« autobus »).
- [ ] Puzzle : si plusieurs morceaux sont faux, une explication par erreur (code v10.77).
- [ ] (26/12) Structure : ne pas laisser croire qu'un mot est obligatoire (ex. pluriel ≠ these/those). Formule générale (« petit mot devant le nom, si besoin ») et exemples variés (these/those, the, my, rien).
- [ ] (26/12) Bienvenue pavé 2 : un tiret devant chaque forme (« - Première forme… »). Pavé 3 court : nommer les mots (++démonstratif++, ++article défini++, ++adjectif possessif++) au lieu de « petit mot », pas de « En classe » ajouté, une astuce 💡 pour le cas général. Formules : jamais « petit mot », toujours le nom grammatical.
- [ ] (26/12) Jamais « … » ni « etc. » dans un texte lu à voix haute : consonne = « (toutes les lettres sauf a, e, i, o, u) ». Règle du y : « les noms qui finissent par un y, avec une consonne juste avant ». Exceptions renvoyées à un cours : « Attention : … » (pas « Astuce »). Un seul article défini au pluriel : « l'article défini the (les) ».
- [ ] (26/12) Formule : nommer chaque bloc, y compris le verbe (« Verbe to be au pluriel » + « Information »), jamais « Suite de la phrase ». Pas de « si besoin » (trop complexe) : écrire « …, ou rien ».
- [ ] (26/12) Structure d'une notion avec déterminant : 4 exemples par forme (démonstratif, article défini, adjectif possessif, rien). Pavé 3 du Bienvenue : la structure, sans exemples, puis l'astuce.
- [ ] (26/12) Explications des QCM et des puzzles : tout mot anglais, même faux (**mans**, **tooths**, **leafs**), en gras pour la voix anglaise — contrôlé par `post26.bold_qcm` sur tous les cours.
- [ ] (26/12) Astuce : seulement si elle apporte quelque chose (comment repérer, comment ne pas se tromper). Sinon, on l'enlève.
- [ ] (26/12) Le cours sert son titre : « Parler de ses habitudes » montre le lien avec l'habitude (repère de temps), pas seulement la conjugaison. Les règles d'orthographe (-es, -ies) ne sont pas des « formes » : un écran Attention dans la forme concernée. Jamais de pavé « Verbes à retenir ».
