# DodoLingua — règles permanentes pour Claude

Application familiale d'apprentissage de l'anglais (6 à 50 ans), propriété de Raïssa.
Prod : https://dodolingua.vercel.app — push sur `main` = mise en ligne (Vercel).
Base : Supabase `whrmvuriztdxjwghfwvb`. Docs projet : `~/Desktop/projet DodoLingua/`.

## 1. RÈGLE N°1 : deux parcours, toujours

Chaque écran, chaque bouton, chaque consigne doit marcher pour :
- **lecteur** : sait lire (enfant scolarisé, ado, adulte) ;
- **non-lecteur (« oral »)** : ne sait pas lire (adultes de la famille, petits enfants).

Checklist à vérifier pour TOUTE modification :
- [ ] Toute consigne est **dite à voix haute** (bouton 🔊 ou lecture automatique).
- [ ] Aucune action ne dépend d'un mot écrit (« Suivant », « Valider »…) : icône + voix, ou avance automatique.
- [ ] Les choix sont des **images / émojis** assez grands (cible ≥ 44 px), et la visite guidée « projecteur »
      (`src/components/coach/TutorTour.tsx`, attribut `data-tour`) montre où toucher.
- [ ] Les messages d'erreur sont aussi **dits** et donnent une action en icône.
- [ ] Mode `reading_mode = 'oral'` (table `user_preferences`, et localStorage `dodo_reading_mode`) :
      lecture automatique du français en plus de l'anglais.
- [ ] Le texte reste présent pour les lecteurs (jamais de son sans texte équivalent).

## 2. Équipe et méthode de travail

Décision de Raïssa (14/12) : elle ne doit plus servir de testeuse. 3 testeurs passent AVANT Claude, puis Claude vérifie lui-même ; Raïssa ne reçoit que du travail déjà testé.
1. **Testeur « prof d'anglais »** : contenu juste (anglais britannique), ordre des notions (rien utilisé avant d'être appris), aucun doublon, aucun jargon, phrases ≤ 6 mots.
2. **Testeur « non-lecteur »** : parcours entier en voix simulée dans le navigateur de test, en se mettant à la place de quelqu'un qui ne sait pas lire : tout est dit, rien ne bloque, rien ne dépend d'un mot écrit, on sait où regarder.
3. **Testeur « développeur QA »** : relit le code (iPhone Safari, iPad, Android Chrome, ordinateur), courses, sons, retours en arrière.
4. Claude corrige, `next build` sans erreur, push, puis **refait lui-même un passage complet** et note le test dans le doc projet (`plan-grammaire-a1.md` pour la grammaire, `plan-integration-tuteur-vocal.md` pour le coach).
5 bis. **Ne toucher QUE ce que Raïssa a demandé** (règle du 14/12) : ses retours sur un cours existant = corrections ciblées dans ce cours. Ne jamais remplacer un cours par une nouvelle version sans son « oui » explicite (une question restée sans réponse n'est pas un oui).
5. Raïssa ne teste que ce que la machine ne peut pas tester (micro, vrai son, iPhone) : au plus 1 cours par lot.
Le micro ne peut pas être testé dans le navigateur de test : le dire, et demander à Raïssa de tester sur téléphone.

## 3. Règles produit

- Anglais britannique par défaut (Dodo, cours, situations). Exception décidée par Raïssa le 13/12 : dans Discuter / Surprends-moi, des partenaires à d'autres accents (américain, écossais, nigérian…) sont autorisés ; l'accent annoncé = la voix réellement entendue.
- Exception décidée par Raïssa le 14/12 : dans les livres, accent 🇬🇧 par défaut et 🇺🇸 au choix (bouton drapeau) ; sans voix de cet accent sur l'appareil, retour au britannique.
- Exception décidée par Raïssa (v10.9) : pendant un appel avec un partenaire, aucun texte à l'écran (conversation orale) ; l'écrit complet reste sur 💬, montré dans la visite.
- Partenaires de conversation : personnages fictifs, présentés comme « amis inventés par l'application » ; jamais présentés comme de vraies personnes.
- Contenu « minimum vital » : phrases ≤ 6 mots, essentielles (`src/lib/tutor-content.ts`).
- Corrections : jamais de jargon grammatical ; ponctuation ignorée (voix).
- Révisions : le coach PROPOSE, l'élève accepte ou non.
- Cours de grammaire verrouillés (ex. `v3_a1_01_1`) : ne jamais modifier sans accord explicite de Raïssa.
- Coût récurrent visé : ~0 € (Vercel Hobby, Supabase Free + cron keep-alive, Groq).

## 3 bis. Règles de rédaction des cours (retours de Raïssa du 14/12 — à appliquer PARTOUT)

- Jamais de mot anglais écrit tout en MAJUSCULES (la voix l'épelle) : « Who is », pas « WHO IS ».
- Jamais « Flashcard » dans une consigne. Pas de jargon (« mot interrogatif », « sujet », « pronom complément »…).
  Exception (Raïssa 17/12) : les termes scolaires (sujet, mot interrogatif, pronom complément, adjectif possessif…) sont permis dans les FORMULES et nommés UNE fois dans « Bienvenue » (« En classe, on les appelle… ») ; jamais dans les explications.
- Liste de mots ≠ formule : séparateur « ou » → affiché « La liste », dit « Il y a : », sans exemple.
- Règle du s : « on ajoute **toujours** un s » avec he, she, it.
- Tableaux complets : « Who am I? » avec is/are ; them = eux, elles (ils) ; you et it ne changent pas (le dire).
- Forme courte (I'm, isn't…) seulement APRÈS l'étape « En raccourci » du cours où elle est apprise.
- Chaque QCM a une explication courte (`explanation_fr`) : elle est dite ET reste affichée, puis « Essaie encore ! ».
- Consignes courtes, dites une seule fois : « À toi ! », « Touche le micro. ».
- Suivi de la refonte : colonne `grammar_topics.harmo_status` (done = ✅ validé par Raïssa, check = ⏳ refait à vérifier).

**Checklist qualité obligatoire avant toute livraison de cours : `docs/CHECKLIST_QUALITE_COURS.md`** (à compléter à chaque nouveau retour de Raïssa).

## 4. Points techniques

- Micro : `src/lib/voice-recorder.ts` (MediaRecorder) + `/api/tutor/stt` (Groq Whisper). Ne pas revenir à la
  reconnaissance vocale du navigateur (ne marche pas sur iPhone).
- IA : `/api/tutor` (Groq gpt-oss, JSON) ; quota par `consume_quota()` (SQL).
- Numéro de version : `TTS_VERSION` dans `src/components/games/utils.ts` (affiché en bas de page), à incrémenter.
- Style de réponse à Raïssa : français, direct, structuré, non technique, une seule question à la fois.
