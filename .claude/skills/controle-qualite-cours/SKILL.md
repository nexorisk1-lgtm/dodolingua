---
name: controle-qualite-cours
description: Contrôle qualité DodoLingua — à utiliser AVANT d'écrire, modifier, relire ou livrer tout cours de grammaire ou de vocabulaire (A1, A2, B1…). Regroupe tous les retours de Raïssa pour ne jamais refaire les mêmes erreurs.
---

# Contrôle qualité des cours DodoLingua

Tous les retours de Raïssa (14, 15 et 16/12/2026), à appliquer à CHAQUE cours écrit, corrigé ou relu.
Un seul point non respecté = le cours ne part pas. Chaque nouveau retour de Raïssa s'ajoute ici
(et dans `docs/CHECKLIST_QUALITE_COURS.md`).

## 0. Méthode
- Ne toucher QUE ce que Raïssa a demandé. Jamais remplacer un cours sans son « oui » explicite.
- Format validé : la MAQUETTE de la section 6 (cours `v3_a1_01_1`, 43 étapes). Tous les cours la suivent strictement.
- Sauvegarde avant toute modification en base (table `grammar_steps_backup_<date>_<motif>`). Pas de DELETE.
- 3 testeurs (prof d'anglais, non-lecteur, développeur QA) PUIS Claude refait un passage complet. Raïssa ne reçoit que du testé.

## 1. Écriture (ce que la voix lit)
- Aucun mot en MAJUSCULES (anglais ou français) : la voix épelle. « **to be** », « **are** », « **Who is** », « **toujours** ». Sigles admis : OK, UK, TV, USA, BBC.
- Jamais « Flashcard ». Pas de jargon : contraction/contracté(e) → « forme courte », « En raccourci » ; ni « auxiliaire ». Exception (Raïssa 17/12) : les noms de grammaire scolaires (mot interrogatif, pronom complément, adjectif possessif, pronom possessif…) sont permis dans les FORMULES et nommés UNE fois dans « Bienvenue » (« En classe, on les appelle… »), jamais dans les explications.
- EXCEPTION validée par Raïssa : dans les étapes « Structure », on garde la formule du cours validé : « forme interrogative », « sujet + verbe ». Ne pas la retirer.
- Lettre seule : « un s », jamais « S majuscule ».
- Les « ou » et les parenthèses font une pause : écrire « il, ou elle », « ils, ou elles », « tu, ou vous ».
- Consignes courtes, dites une seule fois : « À toi ! », « Touche le micro. ».
- Rien n'est dit deux fois : l'intro d'une étape ne répète pas la règle qui s'ouvre (sinon intro = titre seul).
- Phrase à répéter : le français une fois, AVANT l'anglais, jamais après.

## 2. Contenu
- Anglais britannique, phrases ≤ 6 mots en A1 (≤ 8 en A2, ≤ 10 en B1), traductions justes, genres variés (il / elle).
- **They = « ils, ou elles » partout**, y compris dans les traductions d'exemples : « They are ready. → Ils, ou elles, sont prêts. »
- Pluriel toujours précisé : « Au pluriel (**you**, **we**, **they**) et avec **I** (je) ».
- Exemples : chaque forme montre TOUTES les personnes concernées
  (is / is not → he, **she**, it ; are / are not → **you**, we, they ; am → I).
- Tableaux complets (I, you, he, she, it, we, they) ; dire ce qui ne change pas (« you et it ne changent pas ») ;
  them = eux, elles (ils).
- Présenter une forme en 2 temps : « on commence par **Who am**. Avec le sujet, ça donne : **Who am I?** (Qui suis-je ?) ».
- Règle du s : « on ajoute **toujours** un s » avec he, she, it.
- Forme courte (I'm, isn't…) seulement APRÈS l'étape « En raccourci » du cours où elle est apprise.
- Liste de mots (séparateur « ou ») ≠ formule : « La liste », « Il y a : », sans exemple.
- Notion utilisée seulement après le cours qui l'enseigne. Aucun doublon d'exercice.

## 3. QCM et puzzles
- Une seule bonne réponse ; mauvaises réponses plausibles.
- Le « Pourquoi ? » correspond À LA RÉPONSE CHOISIE, jamais une phrase générique.
  Le code le fait (`diagnoseEnglish` dans `GrammarStepV6.tsx`) : not manquant, mauvais verbe être selon le sujet,
  Who / What, ordre de la question, amn't. Si une mauvaise option n'entre pas dans ces cas
  (ex. mauvais sujet pour la situation), lui mettre son propre `explanation_fr`.
- L'explication est dite ET reste affichée, puis « Essaie encore ! ».
- Puzzle : une phrase incomplète ou fausse est corrigée aussi, avec ce qui manque.

## 4. Parcours non-lecteur
- Tout est dit ; rien n'attend un bouton écrit ; la surbrillance suit la voix.
- Toucher un élément pendant la lecture : on l'entend, puis la lecture reprend.
- Micro : s'ouvre seul après « À toi ! », on réécoute sa voix, « Bravo » ou « Presque », 2 essais.
- Fin : Dodo + confettis, « Le bouton bleu : la leçon suivante. Le bouton gris : refaire la leçon. »

## 6. LA MAQUETTE (le « masque ») — obligatoire pour TOUT cours
Référence : `v3_a1_01_1` (validé par Raïssa le 16/12). Chaque cours a EXACTEMENT 43 étapes, mêmes positions,
mêmes types, mêmes champs JSON (copier la forme du JSON de 01_1, position par position).

| Pos | Type | Rôle |
|---|---|---|
| 1 | intro | « Bienvenue 👋 » : 1️⃣ à quoi sert la notion, 2️⃣ ses formes, 3️⃣ la structure simple (sujet, puis verbe…, puis information), 👉 « Prêt ? On commence. » |
| 2 | intro | « Première forme : **X** » : quand on l'utilise + « Avec le sujet, ça donne : **X Y** (traduction) » + 2 exemples |
| 3 | discover_text | phrase-modèle décortiquée (tokens colorés + meaning_fr) |
| 4 | intro | « Structure avec **X** » : 💡 règle + `formula` (charte : sujet + verbe … + information / adjectif / nom) + `example` |
| 5 | repeat | « Écoute et répète » (audio_fr puis audio_full, émoji) |
| 6–9 | idem 2–5 | deuxième forme |
| 10–13 | idem 2–5 | troisième forme (si la notion n'a que 2 formes : la forme au pluriel, ou dans une question/négation déjà apprise, ou un 2e usage) |
| 14–16 | intro | « Erreur fréquente » ×3 : ❌ phrase fausse, 🔍 pourquoi, ✅ la bonne phrase |
| 17 | intro | « Attention : ne pas confondre » (qui va avec quoi) + 💡 astuce |
| 18 | pattern | « Récap » : tableau complet (toutes les personnes) + note_fr |
| 19 | pattern | « Récap : formes courtes » = l'étape « En raccourci ». S'il n'y a pas de forme courte : 2e tableau utile (ex. question, négation, singulier/pluriel) |
| 20–24 | recognition | « Reconnaissance » ×5 : 3 options, 1 bonne, explanation_fr + explication par mauvaise option si le code ne la trouve pas |
| 25–30 | tap_build | 6 phrases à construire (1re consigne « Pratiquons en construisant des phrases. Construis la phrase. », puis « Construis la phrase suivante. », la 6e « Construis la dernière phrase. »), distractors, explanation_fr, audio_target_fr |
| 31 | dialog | mini-dialogue : question entendue (traduite) ; réponse oui/non avec ce qui est appris |
| 32–36 | repeat | « Dis la phrase en anglais » ×5 (audio_intro = « <français>. Dis la phrase en anglais. ») |
| 37–42 | recognition | « Quiz éclair » ×6 (phrases différentes de 20–24) |
| 43 | validation_final | « Empreinte mentale » : audio_intro « Bravo ! Tu sais maintenant… » + 5 achievements |

### Charte des mots de grammaire (décision de Raïssa)
- Dans les formules Structure, les récaps et les règles : on garde les mots du cours validé (sujet, verbe, information, adjectif, nom, forme interrogative, « conjugué », « première personne du singulier ») — TOUJOURS suivis de l'exemple entre parenthèses : « **I** (je) ».
- Dans les consignes, les explications des QCM et les dialogues : des mots simples.

### Adapter un cours à la maquette
- **Il manque des éléments** (cours courts, fichiers Word incomplets) : les ajouter en suivant le tableau, avec des phrases ≤ 6 mots qui n'utilisent que ce qui est déjà appris (cours précédents + ce cours).
- **C'est trop long** (fichiers Word ChatGPT) : réduire intelligemment : garder les 3 formes les plus utiles, les 3 erreurs les plus fréquentes chez les francophones, couper les variantes rares et les explications longues ; une idée par règle.
- **Cohérence** : ordre des notions (rien d'utilisé avant d'être appris ; seule la question du dialogue peut être nouvelle car elle est traduite), aucun doublon de phrase entre 3, 5, 20–24, 25–30, 32–36, 37–42 (sauf 32–36 qui reprennent les phrases-modèles), grammaire et traductions vérifiées par le testeur « prof ».
- Puis passer les sections 1 à 5 de cette compétence.

## 5. Vérifications automatiques (SQL, à lancer sur les cours touchés)
```sql
-- (formules exclues : les termes scolaires y sont permis ; « auxiliaire » aussi, et une fois dans Bienvenue)
with s as (select topic_id, position, (content_json - 'formula')::text t from grammar_steps where topic_id like 'v3_a1_%' and position > 1)
select count(*) filter (where t ~ '\m(?!OK|UK|TV|USA|BBC|DJ|ID)[A-Z]{2,}\M') majuscules,
       count(*) filter (where t ~* 'flash-?card') flashcard,
       count(*) filter (where t ~ '"Ils (sont|ne )') ils_sans_elles,
       count(*) filter (where t ~* 'contract|auxiliaire') jargon
from s;
```
Tout doit être à 0. La fonction SQL `dodo_fix_text(text)` corrige automatiquement majuscules, Flashcard,
« Ils sont » → « Ils, ou elles, sont » et « forme contractée » → « forme courte ».

Conformité à la maquette (doit renvoyer 0 ligne) :
```sql
select g.topic_id, g.position, g.type, m.type attendu from grammar_steps g
left join grammar_steps m on m.topic_id='v3_a1_01_1' and m.position=g.position
where g.topic_id = '<cours>' and g.type is distinct from m.type
union all select '<cours>', null, 'nombre', count(*)::text from grammar_steps where topic_id='<cours>' having count(*)<>43;
```

## 7. Couleurs (charte 16/12)
bleu = sujet · rouge = verbe conjugué ou son aide (have, do, is…) · vert = information · jaune = mot-clé de la leçon (not, mot question, should, can…) · violet = 2e verbe (participe passé, verbe en ing). Pas d'orange.

## 8. Cours écrits par ChatGPT
Raïssa utilise le canevas « Canevas DodoLingua pour ChatGPT » (doc Claude). Un cours reçu de ChatGPT passe quand même toutes les sections ci-dessus avant d'entrer dans l'app.

## 9. Deux types de cours (décision de Raïssa, 16/12)
- **Construction** (presque tous) : maquette stricte.
- **Reconnaissance** (apprendre une liste de mots, ex. `v3_a1_02_1` « Dire qui : je, tu, il, elle… ») : mêmes 43 positions, avec
  4, 8, 12 = « Les mots à retenir » (intro sans formule) ; 19 = une personne ou plusieurs ;
  25 à 30 = `recognition` « Écoute et choisis » (`listen_en` + `hide_text`, réponses émoji + français) ;
  31 à 36 = `repeat` mode `say` (« Comment dis-tu … ? », réponse d'un mot). Le contrôle de maquette tolère ces types-là.
- Formules : composants génériques seulement (« sujet + verbe **to be** + information »), JAMAIS de mots de l'exemple ni de traduction entre parenthèses. L'appli dit la décomposition « I, c'est le sujet. » en reliant les mots de l'exemple aux cases par leur couleur.
- Micro sur un seul mot : l'appli accepte les sons proches (we/oui, I/eye/hi, he/hi…) : `saidRight` dans GrammarStepV6.

## 10. Retours de Raïssa du 16/12 soir (cours 1) — à vérifier sur TOUT cours
- **Aucun émoji n'est lu** (« personne levant la main », « tête d'homme ») : `cleanForSpeech` les retire ; ne jamais compter sur la voix pour décrire une image.
- **« Je. » seul est lu « jeudi »** : `cleanForSpeech` le fait dire « jeu » (même son). Vérifier toute traduction d'un mot seul.
- **La voix d'intro correspond au titre** (titre « I et we » → « parler de toi, et de toi avec les autres »).
- **Un mot seul n'est pas un exemple** : la voix dit « On dit **she** pour elle », pas « Par exemple : she, elle ». Idem après « La bonne réponse est : ».
- **Découverte de mots** : un pavé par mot, empilés (icône + phrase de situation + mot), jamais des tuiles côte à côte (« je nous » ne veut rien dire).
- **Répétition : un mot (ou une phrase) par exercice**, jamais « He. She. It. They. » d'un coup ; un mot à deux sens (you) une seule fois.
- **they** = « ils, ou elles, au pluriel ».
- **Questions dites** : éviter « Qui est-ce ? » (lu « qui est ce ») ; préférer « Que veut dire ce mot ? ».
- **« Dis-le en anglais »** : charte des cours validés (v3_a1_01_1, 32-36) : « <français>. Dis la phrase en anglais. » ; pas de « Dodo te demande », pas de drapeaux, le français jamais dit deux fois.
- **Avant toute livraison** : simulation écrite de la voix étape par étape (cleanForSpeech appliqué) + relecture non-lecteur + prof. Ne jamais livrer un cours sans ce passage.
- (16/12 nuit) Erreurs fréquentes : « La bonne réponse est : **it**, pour elle » (sans « on dit »). Ailleurs : « On dit X pour y ».
- (16/12 nuit) we = « toi et d'autres personnes » (pas « tes amis » seulement, sinon un non-lecteur associe we à « amis »). they = plusieurs personnes, plusieurs choses, ou plusieurs animaux. it = une chose ou un animal, au masculin ou au féminin. you = tu, vous, et le vous de politesse.
- (16/12 nuit) Bienvenue : lister TOUTES les situations enseignées (moi, moi avec d'autres, à une personne, les autres).

## 11. Modèle validé pour les cours de RECONNAISSANCE (Raïssa, 16/12 nuit)
Référence : `v3_a1_02_1` « Dire qui : je, tu, il, elle… » (validé, 47 étapes) ; générateur `/home/claude/gram/pilote/c02_1_v2.py`.
S'applique aux cours « familles de mots » qui suivent le même découpage moi / moi avec d'autres / à une personne / les autres :
02_1 (sujets), 02_2 (me, you, him…), 02_3 (my, your, his…), 02_4 (mine, yours, his…). Tous les autres cours = maquette de construction.
- **they** : toujours précisé « ils, ou elles, au pluriel » quand le mot est présenté seul ou défini (règles, tableaux, « (ils, ou elles, au pluriel) »). Idem pour them, their, theirs : « eux, ou elles, au pluriel »…


## 12. Retours de Raïssa du 17/12 (cours 01_3, 02_2, 02_3, 02_4) — à appliquer PARTOUT
- « Avec le sujet, ça donne : » → on S'ARRÊTE aux deux points ; le pavé exemple suit directement (pas de phrase répétée dans le texte).
- Formules : le mot question devient « mot interrogatif » (ex. mot interrogatif + verbe to be + sujet) ; l'exemple dessous montre Who.
- Règle qui finit par « : » + un mot seul → voix « My, pour dire mon, ma, ou mes » (pas de « On dit », pas de « pour dire » dans le texte : « Quand la chose est seulement à toi : »).
- Voix : « On dit X pour dire y » (pas « pour y ») ; « La bonne réponse est : X, pour dire y » ; jamais « Par exemple » après « La bonne réponse / phrase / question est : ». (code v10.61)
- Pause (~0,8 s) entre chaque phrase d'un pavé (« Quelqu'un demande qui est là. » … « C'est toi. »). (code v10.61)
- Erreur fréquente : le pavé ❌ dit toujours « C'est une erreur. » (sinon le « Pourquoi ? » ne se raccroche à rien).
- Bienvenue : nommer le terme de grammaire (« En classe, on les appelle les adjectifs possessifs ») pour les élèves de collège / lycée.
- Cours de reconnaissance : une formule + exemple sur l'étape 3 (ex. sujet + verbe to be + adjectif possessif + nom = It is my book).
- Récap « le mot que tu connais » : « je devient moi », « tu devient toi : je parle directement à une personne » ; « la forme ne change pas » (pas « il ne change pas »).
- you = parler DIRECTEMENT à une personne (le dire).
- Préciser à qui : « son, sa, ou ses : c'est à lui » / « c'est à elle » ; their = « leur, ou leurs : c'est à eux, ou à elles, au pluriel ».
- mine / yours… = le mien, le tien, le sien, le nôtre, le vôtre, le leur (pas « à moi », qui fait doublon).
- its = objet, ou animal qu'on ne connaît pas. Pour SON animal à soi, un Anglais dit his / her (ne jamais faire « It is its bed » pour « ton chat »).
- Dans le 💡, introduire les exemples par « Par exemple : » (« Après ces mots, il y a toujours une chose. Par exemple : my book »).
- Versions validées datées : table grammar_steps_valide_20261217 (02_1, 01_1, 01_2 validés le 17/12).
- QCM à l'oral (relecture A2, 17/12) : une mauvaise réponse ne doit JAMAIS sonner comme la bonne (biger / bigger, happyer / happier, ton ami / ton amie). Choisir des erreurs qu'on ENTEND (big than, more happy, the goodest…).
- Mauvaise réponse grammaticalement juste en anglais (« I am going to answer it ») : à éviter ; si gardée, le contexte doit la rendre clairement fausse.

## 13. Retours de Raïssa du 17/12 matin (01_3, 02_2, 02_3, 03_1) — à appliquer PARTOUT
- Bienvenue : jamais « En classe » → « En anglais, **Who** fait partie des mots interrogatifs. » / « En anglais, ces mots s'appellent les pronoms compléments. »
- Situations avec exemple : la voix dit « On dit : It is you. C'est toi. » (jamais « Par exemple » après une situation). (code v10.62)
- Langue de la voix : un mot anglais est TOUJOURS dit par la voix anglaise, un mot français par la voix française (« c'est le verbe » en français, « to be » en anglais). Mettre les mots anglais en **gras** dans les textes français. (code v10.62 pour les formules)
- Tableau « je devient moi » : la voix dit « I » (anglais) « devient » (français) « me » (anglais), puis la traduction. (code v10.62)
- Couleurs : article (a, an, the) TOUJOURS jaune ; le nom ou le métier qui suit en vert ; mot interrogatif jaune. Deux mots voisins ne doivent pas avoir la même couleur quand ils ont des rôles différents (article / nom). Dans les formules : « article indéfini » / « article défini » (mot générique, jamais **a** dans la formule).
- Formules : toujours des mots GÉNÉRIQUES (sujet, verbe to be, article indéfini, nom, métier…), jamais le mot anglais lui-même.
- a / an : dire « consonne » et « voyelle (a, e, i, o, u) ». Pour un métier aussi, on regarde la première lettre (a cook, an actor). Toujours expliquer POURQUOI dans le 🔍 (« Devant un nom de métier, il faut toujours l'article a ou an »).
- Erreur fréquente : ❌ « **It is a orange.** C'est une erreur. » (pas de doublon « cette phrase est incorrecte »).
- Ordre des cours : ne pas bloquer un contenu sur l'ordre ; le parcours (grammaire + vocabulaire + checkpoints) sera réordonné à la fin (décision du 17/12).

## 14. Retours de Raïssa du 17/12 midi (02_2, 02_3, 02_4)
- Tableau « I → me » : traduction « « je » est remplacé par « me », ou « moi » » (les guillemets « » font une petite pause à l'oral, code v10.63). Jamais « nous devient nous ».
- Étapes Structure : la voix cite TOUS les mots du groupe (« Voyons la structure avec **us**, **you** et **them** »), puis la formule, puis l'exemple.
- Ne jamais exiger dans un exercice un mot jamais expliqué (ex. « to » de « listen to »).
- Un même mot ne doit pas être dans deux groupes (your / yours seulement dans un groupe).
- leur / leurs : « leur, au singulier, ou leurs, au pluriel » (homophones à l'oral).
- Pronoms possessifs : exemples au singulier ET au pluriel (This phone is mine / These phones are mine) ; dire que **to be** s'accorde (is / are) et que **it** n'a pas de forme seule.
- Les listes « Attention » doivent être complètes (I, you, he, she, it, we, they), sinon on croit qu'une forme n'existe pas.
- Tableaux : rien ne doit déborder de l'écran (code v10.63 : la traduction passe à la ligne).
- Pronoms (me / my / mine) : même découpage dans les 3 cours → groupe 1 = moi seul ; groupe 2 = lui, elle, une chose ; groupe 3 = nous, you (toi ET vous), eux. you / your / yours dans le 3e groupe seulement.

## 15. Mots de grammaire à apprendre (Raïssa 20/12)
- Dans « Bienvenue », le nom scolaire (« ces mots s'appellent les … », « fait partie des … ») s'écrit `++terme++` : affiché en gras bleu, dit en français. Terme anglais (present perfect…) : `**terme**` (voix anglaise).
- Pavé 2 de « Bienvenue » : seulement le français (« moi, toi, lui… »), jamais la liste des mots anglais qu'on va apprendre.

## 16. Retours Raïssa du 20/12 (après-midi)
- Toute phrase anglaise en gras est dite par la voix anglaise (règle code v10.65) ; vérifier à l'écoute les pavés « Erreur fréquente ».
- Possessifs : chaque groupe commence de la même façon (« Pour une chose qui est à… » / « Quand la chose est à… ») ; my / mine = à moi (jamais « à toi »).
- Listes de choix (usages, formes) : séparer par « ou », jamais par « puis ».
- Métier : un exemple avec **a** ET un exemple avec **an**.
- « Première fois » seul est flou : dire « que tu vois pour la première fois ».
- Puzzle : si la bonne réponse commence par une majuscule, le piège équivalent aussi (géré dans le code).
- « Suivant » montre d'abord les blocs encore cachés (code).
- Pavés « Attention » : la voix annonce « Par exemple : ».
- Singulier / pluriel : deux pavés d'exemple séparés, étiquetés « Exemple avec une seule chose » / « Exemple avec plusieurs choses » (dits à voix haute avant chaque exemple) (label_fr), jamais côte à côte dans le même pavé ; astuce « le mot ne change pas, c'est le nom qui prend un s ».
- Dire « devant un nom » / « seul, sans nom après » (jamais « avec la chose / sans la chose »).
- « Pourquoi ? » : nommer le rôle de chaque mot (sujet, pronom complément, adjectif possessif, pronom possessif, consonne / voyelle, chose unique / déjà connue). Le code le fait pour les puzzles et les QCM sans explication écrite ; les explications écrites suivent le même modèle.
- Patterns de comparaison (I / me / my / mine) : chaque ligne dit le rôle du mot et sa place.
- Ne jamais forcer « trois mots / trois formes » pour allonger un cours : s'il n'y a que deux formes, le cours est plus court (Raïssa 20/12).
- Bienvenue, pavé « La structure simple » : quand on décrit un mot (« le mot qui dit à qui est la chose »), on ajoute son nom entre parenthèses, en bleu : (++adjectif possessif++). Même mot que dans la formule.
- Voix des structures : « Voici la formule, puis deux exemples. » → « La formule : l'adjectif possessif, puis le nom. » → « Exemple avec une seule chose : … » (code v10.67).
- PARTOUT (astuces, erreurs, explications, pas seulement Bienvenue) : un mot décrit par une périphrase est suivi de son nom en bleu entre parenthèses : « la personne qui fait l'action (le ++sujet++) », « le mot qui dit comment (l'++adverbe++) », « le mot qui demande (le ++mot interrogatif++) ». La formule utilise le même nom (ex. « adverbe » et non « information » pour 25_1 / 25_2).
- FORMULE : toujours dite par la voix française (« information », « nom »…), sauf une case entièrement anglaise (**this**). Dans la décomposition, chaque mot de l'exemple dit son rôle (« blue, c'est l'information ») — code v10.68.
- Articles : toujours nommés dans les explications : « il manque l'article indéfini **a** », « on met l'article défini **the**, pas l'article indéfini **a** ».
- Ne jamais écrire « un son a » (la voix fait la liaison « un sona ») : écrire « une voyelle : a, e, i, o, u » / « une consonne, p ».
- « dans un cours précédent », jamais « dans le cours précédent » (l'ordre des cours va changer).
- Traductions des possessifs : toujours singulier ET pluriel (le mien, la mienne, les miens, les miennes).
- Exercices a / the : chaque phrase dit le contexte (« Tu connais déjà ce chat », « Tu le vois pour la première fois », « Il n'y a qu'une lune »). Éviter « C'est ton chat » → en anglais on dirait « my cat ».
- a / an / the : dire « une chose, ou un animal » (pas seulement « une chose »).
- Patterns de comparaison : la traduction de chaque ligne nomme le rôle ET le mot (« le sujet **I** fait l'action, avant le verbe ») ; pas d'astuce récapitulative en plus.
- Cours validés (harmo_status = done, copie datée dans grammar_steps_valide_20261220) : on n'y touche plus, sauf une règle décidée « à répercuter partout » — et alors seulement ces éléments-là.
- Démonstratifs (this, that, these, those) : couleur jaune (petit mot devant le nom), formule « démonstratif », toujours nommés (« le démonstratif **that** »). Contexte près / loin dit dans chaque exercice.
- Formules : une case qui représente une FAMILLE de mots prend le nom de la famille (« démonstratif », « verbe modal **can** ») ; un mot fixe qui est l'objet du cours (than, if, will…) reste en anglais.
- Bienvenue « Il y a trois formes / choses » : « A, B, et C » ; « trois usages » : « A, ou B, ou C ».
- Schéma coloré (rule.schema) : chaque mot apparaît et grossit quand la voix le dit (code v10.70).

## 17. Contrôle AUTOMATIQUE obligatoire (Raïssa 20/12 : « je ne veux plus remonter les mêmes erreurs »)
- Avant de livrer ou de dire qu'un cours est prêt : exporter les étapes (JSON) et lancer `python3 scripts/qc_cours.py export.json`. Zéro alerte attendue (sauf mot fixe sans famille, ex. **there**, justifié).
- Il vérifie : formules génériques, couleurs (petits mots devant le nom en jaune), deux mots voisins de même couleur, « côte à côte », « Voici les mots », « un son a », « le cours précédent », « Première fois. », « avec / sans la chose », « vu dans un autre cours », MAJUSCULES, Flashcard, « puis » dans les listes, format « C'est une erreur. », Bienvenue (pas d'anglais en pavé 2, nom scolaire en bleu, structure nommée), QCM sans explication, périphrase sans nom, voix des patterns.
- Le script ne voit pas le sens (traductions, justesse des « Pourquoi ») : relecture humaine (testeurs) toujours nécessaire.
- Couleurs de la charte : sujet bleu, verbe rouge, information / nom vert, petits mots devant le nom + mot interrogatif + quantité + préposition jaune, négation / auxiliaire / verbe en ing / conjonction / adjectif devant le nom / nombre de fois violet.
- Mot fixe anglais dans une formule (**there**) : ajouter "say_fr" (« il y a ») → la voix dit « qui veut dire : il y a » et, dans l'exemple, « There, ça veut dire : il y a ».
- Ne pas confondre singulier / pluriel : schéma démonstratif + nom + verbe + information, avec le verbe nommé (this / that → is ; these / those → are).

## 18. Retours Raïssa du 20/12 (soir) — pluriels et démonstratifs
- Récap « transformation » (singulier → pluriel, etc.) : JAMAIS « chien, chiens ». Chaque ligne = « **dog** au singulier devient **dogs** au pluriel, ça veut dire chien » (champs `subject_label_fr`, `marker_label_fr`, `link_fr: "reste"` si le mot ne change pas ; code v10.72). Vérifié par `qc_cours.py` (PATTERN_TRANSFO).
- Formule : toujours « verbe **to be** », jamais « verbe **are** / **is** » (FORMULE_VERBE).
- Bienvenue : « A, B, et C » pour les formes, même si la phrase ne commence pas par « Il y a » (« X a trois formes : … ») ; jamais « puis ». Contrôle élargi.
- « pour présenter » : toujours préciser « une seule chose » ou « plusieurs choses ».
- Le mot anglais est traduit par « qui veut dire / qui veulent dire … », pas juste entre parenthèses, dans le pavé 1 de Bienvenue.
- Une explication n'utilise JAMAIS une règle que le cours n'a pas apprise (ex. « une voyelle avant le y »). Les exceptions ne s'inventent pas en règle : on renvoie au cours qui les traite (« Tu les verras dans le cours « Les pluriels spéciaux » »).
- « À apprendre par cœur » = on donne la LISTE des mots (« **child** devient **children** (enfant) … »).
- La maquette n'est pas obligatoire : 2 formes si le sujet n'en a que 2 ; pas de structure inventée quand il n'y en a pas ; les exceptions sont acceptées et dites.
- Récap « verbe + nom » : la note précise « une seule chose, une seule personne, ou un seul animal : **is**. Plusieurs … : **are** ».
- Puzzles : le « Pourquoi » explique TOUJOURS la raison (formation du pluriel, s du verbe avec he/she/it, pluriel par cœur). « Ici, on met X, pas Y. » seul est interdit : le code ajoute l'explication écrite du cours (v10.72). Test : `npx tsx /tmp/qc2/diag.ts` → 0 sans explication.


## 19. Retours du 21/12 (test du cours 11) — voir aussi docs/CHECKLIST_QUALITE_COURS.md section J
Français irréprochable (majuscules, y compris dans les formules ; point après la parenthèse) ; pas de « … » dans les traductions ;
texte aéré (une forme par ligne) ; Découverte = étapes dans l'ordre puis « Avec la structure complète, ça donne : » à la ligne ;
pas de listes sans valeur ajoutée ; voix Structure qui nomme la structure ; erreurs sans « Sens voulu » ; « Pourquoi ? » sans le mot
répété en tête et avec la raison complète ; un losange par pavé dans Attention ; mots variés, ~10 QCM, 2 répétitions par forme.

## 20. Retours de Raïssa du 21/12 soir (cours 11 v2 → v5)
- Une forme = une structure ; l'astuce reste dans la structure de sa forme.
- Toute structure des exercices est d'abord enseignée comme forme (ex. « décrire » : These dogs are big).
- those = « ces, là-bas » dans les traductions.
- Vocabulaire du parcours A1 uniquement (mots appris avant le cours, liste « mots à réutiliser » en priorité).
- Fin de cours : dialogue, « Dis la phrase » équilibré par forme, 4 Quiz éclair, bilan (comme les cours validés).
- Détail : docs/CHECKLIST_QUALITE_COURS.md, section J.

## 21. Parcours « juste à temps » (24/12)
Voir docs/CHECKLIST_QUALITE_COURS.md, section K : vocabulaire sur l'ordre du parcours consolidé, mot nouveau présenté avant d'être manipulé, mots anciens à retrouver, notion entendue avant d'être produite, cours validés ajustables (phrases et exercices) avec accord.

## 22. Bienvenue (26/12) et cohérence (25/12)
- Bienvenue : pavé 1 = ce qu'on apprend dans ce cours + règle générale + nom scolaire + exceptions renvoyées au bon cours ; pavé 2 = « Il y a N formes : » puis « Première forme… », « Deuxième forme… » (quand l'utiliser + exemple sur sa ligne) ; pavé 3 = structure bloc par bloc, noms scolaires expliqués avec exemple, phrase d'exemple traduite. Modèle : `scripts/conv_chatgpt/bienvenue_v2.py`.
- Un mot remplacé l'est PARTOUT (puzzle, mots décortiqués et leur sens, explications, traduction, accords, lettre citée). `qc_cours.py` contrôle MORCEAUX_PHRASE, QCM_PHRASE, LETTRE, BIENVENUE_TRAD.
- Passer `qc_cours.py` sur TOUS les cours 11 à 42 avant toute livraison.

## 23. Retours du 26/12 (2e partie) — voir checklist section M
Bienvenue « Pour …, il existe N formes : » + astuce 💡 pour les exceptions (nom du cours) ; voyelle (a, e, i, o, u) / consonne (b, c, d, f, l…) ; verbe to be toujours nommé ; voix off qui cite la forme ; plusieurs images au pluriel ; listes à tirets ; mots anglais faux en gras ; losange seulement sur les titres de bloc ; une explication par erreur dans le puzzle.
