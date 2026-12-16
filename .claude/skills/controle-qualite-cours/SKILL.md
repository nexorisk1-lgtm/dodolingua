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
- Format validé : celui du cours « Dire qui on est » (`v3_a1_01_1`, 43 étapes). Ne pas changer la forme sans accord.
- Sauvegarde avant toute modification en base (table `grammar_steps_backup_<date>_<motif>`). Pas de DELETE.
- 3 testeurs (prof d'anglais, non-lecteur, développeur QA) PUIS Claude refait un passage complet. Raïssa ne reçoit que du testé.

## 1. Écriture (ce que la voix lit)
- Aucun mot en MAJUSCULES (anglais ou français) : la voix épelle. « **to be** », « **are** », « **Who is** », « **toujours** ». Sigles admis : OK, UK, TV, USA, BBC.
- Jamais « Flashcard ». Pas de jargon : contraction/contracté(e) → « forme courte », « En raccourci » ; ni « mot interrogatif », « pronom complément », « auxiliaire ».
- EXCEPTION validée par Raïssa : dans les étapes « Structure », on garde la formule du cours validé : « forme interrogative », « sujet + verbe ». Ne pas la retirer.
- Lettre seule : « un s », jamais « S majuscule ».
- Les « ou » et les parenthèses font une pause : écrire « il, ou elle », « ils, ou elles », « tu, ou vous ».
- Consignes courtes, dites une seule fois : « À toi ! », « Touche le micro. ».
- Rien n'est dit deux fois : l'intro d'une étape ne répète pas la règle qui s'ouvre (sinon intro = titre seul).
- Phrase à répéter : le français une fois, AVANT l'anglais, jamais après.

## 2. Contenu
- Anglais britannique, phrases ≤ 6 mots, traductions justes, genres variés (il / elle).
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

## 5. Vérifications automatiques (SQL, à lancer sur les cours touchés)
```sql
with s as (select topic_id, position, content_json::text t from grammar_steps where topic_id like 'v3_a1_%')
select count(*) filter (where t ~ '\m(?!OK|UK|TV|USA|BBC|DJ|ID)[A-Z]{2,}\M') majuscules,
       count(*) filter (where t ~* 'flash-?card') flashcard,
       count(*) filter (where t ~ '"Ils (sont|ne )') ils_sans_elles,
       count(*) filter (where t ~* 'contract|mot interrogatif|pronom compl') jargon
from s;
```
Tout doit être à 0. La fonction SQL `dodo_fix_text(text)` corrige automatiquement majuscules, Flashcard,
« Ils sont » → « Ils, ou elles, sont » et « forme contractée » → « forme courte ».
