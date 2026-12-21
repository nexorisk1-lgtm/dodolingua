# Cours 11 — Montrer plusieurs choses (v3_a1_04_2)
# Corrections notées à la relecture : ajouter these + nom et those + nom (comme le cours 10 : this + nom, that + nom),
# ne pas tester book / books (pluriel = cours 12), « toi » et pas « soi ».

REPL = [
 ("Pour t'entraîner, pose deux livres devant toi. Montre les deux d'un seul geste et dis These are books. (Ce sont des livres, ici.)",
  "En français, « ce sont » ne dit pas où sont les choses. En anglais, **These are** (ce sont, ici) le dit déjà : pas besoin d'ajouter « ici »."),
 ("Laisse les livres au même endroit et recule de quelques pas. Passe de These are books. (Ce sont des livres, ici.) à Those are books. (Ce sont des livres, là-bas.) Seul le premier mot change.",
  "Seul le premier mot change : **These are books.** (Ce sont des livres, ici.) devient **Those are books.** (Ce sont des livres, là-bas.)"),
 ("2️⃣ Choisir entre les deux formes\nOn utilise these (ces…-ci) pour plusieurs choses près de soi, et those (ces…-là) pour plusieurs choses plus loin.",
  "2️⃣ Les quatre formes\nIl y a 4 formes : **these** (ces…-ci) avec un nom, comme **these books** (ces livres-ci), **those** (ces…-là) avec un nom, comme **those books** (ces livres-là), **These are…** pour présenter ce qui est près de toi, et **Those are…** pour présenter ce qui est plus loin."),
 ("3️⃣ Construire la phrase\nOn place le démonstratif en premier, le verbe être au pluriel au milieu, et le nom au pluriel à la fin.",
  "3️⃣ Construire la phrase\nAvec un nom : le ++démonstratif++, le nom, le verbe **to be** au pluriel **are** (sont), et l'information. Pour présenter : le ++démonstratif++, **are** (sont), et le nom."),
 ("Les mots des exemples sont books (livres), pens (stylos), et cups (tasses).",
  "**these** avec un nom : **these books** (ces livres-ci). **those** avec un nom : **those books** (ces livres-là)."),
 ("* ❌ These are a book. (Sens voulu : ce sont des livres, ici.) — A (un) annonce un seul livre dans a book (un livre). Pour plusieurs livres, on dit books (livres).",
  "* ❌ This are books. (Sens voulu : ce sont des livres, ici.) — This (ce…-ci) montre une seule chose. Pour plusieurs livres près de toi, on utilise these (ces…-ci)."),
 ("* ❌ Those are cup. (Sens voulu : ce sont des tasses, là-bas.) — Cup (tasse) est le nom au singulier. Ici, on dit cups (tasses).",
  "* ❌ That are cups. (Sens voulu : ce sont des tasses, là-bas.) — That (ce…-là) montre une seule chose. Pour plusieurs tasses plus loin, on utilise those (ces…-là)."),
 ("* 🟩 book (livre) — Ce nom est au singulier. Il faut le nom au pluriel books (livres).",
  "* 🟨 these (ces…-ci) — Ce démonstratif montre des choses près de toi. Les livres sont là-bas : on utilise those (ces…-là)."),
]

DROP = [16, 17, 18, 19]

NEW_FORMS = """
## ÉCRAN 0 — Découverte — Plusieurs choses près de toi, avec un nom
- Texte affiché : Pour parler de plusieurs choses, personnes, ou animaux près de toi, mets **these** (ces…-ci) devant le nom. Le verbe **to be** est au pluriel : **are** (sont).
- Six groupes à retenir : **these books** (ces livres-ci), **these cups** (ces tasses-ci), **these pens** (ces stylos-ci), **these cats** (ces chats-ci), **these boys** (ces garçons-ci), et **these girls** (ces filles-ci).
- Avec la structure complète, ça donne :
  - **These books are new.** | Ces livres-ci sont neufs.
  - **These cats are small.** | Ces chats-ci sont petits.

## ÉCRAN 0 — Structure — **these** avec un nom
- Formule : [démonstratif — jaune] + [nom au pluriel — bleu] + [verbe **to be** au pluriel — rouge] + [information — vert].
- Exemple décomposé : **These books are new.** (Ces livres-ci sont neufs.)
  - **These** (ces…-ci) — démonstratif — jaune.
  - **books** (livres) — nom au pluriel — bleu.
  - **are** (sont) — verbe **to be** au pluriel — rouge.
  - **new** (neufs) — information — vert.
- Astuce : En français, on dit « ces livres-ci ». En anglais, il n'y a rien après le nom : le sens « ici » est déjà dans **these**.

## ÉCRAN 0 — Découverte — Plusieurs choses plus loin, avec un nom
- Texte affiché : Pour parler de plusieurs choses, personnes, ou animaux plus loin, mets **those** (ces…-là) devant le nom. Le verbe reste **are** (sont).
- Six groupes à retenir : **those books** (ces livres-là), **those cups** (ces tasses-là), **those pens** (ces stylos-là), **those dogs** (ces chiens-là), **those boys** (ces garçons-là), et **those girls** (ces filles-là).
- Avec la structure complète, ça donne :
  - **Those cups are blue.** | Ces tasses-là sont bleues.
  - **Those dogs are big.** | Ces chiens-là sont gros.

## ÉCRAN 0 — Structure — **those** avec un nom
- Formule : [démonstratif — jaune] + [nom au pluriel — bleu] + [verbe **to be** au pluriel — rouge] + [information — vert].
- Exemple décomposé : **Those dogs are big.** (Ces chiens-là sont gros.)
  - **Those** (ces…-là) — démonstratif — jaune.
  - **dogs** (chiens) — nom au pluriel — bleu.
  - **are** (sont) — verbe **to be** au pluriel — rouge.
  - **big** (gros) — information — vert.
- Astuce : **this** (ce…-ci) devient **these** au pluriel, et **that** (ce…-là) devient **those**. Le nom et le verbe changent aussi : **This dog is big.** (Ce chien-ci est gros.) devient **These dogs are big.** (Ces chiens-ci sont gros.)
"""

NEW_ERR = """
## ÉCRAN 0 — Erreur — Le bon démonstratif devant le nom
- Texte affiché : ❌ **This books are new.** (Sens voulu : ces livres-ci sont neufs.) C'est une erreur.
- Pourquoi ? **This** (ce…-ci) montre une seule chose. Pour plusieurs livres près de toi, on utilise **these** (ces…-ci).
- La bonne phrase est **These books are new.** (Ces livres-ci sont neufs.)
"""

NEW_QCM = """
## ÉCRAN 0 — QCM — Des livres neufs, ici
**QCM** — Ces livres-ci sont neufs.
- ✅ **These books are new.** (Ces livres-ci sont neufs.)
- ❌ **This books are new.** (Sens voulu : ces livres-ci sont neufs.) — **This** (ce…-ci) montre une seule chose. Pour plusieurs livres, on utilise **these**.
- ❌ **Those books are new.** (Sens voulu : ces livres-ci sont neufs.) — **Those** (ces…-là) montre des choses plus loin. Les livres sont près de toi : **these**.

## ÉCRAN 0 — QCM — Des chiens là-bas
**QCM** — Ces chiens-là sont gros.
- ❌ **These dogs are big.** (Sens voulu : ces chiens-là sont gros.) — **These** (ces…-ci) montre des choses près de toi. Les chiens sont loin : **those**.
- ✅ **Those dogs are big.** (Ces chiens-là sont gros.)
- ❌ **That dogs are big.** (Sens voulu : ces chiens-là sont gros.) — **That** (ce…-là) montre une seule chose. Pour plusieurs chiens, on utilise **those**.

## ÉCRAN 0 — QCM — Des tasses bleues, là-bas
**QCM** — Ces tasses-là sont bleues.
- ❌ **Those cups is blue.** (Sens voulu : ces tasses-là sont bleues.) — Il y a plusieurs tasses : on utilise le verbe **to be** au pluriel, **are** (sont), et pas le verbe **to be** au singulier, **is** (est).
- ❌ **That cups are blue.** (Sens voulu : ces tasses-là sont bleues.) — **That** (ce…-là) montre une seule chose. Pour plusieurs tasses, on utilise **those**.
- ✅ **Those cups are blue.** (Ces tasses-là sont bleues.)

## ÉCRAN 0 — QCM — Des chats, ici
**QCM** — Ces chats-ci sont petits.
- ✅ **These cats are small.** (Ces chats-ci sont petits.)
- ❌ **These cats is small.** (Sens voulu : ces chats-ci sont petits.) — Il y a plusieurs chats : on utilise le verbe **to be** au pluriel, **are** (sont), et pas le verbe **to be** au singulier, **is** (est).
- ❌ **Those cats are small.** (Sens voulu : ces chats-ci sont petits.) — **Those** (ces…-là) montre des choses plus loin. Les chats sont près de toi : **these**.
"""

NEW_PUZ = """
## ÉCRAN 0 — Puzzle — Des stylos neufs, ici
**Phrase française** — Ces stylos-ci sont neufs.
**Blocs attendus** — 🟨 **These** (ces…-ci) · 🟦 **pens** (stylos) · 🟥 **are** (sont) · 🟩 **new** (neufs).
**Piège** — 🟨 **This** (ce…-ci). Ce démonstratif montre une seule chose. Pour plusieurs stylos, on utilise **these**.

## ÉCRAN 0 — Puzzle — Des garçons, là-bas
**Phrase française** — Ces garçons-là sont grands.
**Blocs attendus** — 🟨 **Those** (ces…-là) · 🟦 **boys** (garçons) · 🟥 **are** (sont) · 🟩 **tall** (grands).
**Piège** — 🟥 **is** (est). Il y a plusieurs garçons : on utilise le verbe **to be** au pluriel, **are** (sont), et pas le verbe **to be** au singulier, **is** (est).
"""

INSERT_BEFORE = {2: NEW_FORMS, 8: NEW_ERR, 20: NEW_QCM, 36: NEW_PUZ}
