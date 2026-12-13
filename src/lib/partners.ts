/**
 * v10.8 — Partenaires de conversation (brief « Partenaires IA FaceTime », 13/12/2026).
 * Personnages FICTIFS (partenaires d'entraînement IA), utilisés seulement dans
 * Coach → Discuter librement et Surprends-moi. Les situations restent avec Dodo.
 *
 * L'accent annoncé est celui de la VOIX RÉELLEMENT TROUVÉE sur l'appareil
 * (voir partner-voice.ts), jamais déduit du visage. Pas de voix de remplacement
 * silencieuse : si la voix visée manque, la carte est marquée indisponible.
 */
export type PartnerVoiceKind = 'gb' | 'us' | 'scot' | 'ng'

export interface Partner {
  id: string
  name: string
  gender: 'f' | 'm'
  /** Voix visée (routage) */
  voice: PartnerVoiceKind
  /** Débit de lecture conseillé */
  rate: number
  /** Couleur du fond d'appel (si le portrait ne remplit pas l'écran) */
  bg: string
  /** Qui est ce personnage (pour l'IA, en anglais) */
  persona: string
  /** Présentation dite par Dodo (français) */
  sayFr: string
  /** Première réplique dans « Discuter » : toujours demander de quoi l'élève veut parler (décision de Raïssa, 13/12) */
  openerEn: string
  openerFr: string
  /** v10.17 — essai voix expressive (Orpheus chez Groq, accent américain) ; sinon voix du téléphone */
  expressive?: 'autumn' | 'diana' | 'hannah' | 'austin' | 'daniel' | 'troy'
}

export const PARTNERS: Partner[] = [
  { id: 'emma', name: 'Emma', gender: 'f', voice: 'gb', rate: 0.95, bg: '#bcd4f0',
    persona: 'Emma, about 30, a nurse in London. Relaxed and warm; asks about daily life and builds on what the learner just said.',
    sayFr: 'Emma. Elle est infirmière à Londres. Elle est douce et aime parler de la vie de tous les jours.',
    openerEn: 'Hi, I\'m Emma. What would you like to talk about today?', openerFr: 'Salut, moi c\'est Emma. De quoi veux-tu parler aujourd\'hui ?' },
  { id: 'daniel', name: 'Daniel', gender: 'm', voice: 'gb', rate: 0.9, bg: '#c6dcc0',
    persona: 'Daniel, about 45, a librarian. Calm and patient; helps the learner develop an idea and gives time to think.',
    sayFr: 'Daniel. Il est bibliothécaire. Il est calme et patient.',
    openerEn: 'Hi, I\'m Daniel. What would you like to talk about today?', openerFr: 'Salut, moi c\'est Daniel. De quoi veux-tu parler aujourd\'hui ?' },
  { id: 'tunde', name: 'Tunde', gender: 'm', voice: 'ng', rate: 0.95, bg: '#f5c79a',
    persona: 'Tunde, about 35, an engineer in London, born in Lagos, Nigeria. Friendly and calm; likes football and cooking.',
    sayFr: 'Tunde. Il est ingénieur à Londres. Il est né au Nigeria. Il aime le football et la cuisine.',
    openerEn: 'Hi, I\'m Tunde. What would you like to talk about today?', openerFr: 'Salut, moi c\'est Tunde. De quoi veux-tu parler aujourd\'hui ?' },
  { id: 'aisha', name: 'Aisha', gender: 'f', voice: 'gb', rate: 1, bg: '#efc6dc',
    persona: 'Aisha, about 25, a pharmacy student in Birmingham. Curious, quick and funny.',
    sayFr: 'Aisha. Elle est étudiante en pharmacie à Birmingham. Elle est curieuse et drôle.',
    openerEn: 'Hi, I\'m Aisha. What would you like to talk about today?', openerFr: 'Salut, moi c\'est Aisha. De quoi veux-tu parler aujourd\'hui ?' },
  { id: 'fiona', name: 'Fiona', gender: 'f', voice: 'scot', rate: 0.9, bg: '#d6cdea',
    persona: 'Fiona, about 65, a retired primary school teacher in Edinburgh. Kind and patient; loves stories.',
    sayFr: 'Fiona. Elle est institutrice à la retraite, en Écosse. Elle est gentille et patiente.',
    openerEn: 'Hi, I\'m Fiona. What would you like to talk about today?', openerFr: 'Salut, moi c\'est Fiona. De quoi veux-tu parler aujourd\'hui ?' },
  { id: 'maya', name: 'Maya', gender: 'f', voice: 'us', expressive: 'hannah', rate: 1, bg: '#f4cdb6',
    persona: 'Maya, about 28, a graphic designer in Chicago. Cheerful; suggests light topics and bounces back naturally.',
    sayFr: 'Maya. Elle est graphiste à Chicago, aux États-Unis. Elle est pleine d\'énergie.',
    openerEn: 'Hey, I\'m Maya. What would you like to talk about today?', openerFr: 'Salut, moi c\'est Maya. De quoi veux-tu parler aujourd\'hui ?' },
  { id: 'alex', name: 'Alex', gender: 'm', voice: 'us', expressive: 'austin', rate: 0.95, bg: '#efe0b4',
    persona: 'Alex, about 35, a sports coach in Los Angeles. Curious and direct; asks concrete questions about plans and hobbies.',
    sayFr: 'Alex. Il est coach sportif à Los Angeles, aux États-Unis. Il est curieux et direct.',
    openerEn: 'Hi, I\'m Alex. What would you like to talk about today?', openerFr: 'Salut, moi c\'est Alex. De quoi veux-tu parler aujourd\'hui ?' },
]

/** Courte présentation jouée par 🔊 dans le choix du partenaire (même voix que l'appel). */
const INTRO_EN: Record<string, string> = {
  emma: 'I\'m a nurse in London.', daniel: 'I\'m a librarian.', tunde: 'I\'m an engineer in London. I was born in Nigeria.',
  aisha: 'I study pharmacy in Birmingham.', fiona: 'I\'m a retired teacher in Edinburgh.', maya: 'I\'m a designer in Chicago.',
  alex: 'I\'m a sports coach in Los Angeles.',
}
export const partnerSample = (p: Partner) => `Hello, I'm ${p.name}. ${INTRO_EN[p.id] ? INTRO_EN[p.id] + ' ' : ''}Nice to meet you!`

export function getPartner(id: string | null | undefined): Partner | null {
  return PARTNERS.find(p => p.id === id) || null
}

/** Anglais américain pour l'orthographe et le vocabulaire de l'IA */
export const isUsPartner = (p: Partner | null) => p?.voice === 'us'
