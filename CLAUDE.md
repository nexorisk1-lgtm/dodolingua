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

Avant chaque mise en ligne :
1. **Agent pédagogie / accessibilité** : relit le contenu et les deux parcours (lecteur / non-lecteur).
2. **Agent développeur QA** : relit le code (iPhone Safari, iPad, Android Chrome, ordinateur).
3. Corriger, `next build` sans erreur, push.
4. **Un seul test groupé** en ligne (affichage mobile), noté dans le doc projet `plan-integration-tuteur-vocal.md`.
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

## 4. Points techniques

- Micro : `src/lib/voice-recorder.ts` (MediaRecorder) + `/api/tutor/stt` (Groq Whisper). Ne pas revenir à la
  reconnaissance vocale du navigateur (ne marche pas sur iPhone).
- IA : `/api/tutor` (Groq gpt-oss, JSON) ; quota par `consume_quota()` (SQL).
- Numéro de version : `TTS_VERSION` dans `src/components/games/utils.ts` (affiché en bas de page), à incrémenter.
- Style de réponse à Raïssa : français, direct, structuré, non technique, une seule question à la fois.
