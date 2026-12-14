/**
 * v10.41 — « S'entraîner » (shadowing) à partir des livres existants.
 * Les extraits viennent du texte du livre, tel qu'il est écrit (rien n'est réécrit).
 *  - Découpage automatique : répliques entre guillemets, phrases courtes,
 *    phrases longues coupées aux virgules si les deux morceaux restent utiles.
 *  - Livres pilotes : sélection relue à la main (PILOTS), avec un indice en français.
 *    Pour exclure / remplacer un extrait : modifier la liste `pick` (le texte doit
 *    exister mot pour mot dans le livre, sinon l'extrait est ignoré).
 */

export interface ShadowItem {
  id: string          // livre:paragraphe:phrase:morceau — stable
  text: string        // affiché ET prononcé (sans guillemets)
  page: number        // page du lecteur (couverture = 0)
  fr?: string         // indice en français (dit à voix haute)
}

interface Pilot { pick: { text: string; fr: string }[] }

export const PILOTS: Record<string, Pilot> = {
  // A Simple Morning — A1 n°1 (3 extraits)
  'b6280f6c-23dc-4c74-bfd6-8539a7468385': { pick: [
    { text: 'He feels tired.', fr: 'Il se sent fatigué.' },
    { text: 'The coffee smells good.', fr: 'Le café sent bon.' },
    { text: 'I’m late.', fr: 'Je suis en retard.' },
  ] },
  // A Busy Morning — A2 n°1 (5 extraits)
  '5e9cd77e-182d-4586-9b80-9f6826317cf9': { pick: [
    { text: 'Where is it?', fr: 'Il cherche sa chemise : elle est où ?' },
    { text: 'I look terrible today.', fr: "J'ai une sale tête aujourd'hui." },
    { text: 'Busy morning?', fr: 'Matinée chargée ?' },
    { text: 'Are you okay?', fr: 'Tu vas bien ?' },
    { text: 'Yes, I’m just a little tired today.', fr: "Oui, je suis juste un peu fatigué aujourd'hui." },
  ] },
}
export const PILOT_IDS = Object.keys(PILOTS)
export const isPilot = (bookId: string) => bookId in PILOTS

const PARAS_PER_PAGE = 2
const QUOTE = /[“”"]/g
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length
const hasLetters = (s: string) => /[a-z]{2,}/i.test(s)
const norm = (s: string) => s.replace(QUOTE, '').replace(/[’]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase()

function splitSentences(text: string): string[] {
  const parts = text.split(/(?<=[.!?])\s+|\n+/).map(s => s.trim()).filter(Boolean)
  return parts.length ? parts : [text]
}

/** Morceaux prononçables d'une phrase (réplique, phrase entière, ou coupure à la virgule) */
function chunksOf(sentence: string, max: number): { text: string; dialogue: boolean }[] {
  const out: { text: string; dialogue: boolean }[] = []
  // Répliques entre guillemets : « “I’m late,” he says. » → « I’m late »
  const q = sentence.match(/[“"]([^”"]+)[”"]/)
  if (q) {
    const t = q[1].replace(/,\s*$/, '').trim()
    if (hasLetters(t) && words(t) <= max) out.push({ text: t, dialogue: true })
    return out
  }
  const clean = sentence.replace(QUOTE, '').trim()
  if (!hasLetters(clean)) return out
  if (words(clean) <= max) { out.push({ text: clean, dialogue: false }); return out }
  const parts = clean.split(/,\s+/)
  if (parts.length > 1 && parts.every(p => words(p) >= 3 && words(p) <= max)) {
    parts.forEach(p => out.push({ text: p.replace(/[.!?]$/, '').trim(), dialogue: false }))
  }
  return out
}

/** Tous les extraits possibles d'un livre (ordre de l'histoire) */
export function extractCandidates(bookId: string, content: string[], level: string): ShadowItem[] {
  const max = /^A1/.test(level) ? 6 : /^A2/.test(level) ? 8 : /^B/.test(level) ? 10 : 12
  const items: (ShadowItem & { score: number })[] = []
  content.forEach((para, pi) => splitSentences(para).forEach((sent, si) =>
    chunksOf(sent, max).forEach((c, ci) => {
      const n = words(c.text)
      if (n < 2) return
      items.push({
        id: `${bookId}:${pi}:${si}:${ci}`, text: c.text, page: Math.floor(pi / PARAS_PER_PAGE) + 1,
        score: (c.dialogue ? 3 : 0) + (n >= 3 && n <= max - 1 ? 2 : 0) + (/\?$/.test(c.text) ? 1 : 0),
      })
    })))
  return items
}

/** Extraits d'une séance : sélection relue pour les pilotes, sinon les meilleurs extraits auto */
export function getShadowItems(bookId: string, content: string[], level: string): ShadowItem[] {
  const all = extractCandidates(bookId, content, level)
  const pilot = PILOTS[bookId]
  if (pilot) {
    const picked: ShadowItem[] = []
    for (const p of pilot.pick) {
      const hit = all.find(c => norm(c.text).replace(/[.!?]$/, '') === norm(p.text).replace(/[.!?]$/, ''))
      if (hit && !picked.some(x => x.id === hit.id)) picked.push({ ...hit, text: p.text.replace(QUOTE, ''), fr: p.fr })
    }
    if (picked.length) return picked
  }
  const n = /^A1/.test(level) ? 3 : 5
  const best = [...all].sort((a, b) => (b as any).score - (a as any).score).slice(0, n)
  return all.filter(c => best.includes(c)).map(({ id, text, page }) => ({ id, text, page }))
}
