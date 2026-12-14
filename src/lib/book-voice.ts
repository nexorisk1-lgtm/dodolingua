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
export function getAudioCtx(): AudioContext | null { return ctx }
export const levelWord = (lvl: string) => /^A1/.test(lvl) ? 'très facile' : /^A2/.test(lvl) ? 'facile' : /^B1/.test(lvl) ? 'moyen' : /^B2/.test(lvl) ? 'assez difficile' : 'difficile'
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

/**
 * v10.41 — Dit UNE phrase anglaise avec l'accent choisi. Fin fiable :
 * onend, ou filet de sécurité si l'appareil oublie de la signaler.
 * Renvoie une fonction pour annuler (n'appelle plus aucun rappel ensuite).
 */
/** Heure du dernier son réellement démarré (pour savoir si le téléphone a bloqué le son) */
let lastSoundStart = 0
export function soundStartedSince(t: number): boolean { return lastSoundStart >= t }

export function speakEn(text: string, o: {
  accent: BookAccent; rate: number
  onstart?: () => void; onend?: (ms: number) => void; onerror?: () => void
  onboundary?: (charIndex: number) => void
}): () => void {
  let dead = false, t0 = 0, finished = false
  let watch: number | undefined
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : null
  if (!synth) { o.onerror?.(); return () => {} }
  const u = new SpeechSynthesisUtterance(text)
  const v = pickBookVoice(o.accent)
  if (v) { u.voice = v; u.lang = v.lang } else u.lang = o.accent === 'gb' ? 'en-GB' : 'en-US'
  u.rate = o.rate
  const finish = () => {
    if (finished) return
    finished = true; window.clearTimeout(watch)
    if (!dead) o.onend?.(t0 ? Date.now() - t0 : 0)
  }
  u.onstart = () => { lastSoundStart = Date.now(); if (!dead) { t0 = Date.now(); o.onstart?.() } }
  u.onboundary = (e: any) => { if (!dead && (!e?.name || e.name === 'word')) o.onboundary?.(e.charIndex ?? 0) }
  u.onend = finish
  u.onerror = (e: any) => {
    if (dead || e?.error === 'interrupted' || e?.error === 'canceled') return
    finished = true; window.clearTimeout(watch); o.onerror?.()
  }
  ;(window as any).__dodoUtter = u   // évite que Chrome « oublie » la phrase
  const n = text.split(/\s+/).length
  watch = window.setTimeout(() => {
    if (dead || finished) return
    if (!t0) { finished = true; o.onerror?.(); return }
    finish()
  }, (n * 700) / o.rate + 6000)
  const go = () => { if (!dead) synth.speak(u) }
  if (synth.speaking || synth.pending) { synth.cancel(); markCancel(); window.setTimeout(go, 120) }
  else if (justCancelled()) window.setTimeout(go, 120)   // iPhone : couper puis parler aussitôt avale la phrase
  else go()
  return () => { dead = true; window.clearTimeout(watch) }
}

/** Consigne en français. then() est appelé à la fin (ou après un délai de secours). */
export function speakFrThen(text: string, then?: () => void): () => void {
  let dead = false, done = false
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : null
  const fin = () => { if (done || dead) return; done = true; then?.() }
  if (!synth) { fin(); return () => {} }
  const u = new SpeechSynthesisUtterance(text)
  const v = synth.getVoices().find(x => x.lang.toLowerCase().startsWith('fr') && /premium|enhanced|amélior/i.test(x.name))
    || synth.getVoices().find(x => x.lang.toLowerCase().startsWith('fr-fr'))
    || synth.getVoices().find(x => x.lang.toLowerCase().startsWith('fr'))
  if (v) u.voice = v
  u.lang = v?.lang || 'fr-FR'
  u.onstart = () => { lastSoundStart = Date.now() }
  u.onend = fin
  u.onerror = fin
  ;(window as any).__dodoUtterFr = u
  const safety = window.setTimeout(fin, text.length * 85 + 2500)
  const go = () => { if (!dead) synth.speak(u) }
  if (synth.speaking || synth.pending) { synth.cancel(); markCancel(); window.setTimeout(go, 120) }
  else if (justCancelled()) window.setTimeout(go, 120)
  else go()
  return () => { dead = true; window.clearTimeout(safety) }
}

let lastCancel = 0
function markCancel() { lastCancel = Date.now() }
function justCancelled() { return Date.now() - lastCancel < 150 }
export function stopAllSpeech(): void { try { window.speechSynthesis?.cancel(); markCancel() } catch {} }

const ACCENT_KEY = 'dodo_book_accent'
const RATE_KEY = 'dodo_book_rate'
export function loadVoicePrefs(): { accent: BookAccent; rate: number | null } {
  try {
    const a = localStorage.getItem(ACCENT_KEY)
    const r = localStorage.getItem(RATE_KEY)
    return { accent: a === 'us' ? 'us' : 'gb', rate: r ? parseFloat(r) || 1 : null }
  } catch { return { accent: 'gb', rate: null } }
}
export function saveVoicePrefs(p: { accent?: BookAccent; rate?: number }): void {
  try {
    if (p.accent) localStorage.setItem(ACCENT_KEY, p.accent)
    if (p.rate) localStorage.setItem(RATE_KEY, String(p.rate))
  } catch {}
}
/** Nom lisible de la voix réellement utilisée (ex. « Daniel · britannique ») */
export function voiceLabel(accent: BookAccent): string {
  const v = pickBookVoice(accent)
  if (!v) return accent === 'gb' ? 'voix britannique indisponible' : 'voix américaine indisponible'
  const name = v.name.replace(/\s*\(.*\)\s*/, '').replace(/^(Microsoft|Google)\s+/i, '')
  return `${name} · ${v.lang.toLowerCase().includes('gb') ? 'britannique' : 'américain'}`
}
