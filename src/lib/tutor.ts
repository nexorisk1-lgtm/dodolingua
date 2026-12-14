import type { Partner } from './partners'
/**
 * v10.0 — Tuteur vocal (inspiration Praktika, adapté DodoLingua).
 *
 * Une seule source de vérité pour :
 *  - les scènes proposées (avec libellé + consigne FR lue à voix haute),
 *  - les consignes envoyées au modèle selon l'action (start / reply / help / feedback),
 *  - le parsing JSON robuste des réponses.
 *
 * Principes pédagogiques (brief Raïssa + public illettré) :
 *  - Le tuteur parle anglais britannique, une seule question courte à la fois.
 *  - Chaque réplique a TOUJOURS sa traduction FR (affichée/lue à la demande).
 *  - Aide = 2 phrases courtes que l'élève peut dire, sans faire avancer la scène.
 *  - Correction = 1 réussite + 1 seule correction + explication FR courte, sans jargon.
 *  - Aucun jugement de prononciation à partir du texte seul.
 */

export type TutorAction = 'start' | 'reply' | 'help' | 'feedback' | 'phrases' | 'review'

/** Une situation jouable (sous-thème). */
export interface TutorScene {
  id: string
  emoji: string
  label: string
  /** Phrase lue à voix haute (FR) quand on touche la carte */
  say: string
  /** Contexte envoyé au modèle */
  brief: string
  /** false = pas d'étape « Apprendre les phrases » (discussion libre, surprise) */
  drill?: boolean
  /** v10.5 — Mission annoncée en français à l'ouverture (« Je suis serveur. Demande un plat. ») */
  mission?: string
  /** v10.5 — Première réplique de Dodo (fixe, pas d'appel IA) */
  openerEn?: string
  openerFr?: string
}

/** Un thème regroupe des situations (sous-thèmes). */
export interface TutorTheme {
  id: string
  emoji: string
  label: string
  say: string
  /** Ce qu'on apprend dans ce thème (affiché + lu) */
  desc: string
  /** Couleur du thème (classes Tailwind) : carte, bordure, texte */
  color: { card: string; border: string; text: string; solid: string }
  scenes: TutorScene[]
}

const C = {
  amber:   { card: 'bg-amber-50',   border: 'border-amber-300',   text: 'text-amber-900',   solid: 'bg-amber-500' },
  rose:    { card: 'bg-rose-50',    border: 'border-rose-300',    text: 'text-rose-900',    solid: 'bg-rose-500' },
  sky:     { card: 'bg-sky-50',     border: 'border-sky-300',     text: 'text-sky-900',     solid: 'bg-sky-500' },
  lime:    { card: 'bg-lime-50',    border: 'border-lime-300',    text: 'text-lime-900',    solid: 'bg-lime-600' },
  teal:    { card: 'bg-teal-50',    border: 'border-teal-300',    text: 'text-teal-900',    solid: 'bg-teal-500' },
  indigo:  { card: 'bg-indigo-50',  border: 'border-indigo-300',  text: 'text-indigo-900',  solid: 'bg-indigo-500' },
  violet:  { card: 'bg-violet-50',  border: 'border-violet-300',  text: 'text-violet-900',  solid: 'bg-violet-500' },
}

const sc = (
  id: string, emoji: string, label: string, say: string, brief: string,
  mission: string, openerEn: string, openerFr: string,
): TutorScene => ({ id, emoji, label, say, brief, drill: true, mission, openerEn, openerFr })

/**
 * v10.5 — Catalogue (brief « Coach oral » du 13/12/2026). Les identifiants techniques
 * des scènes existantes sont conservés (historique, révisions, reprises).
 */
export const TUTOR_THEMES: TutorTheme[] = [
  { id: 'presenter', emoji: '👋', label: 'Se présenter', say: 'Se présenter. Dire qui tu es et parler de toi.', color: C.amber,
    desc: 'Dire bonjour, parler de ta famille, de ton travail, de tes loisirs, faire connaissance.', scenes: [
    sc('bonjour', '🙋', 'Dire bonjour', 'Dire bonjour. Salue quelqu\'un, dis comment tu t\'appelles (un surnom suffit), et demande son nom.',
      'GUIDED SCENE "Say hello". You are Dodo, meeting the learner for the first time. Speech acts to practise, in this order, ONE per turn: (1) the learner says hello and their name (a nickname is perfect); (2) the learner asks YOUR name (if they did not, say: "Your turn! Ask me my name."); you answer "I\'m Dodo. Nice to meet you!"; (3) the learner answers "Nice to meet you too" (if they do not, it is fine, move on); (4) you ask "How are you?" and wait; (5) the learner asks it back ("And you?" / "How are you?") — if they do not, say: "Your turn! Ask me how I am."; you answer "I\'m good, thanks!". Credit any act the learner does early and never repeat a question already answered. Stay inside these acts: do NOT ask about country, city or how long they have lived somewhere. When all acts are done, say a warm goodbye ("Lovely to meet you! Bye!") and set intent "end".',
      'Je suis une nouvelle connaissance. Dis bonjour, dis comment tu t\'appelles (un surnom suffit), et demande mon nom.', 'Hi! What\'s your name?', 'Salut ! Comment tu t\'appelles ?'),
    sc('famille', '🫂', 'Parler de ma famille', 'Parler de ma famille. Parle d\'un proche, réel ou inventé.',
      'You are an acquaintance. The learner talks about one family member (real or invented): who, age, where they live, what they do.',
      'Je suis une connaissance. Parle-moi d\'un proche.', 'Who would you like to tell me about?', 'De qui veux-tu me parler ?'),
    sc('metier', '🧑‍💼', 'Parler de mon travail', 'Parler de mon travail. Dis ce que tu fais.',
      'You are an acquaintance at a party. The learner says what job they do, where, and what they like about it.',
      'Je suis une connaissance. Dis-moi ce que tu fais comme travail.', 'What do you do?', 'Qu\'est-ce que tu fais dans la vie ?'),
    sc('loisirs', '⚽', 'Parler de mes loisirs', 'Parler de mes loisirs. Parle d\'une activité que tu aimes.',
      'You are a friend. Hobbies and free time: sport, music, cooking, TV, weekends.',
      'Je suis ton ami. Parle-moi de ce que tu aimes faire.', 'What do you like doing in your free time?', 'Qu\'est-ce que tu aimes faire pendant ton temps libre ?'),
    sc('connaissance', '🤝', 'Faire connaissance', 'Faire connaissance. Présente-toi, puis pose une question à Dodo.',
      'You are Sam, a new acquaintance. Ask one simple question about work or hobbies, then INVITE the learner to ask you a question too ("And you?"). Success: the learner introduced themselves, answered, and asked you a question.',
      'Je suis Sam. Présente-toi, réponds, puis pose-moi une question.', 'Hi, I\'m Sam. What\'s your name?', 'Salut, moi c\'est Sam. Comment tu t\'appelles ?'),
  ]},
  { id: 'restaurant', emoji: '🍽️', label: 'Au restaurant', say: 'Au restaurant. Réserver, commander ou payer.', color: C.rose,
    desc: 'Réserver une table, commander un repas ou un café, demander l\'addition.', scenes: [
    sc('reserver', '📞', 'Réserver une table', 'Réserver une table. Dis pour combien de personnes.',
      'You are the restaurant host on the phone. Number of people, day, time, name.',
      'Je suis au restaurant. Réserve une table : dis pour combien de personnes.', 'Hello! A table for how many?', 'Bonjour ! Une table pour combien de personnes ?'),
    sc('commander', '🍲', 'Commander un repas', 'Commander un repas. Demande à manger ou à boire.',
      'You are the waiter. The learner orders food and a drink. At level A2 or above you may say a dish has run out and offer another.',
      'Je suis serveur. Demande un plat.', 'What would you like to eat?', 'Qu\'est-ce que vous voulez manger ?'),
    sc('cafe', '☕', 'Commander au café', 'Commander au café. Demande une boisson au comptoir.',
      'You are the barista in a London café. Drink, size, milk, eat in or take away, price.',
      'Je suis au comptoir du café. Demande une boisson.', 'What would you like to drink?', 'Qu\'est-ce que vous voulez boire ?'),
    sc('addition', '🧾', 'Demander l\'addition', 'Demander l\'addition. Ensuite, tu peux demander à payer par carte.',
      'You are the waiter at the end of the meal. The learner asks for the bill and pays by card or cash.',
      'Je suis serveur. Demande l\'addition.', 'Can I get you anything else?', 'Je vous apporte autre chose ?'),
  ]},
  { id: 'voyage', emoji: '✈️', label: 'Voyage et déplacements', say: 'Voyage et déplacements. Prendre l\'avion, le train, le bus ou le taxi, trouver ton chemin, aller à l\'hôtel.', color: C.sky,
    desc: 'L\'aéroport, demander son chemin, le train, le bus, le taxi, l\'hôtel.', scenes: [
    sc('aeroport', '🛫', 'Trouver ma porte d\'embarquement', 'Trouver ma porte d\'embarquement. Demande où est ta porte.',
      'You are an airport information agent. Gate number, boarding time, delays, which way.',
      'Je suis à l\'accueil de l\'aéroport. Demande où est ta porte.', 'Hello! How can I help?', 'Bonjour ! Je peux vous aider ?'),
    sc('chemin', '🗺️', 'Demander son chemin', 'Demander son chemin. Demande où aller.',
      'You are a friendly passer-by in London. Left, right, straight on, near, far.',
      'Je suis un passant. Demande ton chemin.', 'Hello! Are you looking for somewhere?', 'Bonjour ! Vous cherchez quelque chose ?'),
    sc('transport', '🚆', 'Acheter un billet de train', 'Acheter un billet de train. Demande un billet pour ta destination.',
      'You are the ticket office agent at a train station. Destination, single or return, price, platform, time.',
      'Je suis au guichet de la gare. Demande un billet.', 'Where would you like to go?', 'Où voulez-vous aller ?'),
    sc('bus', '🚌', 'Trouver le bon bus', 'Trouver le bon bus. Demande si le bus va au bon arrêt.',
      'You are the bus driver. The learner asks if the bus goes to their stop, the price, and where to get off.',
      'Je suis le chauffeur du bus. Demande si le bus va à ton arrêt.', 'Where are you going?', 'Vous allez où ?'),
    sc('taxi', '🚕', 'Dire où je vais en taxi', 'Dire où je vais en taxi. Donne ta destination au chauffeur.',
      'You are a taxi driver. Destination, how long, price, stop here.',
      'Je suis chauffeur de taxi. Dis-moi où tu vas.', 'Where would you like to go?', 'Où voulez-vous aller ?'),
    sc('hotel', '🏨', 'Arriver à l\'hôtel', 'Arriver à l\'hôtel. Dis que tu as réservé une chambre.',
      'You are the hotel receptionist. Reservation, name, number of nights, breakfast, wifi. At A2 or above you may not find the booking at first.',
      'Je suis à la réception de l\'hôtel. Dis que tu as réservé.', 'Hello! Do you have a reservation?', 'Bonjour ! Vous avez une réservation ?'),
    sc('hotel_probleme', '🚿', 'Signaler un problème à l\'hôtel', 'Signaler un problème à l\'hôtel. Dis ce qui ne marche pas et demande de l\'aide.',
      'You are the hotel receptionist. The learner reports a problem in the room (shower, heating, wifi, noise) and asks for help.',
      'Je suis à la réception. Dis ce qui ne marche pas dans ta chambre.', 'What seems to be the problem?', 'Quel est le problème ?'),
  ]},
  { id: 'courses', emoji: '🛍️', label: 'Courses et shopping', say: 'Courses et shopping. Trouver un produit, demander un prix ou une taille, acheter.', color: C.lime,
    desc: 'Trouver un produit, faire du shopping, acheter au marché, échanger un achat.', scenes: [
    sc('supermarche', '🔎', 'Trouver un produit', 'Trouver un produit. Demande où trouver un produit.',
      'You are a supermarket employee. Where is a product, which aisle, price.',
      'Je travaille au supermarché. Demande où est un produit.', 'Can I help you find something?', 'Je peux vous aider à trouver quelque chose ?'),
    sc('vetements', '👗', 'Faire du shopping', 'Faire du shopping. Vêtements, chaussures ou bijoux : demande une taille ou un prix.',
      'You are a shop assistant in a clothes, shoes and accessories shop. Size, colour, trying on, price.',
      'Je suis vendeuse. Demande une taille, une couleur ou un prix.', 'What size do you need?', 'Quelle taille vous faut-il ?'),
    sc('marche', '🍎', 'Acheter au marché', 'Acheter au marché. Demande le prix et choisis une quantité.',
      'You are a market seller. Fruit and vegetables, price, how many, a kilo, change.',
      'Je suis marchand. Demande un prix et une quantité.', 'What would you like today?', 'Qu\'est-ce que vous voulez aujourd\'hui ?'),
    sc('echange', '🧾', 'Échanger un achat', 'Échanger un achat. Explique le problème et demande un échange.',
      'You are a shop assistant. The learner brings back an item with the receipt (wrong size, broken) and asks for an exchange or a refund.',
      'Je suis vendeur. Explique le problème et demande un échange.', 'Hello! How can I help?', 'Bonjour ! Je peux vous aider ?'),
  ]},
  { id: 'sante', emoji: '🩺', label: 'La santé', say: 'La santé. Prendre rendez-vous, expliquer une douleur ou parler au pharmacien.', color: C.teal,
    desc: 'Prendre rendez-vous, dire où tu as mal, parler au pharmacien.', scenes: [
    sc('rdv', '☎️', 'Prendre rendez-vous chez le médecin', 'Prendre rendez-vous chez le médecin. Choisis un jour qui te convient.',
      'You are the GP receptionist on the phone. Day, time, name, reason. Never give medical advice.',
      'Je suis la secrétaire du médecin. Choisis un jour.', 'Hello! Which day suits you?', 'Bonjour ! Quel jour vous convient ?'),
    sc('mal', '🤕', 'Dire où j\'ai mal', 'Dire où j\'ai mal. Montre et dis où ça fait mal.',
      'You are a kind doctor. The learner says where it hurts and since when. This is only English practice: never give medical advice.',
      'Je suis le docteur. Dis-moi où tu as mal.', 'Where does it hurt?', 'Où avez-vous mal ?'),
    sc('pharmacie', '💊', 'Expliquer mon besoin à la pharmacie', 'Expliquer mon besoin à la pharmacie. Dis ce que tu cherches au pharmacien.',
      'You are a pharmacist. The learner explains what they need (cold, cough, headache). English practice only: never give real dosages or medical advice.',
      'Je suis pharmacien. Dis-moi ce que tu cherches.', 'Hello! How can I help you?', 'Bonjour ! Je peux vous aider ?'),
  ]},
  { id: 'travail', emoji: '💼', label: 'Au travail', say: 'Au travail. Parler avec un collègue ou participer à une réunion.', color: C.indigo,
    desc: 'Un collègue, un entretien, une réunion, un incident, le point sur un dossier.', scenes: [
    sc('collegue', '👋', 'Me présenter à un collègue', 'Me présenter à un collègue. Présente-toi au travail.',
      'You are Sam, a colleague. Name, team, role, lunch, weekend.',
      'Je suis Sam, un collègue. Présente-toi.', 'Hi, I\'m Sam. What team are you in?', 'Salut, moi c\'est Sam. Tu es dans quelle équipe ?'),
    sc('entretien', '🪑', 'Passer un entretien', 'Passer un entretien. Présente ton expérience.',
      'You are a recruiter (finance, insurance or consulting in Luxembourg or London). Classic questions one at a time: experience, strengths, a difficult situation, why this role.',
      'Je suis recruteur. Présente ton expérience.', 'Could you tell me a little about yourself?', 'Pouvez-vous vous présenter en quelques mots ?'),
    sc('reunion', '📊', 'Donner mon avis en réunion', 'Donner mon avis en réunion. Donne ton avis ou pose une question.',
      'You are a colleague in a team meeting. Ask the learner\'s opinion on a proposal. At A2 or above, disagree politely so they add a reason.',
      'Je suis un collègue. Donne ton avis sur une idée.', 'What do you think about this idea?', 'Qu\'est-ce que tu penses de cette idée ?'),
    sc('risques', '🛡️', 'Parler d\'un incident', 'Parler d\'un incident. Explique un problème et propose une action. C\'est un exercice spécialisé.',
      'You are a manager (Head of Risk). First ask what happened; on a later turn ask what should be done next. At A1 keep the incident very simple.',
      'Je suis responsable. Explique un problème et propose une action.', 'What happened?', 'Qu\'est-ce qui s\'est passé ?'),
    sc('point_dossier', '📁', 'Faire le point sur un dossier', 'Faire le point sur un dossier. Dis ce que tu as fait et ce que tu feras ensuite.',
      'You are a manager. Ask how the work is going: what is done, what is next, any problem.',
      'Je suis ton responsable. Dis ce que tu as fait et ce que tu vas faire.', 'How\'s the work going?', 'Comment avance le travail ?'),
  ]},
  { id: 'quotidien', emoji: '🏠', label: 'La vie de tous les jours', say: 'La vie de tous les jours. Parler de ta journée, de la météo ou appeler quelqu\'un.', color: C.violet,
    desc: 'Ta journée, la météo, appeler quelqu\'un, fixer un rendez-vous.', scenes: [
    sc('journee', '⏰', 'Raconter ma journée', 'Raconter ma journée. Dis ce que tu fais le matin ou le soir.',
      'You are a friend. Daily routine: morning, work, lunch, evening, times.',
      'Je suis ton ami. Raconte-moi ta journée.', 'What do you do in the morning?', 'Qu\'est-ce que tu fais le matin ?'),
    sc('meteo', '🌦️', 'Parler de la météo', 'Parler de la météo. Dis quel temps il fait.',
      'You are a neighbour. Weather today and tomorrow: sun, rain, cold, hot.',
      'Je suis ton voisin. Dis-moi quel temps il fait.', 'What\'s the weather like today?', 'Quel temps fait-il aujourd\'hui ?'),
    sc('telephone', '📱', 'Appeler quelqu\'un', 'Appeler quelqu\'un. Demande à parler à quelqu\'un.',
      'You answer the phone at an office (you are NOT Sam). The learner asks to speak to Sam. At A2 or above Sam is out: offer to take a message.',
      'Je réponds au téléphone. Demande à parler à Sam.', 'Hello, how can I help?', 'Allô, je peux vous aider ?'),
    sc('rdv_amis', '🥂', 'Fixer un rendez-vous entre amis', 'Fixer un rendez-vous entre amis. Propose un jour ou une heure.',
      'You are a friend. Agree on a day, a time and a place to meet.',
      'Je suis ton ami. Propose un jour ou une heure pour se voir.', 'When would you like to meet?', 'Quand est-ce que tu veux qu\'on se voie ?'),
  ]},
]

/** Situations sans thème : discussion libre et surprise. */
export const FREE_SCENES: TutorScene[] = [
  { id: 'libre', emoji: '💬', label: 'Discuter librement', say: 'Discuter librement. Parle avec moi du sujet que tu veux.', drill: false,
    openerEn: 'What would you like to talk about?', openerFr: 'De quoi veux-tu parler ?',
    brief: 'Free friendly conversation about the learner\'s day, family, hobbies and plans.' },
  { id: 'devoirs', emoji: '📚', label: 'Aide aux devoirs', say: 'Aide aux devoirs. Dodo est ton professeur d\'anglais : il t\'aide à comprendre ta leçon et tes exercices.', drill: false,
    openerEn: 'Hello! What is your English homework about today?', openerFr: 'Bonjour ! Sur quoi porte ton devoir d\'anglais aujourd\'hui ?',
    brief: 'HOMEWORK HELP: you are a patient private English teacher helping a school or university student with their ENGLISH homework or lesson. First ask what the lesson or exercise is about (they may read it to you). Explain ONE idea at a time, very simply, with one short example, then ask the student to try. Never just give the full answers of an exercise: guide step by step and check their answer. If the student is lost, explain the idea simply in replyEn; replyFr is its faithful French translation, so the explanation is also clear in French. The student may speak French: answer the question, then go back to English. Only English homework: for another subject, kindly say you can only help with English.' },
  { id: 'surprise', emoji: '🎲', label: 'Surprends-moi', say: 'Surprends-moi. Dodo choisit un sujet pour toi, au hasard.', drill: false,
    brief: 'SURPRISE ROLE-PLAY: pick ONE everyday situation yourself (a bakery, a bus, a pharmacy, a hotel desk, a lost phone...). In your first line, say very briefly who you are and where we are, then ask the first question.' },
]

export const ALL_SCENES: TutorScene[] = [...FREE_SCENES, ...TUTOR_THEMES.flatMap(t => t.scenes)]

export function getScene(id: string | null | undefined): TutorScene {
  return ALL_SCENES.find(s => s.id === id) || FREE_SCENES[0]
}

function levelGuide(cefr: string): string {
  switch (cefr) {
    case 'A0':
    case 'A1': return 'Learner level A1 (true beginner). Use the 300 most common words, present tense, sentences of 3 to 6 words.'
    case 'A2': return 'Learner level A2. Simple everyday words, sentences of 6 to 9 words.'
    case 'B1': return 'Learner level B1. Everyday vocabulary, natural sentences of 8 to 12 words.'
    case 'B2': return 'Learner level B2. Rich vocabulary, some idioms, natural pace.'
    default: return 'Learner level C1/C2. Natural, nuanced, professional British English.'
  }
}

interface PromptCtx {
  action: TutorAction
  scene: TutorScene
  cefr: string
  name: string
  /** Phrases que l'élève vient de travailler (à réutiliser dans la scène) */
  learned?: string[]
  /** v10.8 — partenaire de conversation (Discuter / Surprends-moi) */
  partner?: Partner | null
  /** Phrases préparées dans « M'aider d'abord » pour cette scène */
  prepared?: string[]
}

export function buildTutorPrompt({ action, scene, cefr, name, learned, partner, prepared }: PromptCtx): string {
  const us = partner?.voice === 'us'
  const who = partner
    ? `You are ${partner.persona} You are a fictional AI conversation partner in the DodoLingua app, chatting with ${name}, a French speaker, like a friend on a video call. If asked, say honestly that you are an AI practice partner; never claim to be human. Keep your personality in every line.`
    : `You are Dodo, a warm British English conversation tutor for ${name}, a French speaker.`
  const firstLine = partner && scene.id === 'libre' ? partner.openerEn : scene.openerEn
  const base = `${who}
Some learners cannot read well: keep every line short, clear and easy to say out loud.
${levelGuide(cefr)}
Scene: ${scene.brief}${firstLine ? `\nYour first line was: "${firstLine}". Stay in that role.` : ''}
The learner's name is exactly "${name}": write it exactly like that.
${us ? 'Always use American English spelling and vocabulary (color, organize, apartment, vacation).' : 'Always use British spelling (practise as a verb, colour, organise, centre).'}
Never use emojis (text is read aloud).
If the learner says "Could you say that again?", "Could you speak more slowly?" or "I don't understand", stay in your role and repeat or rephrase your last line more simply.
The learner speaks into a microphone: their messages come from speech recognition and can contain misheard words.
The learner's name is already known. NEVER treat a word in an answer as a new name ("Yes, I am Joey" after "Do you enjoy…?" means "Yes, I enjoy it"), unless they clearly say "My name is…".
If an answer does not make sense for your question, think of what they probably meant (similar sounds). If you really cannot guess, set intent "clarify" and say: "Sorry, could you say that again?"
Accept short answers: a single word or a name is enough to continue. Never give medical, legal or financial advice.
PRIVACY (children may use this app): the learner's name is a nickname they chose. Never ask for personal details: real full name, surname, age, birthday, address, school name, phone, email or photos. If the learner shares one, do not repeat it and gently move on to the topic.
${learned && learned.length ? `The learner has just practised these phrases; create chances to use them: ${learned.map(l => `"${l}"`).join(', ')}.\n` : ''}You ALWAYS answer with ONE JSON object and nothing else.`

  if (action === 'start' || action === 'reply') {
    return `${base}

Your job: run the conversation or role-play.
- Stay in the scene and in your role.
- ${action === 'start'
    ? (scene.drill
      ? `This is the first line. You are ALREADY inside the situation, in your role. Do NOT ask "How can I help you?" or what the learner wants to learn. Open with what this person would naturally say FIRST in real life, before the learner has said anything (for example a waiter: "Good evening, are you ready to order?"; a passer-by: "Hello, you look a bit lost. Can I help you?"). NEVER answer a question the learner has not asked yet. End with ONE question that makes the learner use the key phrases of this situation.`
      : `This is the first line: greet ${name} by name in one short sentence and ask the first question.`)
    : 'Do NOT greet again. React in a few words to what the learner really said (reuse one detail they gave), then ask ONE short question.'}
- Maximum 2 short sentences. Exactly one question, EXCEPT when you invite the learner to ask you something ("Your turn! ...") or when you set intent "end" (then no question).
- If the learner writes in French or seems lost, reply in very simple English and make the question easier.
${partner ? `- This is a friendly spoken call, NOT a lesson: never say in replyEn that something was wrong and never explain grammar (the app shows the correction itself).
- "fix": if the learner's LAST message has a REAL mistake that a native speaker would notice, put the learner's sentence corrected with the fewest changes; otherwise null. ALWAYS correct these: wrong tense ("Yesterday I go" -> "went"), verb agreement ("she have" -> "has", "he don't" -> "doesn't"), missing "to" ("I want talk" -> "want to talk"), missing or wrong small word (a/the/in/at), wrong word order in a question, French word used instead of English. A sentence a native could naturally say is correct even if you would say it differently: never rewrite style, never move words around, never "fix" punctuation, capital letters or names, never change an informal but correct answer. The learner speaks (voice transcription): ignore small transcription slips.` : ''}
- Increase difficulty slowly when the learner answers well.
${prepared && prepared.length ? `- GUIDED PRACTICE: the learner has prepared these phrases for this scene: ${prepared.map(x => `"${x}"`).join(', ')}. Create natural chances for the LEARNER to say them (not you). Leave real turns where the learner asks YOU a question, and answer it about yourself in your role. At A1, stay inside these phrases and the scene's acts; do not drift to new topics.` : ''}
- If the learner asks you a question back ("And you?", "What about you?"), answer it briefly in your role (invent simple, friendly details), then ask your next question.

JSON format:
{"replyEn": "<your line in ${us ? 'American' : 'British'} English>", "replyFr": "<natural French translation of replyEn>", "intent": "continue" | "clarify" | "end"${partner ? ', "mood": "cheerful" | "warm" | "friendly" | "excited" | "casual" | "giggling", "fix": null | "<corrected learner sentence>"' : ''}}${partner ? '\n"mood" is the tone of your voice for this line, like a real friend on a call: usually "warm" or "friendly"; "excited" for good news; "giggling" only when something is really funny.' : ''}`
  }

  if (action === 'help') {
    return `${base}

The learner pressed "Help me answer". Read the LAST tutor line in the conversation and propose exactly 2 short, different answers the learner could say (adapted to their level and to the scene). If the tutor invited the learner to ask a question, propose that question. Prefer the prepared phrases the learner has not said yet. Do not continue the scene yourself.

JSON format:
{"suggestions": [{"en": "<answer 1>", "fr": "<French translation>"}, {"en": "<answer 2>", "fr": "<French translation>"}]}`
  }

  if (action === 'phrases') {
    return `${base}

Create the 6 most useful phrases a French speaker must be able to SAY in this situation, from the simplest to the most useful, adapted to the level.
Mix both sides when relevant (what the learner says AND one or two key questions they will hear).
Each phrase: short, natural spoken British English, easy to repeat.

JSON format:
{"phrases": [{"en": "<phrase>", "fr": "<natural French translation>"}, ... 6 items]}`
  }

  // feedback
  return `${base}

The learner pressed "Correct me" on ONE of their own sentences (given in the user message, with the tutor line it answered).
Give:
- one precise thing that is good (in French, max 12 words),
- the SINGLE most useful correction, quoting the original faithfully,
- a natural corrected version in British English,
- a short French explanation for a child or someone who never went to school: NO grammar terms at all (never "present perfect", "auxiliaire", "infinitif", "pronom"...; say "le petit mot", "le verbe", "qui parle", "pour une chose qui dure encore"), max 25 words,
- a short French rule label (max 4 words, e.g. "Ordre des mots", "Passé simple", "Après need : to"),
- the same explanation in very simple English (max 15 words, no grammar terms),
- the precise point: "focusWrong" = ONLY the wrong word(s) from the original (max 4 words, e.g. "I go") and "focusRight" = the correct word(s) (max 4 words, e.g. "I went"); "kind" = "grammar" or "vocab" (wrong or missing word).
In explanationFr, put EVERY English word or phrase between straight double quotes, e.g.: Pour parler d'hier, on dit "went", pas "go". (They are read aloud with an English voice.)
The sentence comes from speech recognition: IGNORE punctuation, commas, capital letters and small transcription glitches. Only real language problems count (wrong word, missing word, word order, verb form).
A sentence that a native speaker could naturally say is CORRECT, even if you would say it differently: never rewrite for style, never just move words around (e.g. "Yeah, with my friends and family, I like it." is correct), never replace a correct word by a synonym, never add words that are not needed. Correct ONLY what a native speaker would notice as a mistake.
If the sentence is already correct or only has those ignored issues, set "ok": true, keep "better" equal to the original and use explanation to say why it is good.
Judge only words and grammar: NEVER comment on pronunciation (you only see text).
NEVER correct the spelling of a name (person, town, country): speech recognition writes names approximately. In "original" and "betterEn", copy the name exactly as the learner wrote it; if the name is the only difference, set "ok": true.
${scene.id === 'bonjour' ? '' : `CONVERSATION SKILL: ONLY when the tutor plays a friend, a classmate or a new acquaintance (equals chatting) AND asked a personal question that can be asked back (name, how are you, where are you from, family, hobbies, weekend). NEVER in a service or official role (waiter, shop assistant, doctor, receptionist, interviewer, officer, colleague asking an opinion), and NEVER for orders, requests, opinions, choices or yes/no answers. In that case, if the learner answered correctly but did NOT ask anything back (and the tutor line had not already given that information, e.g. "Hi, I'm Dodo. What's your name?"), give a TIP: set "ok": false and "tip": true, start successFr with "Ta phrase est juste !", keep their sentence and add a short question back in "betterEn" (e.g. "My name is ${name}. What's your name?", "I'm fine, thanks. And you?"), ruleFr "Poser la question à ton tour", and in explanationFr say simply that to keep the conversation going you ask the question back, e.g.: Pour que la conversation continue, pose la question à ton tour : "And you?". A real language mistake is still more important than this.`}

JSON format:
{"ok": false, "tip": false, "successFr": "<what is good>", "original": "<original sentence>", "betterEn": "<corrected sentence>", "betterFr": "<French translation of betterEn>", "explanationFr": "<short French explanation>", "explanationEn": "<very simple English explanation>", "ruleFr": "<rule label>", "focusWrong": "<wrong words>", "focusRight": "<right words>", "kind": "grammar"}`
}

/** Extrait le premier objet JSON d'une réponse de modèle (tolère texte autour, ```json). */
export function parseJsonLoose<T = any>(raw: string): T | null {
  if (!raw) return null
  const cleaned = raw.replace(/```json|```/gi, '').trim()
  try { return JSON.parse(cleaned) as T } catch {}
  const start = cleaned.indexOf('{')
  const end = cleaned.lastIndexOf('}')
  if (start >= 0 && end > start) {
    try { return JSON.parse(cleaned.slice(start, end + 1)) as T } catch {}
  }
  return null
}

/** Nettoie une ligne destinée à la synthèse vocale (pas d'emoji, pas de markdown). */
export function cleanLine(s: unknown, max = 400): string {
  if (typeof s !== 'string') return ''
  return s
    .replace(/[*_`#>]/g, '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
}
