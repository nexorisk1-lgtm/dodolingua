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

const sc = (id: string, emoji: string, label: string, say: string, brief: string): TutorScene =>
  ({ id, emoji, label, say, brief, drill: true })

export const TUTOR_THEMES: TutorTheme[] = [
  { id: 'presenter', emoji: '👋', label: 'Se présenter', say: 'Se présenter et parler de soi.', color: C.amber, desc: 'Dire bonjour, ton prénom, ta famille, ton métier, ce que tu aimes.', scenes: [
    sc('bonjour', '🙂', 'Dire bonjour', 'Dire bonjour et donner son prénom.', 'Meeting someone for the first time: greetings, name, how are you, where are you from. You are a friendly neighbour.'),
    sc('famille', '👨‍👩‍👧', 'Ma famille', 'Parler de sa famille.', 'Talking about family: brothers, sisters, children, parents, ages, where they live. You are a new friend asking questions.'),
    sc('metier', '🧑‍💼', 'Mon métier', 'Dire quel est son métier.', 'Saying what job you do, where you work, what you like about it. You are a new friend at a party.'),
    sc('loisirs', '⚽', 'Mes loisirs', 'Parler de ce que tu aimes faire.', 'Hobbies and free time: sport, music, cooking, TV, weekends. You are a friendly colleague.'),
  ]},
  { id: 'restaurant', emoji: '🍽️', label: 'Au restaurant', say: 'Manger et boire au restaurant ou au café.', color: C.rose, desc: 'Réserver une table, commander, demander l\'addition et payer.', scenes: [
    sc('reserver', '📅', 'Réserver une table', 'Réserver une table au restaurant.', 'Booking a table by phone or at the door: day, time, number of people, name. You are the restaurant host.'),
    sc('commander', '🍝', 'Commander', 'Commander à manger.', 'Ordering food in a restaurant: menu, starter, main course, drinks, allergies, recommendations. You are the waiter.'),
    sc('cafe', '☕', 'Au café', 'Commander une boisson au café.', 'Ordering drinks and a snack in a London café: size, milk, eat in or take away, price. You are the barista.'),
    sc('addition', '💳', 'Payer l\'addition', 'Demander l\'addition et payer.', 'Asking for the bill, paying by card or cash, tip, a mistake on the bill. You are the waiter.'),
  ]},
  { id: 'voyage', emoji: '✈️', label: 'En voyage', say: 'Se débrouiller en voyage.', color: C.sky, desc: 'L\'aéroport, demander son chemin, les transports, l\'hôtel.', scenes: [
    sc('aeroport', '🛫', 'À l\'aéroport', 'Prendre l\'avion à l\'aéroport.', 'At the airport: check-in desk, passport, luggage, gate, boarding, delay. You are the check-in agent.'),
    sc('chemin', '🗺️', 'Demander son chemin', 'Demander son chemin dans la rue.', 'Asking for directions in a city: left, right, straight on, next to, how far, which bus. You are a helpful passer-by in London.'),
    sc('transport', '🚆', 'Train, bus, taxi', 'Prendre le train, le bus ou le taxi.', 'Buying a ticket and taking public transport or a taxi: single or return, platform, price, address. You are the ticket office agent or taxi driver.'),
    sc('hotel', '🏨', 'À l\'hôtel', 'Arriver à l\'hôtel.', 'Checking in at a hotel: reservation, name, room, breakfast time, wifi, a problem in the room. You are the receptionist.'),
  ]},
  { id: 'courses', emoji: '🛒', label: 'Les courses', say: 'Faire les courses et acheter des choses.', color: C.lime, desc: 'Trouver un produit, demander le prix, la taille, payer.', scenes: [
    sc('supermarche', '🥖', 'Au supermarché', 'Trouver des produits au supermarché.', 'Finding products in a supermarket, quantities, prices, paying at the till. You are a shop assistant.'),
    sc('vetements', '👕', 'Acheter des vêtements', 'Acheter des vêtements.', 'Buying clothes: size, colour, trying on, too big or too small, price. You are a shop assistant.'),
    sc('marche', '🍎', 'Au marché', 'Acheter des fruits et légumes au marché.', 'Buying fruit and vegetables at a market stall: how much, a kilo, fresh, change. You are the market seller.'),
  ]},
  { id: 'sante', emoji: '🩺', label: 'La santé', say: 'Se faire soigner.', color: C.teal, desc: 'Prendre rendez-vous, dire où tu as mal, aller à la pharmacie.', scenes: [
    sc('rdv', '📞', 'Prendre rendez-vous', 'Prendre rendez-vous chez le médecin.', 'Booking a GP appointment by phone: name, date of birth, day and time, reason. You are the receptionist. Never give medical advice.'),
    sc('mal', '🤒', 'Dire où j\'ai mal', 'Expliquer où tu as mal.', 'Describing simple symptoms to a doctor: head, stomach, fever, since when. You are a kind doctor. Never give real medical advice.'),
    sc('pharmacie', '💊', 'À la pharmacie', 'Demander un médicament à la pharmacie.', 'At the pharmacy: asking for something for a cold or headache, how many times a day. You are the pharmacist. Never give real dosages.'),
  ]},
  { id: 'travail', emoji: '💼', label: 'Au travail', say: 'Parler anglais au travail.', color: C.indigo, desc: 'Un nouveau collègue, un entretien, une réunion.', scenes: [
    sc('collegue', '🤝', 'Un nouveau collègue', 'Faire connaissance avec un collègue.', 'Small talk with a new colleague: role, team, schedule, lunch, weekend.'),
    sc('entretien', '🎤', 'Entretien d\'embauche', 'S\'entraîner à un entretien d\'embauche.', 'Job interview for a role in finance, insurance or consulting in Luxembourg or London. You are the recruiter. Ask classic questions one at a time: introduce yourself, experience, strengths, a difficult situation, why this role.'),
    sc('reunion', '📊', 'Une réunion', 'Participer à une réunion.', 'A team meeting: giving an update, agreeing and disagreeing politely, asking for clarification, next steps. You are the manager chairing the meeting.'),
    sc('risques', '🛡️', 'Réunion risques', 'Une réunion sur les risques et la conformité.', 'Meeting with a Head of Risk in a bank or insurer. The learner is a GRC consultant. Discuss an operational risk incident, controls, risk appetite, regulators, action plans. Ask for concrete examples.'),
  ]},
  { id: 'quotidien', emoji: '🏠', label: 'La vie de tous les jours', say: 'Parler de la vie de tous les jours.', color: C.violet, desc: 'Ta journée, la météo, téléphoner.', scenes: [
    sc('journee', '⏰', 'Ma journée', 'Raconter sa journée.', 'Talking about your daily routine: wake up, work, lunch, evening, what time. You are a friend.'),
    sc('meteo', '🌦️', 'La météo', 'Parler du temps qu\'il fait.', 'Talking about the weather and seasons: sunny, rain, cold, hot, tomorrow. You are a neighbour.'),
    sc('telephone', '📱', 'Au téléphone', 'Appeler quelqu\'un au téléphone.', 'A phone call: asking to speak to someone, leaving a message, spelling your name, calling back. You are the receptionist.'),
  ]},
]

/** Situations sans thème : discussion libre et surprise. */
export const FREE_SCENES: TutorScene[] = [
  { id: 'libre', emoji: '💬', label: 'Discuter', say: 'Discuter librement avec Dodo.', drill: false,
    brief: 'Free friendly conversation about the learner\'s day, family, hobbies and plans.' },
  { id: 'surprise', emoji: '🎲', label: 'Surprends-moi', say: 'Dodo choisit une situation surprise.', drill: false,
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
}

export function buildTutorPrompt({ action, scene, cefr, name, learned }: PromptCtx): string {
  const base = `You are Dodo, a warm British English conversation tutor for ${name}, a French speaker.
Some learners cannot read well: keep every line short, clear and easy to say out loud.
${levelGuide(cefr)}
Scene: ${scene.brief}
The learner's name is exactly "${name}": write it exactly like that.
Always use British spelling (practise as a verb, colour, organise, centre).
Never use emojis (text is read aloud). Never give medical, legal or financial advice.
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
- Maximum 2 short sentences. Exactly one question.
- If the learner writes in French or seems lost, reply in very simple English and make the question easier.
- Increase difficulty slowly when the learner answers well.

JSON format:
{"replyEn": "<your line in British English>", "replyFr": "<natural French translation of replyEn>", "intent": "continue" | "clarify" | "end"}`
  }

  if (action === 'help') {
    return `${base}

The learner pressed "Help me answer". Read the LAST tutor line in the conversation and propose exactly 2 short, different answers the learner could say (adapted to their level and to the scene). Do not continue the scene yourself.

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
- a short French rule label (max 4 words, e.g. "Ordre des mots", "Passé simple", "Après need : to").
The sentence comes from speech recognition: IGNORE punctuation, commas, capital letters and small transcription glitches. Only real language problems count (wrong word, missing word, word order, verb form).
If the sentence is already correct or only has those ignored issues, set "ok": true, keep "better" equal to the original and use explanation to say why it is good.
Judge only words and grammar: NEVER comment on pronunciation (you only see text).

JSON format:
{"ok": false, "successFr": "<what is good>", "original": "<original sentence>", "betterEn": "<corrected sentence>", "betterFr": "<French translation of betterEn>", "explanationFr": "<short French explanation>", "ruleFr": "<rule label>"}`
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
