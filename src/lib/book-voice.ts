'use client'
/**
 * v10.40 — Voix des livres (lecture continue + « Répéter »).
 * Accent britannique par défaut ; américain au choix (décision de Raïssa, 14/12).
 * L'accent annoncé = la voix réellement entendue : si l'appareil n'a pas de voix
 * de cet accent, hasBookAccent() renvoie false et le bouton est grisé.
 */
export type BookAccent = 'gb' | 'us'

const NOVELTY = /\b(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|junior|ralph|kathy|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|deranged|hysterical)\b/i
const QUALITY = /premium|enhanced|natural|neural|amélior/i
const PREFERRED: Record<BookAccent, RegExp[]> = {
  gb: [/\bdaniel\b/i, /\bserena\b/i, /\bkate\b/i, /\barthur\b/i, /\b(sonia|libby|ryan|hazel|george)\b/i, /google uk english/i],
  us: [/\bsamantha\b/i, /\bava\b/i, /\b(allison|susan|zoe|nicky)\b/i, /\b(aria|jenny|guy|michelle)\b/i, /google us english/i],
}

function ofAccent(accent: BookAccent): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !window.speechSynthesis) return []
  const want = accent === 'gb' ? 'en-gb' : 'en-us'
  return window.speechSynthesis.getVoices().filter(v =>
    !NOVELTY.test(v.name) && v.lang.toLowerCase().replace('_', '-').startsWith(want))
}

export function pickBookVoice(accent: BookAccent): SpeechSynthesisVoice | null {
  const vs = ofAccent(accent)
  if (!vs.length) return null
  for (const re of PREFERRED[accent]) {
    const best = vs.find(v => re.test(v.name) && QUALITY.test(v.name)) || vs.find(v => re.test(v.name))
    if (best) return best
  }
  return vs.find(v => QUALITY.test(v.name)) || vs.find(v => v.localService) || vs[0]
}

export function hasBookAccent(accent: BookAccent): boolean { return ofAccent(accent).length > 0 }

// Petit « bip » : signal « à toi de parler » (compris sans lire)
let ctx: AudioContext | null = null
export function unlockBeep(): void {
  // iPhone en mode silencieux : sans ça, le bip serait muet (la voix, elle, passe)
  try { (navigator as any).audioSession.type = 'playback' } catch {}
  try {
    if (!ctx) {
      const AC = (window as any).AudioContext || (window as any).webkitAudioContext
      if (AC) ctx = new AC()
    }
    if (ctx && ctx.state === 'suspended') ctx.resume()
  } catch {}
}
export function beep(freq = 880, ms = 150): void {
  try {
    if (!ctx) return
    const o = ctx.createOscillator(); const g = ctx.createGain()
    o.type = 'sine'; o.frequency.value = freq
    const t = ctx.currentTime
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.25, t + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000)
    o.connect(g); g.connect(ctx.destination)
    o.start(t); o.stop(t + ms / 1000 + 0.02)
  } catch {}
}
