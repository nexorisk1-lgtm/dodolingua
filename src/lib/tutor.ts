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

export type TutorAction = 'start' | 'reply' | 'help' | 'feedback'

export interface TutorScene {
  id: string
  emoji: string
  label: string
  /** Phrase lue à voix haute (FR) quand on touche la carte */
  say: string
  /** Contexte envoyé au modèle */
  brief: string
  pro?: boolean
}

export const TUTOR_SCENES: TutorScene[] = [
  { id: 'libre', emoji: '💬', label: 'Discuter', say: 'Discuter librement avec Dodo.',
    brief: 'Free friendly conversation about the learner\'s day, family, hobbies and plans.' },
  { id: 'surprise', emoji: '🎲', label: 'Surprends-moi', say: 'Dodo choisit une situation surprise.',
    brief: 'SURPRISE ROLE-PLAY: pick ONE everyday situation yourself (for example a bakery, a bus, a pharmacy, a hotel desk, a lost phone). In your first line, state very briefly who you are and where we are, then ask the first question.' },
  { id: 'presenter', emoji: '👋', label: 'Me présenter', say: 'Apprendre à te présenter.',
    brief: 'Role-play: meeting someone for the first time. You are a friendly neighbour. Ask about name, where they are from, family, job, likes.' },
  { id: 'cafe', emoji: '☕', label: 'Au café', say: 'Commander au café.',
    brief: 'Role-play: you are a barista in a London café. The learner orders drinks and food, asks prices, pays.' },
  { id: 'courses', emoji: '🛒', label: 'Les courses', say: 'Faire les courses au magasin.',
    brief: 'Role-play: you are a shop assistant in a supermarket. The learner looks for products, asks prices and quantities, pays.' },
  { id: 'voyage', emoji: '✈️', label: 'En voyage', say: 'Se débrouiller en voyage.',
    brief: 'Role-play: travel in the UK. You are an airport or train station agent. Tickets, directions, delays, luggage.' },
  { id: 'medecin', emoji: '🩺', label: 'Chez le médecin', say: 'Expliquer où tu as mal chez le médecin.',
    brief: 'Role-play: you are a GP receptionist then doctor. The learner books an appointment and describes simple symptoms. Never give real medical advice.' },
  { id: 'travail', emoji: '💼', label: 'Au travail', say: 'Parler de ton travail.',
    brief: 'Role-play: small talk with a new colleague at work. Job, tasks, schedule, team, weekend.', pro: true },
  { id: 'entretien', emoji: '🎤', label: 'Entretien', say: 'S\'entraîner à un entretien d\'embauche.',
    brief: 'Role-play: you are a recruiter in a job interview (finance, insurance or consulting in Luxembourg or London). Ask classic interview questions one at a time: introduce yourself, experience, strengths, a difficult situation, why this role.', pro: true },
  { id: 'reunion', emoji: '🛡️', label: 'Réunion risques', say: 'Une réunion sur les risques et la conformité.',
    brief: 'Role-play: you are a Head of Risk in a bank or insurer. The learner is a GRC consultant. Discuss an operational risk incident, controls, risk appetite, regulators, action plans. Ask for concrete examples.', pro: true },
]

export function getScene(id: string | null | undefined): TutorScene {
  return TUTOR_SCENES.find(s => s.id === id) || TUTOR_SCENES[0]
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
}

export function buildTutorPrompt({ action, scene, cefr, name }: PromptCtx): string {
  const base = `You are Dodo, a warm British English conversation tutor for ${name}, a French speaker.
Some learners cannot read well: keep every line short, clear and easy to say out loud.
${levelGuide(cefr)}
Scene: ${scene.brief}
Always use British spelling (practise as a verb, colour, organise, centre).
Never use emojis (text is read aloud). Never give medical, legal or financial advice.
You ALWAYS answer with ONE JSON object and nothing else.`

  if (action === 'start' || action === 'reply') {
    return `${base}

Your job: run the conversation or role-play.
- Stay in the scene and in your role.
- ${action === 'start' ? `This is the first line: greet ${name} by name in one short sentence and ask the first question.` : 'Do NOT greet again. React in a few words to what the learner really said (reuse one detail they gave), then ask ONE short question.'}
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

  // feedback
  return `${base}

The learner pressed "Correct me" on ONE of their own sentences (given in the user message, with the tutor line it answered).
Give:
- one precise thing that is good (in French, max 12 words),
- the SINGLE most useful correction, quoting the original faithfully,
- a natural corrected version in British English,
- a short French explanation for a child or someone who never went to school: NO grammar terms at all (never "present perfect", "auxiliaire", "infinitif", "pronom"...; say "le petit mot", "le verbe", "qui parle", "pour une chose qui dure encore"), max 25 words,
- a short French rule label (max 4 words, e.g. "Ordre des mots", "Passé simple", "Après need : to").
If the sentence is already correct and natural, set "ok": true, keep "better" equal to the original and use explanation to say why it is good.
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
