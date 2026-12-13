'use client'
/**
 * v10.8 — Choix de la voix d'un partenaire parmi les voix de l'appareil.
 * Règles : la voix doit correspondre à l'accent visé ; on cherche le bon genre ;
 * deux partenaires de même accent reçoivent si possible deux voix différentes.
 * Si aucune voix de cet accent n'existe : null (carte « voix indisponible »).
 */
import { PARTNERS, type Partner, type PartnerVoiceKind } from './partners'

// Prénoms de voix connus (iPhone/Mac, Chrome, Android, Windows) — mots entiers seulement
const FEMALE = /\b(female|woman|kate|serena|martha|stephanie|moira|fiona|samantha|allison|ava|susan|zoe|nicky|karen|tessa|victoria|joanna|salli|kimberly|libby|sonia|hazel|aria|jenny|michelle|ezinne|veena|catherine|kathleen)\b/i
const MALE = /\b(male|man|daniel|arthur|oliver|alex|fred|aaron|tom|evan|nathan|ryan|george|james|guy|eric|christopher|rishi|lee|gordon|thomas|matthew|abeo)\b/i
// Voix « gadget » ou de mauvaise qualité (Apple Eloquence / effets) : jamais pour un partenaire
const NOVELTY = /\b(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|junior|ralph|kathy|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|deranged|hysterical|pipe organ)\b/i

function kindOf(v: SpeechSynthesisVoice): PartnerVoiceKind | null {
  const lang = v.lang.toLowerCase().replace('_', '-')
  const name = v.name.toLowerCase()
  if (lang.includes('sct') || lang.includes('scotland') || /\bfiona\b/.test(name)) return 'scot'
  if (lang.startsWith('en-ng')) return 'ng'
  if (lang.startsWith('en-gb')) return 'gb'
  if (lang.startsWith('en-us')) return 'us'
  return null
}

export const ACCENT_FR: Record<PartnerVoiceKind, string> = {
  gb: 'anglais britannique (Royaume-Uni)', us: 'anglais américain (États-Unis)', scot: 'anglais écossais (Écosse)', ng: 'anglais nigérian (Nigeria, en Afrique)',
}

export interface PartnerVoice { voice: SpeechSynthesisVoice; kind: PartnerVoiceKind; pitch: number; rate: number }

/** 2 = bon genre, 0 = inconnu, -2 = mauvais genre */
function genderScore(v: SpeechSynthesisVoice, g: 'f' | 'm'): number {
  const n = v.name
  const f = /\b(female|woman)\b/i.test(n) || (FEMALE.test(n) && !/\b(male|man)\b/i.test(n))
  const m = !f && MALE.test(n)
  if (!f && !m) return 0
  return (g === 'f') === f ? 2 : -2
}

/** Attribue une voix à chaque partenaire (null = indisponible sur cet appareil). */
export function assignPartnerVoices(): Record<string, PartnerVoice | null> {
  const out: Record<string, PartnerVoice | null> = {}
  if (typeof window === 'undefined' || !window.speechSynthesis) return out
  const voices = window.speechSynthesis.getVoices().filter(v => kindOf(v) && !NOVELTY.test(v.name))
  const used = new Set<string>()
  const quality = (v: SpeechSynthesisVoice) =>
    (/(premium|enhanced|natural|neural|online)/i.test(v.name) ? 2 : 0) + (v.localService ? 1 : 0)
  for (const p of PARTNERS) {
    const pool = voices.filter(v => kindOf(v) === p.voice)
    if (!pool.length) { out[p.id] = null; continue }
    // Genre d'abord, puis une voix pas encore prise, puis la qualité
    const ranked = [...pool].sort((a, b) =>
      genderScore(b, p.gender) - genderScore(a, p.gender)
      || (used.has(a.voiceURI) ? 1 : 0) - (used.has(b.voiceURI) ? 1 : 0)
      || quality(b) - quality(a))
    const v = ranked[0]
    const g = genderScore(v, p.gender)
    // Pas de substitution silencieuse : une voix d'homme pour Emma (ou l'inverse) = indisponible
    if (g < 0) { out[p.id] = null; continue }
    const reused = used.has(v.voiceURI)
    // Hauteur modifiée seulement si la voix est partagée ou de genre inconnu
    const pitch = g === 2 && !reused ? 1 : g === 0 || reused ? (p.gender === 'f' ? 1.1 : 0.9) : 1
    used.add(v.voiceURI)
    out[p.id] = { voice: v, kind: p.voice, pitch, rate: p.rate }
  }
  return out
}

const NAME_RE = new RegExp(FEMALE.source.replace('female|woman|', '') + '|' + MALE.source.replace('male|man|', ''), 'i')

/** Prénom de la voix du téléphone (ex. « Daniel »), ou '' si le nom est technique. */
export function voiceLabel(pv: PartnerVoice | null | undefined): string {
  const m = pv?.voice.name.match(NAME_RE)
  return m ? m[0][0].toUpperCase() + m[0].slice(1).toLowerCase() : ''
}

export function partnerAvailable(p: Partner, map: Record<string, PartnerVoice | null>) {
  return !!map[p.id]
}
