# Bienvenue des cours 12 à 42 — modèle validé par Raïssa le 26/12 :
# pavé 1 : ce qu'on apprend dans ce cours, la règle générale, le nom scolaire, les exceptions renvoyées à leur cours ;
# pavé 2 : « Il y a N formes : », puis « Première forme… », « Deuxième forme… », chacune avec quand on l'utilise et un exemple ;
# pavé 3 : la structure, chaque bloc expliqué (nom scolaire avec exemple), et une phrase d'exemple traduite.
B = {}

B[12] = (
"Dans ce cours, tu apprends le ++pluriel++ : la forme du nom pour parler de plusieurs choses, plusieurs personnes, ou plusieurs animaux.\n"
"En anglais, pour former le pluriel, on ajoute à la fin du nom [[-s::esse]], [[-es::e, esse]], ou [[-ies::i, e, esse]].\n"
"Attention : quelques noms changent complètement au pluriel. Tu les verras dans le prochain cours, « Les pluriels spéciaux ».",
"Il y a 3 formes :\n"
"Première forme, avec [[-s::esse]] : pour la plupart des noms, on ajoute [[-s::esse]].\n"
"Par exemple : **book** (livre) devient **books** (livres).\n"
"Deuxième forme, avec [[-es::e, esse]] : pour les noms qui finissent par [[-s::esse]], [[-sh::esse, hache]], [[-ch::cé, hache]], ou [[-x::ixe]], on ajoute [[-es::e, esse]].\n"
"Par exemple : **box** (boîte) devient **boxes** (boîtes).\n"
"Troisième forme, avec [[-ies::i, e, esse]] : pour les noms qui finissent par une consonne puis [[y::i grec]], on remplace le [[y::i grec]] par [[-ies::i, e, esse]].\n"
"Par exemple : **baby** (bébé) devient **babies** (bébés).\n"
"Si c'est une voyelle avant le [[y::i grec]], on ajoute seulement [[-s::esse]] : **key** (clé) devient **keys** (clés).",
"La structure : **these** (ces-ci) ou **those** (ces, là-bas), puis **are** (sont), puis le nom au pluriel.\n"
"En classe, **these** et **those** s'appellent des ++démonstratifs++. Tu les as appris dans le cours « Montrer plusieurs choses ».\n"
"Par exemple : **These are books.** (Ce sont des livres, près de toi.)")

B[13] = (
"Dans ce cours, tu apprends les ++pluriels spéciaux++ : des noms qui ne prennent pas [[-s::esse]] au pluriel.\n"
"Ils ne suivent pas de règle : pour chaque nom, on retient son pluriel.",
"Il y a 4 formes :\n"
"Première forme : une voyelle change au milieu du mot.\n"
"Par exemple : **man** (homme) devient **men** (hommes).\n"
"Deuxième forme : le mot change complètement.\n"
"Par exemple : **child** (enfant) devient **children** (enfants).\n"
"Troisième forme : pour certains noms qui finissent par [[-f::èfe]] ou [[-fe::èfe, e]], la fin devient [[-ves::v, e, esse]].\n"
"Par exemple : **leaf** (feuille) devient **leaves** (feuilles).\n"
"Quatrième forme : le mot ne change pas.\n"
"Par exemple : **sheep** (mouton) reste **sheep** (moutons).",
"La structure : **these** (ces-ci) ou **those** (ces, là-bas), puis **are** (sont), puis le nom au pluriel.\n"
"En classe, **these** et **those** s'appellent des ++démonstratifs++.\n"
"Par exemple : **These are children.** (Ce sont des enfants, près de toi.)")

B[14] = (
"Dans ce cours, tu apprends à parler de tes habitudes : ce que tu fais souvent, tous les jours, ou tous les matins.\n"
"En classe, ce temps s'appelle le ++présent simple++.\n"
"Par exemple : **I eat an apple every morning.** (Je mange une pomme tous les matins.)\n"
"Avec **he** (il), **she** (elle), et **it** (il ou elle), on ajoute ++toujours++ quelque chose au verbe.",
"Il y a 4 formes :\n"
"Première forme, la base du verbe : avec **I** (je), **you** (tu ou vous), **we** (nous), et **they** (ils ou elles), le verbe ne change pas.\n"
"Par exemple : **I work every day.** (Je travaille tous les jours.)\n"
"Deuxième forme, avec [[-s::esse]] : avec **he** (il), **she** (elle), et **it** (il ou elle), on ajoute le plus souvent [[-s::esse]].\n"
"Par exemple : **She works every day.** (Elle travaille tous les jours.)\n"
"Troisième forme, avec [[-es::e, esse]] : pour les verbes qui finissent par [[ch::cé, hache]], [[sh::esse, hache]], [[s::esse]], [[x::ixe]], ou [[o::o]], on ajoute [[-es::e, esse]].\n"
"Par exemple : **He watches the birds every evening.** (Il regarde les oiseaux tous les soirs.)\n"
"Quatrième forme, avec [[-ies::i, e, esse]] : pour les verbes qui finissent par une consonne puis [[y::i grec]], on remplace le [[y::i grec]] par [[-ies::i, e, esse]].\n"
"Par exemple : **She studies every day.** (Elle étudie tous les jours.)",
"La structure : le sujet, puis le verbe au ++présent simple++, puis, si besoin, une information et une expression de temps.\n"
"Le sujet, c'est qui fait l'action, comme **I** (je) ou **she** (elle).\n"
"Par exemple : **She works every day.** (Elle travaille tous les jours.)")

B[15] = (
"Dans ce cours, tu apprends à dire ce que tu ne fais pas, au ++présent simple++.\n"
"En anglais, on ajoute **do not** (ne pas) ou **does not** (ne pas) devant le verbe.\n"
"En classe, on appelle ça la ++négation++.\n"
"Par exemple : **I do not eat an apple.** (Je ne mange pas de pomme.)",
"Il y a 2 formes :\n"
"Première forme, **do not** (ne pas) : avec **I** (je), **you** (tu ou vous), **we** (nous), et **they** (ils ou elles).\n"
"Par exemple : **We do not watch the birds.** (Nous ne regardons pas les oiseaux.)\n"
"Deuxième forme, **does not** (ne pas) : avec **he** (il), **she** (elle), et **it** (il ou elle).\n"
"Par exemple : **She does not eat an apple.** (Elle ne mange pas de pomme.)\n"
"Après **does not**, le verbe perd son [[-s::esse]] : on garde la base du verbe.",
"La structure : le sujet, puis **do not** (ne pas) ou **does not** (ne pas), puis la base du verbe, puis une information si besoin.\n"
"En classe, **do** et **does** (sans traduction en français) s'appellent des ++auxiliaires++ : des petits mots qui aident à construire la phrase.\n"
"La base du verbe, c'est le verbe sans rien ajouté, comme **eat** (manger).\n"
"Par exemple : **He does not watch the birds.** (Il ne regarde pas les oiseaux.)")

B[16] = (
"Dans ce cours, tu apprends à poser une question au ++présent simple++, pour savoir si quelqu'un fait quelque chose.\n"
"En anglais, on commence la question par **Do** (est-ce que) ou **Does** (est-ce que).\n"
"Par exemple : **Do you eat an apple?** (Est-ce que tu manges une pomme ?)",
"Il y a 2 formes :\n"
"Première forme, **Do** (est-ce que) : avec **I** (je), **you** (tu ou vous), **we** (nous), et **they** (ils ou elles).\n"
"Par exemple : **Do they watch the birds?** (Est-ce qu'ils regardent les oiseaux ?)\n"
"Deuxième forme, **Does** (est-ce que) : avec **he** (il), **she** (elle), et **it** (il ou elle).\n"
"Par exemple : **Does she eat an apple?** (Est-ce qu'elle mange une pomme ?)\n"
"Après **Does**, le verbe perd son [[-s::esse]] : on garde la base du verbe.",
"La structure : **Do** (est-ce que) ou **Does** (est-ce que), puis le sujet, puis la base du verbe, puis une information si besoin.\n"
"En classe, **Do** et **Does** s'appellent des ++auxiliaires++.\n"
"À l'écrit, on termine par un point d'interrogation.\n"
"Par exemple : **Does he watch the birds?** (Est-ce qu'il regarde les oiseaux ?)")

B[17] = (
"Dans ce cours, tu apprends à dire ce que tu es en train de faire, en ce moment.\n"
"En anglais, on utilise le verbe **to be** (être), puis le verbe avec -ing à la fin.\n"
"En classe, on appelle ça le ++présent continu++.\n"
"Par exemple : **I am eating an apple.** (Je suis en train de manger une pomme.)",
"Il y a 3 formes du verbe **to be** (être) :\n"
"Première forme, **am** (suis) : avec **I** (je).\n"
"Par exemple : **I am watching the birds.** (Je suis en train de regarder les oiseaux.)\n"
"Deuxième forme, **is** (est) : avec **he** (il), **she** (elle), et **it** (il ou elle).\n"
"Par exemple : **She is eating an apple.** (Elle est en train de manger une pomme.)\n"
"Troisième forme, **are** (es, êtes, sommes, ou sont) : avec **you** (tu ou vous), **we** (nous), et **they** (ils ou elles).\n"
"Par exemple : **They are playing.** (Ils sont en train de jouer.)\n"
"Puis il y a 3 façons d'écrire le verbe en -ing :\n"
"Première façon : on ajoute -ing. Par exemple, **study** (étudier) devient **studying** (en train d'étudier).\n"
"Deuxième façon : quand le verbe finit par un e qu'on n'entend pas, on enlève le e. Par exemple, **write** (écrire) devient **writing** (en train d'écrire).\n"
"Troisième façon : pour certains verbes courts, on double la dernière lettre. Par exemple, **run** (courir) devient **running** (en train de courir).",
"La structure : le sujet, puis le verbe **to be** (être), puis le verbe en -ing, puis une information si besoin.\n"
"Par exemple : **He is watching the birds.** (Il est en train de regarder les oiseaux.)")

B[18] = (
"Dans ce cours, tu apprends à choisir entre deux temps que tu connais déjà.\n"
"Pour une habitude, on utilise le ++présent simple++.\n"
"Pour une action en ce moment, on utilise le ++présent continu++.\n"
"En français, on dit « je joue » dans les deux cas. En anglais, ça change.",
"Il y a 2 formes :\n"
"Première forme, le ++présent simple++ : pour une action qui se répète.\n"
"Par exemple : **I play every day.** (Je joue tous les jours.)\n"
"Deuxième forme, le ++présent continu++ : pour une action en cours.\n"
"Par exemple : **I am playing now.** (Je suis en train de jouer maintenant.)",
"Pour une habitude : le sujet, puis le verbe au ++présent simple++, puis une expression de temps, comme **every day** (tous les jours).\n"
"Pour une action en cours : le sujet, puis le verbe **to be** (être), puis le verbe en -ing, puis une expression de temps, comme **now** (maintenant).\n"
"Par exemple : **She eats an apple every morning.** (Elle mange une pomme tous les matins.)\n"
"Et : **She is eating an apple now.** (Elle est en train de manger une pomme maintenant.)")

B[19] = (
"Dans ce cours, tu apprends à dire ce que tu as, avec le verbe **to have** (avoir), au ++présent simple++.\n"
"Par exemple : **I have a book.** (J'ai un livre.)",
"Il y a 2 formes :\n"
"Première forme, **have** (ai, as, avons, avez, ou ont) : avec **I** (je), **you** (tu ou vous), **we** (nous), et **they** (ils ou elles).\n"
"Par exemple : **They have a dog.** (Ils ont un chien.)\n"
"Deuxième forme, **has** (a) : avec **he** (il), **she** (elle), et **it** (il ou elle).\n"
"Par exemple : **She has a book.** (Elle a un livre.)",
"La structure : le sujet, puis **have** (ai, as, avons, avez, ou ont) ou **has** (a), puis **a** (un, une) si besoin, puis le nom.\n"
"Par exemple : **He has a pen.** (Il a un stylo.)")

B[20] = (
"Dans ce cours, tu apprends à dire ce que tu n'as pas.\n"
"Comme pour les autres verbes, on ajoute **do not** (ne pas) ou **does not** (ne pas) devant **have** (avoir).\n"
"En classe, on appelle ça la ++négation++.\n"
"Par exemple : **I do not have a book.** (Je n'ai pas de livre.)",
"Il y a 2 formes :\n"
"Première forme, **do not have** (ne pas avoir) : avec **I** (je), **you** (tu ou vous), **we** (nous), et **they** (ils ou elles).\n"
"Par exemple : **They do not have a dog.** (Ils n'ont pas de chien.)\n"
"Deuxième forme, **does not have** (ne pas avoir) : avec **he** (il), **she** (elle), et **it** (il ou elle).\n"
"Par exemple : **He does not have a pen.** (Il n'a pas de stylo.)\n"
"Attention : après **does not** (ne pas), on dit **have** (avoir), jamais **has** (a).",
"La structure : le sujet, puis **do not** (ne pas) ou **does not** (ne pas), puis **have** (avoir), puis **a** (un, une) si besoin, puis le nom.\n"
"En classe, **do** et **does** (sans traduction en français) s'appellent des ++auxiliaires++.\n"
"Par exemple : **She does not have a book.** (Elle n'a pas de livre.)")

B[21] = (
"Dans ce cours, tu apprends à demander si quelqu'un a quelque chose.\n"
"Comme pour les autres verbes, on commence par **Do** (est-ce que) ou **Does** (est-ce que), puis on garde **have** (avoir).\n"
"Par exemple : **Do you have a book?** (Est-ce que tu as un livre ?)",
"Il y a 2 formes :\n"
"Première forme, **Do** (est-ce que) : avec **I** (je), **you** (tu ou vous), **we** (nous), et **they** (ils ou elles).\n"
"Par exemple : **Do they have a dog?** (Est-ce qu'ils ont un chien ?)\n"
"Deuxième forme, **Does** (est-ce que) : avec **he** (il), **she** (elle), et **it** (il ou elle).\n"
"Par exemple : **Does she have a pen?** (Est-ce qu'elle a un stylo ?)\n"
"Attention : après **Does**, on dit **have** (avoir), jamais **has** (a).",
"La structure : **Do** (est-ce que) ou **Does** (est-ce que), puis le sujet, puis **have** (avoir), puis **a** (un, une) si besoin, puis le nom.\n"
"En classe, **Do** et **Does** s'appellent des ++auxiliaires++.\n"
"À l'écrit, on termine par un point d'interrogation.\n"
"Par exemple : **Does he have a pen?** (Est-ce qu'il a un stylo ?)")

B[22] = (
"Dans ce cours, tu apprends à dire ce que tu sais faire, ou ce que tu peux faire, avec **can** (savoir, pouvoir).\n"
"Ce mot ne change jamais, quel que soit le sujet.\n"
"En classe, on l'appelle un ++auxiliaire modal++.\n"
"Par exemple : **I can drive.** (Je sais conduire.)",
"Il y a 3 formes :\n"
"Première forme, **can** (sais, peux) : pour dire ce qu'on sait faire, ou ce qu'on peut faire.\n"
"Par exemple : **He can play football.** (Il sait jouer au football.)\n"
"Deuxième forme, **cannot** (ne sais pas, ne peux pas) : pour dire ce qu'on ne sait pas faire. Il s'écrit en un seul mot.\n"
"Par exemple : **They cannot read.** (Ils ne savent pas lire.)\n"
"Troisième forme, la question : on met **Can** (est-ce que… sais, est-ce que… peux) au début.\n"
"Par exemple : **Can you drive?** (Est-ce que tu sais conduire ?)",
"La structure : le sujet, puis **can** (sais, peux) ou **cannot** (ne sais pas, ne peux pas), puis la base du verbe, puis une information si besoin.\n"
"Pour la question : **Can** (est-ce que… sais, est-ce que… peux), puis le sujet, puis la base du verbe.\n"
"Par exemple : **Can I help?** (Est-ce que je peux aider ?)")

B[23] = (
"Dans ce cours, tu apprends à parler d'une quantité, sans donner de nombre exact.\n"
"En anglais, on met un petit mot devant le nom : **some** (des, du), **a few** (quelques), ou **a little** (un peu de).\n"
"En classe, on les appelle des ++mots de quantité++.\n"
"Par exemple : **We have some apples.** (Nous avons des pommes.)",
"Il y a 3 formes :\n"
"Première forme, **some** (des, du, de l') : pour une quantité qu'on ne précise pas.\n"
"Par exemple : **Emma has some milk.** (Emma a du lait.)\n"
"Deuxième forme, **a few** (quelques) : pour un petit nombre de choses qu'on peut compter, avec un nom au pluriel.\n"
"Par exemple : **They have a few books.** (Ils ont quelques livres.)\n"
"Troisième forme, **a little** (un peu de) : pour une petite quantité de quelque chose qu'on ne compte pas, comme le riz ou le lait.\n"
"Par exemple : **We have a little rice.** (Nous avons un peu de riz.)",
"La structure : le sujet, puis **have** (ai, as, avons, avez, ou ont) ou **has** (a), puis le ++mot de quantité++, puis le nom.\n"
"Par exemple : **Tom has a few bags.** (Tom a quelques sacs.)")

B[24] = (
"Dans ce cours, tu apprends à dire qu'il y en a beaucoup.\n"
"En anglais, il y a trois façons de dire « beaucoup de », selon le nom : **many** (beaucoup de), **much** (beaucoup de), et **a lot of** (beaucoup de).\n"
"Ce sont des ++mots de quantité++, comme **some** (des) et **a few** (quelques).",
"Il y a 3 formes :\n"
"Première forme, **many** (beaucoup de) : devant un nom au pluriel, pour des choses qu'on peut compter. On l'entend surtout dans les questions.\n"
"Par exemple : **Do you have many books?** (Est-ce que tu as beaucoup de livres ?)\n"
"Deuxième forme, **much** (beaucoup de) : devant quelque chose qu'on ne compte pas, comme le riz ou le lait. On l'entend surtout dans les questions et les négations.\n"
"Par exemple : **Do we have much rice?** (Est-ce que nous avons beaucoup de riz ?)\n"
"Troisième forme, **a lot of** (beaucoup de) : avec les deux sortes de noms, surtout pour dire qu'on en a beaucoup.\n"
"Par exemple : **We have a lot of milk.** (Nous avons beaucoup de lait.)",
"La structure : le sujet, puis le verbe, puis le ++mot de quantité++, puis le nom.\n"
"Dans une question, on commence par **Do** (est-ce que) ou **Does** (est-ce que).\n"
"Par exemple : **Lina has a lot of apples.** (Lina a beaucoup de pommes.)")

B[25] = (
"Dans ce cours, tu apprends la différence entre ce qu'on peut compter et ce qu'on ne compte pas.\n"
"Une pomme, deux pommes : on peut compter. En classe, on appelle ça un ++nom dénombrable++.\n"
"Le lait, l'eau, le riz : on ne les compte pas. En classe, on appelle ça un ++nom indénombrable++.",
"Il y a 3 formes :\n"
"Première forme, compter avec un nombre : le nombre se place devant le nom, et le nom est au pluriel.\n"
"Par exemple : **We have two apples.** (Nous avons deux pommes.)\n"
"Deuxième forme, nommer une matière : sans **a** (un, une) et sans [[-s::esse]].\n"
"Par exemple : **Tom drinks milk.** (Tom boit du lait.)\n"
"Troisième forme, compter un contenant ou un morceau : on met **of** (de) entre les deux.\n"
"Par exemple : **He eats a piece of bread.** (Il mange un morceau de pain.)",
"La structure pour compter : le nombre, puis le nom au pluriel.\n"
"La structure pour mesurer : **a** (un, une) ou un nombre, puis le contenant ou le morceau, puis **of** (de), puis la matière.\n"
"En classe, **of** s'appelle une ++préposition++.\n"
"Par exemple : **Emma has a bottle of milk.** (Emma a une bouteille de lait.)")

B[26] = (
"Dans ce cours, tu apprends à dire « il y a ».\n"
"En anglais, on dit **there is** (il y a) pour une seule chose, et **there are** (il y a) pour plusieurs choses.\n"
"En classe, on appelle ça une ++tournure de présentation++ : elle sert à annoncer ce qu'on trouve.\n"
"Par exemple : **There is a book.** (Il y a un livre.)",
"Il y a 6 formes :\n"
"Première forme, **there is** (il y a) : pour une seule chose, une seule personne, ou un seul animal.\n"
"Par exemple : **There is a cup.** (Il y a une tasse.)\n"
"Deuxième forme, **there are** (il y a) : pour plusieurs choses, plusieurs personnes, ou plusieurs animaux.\n"
"Par exemple : **There are three dogs.** (Il y a trois chiens.)\n"
"Troisième forme, **there is not** (il n'y a pas) : pour dire qu'une chose n'est pas là.\n"
"Par exemple : **There is not a cup.** (Il n'y a pas de tasse.)\n"
"Quatrième forme, **there are not any** (il n'y a pas de) : pour dire qu'il n'y en a aucun.\n"
"Par exemple : **There are not any pens.** (Il n'y a pas de stylos.)\n"
"Cinquième forme, **Is there** (est-ce qu'il y a) : pour demander s'il y a une chose.\n"
"Par exemple : **Is there a dog?** (Est-ce qu'il y a un chien ?)\n"
"Sixième forme, **Are there** (est-ce qu'il y a) : pour demander s'il y a plusieurs choses.\n"
"Par exemple : **Are there any bags?** (Est-ce qu'il y a des sacs ?)",
"La structure : **there** (avec is ou are, ça veut dire « il y a »), puis **is** (est) ou **are** (sont), puis **a** (un, une) ou un nombre, puis le nom.\n"
"Pour la négation, on ajoute **not** (pas) après **is** ou **are**.\n"
"Pour la question, on commence par **Is** (est) ou **Are** (sont), puis **there**.\n"
"Par exemple : **There are two books.** (Il y a deux livres.)")

B[27] = (
"Dans ce cours, tu apprends à dire où se trouve une chose, une personne, ou un animal.\n"
"On utilise un petit mot qui dit la place : dans, sur, sous…\n"
"En classe, on appelle ces mots des ++prépositions++ de lieu.\n"
"Par exemple : **The book is on the table.** (Le livre est sur la table.)",
"Il y a 6 formes :\n"
"Première forme, **in** (dans) : à l'intérieur.\n"
"Par exemple : **The pen is in the box.** (Le stylo est dans la boîte.)\n"
"Deuxième forme, **on** (sur) : posé dessus.\n"
"Par exemple : **The cup is on the table.** (La tasse est sur la table.)\n"
"Troisième forme, **under** (sous) : en dessous.\n"
"Par exemple : **The cat is under the table.** (Le chat est sous la table.)\n"
"Quatrième forme, **next to** (à côté de) : sur le côté.\n"
"Par exemple : **Tom is next to Emma.** (Tom est à côté d'Emma.)\n"
"Cinquième forme, **behind** (derrière) : à l'arrière.\n"
"Par exemple : **The dog is behind the door.** (Le chien est derrière la porte.)\n"
"Sixième forme, **in front of** (devant) : à l'avant.\n"
"Par exemple : **Emma is in front of Tom.** (Emma est devant Tom.)",
"La structure : le sujet, puis **is** (est) ou **are** (sont), puis la ++préposition++ de lieu, puis le lieu.\n"
"Par exemple : **The bag is under the table.** (Le sac est sous la table.)")

B[28] = (
"Dans ce cours, tu apprends à dire quand se passe une action : à quelle heure, quel jour, ou à quelle période.\n"
"En anglais, on utilise **at** (à), **on** (le), ou **in** (en, au).\n"
"En classe, on appelle ces mots des ++prépositions++ de temps.\n"
"Par exemple : **I work on Monday.** (Je travaille lundi.)",
"Il y a 3 formes :\n"
"Première forme, **at** (à) : avec une heure.\n"
"Par exemple : **We eat at six o'clock.** (Nous mangeons à six heures.)\n"
"Deuxième forme, **on** (le) : avec un jour de la semaine.\n"
"Par exemple : **They play on Saturday.** (Ils jouent samedi.)\n"
"Troisième forme, **in** (en, au, le) : avec un mois, une saison, ou un moment de la journée.\n"
"Par exemple : **We walk in summer.** (Nous marchons en été.)",
"La structure : le sujet, puis le verbe, puis la ++préposition++ de temps, puis le moment.\n"
"Par exemple : **I study in the morning.** (J'étudie le matin.)")

B[29] = (
"Dans ce cours, tu apprends à demander « quoi » ou « quel », avec **What** (quoi, quel).\n"
"En classe, on appelle ce mot un ++mot interrogatif++ : un mot qui pose une question.\n"
"Par exemple : **What is this?** (Qu'est-ce que c'est ?)",
"Il y a 3 formes :\n"
"Première forme, **What is** (qu'est-ce que, quel est) : pour demander ce qu'est une chose, ou un nom.\n"
"Par exemple : **What is your name?** (Quel est ton nom ?)\n"
"Deuxième forme, **What do** (qu'est-ce que) : pour demander une action, avec **I** (je), **you** (tu ou vous), **we** (nous), et **they** (ils ou elles).\n"
"Par exemple : **What do we eat?** (Qu'est-ce que nous mangeons ?)\n"
"Troisième forme, **What does** (qu'est-ce que) : pour demander une action, avec **he** (il), **she** (elle), et **it** (il ou elle).\n"
"Par exemple : **What does Emma study?** (Qu'est-ce qu'Emma étudie ?)",
"Pour demander ce qu'est une chose : **What** (quoi, quel), puis **is** (est), puis le sujet.\n"
"Pour demander une action : **What**, puis **do** ou **does** (sans traduction en français), puis le sujet, puis la base du verbe.\n"
"À l'écrit, on termine par un point d'interrogation.\n"
"Par exemple : **What does the cat eat?** (Qu'est-ce que le chat mange ?)")

B[30] = (
"Dans ce cours, tu apprends à demander « où », avec **Where** (où).\n"
"C'est un ++mot interrogatif++, comme **What** (quoi).\n"
"Par exemple : **Where is the book?** (Où est le livre ?)",
"Il y a 4 formes :\n"
"Première forme, **Where is** (où est) : pour chercher une seule chose, une seule personne, ou un seul animal.\n"
"Par exemple : **Where is the cat?** (Où est le chat ?)\n"
"Deuxième forme, **Where are** (où sont) : pour chercher plusieurs choses, et aussi avec **you** (tu ou vous).\n"
"Par exemple : **Where are the pens?** (Où sont les stylos ?)\n"
"Troisième forme, **Where do** (où) : pour demander où se passe une action, avec **I** (je), **you**, **we** (nous), et **they** (ils ou elles).\n"
"Par exemple : **Where do we eat?** (Où est-ce que nous mangeons ?)\n"
"Quatrième forme, **Where does** (où) : pour demander où se passe une action, avec **he** (il), **she** (elle), et **it** (il ou elle).\n"
"Par exemple : **Where does she work?** (Où est-ce qu'elle travaille ?)",
"Pour chercher : **Where** (où), puis **is** (est) ou **are** (sont), puis le sujet.\n"
"Pour une action : **Where**, puis **do** ou **does** (sans traduction en français), puis le sujet, puis la base du verbe.\n"
"Par exemple : **Where does the dog eat?** (Où est-ce que le chien mange ?)")

B[31] = (
"Dans ce cours, tu apprends à demander « quand », avec **When** (quand), et « à quelle heure », avec **What time** (à quelle heure).\n"
"Ce sont des ++mots interrogatifs++.\n"
"Par exemple : **When is the dinner?** (Quand est-ce que le dîner a lieu ?)",
"Il y a 4 formes :\n"
"Première forme, **When is** (quand est-ce que… a lieu) : pour demander le moment d'un événement.\n"
"Par exemple : **When is the game?** (Quand est-ce que le jeu a lieu ?)\n"
"Deuxième forme, **When do** (quand) : pour une action, avec **I** (je), **you** (tu ou vous), **we** (nous), et **they** (ils ou elles).\n"
"Par exemple : **When do we eat?** (Quand est-ce que nous mangeons ?)\n"
"Troisième forme, **When does** (quand) : pour une action, avec **he** (il), **she** (elle), et **it** (il ou elle).\n"
"Par exemple : **When does Tom leave?** (Quand est-ce que Tom part ?)\n"
"Quatrième forme, **What time** (à quelle heure) : pour demander une heure précise.\n"
"Par exemple : **What time is the dinner?** (À quelle heure est le dîner ?)",
"Pour un événement : **When** (quand) ou **What time** (à quelle heure), puis **is** (est), puis le sujet.\n"
"Pour une action : **When** ou **What time**, puis **do** ou **does** (sans traduction en français), puis le sujet, puis la base du verbe.\n"
"Par exemple : **When does the cat eat?** (Quand est-ce que le chat mange ?)")

B[32] = (
"Dans ce cours, tu apprends à demander « qui », avec **Who** (qui).\n"
"C'est un ++mot interrogatif++.\n"
"Par exemple : **Who is she?** (Qui est-elle ?)",
"Il y a 3 formes :\n"
"Première forme, **Who is** (qui est) : pour demander qui est une personne.\n"
"Par exemple : **Who is your teacher?** (Qui est ton professeur ?)\n"
"Deuxième forme, **Who** (qui) suivi du verbe : pour demander qui fait l'action. Le verbe prend souvent [[-s::esse]], comme avec **he** (il).\n"
"Par exemple : **Who works here?** (Qui travaille ici ?)\n"
"Troisième forme, **Who do** (qui est-ce que) ou **Who does** (qui est-ce que) : pour demander quelle personne reçoit l'action.\n"
"Par exemple : **Who does Emma call?** (Qui est-ce qu'Emma appelle ?)",
"Pour demander qui est une personne : **Who** (qui), puis **is** (est), puis le sujet.\n"
"Pour demander qui fait l'action : **Who**, puis le verbe.\n"
"Pour demander qui reçoit l'action : **Who**, puis **do** ou **does** (sans traduction en français), puis le sujet, puis la base du verbe.\n"
"Par exemple : **Who do they help?** (Qui est-ce qu'ils aident ?)")

B[33] = (
"Dans ce cours, tu apprends à demander « pourquoi », avec **Why** (pourquoi), et à reconnaître la réponse avec **Because** (parce que).\n"
"**Why** est un ++mot interrogatif++.\n"
"**Because** s'appelle une ++conjonction++ : un mot qui relie deux idées.\n"
"Par exemple : **Why are you here?** (Pourquoi es-tu ici ?)",
"Il y a 5 formes :\n"
"Première forme, **Why is** (pourquoi… est) : avec **he** (il), **she** (elle), **it** (il ou elle), ou un nom au singulier.\n"
"Par exemple : **Why is he here?** (Pourquoi est-il ici ?)\n"
"Deuxième forme, **Why are** (pourquoi… sont) : avec **you** (tu ou vous), **we** (nous), **they** (ils ou elles), ou un nom au pluriel.\n"
"Par exemple : **Why are we here?** (Pourquoi sommes-nous ici ?)\n"
"Troisième forme, **Why do** (pourquoi) : pour une action, avec **I** (je), **you**, **we**, et **they**.\n"
"Par exemple : **Why do we read?** (Pourquoi lisons-nous ?)\n"
"Quatrième forme, **Why does** (pourquoi) : pour une action, avec **he**, **she**, et **it**.\n"
"Par exemple : **Why does Lina study here?** (Pourquoi Lina étudie-t-elle ici ?)\n"
"Cinquième forme, **Because** (parce que) : pour répondre.\n"
"Par exemple : **Because I have a book.** (Parce que j'ai un livre.)",
"Pour demander : **Why** (pourquoi), puis **is** (est), **are** (sont), **do**, ou **does** (sans traduction en français), puis le sujet, puis la base du verbe si besoin.\n"
"Pour répondre : **Because** (parce que), puis le sujet, puis le verbe.\n"
"Par exemple : **Why does she work here?** (Pourquoi travaille-t-elle ici ?)")

B[34] = (
"Dans ce cours, tu apprends à parler de tes projets : ce que tu vas faire.\n"
"En anglais, on utilise le verbe **to be** (être), puis **going to** (aller, pour un projet), puis la base du verbe.\n"
"En classe, on appelle ça le ++futur proche++.\n"
"Par exemple : **I am going to cook.** (Je vais cuisiner.)",
"Il y a 5 formes :\n"
"Première forme, **am going to** (vais) : avec **I** (je).\n"
"Par exemple : **I am going to work tomorrow.** (Je vais travailler demain.)\n"
"Deuxième forme, **is going to** (va) : avec **he** (il), **she** (elle), ou un prénom.\n"
"Par exemple : **He is going to run.** (Il va courir.)\n"
"Troisième forme, **are going to** (vas, allez, allons, ou vont) : avec **you** (tu ou vous), **we** (nous), et **they** (ils ou elles).\n"
"Par exemple : **They are going to study.** (Ils vont étudier.)\n"
"Quatrième forme, la négation : on ajoute **not** (ne pas) après **am** (suis), **is** (est), ou **are** (es, sommes, sont).\n"
"Par exemple : **He is not going to walk.** (Il ne va pas marcher.)\n"
"Cinquième forme, la question : on met **am**, **is**, ou **are** devant le sujet.\n"
"Par exemple : **Are we going to work tomorrow?** (Est-ce que nous allons travailler demain ?)",
"La structure : le sujet, puis **am** (suis), **is** (est), ou **are** (es, sommes, sont), puis **going to** (aller, pour un projet), puis la base du verbe.\n"
"Par exemple : **We are going to eat.** (Nous allons manger.)")

B[35] = (
"Dans ce cours, tu apprends à parler du passé avec le verbe **to be** (être) : « j'étais », « il était ».\n"
"En classe, ce temps s'appelle le ++prétérit++.\n"
"Par exemple : **I was at school yesterday.** (J'étais à l'école hier.)",
"Il y a 4 formes :\n"
"Première forme, **was** (étais, était) : avec **I** (je), **he** (il), **she** (elle), et **it** (il ou elle).\n"
"Par exemple : **The dog was in the house.** (Le chien était dans la maison.)\n"
"Deuxième forme, **were** (étais, étiez, étions, ou étaient) : avec **you** (tu ou vous), **we** (nous), et **they** (ils ou elles).\n"
"Par exemple : **You were at home yesterday.** (Tu étais à la maison hier.)\n"
"Troisième forme, la négation : on ajoute **not** (pas) après **was** ou **were**.\n"
"Par exemple : **She was not at school.** (Elle n'était pas à l'école.)\n"
"Quatrième forme, la question : on met **Was** (était) ou **Were** (étaient) devant le sujet.\n"
"Par exemple : **Were the dogs in the garden?** (Les chiens étaient-ils dans le jardin ?)",
"La structure : le sujet, puis **was** (étais, était) ou **were** (étais, étiez, étions, ou étaient), puis le lieu, puis le moment si besoin.\n"
"Par exemple : **Emma was in the garden yesterday.** (Emma était dans le jardin hier.)")

B[36] = (
"Dans ce cours, tu apprends à raconter une action terminée, au passé.\n"
"Pour la plupart des verbes, on ajoute -ed à la fin.\n"
"En classe, ce temps s'appelle le ++prétérit++, et ces verbes s'appellent des ++verbes réguliers++.\n"
"Attention : certains verbes changent complètement au passé. Tu les verras dans le cours « Apprendre les verbes irréguliers ».\n"
"Par exemple : **I worked yesterday.** (J'ai travaillé hier.)",
"Il y a 4 formes :\n"
"Première forme, avec -ed : on ajoute -ed à la base du verbe.\n"
"Par exemple : **Lina helped Tom.** (Lina a aidé Tom.)\n"
"Deuxième forme, avec -d : quand le verbe finit déjà par un e, on ajoute seulement d.\n"
"Par exemple : **Emma danced yesterday.** (Emma a dansé hier.)\n"
"Troisième forme, avec -ied : quand le verbe finit par une consonne puis y, on remplace le y par -ied.\n"
"Par exemple : **Lina studied yesterday.** (Lina a étudié hier.)\n"
"Quatrième forme, on double la dernière lettre : pour certains verbes courts, avant -ed.\n"
"Par exemple : **The dog stopped here.** (Le chien s'est arrêté ici.)",
"La structure : le sujet, puis le verbe au ++prétérit++, puis une information si besoin, puis le moment, comme **yesterday** (hier).\n"
"Le verbe est le même avec tous les sujets.\n"
"Par exemple : **They played football yesterday.** (Ils ont joué au football hier.)")

B[37] = (
"Dans ce cours, tu apprends les verbes qui changent complètement au passé.\n"
"Ils ne prennent pas -ed : pour chaque verbe, on retient sa forme du passé.\n"
"En classe, on les appelle des ++verbes irréguliers++.\n"
"Par exemple : **go** (aller) devient **went** (suis allé).",
"Il y a 1 forme à apprendre pour chaque verbe : sa forme au passé.\n"
"Elle reste la même avec tous les sujets.\n"
"Par exemple : **see** (voir) devient **saw** (ai vu) : **She saw a dog yesterday.** (Elle a vu un chien hier.)",
"La structure : le sujet, puis le verbe au ++prétérit++, puis une information si besoin, puis le moment.\n"
"Par exemple : **They came here yesterday.** (Ils sont venus ici hier.)")

B[38] = (
"Dans ce cours, tu apprends à dire qu'une action n'a pas eu lieu, et à poser une question au passé.\n"
"En anglais, on utilise **did** (sans traduction en français, il montre le passé), puis la base du verbe.\n"
"En classe, **did** s'appelle un ++auxiliaire++.\n"
"Par exemple : **Did you play?** (Est-ce que tu as joué ?)",
"Il y a 4 formes :\n"
"Première forme, **did not** (ne pas, au passé) : pour dire qu'une action n'a pas eu lieu.\n"
"Par exemple : **We did not walk.** (Nous n'avons pas marché.)\n"
"Deuxième forme, **Did** (est-ce que, au passé) au début : pour une question où on répond oui ou non.\n"
"Par exemple : **Did the dog run?** (Est-ce que le chien a couru ?)\n"
"Troisième forme, **What did** (qu'est-ce que) : pour demander ce que quelqu'un a fait.\n"
"Par exemple : **What did Nina make?** (Qu'est-ce que Nina a fait ?)\n"
"Quatrième forme, **Where did** (où) : pour demander où l'action a eu lieu.\n"
"Par exemple : **Where did the cat sleep?** (Où est-ce que le chat a dormi ?)\n"
"Après **did** (sans traduction en français), on garde toujours la base du verbe.",
"Pour dire non : le sujet, puis **did not** (ne pas, au passé), puis la base du verbe.\n"
"Pour une question : **Did** (est-ce que, au passé), puis le sujet, puis la base du verbe.\n"
"Avec **What** (quoi) ou **Where** (où), on les place au tout début.\n"
"Par exemple : **Where did she go?** (Où est-ce qu'elle est allée ?)")

B[39] = (
"Dans ce cours, tu apprends à dire à quelqu'un ce qu'il doit faire, ou à proposer de faire quelque chose ensemble.\n"
"En anglais, on commence directement par le verbe.\n"
"En classe, on appelle ça l'++impératif++.\n"
"Par exemple : **Close the window.** (Ferme la fenêtre.)",
"Il y a 4 formes :\n"
"Première forme, la consigne : on commence par la base du verbe.\n"
"Par exemple : **Read your book.** (Lis ton livre.)\n"
"Deuxième forme, **Do not** (ne… pas) : pour dire de ne pas faire.\n"
"Par exemple : **Do not run.** (Ne cours pas.)\n"
"Troisième forme, **Please** (s'il te plaît) : pour demander poliment.\n"
"Par exemple : **Please help me.** (Aide-moi, s'il te plaît.)\n"
"Quatrième forme, **Let's** (pour proposer de faire ensemble) : pour une action qu'on fait ensemble.\n"
"Par exemple : **Let's walk.** (Marchons.)",
"La structure : la base du verbe, puis une information si besoin.\n"
"On peut mettre devant : **Do not** (ne… pas), **Please** (s'il te plaît), ou **Let's** (pour proposer de faire ensemble).\n"
"Par exemple : **Please close the door.** (Ferme la porte, s'il te plaît.)")

B[40] = (
"Dans ce cours, tu apprends l'ordre des mots dans une phrase : qui fait l'action, ce qu'il fait, sur quoi, et où.\n"
"Par exemple : **Mia reads books at home.** (Mia lit des livres à la maison.)",
"Il y a 3 formes :\n"
"Première forme, avec ce sur quoi porte l'action : il se place juste après le verbe.\n"
"En classe, on l'appelle le ++complément d'objet++.\n"
"Par exemple : **Tom eats rice.** (Tom mange du riz.)\n"
"Deuxième forme, avec le lieu : il se place à la fin.\n"
"En classe, on l'appelle le ++complément de lieu++.\n"
"Par exemple : **We play in the garden.** (Nous jouons dans le jardin.)\n"
"Troisième forme, avec les deux : d'abord le ++complément d'objet++, puis le ++complément de lieu++.\n"
"Par exemple : **She reads books in the house.** (Elle lit des livres dans la maison.)",
"La structure : le sujet, puis le verbe, puis le ++complément d'objet++, puis le ++complément de lieu++.\n"
"Par exemple : **We play football in the garden.** (Nous jouons au football dans le jardin.)")

B[41] = (
"Dans ce cours, tu apprends à dire ce que tu aimes, et à demander ce que quelqu'un aime.\n"
"En anglais, on utilise **like** (aimer) et **love** (adorer), au ++présent simple++.\n"
"Par exemple : **I like bread.** (J'aime le pain.)",
"Il y a 4 formes :\n"
"Première forme, **like** (aime, aimes, aimons, aimez, ou aiment) : avec **I** (je), **you** (tu ou vous), **we** (nous), et **they** (ils ou elles).\n"
"Par exemple : **They like dogs.** (Ils aiment les chiens.)\n"
"Deuxième forme, **likes** (aime) : avec **he** (il), **she** (elle), **it** (il ou elle), ou un prénom.\n"
"Par exemple : **Mia likes cheese.** (Mia aime le fromage.)\n"
"Troisième forme, la question : on commence par **Do** (est-ce que) ou **Does** (est-ce que).\n"
"Par exemple : **Does Tom like pizza?** (Est-ce que Tom aime la pizza ?)\n"
"Quatrième forme, **love** (adorer) : pour dire qu'on aime beaucoup.\n"
"Par exemple : **We love music.** (Nous adorons la musique.)",
"La structure : le sujet, puis **like** (aimer) ou **love** (adorer), puis ce qu'on aime.\n"
"Pour la question : **Do** (est-ce que) ou **Does** (est-ce que), puis le sujet, puis **like**, puis ce qu'on aime.\n"
"En classe, ce qu'on aime s'appelle le ++complément d'objet++.\n"
"Par exemple : **Ben loves football.** (Ben adore le football.)")

B[42] = (
"Dans ce cours, tu apprends à dire quelle activité tu aimes faire.\n"
"En anglais, après **like** (aimer) ou **love** (adorer), on met le verbe de l'activité avec -ing.\n"
"En classe, cette forme s'appelle le ++gérondif++.\n"
"Par exemple : **I like reading.** (J'aime lire.)",
"Il y a 4 formes :\n"
"Première forme, **like** (aimer) et le verbe en -ing : avec **I** (je), **you** (tu ou vous), **we** (nous), et **they** (ils ou elles).\n"
"Par exemple : **They like walking.** (Ils aiment marcher.)\n"
"Deuxième forme, **likes** (aime) et le verbe en -ing : avec **he** (il), **she** (elle), **it** (il ou elle), ou un prénom.\n"
"Par exemple : **Tom likes swimming.** (Tom aime nager.)\n"
"Troisième forme, **love** (adorer) et le verbe en -ing : pour une activité qu'on aime beaucoup.\n"
"Par exemple : **She loves drawing.** (Elle adore dessiner.)\n"
"Quatrième forme, on précise l'activité : on ajoute une information après le verbe en -ing.\n"
"Par exemple : **I like playing tennis.** (J'aime jouer au tennis.)\n"
"Pour écrire le verbe en -ing, on suit les règles du cours « Dire ce qu'on fait maintenant ».",
"La structure : le sujet, puis **like** (aimer) ou **love** (adorer), puis le verbe en -ing, puis une information si besoin.\n"
"Par exemple : **We like drawing cats.** (Nous aimons dessiner des chats.)")
