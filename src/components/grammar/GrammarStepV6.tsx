'use client'
import { useState, useMemo, useEffect, useRef } from 'react'
import { VoiceRecorder, recorderSupported, transcribe } from '@/lib/voice-recorder'
import { getAudioCtx, unlockBeep, beep } from '@/lib/book-voice'
import { Confetti } from '@/components/ui/Confetti'
import { speak, speakSequence, stopSpeaking, wasManuallyStopped, blockAutoNext, autoNextToken, TTS_VERSION, isEnglishToken, toDisplay, type SequenceSegment } from '@/components/games/utils'

// v9.89 — Helper : tout clic utilisateur sur un bouton audio doit annuler l'auto-next
// pour que la page ne change pas pendant que la personne écoute. Sinon : frustration.
function userPlay(text: string, opts?: { lang?: 'fr-FR' | 'en-GB' }) {
  stopSpeaking() // set __manualStop = true → useAutoIntroWithAutoNext skip onContinue
  blockAutoNext()
  speak(text, null, opts ? { lang: opts.lang } : {})
}

/**
 * V6 — Composant unifié pour les 13 types d'étapes du nouveau format grammaire.
 *
 * Règles UX (cf. BRIEF_V6_REFONTE_GRAMMAIRE.md) :
 *  - Clic sur bouton = audio AUTO (pas besoin de bouton 🔊 séparé)
 *  - Code couleur consistant : sujet=bleu, verbe=rouge, complément=vert, contraction=violet
 *  - Pas de saisie texte (tap-to-build pour toute construction)
 *  - Auto-next 700ms après bonne réponse, pas d'auto-next sur erreur
 *  - Pauses 400-2000ms entre segments audio (via speakSequence)
 */

// ============================================================================
// TYPES
// ============================================================================

export type StepTypeV6 =
  | 'intro'             // v6.1 — mini-leçon contextuelle au début
  | 'role_explanation'  // v6.1 — "Comment lire cette phrase ?" avec icônes par rôle
  | 'repeat'            // v7.0 — 🔊 + 🎤 répétition orale (Phase 1)
  | 'dialog'            // v7.0 — Q/R "Are you French? → Yes, I am" (Phase 11)
  | 'validation_final'  // v7.0 — Écran 🎉 Bravo + résumé (Phase 13)
  | 'immersion' | 'discover_text' | 'recognition' | 'pattern' | 'match'
  | 'listen_target' | 'tap_build' | 'gap_fill' | 'variants'
  | 'contractions_intro' | 'contractions_recognition' | 'contractions_build'
  | 'recap_challenge'

export interface ColorToken {
  text: string
  role?: string
  color?: 'blue' | 'red' | 'green' | 'yellow' | 'purple'
  is_gap?: boolean
  emoji?: string       // v6.1 — Mini-icône sous le token (👤 ⚡ 📘)
  meaning_fr?: string  // v6.1 — Sens FR sous le token ("Moi", "être", "français")
}

export interface StepV6 {
  id: string
  position: number
  type: StepTypeV6
  content_json: Record<string, unknown>
}

interface Props {
  step: StepV6
  onContinue: (correct?: boolean) => void
  onBack?: () => void
  isLast: boolean
  canGoBack: boolean
  /** Mode speaking = vitesse 0.8, complet = 0.9 */
  mode?: 'speaking' | 'complete'
  /** v8.9 — Prénom utilisateur pour personnaliser le "Bravo, [prénom]" final */
  userName?: string
  /** v8.18 — Titre du cours actuel pour personnaliser le bravo final dynamiquement */
  topicTitle?: string
}

// ============================================================================
// PALETTE DE COULEURS
// ============================================================================

// v7.0 — Code couleur PASTEL uniquement (reco ChatGPT : doit aider, pas fatiguer A1)
// Bleu pastel = sujet/personne · Rouge pastel = verbe · Vert pastel = info · Violet = contraction · Jaune = auxiliaire
const COLOR_BG: Record<string, string> = {
  blue: 'bg-blue-100 text-blue-900 border-blue-300',
  red: 'bg-red-100 text-red-900 border-red-300',
  green: 'bg-green-100 text-green-900 border-green-300',
  yellow: 'bg-yellow-100 text-yellow-900 border-yellow-300',
  purple: 'bg-purple-100 text-purple-900 border-purple-300',
}

function colorClass(c?: string): string {
  return COLOR_BG[c || ''] || 'bg-gray-100 text-gray-900 border-gray-300'
}

// ============================================================================
// HELPERS
// ============================================================================

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** v8.17 — Détecte la langue d'une option MCQ pour utiliser la bonne voix TTS.
 *  Approche : on réutilise isEnglishToken (whitelist EN A1 de utils.ts) qui est la
 *  même heuristique utilisée pour le parsing des mots entre **xxx**. Si TOUS les
 *  mots de l'option sont dans la whitelist EN, alors EN. Sinon FR par défaut.
 *  Avant v8.17 : utilisait une liste limitée de mots FR (manquait "pas", "oui",
 *  "non", etc.) — ces mots étaient lus en voix anglaise. */
function detectOptionLang(text: string): 'fr-FR' | 'en-GB' {
  // v9.102 — Les options de recognition sont par définition en anglais
  // (la détection auto plantait sur les distractors fautifs type "babys",
  // "childs", "He has three box" qui ne sont pas dans la whitelist EN
  // → voix FR par défaut, bug visible aux yeux/oreilles des illettrés).
  // Si jamais un texte contient des accents FR, on respecte le FR.
  if (/[éèêëàâäîïôöùûüçÿœæ]/i.test(text)) return 'fr-FR'
  // v10.48 — Options en français sans accent (« Ils sont contents », « Elle ») : mots qui n'existent pas en anglais
  if (/(^|[^a-z])(il|ils|elle|elles|moi|toi|nous|vous|eux|sont|suis|est|je|tu|ne|pas|les|des|ces|le|la|un|une|du|mon|ma|mes|ton|ta|son|sa|ses|leur|leurs|et|ou|au|aux|oui|non)([^a-z']|$)/i.test(text)) return 'fr-FR'
  return 'en-GB'
}

/** v8.0 — Rend un texte avec markdown **xxx** en gras (au lieu de l'afficher brut).
 *  Avant v8.0, "Tu viens d'entendre **She's happy**" s'affichait avec les astérisques. */
/** v10.68 (Raïssa 20/12) — dans une formule, tout est dit en français (« information », « nom »…),
 *  sauf une case entièrement anglaise écrite **this**. */
const isEnTerm = (t: string) => /^\s*\*\*[^*]+\*\*\s*$/.test(t || '')

function MixedText({ text, className }: { text: string; className?: string }) {
  // v9.100 — Expand [[affichage::audio]] vers l'affichage uniquement.
  const displayed = (text || '').replace(/\[\[([^\]:]*)::([^\]]*)\]\]/g, '$1') // ++ gardés ici pour le gras bleu
  const parts = displayed.split(/(\*\*[^*]+\*\*|\+\+[^+]+\+\+)/)
  return (
    <span className={className}>
      {parts.map((part, i) =>
        part.startsWith('**') && part.endsWith('**') && part.length > 4
          ? <strong key={i} className="font-extrabold text-primary-700">{part.slice(2, -2)}</strong>
          : part.startsWith('++') && part.endsWith('++') && part.length > 4
            // v10.64 — mot de grammaire à apprendre (sujet, adjectif possessif…) : gras bleu, voix française
            ? <strong key={i} className="font-extrabold text-blue-600">{part.slice(2, -2)}</strong>
            : <span key={i}>{part}</span>
      )}
    </span>
  )
}

/** Composant utilitaire : token coloré (chip code couleur) */
function TokenChip({ token, size = 'md' }: { token: ColorToken; size?: 'sm' | 'md' | 'lg' }) {
  const sz = size === 'sm' ? 'px-2 py-1 text-sm' : size === 'lg' ? 'px-4 py-2 text-xl' : 'px-3 py-1.5 text-base'
  if (token.is_gap) {
    return (
      <span className={`inline-block rounded-lg border-2 border-dashed ${sz} bg-white text-gray-400 font-bold tracking-wider`}>
        _____
      </span>
    )
  }
  // v9.99 — Strip ** markers from chip text. Markers are used to force EN voice
  // in mixed FR/EN chips (ex: "nom en **y**") via speakSequence re-expansion,
  // but they shouldn't appear in the visual chip.
  // v9.100 — Aussi expand [[affichage::audio]] vers l'affichage uniquement.
  const displayText = toDisplay((token.text || '').replace(/\*\*/g, ''))
  return (
    <span className={`inline-block rounded-lg border-2 font-bold ${sz} ${colorClass(token.color)}`}>
      {displayText}
    </span>
  )
}

/** Joue automatiquement l'audio d'introduction d'une étape (au mount).
 *  v9.91 — onSegmentStart optionnel pour synchroniser un effet visuel. */
function useAutoIntro(segments: SequenceSegment[], rate: number, onSegmentStart?: (idx: number, seg: SequenceSegment) => void) {
  useEffect(() => {
    if (segments.length === 0) return
    const t = setTimeout(() => {
      void speakSequence(segments, rate, onSegmentStart)
    }, 300)
    return () => {
      clearTimeout(t)
      stopSpeaking()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}

/** v7.2 — Joue l'audio puis auto-next 2s après la fin.
 *  Pour les étapes passives (intro, role_explanation, discover_text, pattern,
 *  dialog, contractions_intro) où l'utilisateur n'a pas de choix à faire.
 *  Accessibilité illettrés : pas besoin de comprendre le texte du bouton. */
function useAutoIntroWithAutoNext(
  segments: SequenceSegment[],
  rate: number,
  onContinue: () => void,
  onSegmentStart?: (idx: number, seg: SequenceSegment) => void
) {
  useEffect(() => {
    let cancelled = false
    const tok = autoNextToken()
    const run = async () => {
      if (segments.length > 0) await speakSequence(segments, rate, onSegmentStart)
      if (tok !== autoNextToken()) return   // l'élève a touché quelque chose : pas d'avance automatique
      // v9.83 — Si user a cliqué ⏹ Stop pendant la lecture, on annule l'auto-next.
      // v9.89 — Délai augmenté de 2s → 5s pour laisser le temps de cliquer un exemple
      //         et l'écouter sans que la page change automatiquement.
      if (!cancelled && !wasManuallyStopped()) {
        setTimeout(() => {
          if (!cancelled && !wasManuallyStopped() && tok === autoNextToken()) onContinue()
        }, 5000)
      }
    }
    const t = setTimeout(() => void run(), 300)
    return () => { cancelled = true; clearTimeout(t); stopSpeaking() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}

/** v10.48 — Lecture guidée REPRENABLE (retour de Raïssa, 14/12).
 *  - lit les segments un par un ; `cur` = segment en cours (pour surbrillance + défilement) ;
 *  - toucher un élément (tap) : on l'entend, puis la lecture REPREND là où elle était ;
 *  - à la fin : avance automatique après `waitMs` (un toucher pendant l'attente la relance après). */
function useGuidedReader(segments: SequenceSegment[], rate: number, onContinue: () => void, opts: { autoNext?: boolean; waitMs?: number } = {}) {
  const pos = useRef(0)
  const run = useRef(0)
  const alive = useRef(true)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const cb = useRef(onContinue); cb.current = onContinue
  const [cur, setCur] = useState<number | null>(null)
  const [reached, setReached] = useState(-1)
  const [finished, setFinished] = useState(false)
  const [tapping, setTapping] = useState(false)
  const autoNext = opts.autoNext !== false
  const waitMs = opts.waitMs ?? 3500

  async function resume() {
    const my = ++run.current
    if (timer.current) clearTimeout(timer.current)
    const from = pos.current
    if (from < segments.length) {
      await speakSequence(segments.slice(from), rate, (i) => {
        if (my !== run.current) return
        pos.current = from + i; setCur(from + i); setReached(r => Math.max(r, from + i))
      })
      if (my !== run.current || !alive.current) return
      if (wasManuallyStopped()) { setCur(null); return }   // arrêt venu d'ailleurs : pas d'avance
      pos.current = segments.length
    }
    setCur(null); setFinished(true); setReached(segments.length)
    if (autoNext) timer.current = setTimeout(() => { if (my === run.current && alive.current && !wasManuallyStopped()) cb.current() }, waitMs)
  }
  async function tap(segs: SequenceSegment[]) {
    const my = ++run.current
    if (timer.current) clearTimeout(timer.current)
    setTapping(true); setCur(null)
    // reprendre au DÉBUT de l'élément interrompu (ex. « You are », pas seulement « tu es »)
    const key = (i: number) => { const m = segments[i]?.meta; return m ? JSON.stringify([m.row, m.ruleIdx, m.ruleEx, m.part, m.exampleIdx, m.formula]) : null }
    if (pos.current < segments.length) { const k0 = key(pos.current); if (k0) while (pos.current > 0 && key(pos.current - 1) === k0) pos.current-- }
    await speakSequence(segs, rate)
    if (my !== run.current || !alive.current) return
    setTapping(false)
    await new Promise(r => setTimeout(r, 600))
    if (my !== run.current || !alive.current) return
    void resume()
  }
  function replay() { pos.current = 0; setFinished(false); setReached(-1); void resume() }
  useEffect(() => {
    alive.current = true
    const t = setTimeout(() => { if (run.current === 0) void resume() }, 300)
    return () => { alive.current = false; run.current++; clearTimeout(t); if (timer.current) clearTimeout(timer.current); stopSpeaking() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // Défilement doux vers l'élément lu (seulement s'il sort de l'écran)
  useEffect(() => {
    if (cur === null) return
    const r = requestAnimationFrame(() => {
      try { document.querySelector('[data-guided-active="true"]')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }) } catch {}
    })
    return () => cancelAnimationFrame(r)
  }, [cur])
  const meta = cur !== null ? segments[cur]?.meta : undefined
  // v10.65 (Raïssa 20/12) — « Suivant » alors que des blocs sont encore cachés : on montre d'abord
  // tous les blocs (la lecture continue), on ne passe à l'étape suivante qu'au toucher suivant.
  function next() {
    if (!finished && reached < segments.length - 1) {
      setReached(segments.length)
      requestAnimationFrame(() => { try { window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }) } catch {} })
      return
    }
    cb.current()
  }
  return { cur, meta, reached, finished, tapping, tap, replay, next }
}

// ============================================================================
// HEADER GÉNÉRIQUE (icône + label + bouton replay)
// ============================================================================

function StepHeader({ icon, label }: { icon: string; label: string; onReplay?: () => void }) {
  // v9.86 — Le bouton 🔊 individuel du StepHeader est retiré : doublon avec le
  // bouton "Réécouter" du header global de la page (page.tsx).
  // v9.92 — Icône rendue conditionnellement : si icon="" (vide), on n'affiche RIEN.
  // RÈGLE IMPÉRATIVE : pour l'étape Repeat, ne JAMAIS remettre d'icône micro dans
  // ce header — il y a déjà le gros micro central, c'est un doublon visuel.
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="text-xs uppercase font-bold text-primary-500 tracking-wider flex items-center gap-2">
        {icon && <span className="text-base">{icon}</span>}
        {label}
      </div>
    </div>
  )
}

// ============================================================================
// 0. INTRO — mini-leçon contextuelle (v6.1)
// "Pour dire qui on est, on utilise le verbe to be" + règle infinitif
// ============================================================================

function StepIntro({ step, onContinue, rate }: { step: StepV6; onContinue: () => void; rate: number }) {
  const c = step.content_json as {
    audio_intro?: string;
    title_fr?: string;
    rules?: { icon: string; text_fr: string; examples_en?: string[]; examples_fr?: string[]; schema?: { text: string; color: string; role_fr: string }[]; schema_fr?: string }[];
    formula?: { tokens: ColorToken[]; separator?: string; label_fr?: string };
    example?: { tokens: ColorToken[]; fr?: string; en?: string; label_fr?: string; rule_fr?: string };
    examples?: { tokens: ColorToken[]; fr?: string; en?: string; label_fr?: string; rule_fr?: string }[];
  }
  const rules = c.rules || []
  // v10.51 — Une « formule » qui est en fait une liste (séparateur « ou ») : « Il y a : »,
  // titre « La liste », et pas d'exemple (retour de Raïssa : une liste n'a pas de formule).
  const isList = (c.formula?.separator || '').trim().toLowerCase() === 'ou'
  const examplesList = isList ? [] : (c.examples && c.examples.length > 0) ? c.examples : (c.example ? [c.example] : [])

  // v10.48 — Chaque segment porte l'élément qu'il lit (meta) : la surbrillance, l'apparition
  // des règles et le défilement suivent la VOIX (avant : minuteries estimées, en avance sur la voix).
  const segments: SequenceSegment[] = useMemo(() => {
    const segs: SequenceSegment[] = []
    // v10.55 — l'intro n'est pas dite si elle répète la 1re règle (Raïssa : « dit deux fois »)
    if (c.audio_intro && !repeatsText(c.audio_intro, rules[0]?.text_fr)) segs.push({ text: c.audio_intro, lang: 'fr-FR', pauseAfter: 1200 })
    if (c.formula?.tokens && c.formula.tokens.length > 0) {
      // v10.67 (Raïssa 20/12) — « La formule : l'adjectif possessif, puis le nom. » avant les exemples
      segs.push({ text: isList ? 'Il y a :' : 'La formule :', lang: 'fr-FR', pauseAfter: 400, meta: { formula: true } })
      const art = (r: string) => { const p = r.replace(/\*\*/g, '').trim(); if (isList || isEnTerm(r) || /^(le|la|les|l'|un|une|des)\b/i.test(p)) return r; if (/^(négation|question|phrase|réponse|personne|chose|forme|couleur|date|liste|place)/i.test(p)) return 'la ' + r; return /^[aeiouhéèêîôâ]/i.test(p) ? "l'" + r : 'le ' + r }
      c.formula.tokens.forEach((t, i) => {
        if (i > 0 && !isList) segs.push({ text: 'puis', lang: 'fr-FR', pauseAfter: 150, meta: { formula: true } })
        segs.push({ text: art(t.text), lang: isEnTerm(t.text) ? 'en-GB' : 'fr-FR', pauseAfter: 450, meta: { formula: true, formulaTokenIdx: i } })
        // v10.71 (Raïssa 20/12) — mot fixe anglais (**there**) : on dit aussi ce qu'il veut dire
        const sayFr = (t as { say_fr?: string }).say_fr
        if (sayFr) segs.push({ text: 'qui veut dire : ' + sayFr, lang: 'fr-FR', pauseAfter: 450, meta: { formula: true, formulaTokenIdx: i } })
      })
    }
    if (examplesList.length > 0 && c.formula?.tokens) {
      const labels = ['Premier exemple', 'Deuxième exemple', 'Troisième exemple', 'Quatrième exemple', 'Cinquième exemple']
      examplesList.forEach((ex, exIdx) => {
        if (!ex.tokens || ex.tokens.length === 0) return
        const label = ex.label_fr || (examplesList.length > 1 ? `${labels[exIdx] || `Exemple ${exIdx + 1}`} :` : 'Par exemple :')
        segs.push({ text: label, lang: 'fr-FR', pauseAfter: 600, meta: { exampleIdx: exIdx } })
        // v10.58 (charte 16/12) — décomposition dite : « I, c'est le sujet. Am, c'est le verbe to be. »
        // Les mots de l'exemple sont reliés aux cases de la formule par leur couleur (une case peut
        // couvrir plusieurs mots : « the house » = le sujet).
        const ftoks = c.formula!.tokens
        let fi = 0
        const noColor = ftoks.some(f => !f.color) || ex.tokens.some(t => !t.color)
        const roleOf = ex.tokens.map((t, i) => {
          if (ftoks.length === ex.tokens.length) return i
          if (noColor) return i < ftoks.length ? i : -1 - i // QA v10.58 : sans couleur, pas de regroupement
          if (ftoks[fi] && ftoks[fi].color === t.color) return fi
          const j = ftoks.findIndex((f, k) => k > fi && f.color === t.color)
          if (j >= 0) { fi = j; return j }
          return fi
        })
        // v10.62 — un article (jaune) sans case « article » dans la formule va avec le mot qui le suit (« a book », c'est l'information)
        for (let k = ex.tokens.length - 2; k >= 0; k--) {
          if (/^(a|an|the|my|your|his|her|its|our|their|this|that|these|those)$/i.test(ex.tokens[k].text) && roleOf[k] >= 0 && ftoks[roleOf[k]]?.color !== ex.tokens[k].color) roleOf[k] = roleOf[k + 1]
        }
        const withArticle = (r: string) => {
          const plain = r.replace(/\*\*/g, '').trim()
          // v10.62 (Raïssa 17/12) — on garde les ** : « le verbe **to be** » → « to be » dit par la voix anglaise
          const raw = r.trim()
          if (/^(le|la|les|l'|un|une|des)\b/i.test(plain) || /^l'/i.test(plain)) return raw
          if (/^(négation|question|phrase|réponse|personne|chose|forme|couleur|date|liste|place)/i.test(plain)) return 'la ' + raw
          if (/^[aeiouhéèêîôâ]/i.test(plain)) return "l'" + raw
          return 'le ' + raw
        }
        let gi = 0
        while (gi < ex.tokens.length) {
          let gj = gi
          while (gj + 1 < ex.tokens.length && roleOf[gj + 1] === roleOf[gi]) gj++
          for (let k = gi; k <= gj; k++) segs.push({ text: ex.tokens[k].text, lang: 'en-GB', pauseAfter: k === gj ? 200 : 120, meta: { exampleIdx: exIdx, exampleTokenIdx: k } })
          const role = ftoks[roleOf[gi]]
          if (role && (role as { say_fr?: string }).say_fr) segs.push({ text: 'ça veut dire : ' + (role as { say_fr?: string }).say_fr + '.', lang: 'fr-FR', pauseAfter: 500, meta: { exampleIdx: exIdx, exampleTokenIdx: gj } })
          else if (role && !isEnTerm(role.text)) segs.push({ text: "c'est " + withArticle(role.text) + '.', lang: 'fr-FR', pauseAfter: 500, meta: { exampleIdx: exIdx, exampleTokenIdx: gj } })
          gi = gj + 1
        }
        const fullEn = ex.en || ex.tokens.map(t => t.text).join(' ')
        if (fullEn) segs.push({ text: fullEn, lang: 'en-GB', pauseAfter: 400, meta: { exampleIdx: exIdx } })
        if (ex.fr) {
          segs.push({ text: 'Ça veut dire :', lang: 'fr-FR', pauseAfter: 300, meta: { exampleIdx: exIdx } })
          segs.push({ text: ex.fr, lang: 'fr-FR', pauseAfter: 900, meta: { exampleIdx: exIdx } })
        }
        if (ex.rule_fr) {
          segs.push({ text: 'Rappel :', lang: 'fr-FR', pauseAfter: 300, meta: { exampleIdx: exIdx, exRule: true } })
          segs.push({ text: ex.rule_fr, lang: 'fr-FR', pauseAfter: 900, meta: { exampleIdx: exIdx, exRule: true } })
        }
      })
    }
    rules.forEach((r, ri) => {
      // v10.61 (Raïssa 17/12) — une pause entre chaque phrase de la règle (« Quelqu'un demande qui est là. » … « C'est toi. »)
      const sentences = (r.text_fr || '').split(/\n+|(?<=[.!?])\s+(?=[*«+A-ZÀ-ÖØ-Ý])/).filter(x => x.trim())
      sentences.forEach((s, si) => segs.push({ text: s, lang: 'fr-FR', pauseAfter: si < sentences.length - 1 ? 800 : 600, meta: { ruleIdx: ri } }))
      // v10.69 (Raïssa 20/12) — schéma coloré : chaque mot, puis son rôle
      if (r.schema && r.schema.length) {
        r.schema.forEach((t, k) => {
          segs.push({ text: t.text, lang: 'en-GB', pauseAfter: 150, meta: { ruleIdx: ri, schemaTok: k } })
          segs.push({ text: t.role_fr + '.', lang: 'fr-FR', pauseAfter: 500, meta: { ruleIdx: ri, schemaTok: k } })
        })
        if (r.schema_fr) segs.push({ text: r.schema_fr, lang: 'fr-FR', pauseAfter: 700, meta: { ruleIdx: ri } })
      }
      // après « La bonne réponse est : » ou une règle qui finit par « : », on enchaîne directement sur le mot
      const direct = /bonne (réponse|phrase|question)/i.test(r.text_fr || '') || /:\s*$/.test(r.text_fr || '')
      const noExample = /bonne (réponse|phrase|question)/i.test(r.text_fr || '') || /:\s*$/.test(r.text_fr || '')
      // v10.59 (Raïssa) — un mot seul n'est pas un exemple : « On dit she pour dire elle. »
      const oneWord = !!(r.examples_en && r.examples_en.length > 0 && r.examples_en.every(e => !/\s/.test(e.trim().replace(/[.!?]$/, ''))))
      if (oneWord) {
        r.examples_en!.forEach((ex, k) => {
          if (!direct) segs.push({ text: 'On dit', lang: 'fr-FR', pauseAfter: 100, meta: { ruleIdx: ri, ruleEx: k } })
          segs.push({ text: ex, lang: 'en-GB', pauseAfter: 150, meta: { ruleIdx: ri, ruleEx: k } })
          const fr0 = (r.examples_fr && r.examples_fr[k]) || ''
          if (fr0) {
            const fr = fr0.charAt(0).toLowerCase() + fr0.slice(1).replace(/[.]$/, '')
            // v10.61 — « pour dire toi » (plus audible que « pour toi »), sauf « une chose… », « plusieurs… »
            const lead = /^pour\b/.test(fr) ? '' : /^(un|une|plusieurs|des)\b/.test(fr) ? 'pour ' : 'pour dire '
            segs.push({ text: (direct ? ', ' : '') + lead + fr + '.', lang: 'fr-FR', pauseAfter: 800, meta: { ruleIdx: ri, ruleEx: k } })
          }
        })
      } else if (r.examples_en && r.examples_en.length > 0) {
        if (!noExample) segs.push({ text: /^attention/i.test(String((step.content_json as { title_fr?: string }).title_fr || '')) ? 'Par exemple :' : 'On dit :', lang: 'fr-FR', pauseAfter: 400, meta: { ruleIdx: ri } }) // v10.65 Raïssa 20/12 : « Par exemple » dans « Attention » // v10.62 Raïssa : « On dit », pas « Par exemple »
        r.examples_en.forEach((ex, k) => {
          segs.push({ text: ex, lang: 'en-GB', pauseAfter: 400, meta: { ruleIdx: ri, ruleEx: k } })
          if (r.examples_fr && r.examples_fr[k]) segs.push({ text: r.examples_fr[k], lang: 'fr-FR', pauseAfter: 900, meta: { ruleIdx: ri, ruleEx: k } })
        })
      }
    })
    return segs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const g = useGuidedReader(segments, rate, onContinue)
  const m = g.meta || {}
  const hlFormula = typeof m.formulaTokenIdx === 'number' ? m.formulaTokenIdx as number : null
  const formulaActive = !!m.formula
  const hlEx = typeof m.exampleIdx === 'number' ? m.exampleIdx as number : null
  const hlExTok = typeof m.exampleTokenIdx === 'number' ? m.exampleTokenIdx as number : null
  const hlRule = typeof m.ruleIdx === 'number' ? m.ruleIdx as number : null
  const hlRuleEx = typeof m.ruleEx === 'number' ? m.ruleEx as number : null
  const hlSchema = typeof m.schemaTok === 'number' ? m.schemaTok as number : null
  // v10.70 — un mot du schéma apparaît quand la voix le dit (comme la décomposition des structures)
  const schemaSeen = (ri: number, k: number) => g.finished || segments.some((sg, idx) => idx <= g.reached && sg.meta?.ruleIdx === ri && sg.meta?.schemaTok === k)
  // Une règle apparaît quand la voix commence à la lire (toutes visibles à la fin)
  let visibleRules = 0
  if (g.finished) visibleRules = rules.length
  else for (let i = 0; i <= Math.min(g.reached, segments.length - 1); i++) {
    const ri = segments[i]?.meta?.ruleIdx
    if (typeof ri === 'number') visibleRules = Math.max(visibleRules, (ri as number) + 1)
  }
  const tapEn = (en: string, fr?: string) => g.tap([{ text: en, lang: 'en-GB', pauseAfter: 400 }, ...(fr ? [{ text: fr, lang: 'fr-FR' as const }] : [])])

  return (
    <div className="space-y-5">
      <StepHeader icon="📚" label="Pour commencer" onReplay={g.replay} />
      {c.title_fr && (
        <h2 className="text-2xl font-extrabold text-primary-900 text-center"><MixedText text={c.title_fr} /></h2>
      )}
      {c.formula && c.formula.tokens && c.formula.tokens.length > 0 && (
        <div data-guided-active={formulaActive ? 'true' : undefined}
          className={`bg-blue-50 rounded-xl p-4 border-2 transition-all ${formulaActive ? 'border-amber-400 ring-4 ring-amber-200' : 'border-blue-200'}`}>
          <div className="text-xs uppercase font-bold text-blue-700 tracking-wide mb-3 text-center">{c.formula.label_fr ? `💡 ${c.formula.label_fr}` : isList ? '📋 La liste' : '📐 La formule'}</div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {c.formula.tokens.map((t, i) => (
              <span key={i} className="flex items-center gap-2">
                {i > 0 && <span className="text-gray-400 font-bold text-lg">{c.formula!.separator || '+'}</span>}
                <span className={`inline-block transition-all duration-200 ${hlFormula === i ? 'scale-125 ring-4 ring-amber-400 ring-offset-2 rounded-lg' : ''}`}>
                  <TokenChip token={t} />
                </span>
              </span>
            ))}
          </div>
        </div>
      )}
      {examplesList.map((ex, exIdx) => {
        if (!ex.tokens || ex.tokens.length === 0) return null
        const exEn = ex.en || ex.tokens.map(t => t.text).join(' ')
        const label = ex.label_fr ? toDisplay(ex.label_fr).replace(/\*\*/g, '').replace(/\s*:\s*$/, '') : (examplesList.length > 1 ? `Exemple ${exIdx + 1}` : 'Exemple')
        const isActive = hlEx === exIdx
        return (
          <div key={exIdx} data-guided-active={isActive ? 'true' : undefined}
            className={`bg-white rounded-xl p-4 border-2 transition-all duration-200 ${isActive ? 'border-amber-400 ring-4 ring-amber-200' : 'border-primary-200'}`}>
            <div className="text-xs uppercase font-bold text-primary-700 tracking-wide mb-3 text-center">✅ {label}</div>
            <button onClick={() => tapEn(exEn, ex.fr)}
              className="w-full flex flex-wrap items-center justify-center gap-2 hover:bg-primary-50 rounded-lg p-2 min-h-[48px] transition-colors">
              <span className="text-xl">🔊</span>
              {ex.tokens.map((t, i) => (
                <span key={i} className={`inline-block transition-all duration-200 ${isActive && hlExTok === i ? 'scale-125 ring-4 ring-amber-400 ring-offset-2 rounded-lg' : ''}`}>
                  <TokenChip token={t} />
                </span>
              ))}
            </button>
            {ex.fr && <div className="text-center mt-3 text-gray-700 font-semibold italic">→ {ex.fr}</div>}
            {ex.rule_fr && (
              <div className="mt-3 bg-amber-50 border-l-4 border-amber-400 p-3 rounded-r-lg text-sm">
                <span className="font-bold text-amber-700">💡 Rappel : </span>
                <MixedText text={ex.rule_fr} className="text-gray-700" />
              </div>
            )}
          </div>
        )
      })}
      <div className="space-y-3">
        {rules.slice(0, visibleRules).map((r, i) => {
          const active = hlRule === i
          return (
            <div key={i} data-guided-active={active && hlRuleEx === null ? 'true' : undefined}
              className={`border-l-4 p-4 rounded-r-lg animate-in fade-in slide-in-from-bottom-2 duration-500 transition-all ${active ? 'bg-yellow-50 border-amber-400 ring-2 ring-amber-300' : 'bg-blue-50 border-primary-500'}`}>
              <div className="flex items-start gap-3">
                {r.icon && <span className="text-3xl">{r.icon}</span>}
                <div className="flex-1 space-y-2">
                  {/* v10.74 — retour à la ligne dans un pavé (texte aéré, demande de Raïssa 21/12) */}
                  {(r.text_fr || '').split('\n').map((line, li) => (
                    <div key={li} className="text-lg font-semibold text-primary-900 leading-snug">
                      <MixedText text={line} />
                    </div>
                  ))}
                  {r.schema && r.schema.length > 0 && (
                    <div className="pt-1">
                      <div className="flex flex-wrap items-start gap-2">
                        {r.schema.map((t, k) => (
                          <div key={k} data-guided-active={active && hlSchema === k ? 'true' : undefined}
                            className={`flex flex-col items-center gap-1 max-w-[8.5rem] transition-all duration-300 ${schemaSeen(i, k) ? 'opacity-100' : 'opacity-0'} ${active && hlSchema === k ? 'scale-125 z-10' : ''}`}>
                            <TokenChip token={{ text: t.text, color: t.color as ColorToken['color'] }} size="lg" />
                            <span className="text-xs font-semibold text-gray-600 text-center leading-tight"><MixedText text={t.role_fr} /></span>
                          </div>
                        ))}
                      </div>
                      {r.schema_fr && <div className="text-sm text-gray-600 italic mt-1">→ {r.schema_fr}</div>}
                    </div>
                  )}
                  {r.examples_en && r.examples_en.length > 0 && (
                    <div className="grid grid-cols-1 gap-1.5 pt-1">
                      {r.examples_en.map((ex, k) => {
                        const exActive = active && hlRuleEx === k
                        const fr = r.examples_fr && r.examples_fr.length === r.examples_en!.length ? r.examples_fr[k] : undefined
                        return (
                          <button key={k} onClick={() => tapEn(ex, fr)} data-guided-active={exActive ? 'true' : undefined}
                            className={`px-3 py-2 min-h-[48px] rounded-lg border-2 flex items-center gap-2 text-left transition-all ${exActive ? 'bg-yellow-100 border-amber-400 scale-[1.02]' : 'bg-white border-red-300 hover:bg-red-50'}`}>
                            <span className="text-red-500">🔊</span>
                            <span className="font-extrabold text-red-700">{ex}</span>
                            {fr && <><span className="text-gray-400">→</span><span className="font-semibold text-gray-700">{fr}</span></>}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
      <button onClick={g.next}
        className="w-full p-4 bg-primary-700 text-white rounded-xl font-bold hover:bg-primary-900 text-xl flex items-center justify-center gap-2">
        <span className="text-2xl">➡️</span> Suivant
      </button>
    </div>
  )
}

// ============================================================================
// 0bis. ROLE_EXPLANATION — "Comment lire cette phrase ?" avec icônes par rôle
// ============================================================================

function StepRoleExplanation({ step, onContinue, rate }: { step: StepV6; onContinue: () => void; rate: number }) {
  const c = step.content_json as {
    audio_intro?: string;
    title_fr?: string;
    code_color_legend?: { color: string; label: string; emoji: string }[];
    tokens_with_role?: { text: string; color: string; role_fr: string; meaning_fr: string; emoji: string }[];
    audio_full?: string;
    audio_full_fr?: string;
  }
  const tokens = c.tokens_with_role || []
  const legend = c.code_color_legend || []

  const segments: SequenceSegment[] = useMemo(() => {
    const segs: SequenceSegment[] = []
    if (c.audio_intro) segs.push({ text: c.audio_intro, lang: 'fr-FR', pauseAfter: 1200 })
    tokens.forEach(t => {
      segs.push({ text: `${t.text}, ${t.role_fr}, ${t.meaning_fr}`, lang: 'fr-FR', pauseAfter: 800 })
    })
    if (c.audio_full) segs.push({ text: c.audio_full, lang: 'en-GB', pauseAfter: 600 })
    if (c.audio_full_fr) segs.push({ text: c.audio_full_fr, lang: 'fr-FR' })
    return segs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // v7.2 — Auto-next : étape passive
  useAutoIntroWithAutoNext(segments, rate, onContinue)
  const replay = () => void speakSequence(segments, rate)

  return (
    <div className="space-y-5">
      <StepHeader icon="🔍" label="Lecture guidée" onReplay={replay} />
      {c.title_fr && (
        <h2 className="text-xl font-extrabold text-primary-900 text-center">{toDisplay(c.title_fr)}</h2>
      )}

      {/* Phrase complète tout en haut */}
      {c.audio_full && (
        <button onClick={() => speak(c.audio_full!)}
          className="w-full bg-gray-50 rounded-xl p-3 text-center hover:bg-gray-100">
          <div className="text-2xl font-extrabold text-primary-900">🔊 {c.audio_full}</div>
          {c.audio_full_fr && <div className="text-sm italic text-gray-600 mt-1">→ {c.audio_full_fr}</div>}
        </button>
      )}

      {/* Décomposition mot par mot avec rôle + sens FR */}
      <div className="space-y-2">
        {tokens.map((t, i) => (
          <button key={i} onClick={() => speak(t.text)}
            className={`w-full flex items-center gap-3 p-3 rounded-xl border-2 hover:scale-[1.02] transition-transform ${colorClass(t.color as 'blue' | 'red' | 'green')}`}>
            <span className="text-2xl">{t.emoji}</span>
            <div className="flex-1 text-left">
              <div className="text-2xl font-extrabold">{t.text}</div>
              <div className="text-xs font-medium opacity-80">{toDisplay(t.role_fr)} → <span className="font-bold">{toDisplay(t.meaning_fr)}</span></div>
            </div>
            <span className="text-base">🔊</span>
          </button>
        ))}
      </div>

      {/* Légende code couleur */}
      {legend.length > 0 && (
        <div className="bg-gray-50 rounded-xl p-3">
          <div className="text-[11px] uppercase font-bold text-gray-500 tracking-wide mb-2 text-center">Le code couleur</div>
          <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
            {legend.map((l, i) => (
              <span key={i} className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg font-bold ${colorClass(l.color)}`}>
                {l.emoji} {l.label}
              </span>
            ))}
          </div>
        </div>
      )}

      <button onClick={onContinue}
        className="w-full p-4 bg-primary-700 text-white rounded-xl font-bold hover:bg-primary-900 text-lg">
        <span className="text-2xl">➡️</span> Suivant
      </button>
    </div>
  )
}

// ============================================================================
// 0ter. REPEAT — répétition orale (v7.0)
// 🔊 lit la phrase, l'utilisateur la répète après. Pas d'évaluation stricte.
// ============================================================================

// v10.49 — Vérification de la phrase dite (transcription) : contractions dépliées,
// ponctuation et majuscules ignorées, chiffres en lettres, prénom accepté tel qu'entendu.
const NUM_WORDS = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty']
function normSay(t: string): string {
  return (' ' + t.toLowerCase().replace(/[’‘`]/g, "'") + ' ')
    .replace(/\b(\d{1,2})\b/g, (_, n) => NUM_WORDS[+n] || n)
    .replace(/\bi'm\b/g, 'i am').replace(/\b(\w+)'re\b/g, '$1 are').replace(/\b(he|she|it|that|what|where|who|there)'s\b/g, '$1 is')
    .replace(/\bcan't\b/g, 'cannot').replace(/\bwon't\b/g, 'will not').replace(/\b(\w+)n't\b/g, '$1 not').replace(/\bcannot\b/g, 'can not')
    .replace(/[^a-z' ]/g, ' ').replace(/\s+/g, ' ').trim()
}
/** true si la phrase entendue contient la phrase attendue ; `name` (prénom) : n'importe quel mot à sa place */
function saidRight(heard: string, expected: string, name?: string): boolean {
  const h = normSay(heard)
  if (!h) return false
  // v10.58 — un seul mot attendu (I, we, he…) : la transcription confond souvent les sons proches
  // (un francophone qui dit « we » est transcrit « oui »). On accepte ces sons proches.
  const one = normSay(expected)
  const SAME: Record<string, string[]> = {
      i: ['i', 'eye', 'aye', 'ai', 'hi', 'ay'], we: ['we', 'oui', 'wee', 'wi', 'whee'],
      he: ['he', 'hee', 'hi', 'ee'], she: ['she', 'shi', 'chi', 'shee'], it: ['it', 'eat', 'hit', 'eet'],
      you: ['you', 'u', 'yo', 'ou', 'yu', 'ewe'], they: ['they', 'day', 'dey', 'the', 'zey'],
    }
  // mots seuls, ou suite de sujets (« I, we ») : chaque mot attendu, dans l'ordre, avec ses sons proches
  const want = one.split(' ')
  if (!name && one && (want.length === 1 || want.every(w => SAME[w]))) {
    const heardW = h.split(' '); let k = 0
    for (const w of want) {
      const ok = SAME[w] || [w]
      while (k < heardW.length && !ok.includes(heardW[k])) k++
      if (k >= heardW.length) return false
      k++
    }
    return true
  }
  const parts = (name ? expected.split(name) : [expected]).map(normSay).filter(Boolean)
  let at = 0
  for (const p of parts) { const i = (' ' + h + ' ').indexOf(' ' + p + ' ', at); if (i < 0) return false; at = i + p.length }
  return true
}
/** Joue un enregistrement par le son déjà débloqué (pas besoin d'un nouveau toucher sur iPhone) */
async function playBlob(blob: Blob, fallback: HTMLAudioElement | null): Promise<void> {
  // filet : certains navigateurs ne finissent jamais de décoder / lire → on n'attend pas plus de 13 s
  return Promise.race([playBlobInner(blob, fallback), new Promise<void>(r => setTimeout(() => { try { fallback?.pause() } catch {}; r() }, 13000))])
}
async function playBlobInner(blob: Blob, fallback: HTMLAudioElement | null): Promise<void> {
  const ctx = getAudioCtx()
  try {
    if (!ctx || ctx.state !== 'running') throw new Error('ctx')
    const buf = await ctx.decodeAudioData(await blob.arrayBuffer())
    await new Promise<void>(done => {
      const src = ctx.createBufferSource(); src.buffer = buf; src.connect(ctx.destination)
      src.onended = () => done(); src.start()
      setTimeout(done, buf.duration * 1000 + 800)
    })
  } catch {
    if (!fallback) return
    const url = URL.createObjectURL(blob)
    await new Promise<void>(done => {
      fallback.onended = () => done(); fallback.onerror = () => done()
      setTimeout(done, 15000)
      fallback.src = url; fallback.play().catch(() => done())
    })
    URL.revokeObjectURL(url)
  }
}

function StepRepeat({ step, onContinue, rate, userName }: { step: StepV6; onContinue: () => void; rate: number; userName?: string }) {
  // v10.47 — 3 modes : 'repeat' (écoute puis répète), 'say' (« Dis-le en anglais » : le
  // français seulement, le modèle vient APRÈS), 'answer' (« Réponds à Dodo » : question,
  // l'élève répond, puis la réponse modèle). {name} = prénom de l'élève (« Ma phrase à moi »).
  const first = (userName || '').trim().split(/\s+/)[0] || 'Sam'
  const fill = (t?: string) => t?.replace(/\{name\}/g, first)
  const raw = step.content_json as {
    audio_intro?: string; audio_full?: string; audio_fr?: string; media?: { emoji?: string; image?: string }
    mode?: 'repeat' | 'say' | 'answer'; question_en?: string; question_fr?: string
  }
  const c = { ...raw, audio_full: fill(raw.audio_full), audio_fr: fill(raw.audio_fr), audio_intro: fill(raw.audio_intro) }
  const mode = raw.mode || 'repeat'
  // v10.45 — Refonte oral-first : plus de reconnaissance vocale du navigateur (interdite,
  // ne marche pas sur iPhone). On enregistre la voix SUR LE TÉLÉPHONE (rien n'est envoyé),
  // puis on fait entendre « Toi » puis le modèle. Pas de score : pour tous, enfants compris.
  type Ph = 'intro' | 'ready' | 'rec' | 'mine' | 'wrong' | 'model' | 'done'
  const tries = useRef(0)
  const [failed, setFailed] = useState(false)
  const [heard, setHeard] = useState('')
  const [ph, setPh] = useState<Ph>('intro')
  const [shown, setShown] = useState(mode === 'repeat')   // en « dis-le » / « réponds », l'anglais est caché jusqu'à la réponse
  const [level, setLevel] = useState(0)
  const recRef = useRef<VoiceRecorder | null>(null)
  const playerRef = useRef<HTMLAudioElement | null>(null)
  const urlRef = useRef<string | null>(null)
  const alive = useRef(true)
  const canRec = typeof window !== 'undefined' && recorderSupported()

  const segments: SequenceSegment[] = useMemo(() => {
    const segs: SequenceSegment[] = []
    if (mode === 'say') {
      segs.push({ text: c.audio_intro || 'Dis-le en anglais :', lang: 'fr-FR', pauseAfter: 400 })
      // v10.59 — le français n'est jamais dit deux fois
      const inIntro = !!(c.audio_fr && (c.audio_intro || '').toLowerCase().includes(c.audio_fr.toLowerCase().replace(/[.!?]$/, '')))
      if (c.audio_fr && !inIntro) segs.push({ text: c.audio_fr, lang: 'fr-FR', pauseAfter: 800 })
      segs.push({ text: 'À toi ! Dis-le en anglais.', lang: 'fr-FR', pauseAfter: 0 })
      return segs
    }
    if (mode === 'answer') {
      segs.push({ text: c.audio_intro || 'Réponds à Dodo.', lang: 'fr-FR', pauseAfter: 500 })
      if (raw.question_en) segs.push({ text: raw.question_en, lang: 'en-GB', pauseAfter: 400 })
      if (raw.question_fr) segs.push({ text: raw.question_fr, lang: 'fr-FR', pauseAfter: 800 })
      segs.push({ text: 'À toi ! Réponds.', lang: 'fr-FR', pauseAfter: 0 })
      return segs
    }
    const intro = c.audio_intro && !/flash-?card/i.test(c.audio_intro) ? c.audio_intro : 'Écoute, puis répète.'
    // v10.54 (Raïssa) : le français une seule fois, AVANT l'anglais ; jamais re-dit après
    const frInIntro = !!(c.audio_fr && intro.toLowerCase().includes(c.audio_fr.toLowerCase().replace(/[.!?]$/, '')))
    segs.push({ text: intro, lang: 'fr-FR', pauseAfter: 600 })
    if (c.audio_fr && !frInIntro) segs.push({ text: c.audio_fr, lang: 'fr-FR', pauseAfter: 600 })
    if (c.audio_full) segs.push({ text: c.audio_full, lang: 'en-GB', pauseAfter: 700 })
    segs.push({ text: 'À toi !', lang: 'fr-FR', pauseAfter: 0 })
    return segs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    alive.current = true
    const tok = autoNextToken()
    const t = setTimeout(async () => {
      await speakSequence(segments, rate)
      if (!alive.current) return
      setPh('ready')
      // v10.48 — Le micro s'ouvre TOUT SEUL après « À toi ! » et se ferme quand l'élève se tait
      // (sauf si l'élève a touché quelque chose pendant la consigne, ou si le son n'est pas prêt)
      if (canRec) {
        if (tok !== autoNextToken() || wasManuallyStopped()) return
        if (getAudioCtx()?.state !== 'running') { try { await Promise.race([getAudioCtx()?.resume(), new Promise(r => setTimeout(r, 400))]) } catch {} }
        if (getAudioCtx()?.state !== 'running') { void speakSequence([{ text: 'Touche le micro.', lang: 'fr-FR' }], rate); return }
        void record(true); return
      }
      // Sans micro possible : on laisse le temps de parler ; en « dis-le » / « réponds », on donne ensuite le modèle
      if (!canRec) setTimeout(async () => {
        if (!alive.current) return
        if (mode !== 'repeat' && c.audio_full) { setPh('model'); setShown(true); await speakSequence([{ text: c.audio_full, lang: 'en-GB' }], rate) }
        if (alive.current) onContinue()
      }, 4500)
    }, 300)
    return () => {
      alive.current = false; clearTimeout(t); stopSpeaking()
      try { (navigator as any).audioSession.type = 'playback' } catch {}
      try { recRef.current?.stop(true) } catch {}
      try { playerRef.current?.pause() } catch {}
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const replayModel = () => { if (c.audio_full) { stopSpeaking(); speak(c.audio_full) } }

  async function record(auto = false) {
    if (ph === 'rec' && !auto) { recRef.current?.stop(); return }
    stopSpeaking()
    if (!auto) unlockBeep()
    const rec = new VoiceRecorder({ silenceMs: 1300, noSpeechMs: 6000, maxMs: 12000, onLevel: setLevel, ctx: getAudioCtx() })
    recRef.current = rec
    setPh('rec')
    beep(880, 150)   // signal sonore : « parle maintenant » (haut-parleur, avant le passage en mode micro)
    await new Promise(r => setTimeout(r, 300))   // le bip ne doit pas être pris pour de la parole
    if (!alive.current) return
    try { (navigator as any).audioSession.type = 'play-and-record' } catch {}
    try { await rec.start() } catch {
      try { (navigator as any).audioSession.type = 'playback' } catch {}
      if (!alive.current) return
      setPh('ready')
      await speakSequence([{ text: auto ? 'Touche le micro.' : "Le micro n'est pas autorisé. Ce n'est pas grave : dis la phrase à voix haute, puis touche la flèche.", lang: 'fr-FR' }], rate)
      return
    }
    const res = await rec.done
    recRef.current = null; setLevel(0)
    if (!alive.current) return
    try { (navigator as any).audioSession.type = 'playback' } catch {}
    if (!res.blob || !res.hadSpeech) {
      setPh('ready')
      void speakSequence([{ text: "Je n'ai rien entendu. Touche le micro, et parle plus fort.", lang: 'fr-FR' }], rate)
      return
    }
    // v10.49 (décision de Raïssa) : on réécoute SA voix, puis Dodo dit si c'est juste.
    // Vérification par transcription (même service que le coach). 2 essais, puis on continue.
    const check = transcribe(res.blob, { expected: c.audio_full }).catch(() => null)
    setPh('mine')
    await playBlob(res.blob, playerRef.current)
    if (!alive.current) return
    const tr = await Promise.race([check, new Promise<null>(r => setTimeout(() => r(null), 7000))])
    if (!alive.current) return
    const expected = c.audio_full || ''
    const ok = !tr || !tr.text || tr.unsure ? null : saidRight(tr.text, expected, (raw.audio_full || '').includes('{name}') ? first : undefined)
    setHeard(tr?.text || '')
    setShown(true)
    if (ok === false && tries.current < 1) {
      tries.current++
      setPh('wrong')
      await speakSequence([
        { text: 'Presque ! Écoute bien :', lang: 'fr-FR', pauseAfter: 300 },
        { text: expected, lang: 'en-GB', pauseAfter: 600 },
        { text: 'À toi, encore une fois !', lang: 'fr-FR', pauseAfter: 0 },
      ], rate)
      if (!alive.current) return
      if (getAudioCtx()?.state !== 'running') { setPh('ready'); void speakSequence([{ text: 'Touche le micro.', lang: 'fr-FR' }], rate); return }
      void record(true)
      return
    }
    setFailed(ok === false)
    setPh(ok === false ? 'wrong' : 'model')
    await speakSequence(ok === true
      ? [{ text: 'Bravo, c\'est juste !', lang: 'fr-FR' }]
      : ok === false
      ? [{ text: 'Ce n\'est pas encore ça. On dit :', lang: 'fr-FR', pauseAfter: 300 }, { text: expected, lang: 'en-GB', pauseAfter: 500 }, { text: 'Ce n\'est pas grave, on continue.', lang: 'fr-FR' }]
      : [{ text: 'Bien !', lang: 'fr-FR', pauseAfter: 300 }, ...(mode !== 'repeat' && expected ? [{ text: 'La réponse :', lang: 'fr-FR' as const, pauseAfter: 200 }, { text: expected, lang: 'en-GB' as const }] : [])],
      rate)
    if (!alive.current) return
    setPh('done')
    setTimeout(() => { if (alive.current) onContinue() }, 1200)
  }

  const big = ph === 'rec' ? { i: '👂', t: "Je t'écoute…", c: 'bg-red-500 text-white animate-pulse scale-105' }
    : ph === 'mine' ? { i: '🙂', t: 'Ta voix', c: 'bg-purple-200 text-purple-900' }
    : ph === 'wrong' ? { i: '🤏', t: 'Presque !', c: 'bg-orange-300 text-orange-950' }
    : ph === 'model' ? { i: '🎉', t: 'Bravo !', c: 'bg-green-400 text-white' }
    : ph === 'done' ? (failed ? { i: '➡️', t: 'On continue', c: 'bg-blue-200 text-blue-900' } : { i: '✅', t: 'Bravo !', c: 'bg-green-500 text-white' })
    : { i: '🎤', t: ph === 'intro' ? 'Écoute…' : 'Touche et parle', c: ph === 'ready' ? 'bg-amber-400 text-amber-950 animate-pulse' : 'bg-amber-200 text-amber-900' }

  return (
    <div className="space-y-5">
      <StepHeader icon="" label="Répète à voix haute" />
      {c.media?.image ? <img src={c.media.image} alt="" className="mx-auto h-24 w-24" /> : c.media?.emoji && <div className="text-center text-5xl">{c.media.emoji}</div>}

      {mode !== 'repeat' && !shown && (
        <div className="w-full bg-amber-50 rounded-2xl p-5 border-2 border-amber-200 text-center">
          <div className="text-xs font-bold uppercase text-amber-700 mb-1">{mode === 'say' ? 'Dis-le en anglais' : '🦤 Réponds à Dodo'}</div>
          {mode === 'answer' && raw.question_en && (
            <button disabled={ph === 'rec'} onClick={() => { stopSpeaking(); blockAutoNext(); speak(raw.question_en!) }} aria-label="Réécouter la question" className="text-2xl font-extrabold text-primary-900">🔊 {raw.question_en}</button>
          )}
          {mode === 'say' && c.audio_fr && <div className="text-2xl font-extrabold text-primary-900">{toDisplay(c.audio_fr)}</div>}
        </div>
      )}
      {c.audio_full && shown && (
        <button onClick={replayModel} disabled={ph === 'rec' || ph === 'mine' || ph === 'wrong' || ph === 'model' || ph === 'done'} aria-label="Réécouter la phrase"
          className="w-full bg-primary-50 hover:bg-primary-100 active:bg-primary-200 rounded-2xl p-5 transition-colors border-2 border-primary-200">
          <div className="flex items-center justify-center gap-3 mb-2">
            <span className="text-4xl">🔊</span>
          </div>
          <div className="text-2xl font-extrabold text-primary-900 leading-tight">{c.audio_full}</div>
          {c.audio_fr && <div className="text-sm italic text-gray-600 mt-1">→ {toDisplay(c.audio_fr)}</div>}
        </button>
      )}
      {(ph === 'wrong' || ((ph === 'done' || ph === 'model') && tries.current > 0)) && heard && (
        failed || ph === 'wrong'
          ? <div className="text-center text-lg font-bold text-orange-800 bg-orange-50 rounded-xl p-3 border-2 border-orange-200">❌ {heard}</div>
          : <div className="text-center text-lg font-bold text-green-800 bg-green-50 rounded-xl p-3 border-2 border-green-300">✅ {heard}</div>
      )}

      {canRec ? (
        <div className="flex flex-col items-center gap-2 py-2">
          <button onClick={() => void record()} disabled={ph === 'intro' || ph === 'mine' || ph === 'wrong' || ph === 'model' || ph === 'done'}
            aria-label={ph === 'rec' ? "Je t'écoute (touche pour arrêter)" : 'Toucher le micro et dire la phrase'}
            className={`w-36 h-36 rounded-full flex flex-col items-center justify-center shadow-lg transition-all ${big.c}`}>
            <span className="text-6xl">{big.i}</span>
            <span className="text-sm font-bold">{big.t}</span>
          </button>
          {ph === 'rec' && <div className="h-2 w-40 rounded-full bg-red-100 overflow-hidden"><div className="h-full bg-red-500 transition-all" style={{ width: `${Math.round(level * 100)}%` }} /></div>}
        </div>
      ) : (
        <div className="text-center text-6xl py-4" aria-label="À toi de répéter">🗣️</div>
      )}

      {/* Passer : icône constante, en bas à droite */}
      <div className="flex justify-end">
        <button onClick={() => { stopSpeaking(); try { recRef.current?.stop(true) } catch {}; onContinue() }} aria-label="Passer à la suite"
          className="w-14 h-14 rounded-full bg-gray-100 text-2xl">⏭️</button>
      </div>
    </div>
  )
}

// ============================================================================
// 0quater. DIALOG — mini-dialogue Q/R (v7.0)
// 🔊 Q + 🟩 R + traduction. Pas d'exo, juste écoute du pattern conversationnel.
// ============================================================================

function StepDialog({ step, onContinue, rate }: { step: StepV6; onContinue: () => void; rate: number }) {
  const c = step.content_json as {
    audio_intro?: string;
    question_en?: string;
    question_fr?: string;
    answer_tokens?: ColorToken[];
    answer_fr?: string;
    answer_en_full?: string;
    // v8.5 — Réponse négative optionnelle
    answer_neg_en_full?: string;
    answer_neg_fr?: string;
    answer_neg_tokens?: ColorToken[];
    context_fr?: string; context_emoji?: string;
  }
  const answerTokens = c.answer_tokens || []
  // v10.45 — Étiquettes selon le sens réel (oui / non), pas selon l'ordre des champs
  const isNo = (t: string) => /^\s*no\b/i.test(t)
  const answerFull = c.answer_en_full || answerTokens.map(t => t.text).join(' ')
  const answerNegTokens = c.answer_neg_tokens || []
  const answerNegFull = c.answer_neg_en_full || answerNegTokens.map(t => t.text).join(' ')

  const segments: SequenceSegment[] = useMemo(() => {
    const segs: SequenceSegment[] = []
    if (c.audio_intro) segs.push({ text: c.audio_intro, lang: 'fr-FR', pauseAfter: 1000 })
    if (c.context_fr) segs.push({ text: c.context_fr, lang: 'fr-FR', pauseAfter: 700, meta: { part: 'ctx' } })
    if (c.question_en) segs.push({ text: c.question_en, lang: 'en-GB', pauseAfter: 400, meta: { part: 'q' } })
    if (c.question_fr) segs.push({ text: c.question_fr, lang: 'fr-FR', pauseAfter: 800, meta: { part: 'q' } })
    if (answerFull) {
      segs.push({ text: 'Réponse :', lang: 'fr-FR', pauseAfter: 300, meta: { part: 'a' } })
      segs.push({ text: answerFull, lang: 'en-GB', pauseAfter: 400, meta: { part: 'a', karaoke: true } })
      if (c.answer_fr) segs.push({ text: c.answer_fr, lang: 'fr-FR', pauseAfter: 900, meta: { part: 'a' } })
    }
    if (answerNegFull) {
      segs.push({ text: 'ou bien :', lang: 'fr-FR', pauseAfter: 300, meta: { part: 'n' } })
      segs.push({ text: answerNegFull, lang: 'en-GB', pauseAfter: 400, meta: { part: 'n', karaoke: true } })
      if (c.answer_neg_fr) segs.push({ text: c.answer_neg_fr, lang: 'fr-FR', meta: { part: 'n' } })
    }
    return segs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // v10.48 — Lecture guidée : la partie dite (question, 👍 oui, 👎 non) s'allume et grossit
  const g = useGuidedReader(segments, rate, onContinue)
  const part = g.meta?.part as string | undefined
  const on = (p: string) => part === p
  const box = (p: string, base: string) => `w-full rounded-xl p-4 text-left transition-all duration-300 ${base} ${on(p) ? 'ring-4 ring-amber-400 scale-[1.03] shadow-lg' : ''} ${!g.finished && part && !on(p) ? 'opacity-50' : ''}`

  return (
    <div className="space-y-5">
      <StepHeader icon="💬" label="Mini-dialogue" onReplay={g.replay} />
      {(c.context_emoji || c.context_fr) && (
        <div className={`text-center transition-all ${on('ctx') ? 'scale-110' : ''}`} data-guided-active={on('ctx') ? 'true' : undefined}>
          {c.context_emoji && <div className="text-5xl">{c.context_emoji}</div>}
          {c.context_fr && <MixedText text={c.context_fr} className="text-base font-semibold text-primary-900 block" />}
        </div>
      )}
      {c.question_en && (
        <button onClick={() => void g.tap([{ text: c.question_en!, lang: 'en-GB', pauseAfter: 300 }, ...(c.question_fr ? [{ text: c.question_fr, lang: 'fr-FR' as const }] : [])])}
          data-guided-active={on('q') ? 'true' : undefined} className={box('q', 'bg-gray-50 hover:bg-gray-100')}>
          <div className="flex items-center gap-3">
            <span className="text-2xl">❓</span>
            <div className="flex-1">
              <div className="text-xl font-bold text-primary-900">{c.question_en}</div>
              {c.question_fr && <div className="text-sm italic text-gray-600 mt-1">→ {toDisplay(c.question_fr)}</div>}
            </div>
            <span className="text-xl">🔊</span>
          </div>
        </button>
      )}
      {answerTokens.length > 0 && (
        <button onClick={() => void g.tap([{ text: answerFull, lang: 'en-GB', pauseAfter: 300 }, ...(c.answer_fr ? [{ text: c.answer_fr, lang: 'fr-FR' as const }] : [])])}
          data-guided-active={on('a') ? 'true' : undefined} className={box('a', 'bg-green-50 hover:bg-green-100 border-2 border-green-200')}>
          <div className="flex items-center gap-3">
            <span className="text-3xl">{isNo(answerFull) ? '👎' : '👍'}</span>
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                {answerTokens.map((t, i) => <TokenChip key={i} token={t} />)}
              </div>
              {c.answer_fr && <div className="text-sm italic text-gray-700 mt-2">→ {toDisplay(c.answer_fr)}</div>}
            </div>
            <span className="text-xl">🔊</span>
          </div>
        </button>
      )}
      {(answerNegTokens.length > 0 || answerNegFull) && (
        <button onClick={() => void g.tap([{ text: answerNegFull, lang: 'en-GB', pauseAfter: 300 }, ...(c.answer_neg_fr ? [{ text: c.answer_neg_fr, lang: 'fr-FR' as const }] : [])])}
          data-guided-active={on('n') ? 'true' : undefined} className={box('n', 'bg-red-50 hover:bg-red-100 border-2 border-red-200')}>
          <div className="flex items-center gap-3">
            <span className="text-3xl">{isNo(answerNegFull) ? '👎' : '👍'}</span>
            <div className="flex-1">
              {answerNegTokens.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1.5">{answerNegTokens.map((t, i) => <TokenChip key={i} token={t} />)}</div>
              ) : (
                <div className="text-xl font-bold text-red-900">{answerNegFull}</div>
              )}
              {c.answer_neg_fr && <div className="text-sm italic text-gray-700 mt-2">→ {toDisplay(c.answer_neg_fr)}</div>}
            </div>
            <span className="text-xl">🔊</span>
          </div>
        </button>
      )}
      <button onClick={g.next}
        className="w-full p-4 bg-primary-700 text-white rounded-xl font-bold hover:bg-primary-900 text-xl flex items-center justify-center gap-2">
        <span className="text-2xl">➡️</span> Suivant
      </button>
    </div>
  )
}

// ============================================================================
// 0quinquies. VALIDATION_FINAL — écran 🎉 Bravo + résumé (v7.0)
// ============================================================================

function StepValidationFinal({ step, onContinue, rate, userName, topicTitle }: { step: StepV6; onContinue: () => void; rate: number; userName?: string; topicTitle?: string }) {
  const c = step.content_json as {
    audio_intro?: string;
    title_fr?: string;
    achievements?: string[];
    next_step_fr?: string;
  }
  const items = c.achievements || []
  // v8.9 — Personnalisation : "Bravo, [prénom] !" si userName fourni
  const firstName = userName?.trim().split(/\s+/)[0] || ''
  const bravoText = firstName ? `Bravo, ${firstName} !` : (c.title_fr || 'Bravo !')

  // v8.24 — Audio final enrichi : Bravo + titre du cours + lecture des achievements
  // (le pavé vert "Tu sais maintenant..."). Avant v8.24, seul le "Bravo" était parlé,
  // les achievements restaient visuels uniquement → invisible pour les illettrés.
  const segments: SequenceSegment[] = useMemo(() => {
    const segs: SequenceSegment[] = []
    // v9.86 — Le titre du cours (ex: "USED TO / BE USED TO / GET USED TO") est lu
    // en voix EN. Pour cela on l'entoure de **xxx** que speakSequence parse pour
    // basculer en voix anglaise sur la portion concernée.
    if (firstName && topicTitle) {
      segs.push({ text: `Bravo ${firstName}, tu as terminé ton cours : ${topicTitle}.`, lang: 'fr-FR', pauseAfter: 1200 })
    } else if (firstName) {
      segs.push({ text: `Bravo ${firstName}, tu as terminé ce cours.`, lang: 'fr-FR', pauseAfter: 1200 })
    } else if (c.audio_intro) {
      segs.push({ text: c.audio_intro, lang: 'fr-FR', pauseAfter: 1200 })
    }
    if (items.length > 0) {
      segs.push({ text: 'Tu sais maintenant :', lang: 'fr-FR', pauseAfter: 800 })
      items.forEach((achievement) => {
        segs.push({ text: achievement, lang: 'fr-FR', pauseAfter: 600 })
      })
    }
    // v9.86 — Invitation à pratiquer avec le coach (cohérence avec le module vocabulaire)
    segs.push({ text: 'Maintenant, tu peux aller t\'entraîner avec ton coach pour pratiquer.', lang: 'fr-FR' })
    return segs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firstName, topicTitle])
  useAutoIntroWithAutoNext(segments, rate, onContinue)

  return (
    <div className="space-y-5 text-center">
      <Confetti />
      {/* v8.1 — Mascotte Dodo champion (avec coupe d'or) pour fin de leçon */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/dodo-champion.png" alt="Dodo champion" className="w-48 h-48 mx-auto object-contain" />
      <h2 className="text-2xl font-extrabold text-primary-900">
        {bravoText}
      </h2>
      {!firstName && <div className="text-base text-gray-600">— Dodo</div>}
      {items.length > 0 && (
        <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded-r-lg text-left">
          <div className="text-sm uppercase font-bold text-green-700 tracking-wide mb-2">Tu sais maintenant :</div>
          <ul className="space-y-2">
            {items.map((it, i) => (
              <li key={i} className="flex items-start gap-2 text-base font-semibold text-gray-900">
                <span className="text-green-600">✓</span>
                {/* v9.85 — Parser les **xxx** au lieu d'afficher les astérisques brutes */}
                <MixedText text={it} />
              </li>
            ))}
          </ul>
        </div>
      )}
      {/* v8.4 — Retrait de next_step_fr du rendu : la grammaire fait partie d'un parcours
          (vocabulaire suit la grammaire), donc on ne sait pas quelle sera "la prochaine leçon".
          Le parcours est géré au niveau supérieur. */}
      <button onClick={onContinue}
        className="w-full p-4 bg-primary-700 text-white rounded-xl font-bold hover:bg-primary-900 text-lg">
        <span className="text-2xl">✅</span> Terminer
      </button>
    </div>
  )
}

// ============================================================================
// 1. IMMERSION — écoute simple
// ============================================================================

function StepImmersion({ step, onContinue, rate }: { step: StepV6; onContinue: () => void; rate: number }) {
  const c = step.content_json as { audio_intro?: string; audio_full?: string; audio_fr?: string; media?: { emoji?: string; image?: string } }
  const segments: SequenceSegment[] = useMemo(() => [
    ...(c.audio_intro ? [{ text: c.audio_intro, lang: 'fr-FR' as const, pauseAfter: 1500 }] : []),
    ...(c.audio_full ? [{ text: c.audio_full, lang: 'en-GB' as const, pauseAfter: 1000 }] : []),
    ...(c.audio_fr ? [{ text: c.audio_fr, lang: 'fr-FR' as const }] : []),
  ], [c.audio_intro, c.audio_full, c.audio_fr])

  // v7.1 — Auto-next 2 secondes après la fin de l'audio (accessibilité illettrés)
  // L'utilisateur peut aussi cliquer le bouton pour passer plus vite.
  useEffect(() => {
    let cancelled = false
    const run = async () => {
      await speakSequence(segments, rate)
      if (!cancelled) {
        setTimeout(() => { if (!cancelled) onContinue() }, 2000)
      }
    }
    const t = setTimeout(() => void run(), 300)
    return () => { cancelled = true; clearTimeout(t); stopSpeaking() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const replay = () => void speakSequence(segments, rate)

  return (
    <div className="space-y-6">
      <StepHeader icon="👂" label="Écoute" onReplay={replay} />
      <div className="text-center py-8 space-y-4">
        {c.media?.image ? <img src={c.media.image} alt="" className="mx-auto h-32 w-32" /> : c.media?.emoji && <div className="text-7xl">{c.media.emoji}</div>}
        {c.audio_full && (
          <div className="text-3xl font-extrabold text-primary-900">{c.audio_full}</div>
        )}
        {c.audio_fr && (
          <div className="text-base italic text-gray-600">→ {toDisplay(c.audio_fr)}</div>
        )}
      </div>
      <button onClick={onContinue}
        className="w-full p-4 bg-primary-700 text-white rounded-xl font-semibold hover:bg-primary-900 text-lg">
        <span className="text-2xl">➡️</span> Suivant
      </button>
    </div>
  )
}

// ============================================================================
// 2. DISCOVER_TEXT — phrase tokenisée avec code couleur
// ============================================================================

function StepDiscoverText({ step, onContinue, rate }: { step: StepV6; onContinue: () => void; rate: number }) {
  const c = step.content_json as { audio_intro?: string; tokens?: ColorToken[]; audio_fr?: string; media?: { emoji?: string; image?: string } }
  const tokens = c.tokens || []
  // v9.92 — Surbrillance du token en cours de lecture audio (comme StepIntro)
  const [highlightedTokenIdx, setHighlightedTokenIdx] = useState<number | null>(null)

  const segments: SequenceSegment[] = useMemo(() => {
    const segs: SequenceSegment[] = []
    if (c.audio_intro) segs.push({ text: c.audio_intro, lang: 'fr-FR', pauseAfter: 1200 })
    // v9.92 — Chaque token est marqué pour surbrillance pendant la lecture
    tokens.forEach((t, i) => segs.push({ text: t.text, lang: 'en-GB', pauseAfter: 600, meta: { tokenIdx: i } }))
    if (c.audio_fr) segs.push({ text: c.audio_fr, lang: 'fr-FR' })
    return segs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // v9.92 — Callback sync surbrillance
  const onSegStart = (_idx: number, seg: SequenceSegment) => {
    const tokenIdx = seg.meta?.tokenIdx
    if (typeof tokenIdx === 'number') setHighlightedTokenIdx(tokenIdx as number)
    else setHighlightedTokenIdx(null)
  }
  // v7.2 — Auto-next : discover_text est passif (visualisation tokens)
  useAutoIntroWithAutoNext(segments, rate, onContinue, onSegStart)
  const replay = () => void speakSequence(segments, rate, onSegStart)

  return (
    <div className="space-y-6">
      <StepHeader icon="🎨" label="Découverte" onReplay={replay} />
      <div className="text-center space-y-4 py-4">
        {c.media?.image ? <img src={c.media.image} alt="" className="mx-auto h-24 w-24" /> : c.media?.emoji && <div className="text-5xl">{c.media.emoji}</div>}
        {/* v6.1 — Tokens avec emoji + meaning_fr en dessous (ancrage cognitif renforcé)
            v9.92 — Surbrillance synchronisée avec la lecture audio */}
        <div className="flex flex-wrap items-end justify-center gap-2">
          {tokens.map((t, i) => (
            <button
              key={i}
              onClick={() => userPlay(t.text, { lang: 'en-GB' })}
              className={`flex flex-col items-center gap-1 rounded-lg border-2 font-bold px-3 py-2 hover:scale-105 transition-all duration-200 ${colorClass(t.color)} ${
                highlightedTokenIdx === i ? 'scale-125 ring-4 ring-primary-400 ring-offset-2' : ''
              }`}>
              <span className="text-2xl">{t.text}</span>
              {(t.emoji || t.meaning_fr) && (
                <span className="text-[11px] font-medium opacity-90 leading-none">
                  {t.emoji && <span className="text-base mr-1">{t.emoji}</span>}
                  {toDisplay(t.meaning_fr)}
                </span>
              )}
            </button>
          ))}
        </div>
        {c.audio_fr && <div className="text-base italic text-gray-600">→ {toDisplay(c.audio_fr)}</div>}
        <div className="text-xs text-gray-400">Tape sur un mot pour l&apos;écouter</div>
      </div>
      <button onClick={onContinue}
        className="w-full p-4 bg-primary-700 text-white rounded-xl font-semibold hover:bg-primary-900 text-lg">
        <span className="text-2xl">➡️</span> Suivant
      </button>
    </div>
  )
}

// ============================================================================
// 3. RECOGNITION — MCQ avec clic = audio auto
// ============================================================================

/** v10.55 — vrai si `a` redit l'essentiel de `b` (≥ 70 % de ses mots utiles s'y trouvent). */
function repeatsText(a: string, b?: string): boolean {
  if (!b) return false
  const W = (t: string) => t.toLowerCase().replace(/\*\*/g, '').replace(/[^\p{L}' ]/gu, ' ').split(/\s+/).filter(w => w.length > 2 && !['attention', 'voici', 'voyons', 'les', 'des', 'une', 'est', 'très', 'souvent'].includes(w))
  const wa = W(a), wb = new Set(W(b))
  return wa.length >= 3 && wa.filter(w => wb.has(w)).length / wa.length >= 0.7
}

/** v10.55 (Raïssa, 16/12) — Explication COHÉRENTE avec la réponse choisie : on compare la phrase
 *  choisie à la bonne (formes courtes dépliées) et on dit ce qui ne va pas : not manquant, mot à la
 *  place d'un autre (What / Who, are / is), mot en trop ou manquant, ordre. null = rien de sûr à dire. */
function expandEn(s: string): string[] {
  return (' ' + s.replace(/\[\[([^\]]*?)::[^\]]*\]\]/g, '$1').toLowerCase().replace(/[’‘`]/g, "'") + ' ')
    .replace(/\bcan't\b/g, 'can not').replace(/\bcannot\b/g, 'can not').replace(/'ll\b/g, ' will').replace(/'ve\b/g, ' have').replace(/\bwon't\b/g, 'will not').replace(/n't\b/g, ' not')
    .replace(/\bi'm\b/g, 'i am').replace(/'re\b/g, ' are').replace(/\b(he|she|it|that|what|where|who|there)'s\b/g, '$1 is')
    .replace(/[^a-z' ]/g, ' ').split(/\s+/).filter(Boolean)
}
const showW = (ws: string[]) => ws.map(w => w === 'i' ? 'I' : w).join(' ')
/** v10.68 — « l'article indéfini **a** », « l'article défini **the** » (Raïssa : nommer le mot). */
const named = (w: string) => w === 'a' || w === 'an' ? `l'++article indéfini++ **${w}**` : w === 'the' ? `l'++article défini++ **the**` : `**${w === 'i' ? 'I' : w}**`
/** v10.66 — rôle d'un mot dans la phrase, pour expliquer « pourquoi » (Raïssa 20/12 : la répétition fait retenir). */
const BE_V = ['am', 'is', 'are', 'was', 'were']
function roleOf(w: string, sent: string[], wrong = false): string {
  const i = sent.indexOf(w), next = i >= 0 ? sent[i + 1] : undefined, W = w === 'i' ? 'I' : w
  const nounAfter = !!next && !BE_V.includes(next) && !['not', 'too', 'very'].includes(next)
  if (w === 'a' || w === 'an') {
    if (wrong) return w === 'a' ? '**a** va devant une consonne.' : '**an** va devant une voyelle.'
    if (next && w === 'an') return `**${next}** commence par une voyelle : on dit **an**.`
    if (next && w === 'a') return `**${next}** commence par une consonne : on dit **a**.`
    return w === 'a' ? '**a** va devant une consonne.' : '**an** va devant une voyelle.'
  }
  if (w === 'the') return '**the** : une chose précise, que tu connais déjà, ou une chose unique.'
  if (w === 'this') return '**this** : le ++démonstratif++ pour une seule chose près de toi.'
  if (w === 'that') return '**that** : le ++démonstratif++ pour une seule chose loin de toi.'
  if (w === 'these') return '**these** : le ++démonstratif++ pour plusieurs choses près de toi.'
  if (w === 'those') return '**those** : le ++démonstratif++ pour plusieurs choses loin de toi.'
  if (['mine', 'yours', 'hers', 'ours', 'theirs'].includes(w) || (w === 'his' && !nounAfter)) return `**${W}** est un ++pronom possessif++ : il se met seul, sans nom après.`
  if (['my', 'our', 'their', 'its'].includes(w) || ((w === 'his' || w === 'her' || w === 'your') && nounAfter && i > 0 && !BE_V.includes(sent[i - 1] || '') ) || ((w === 'his' || w === 'her' || w === 'your') && i === 0))
    return `**${W}** est un ++adjectif possessif++ : il se met devant un nom.`
  if (['i', 'he', 'she', 'we', 'they'].includes(w) || ((w === 'you' || w === 'it') && (i === 0 || BE_V.includes(next || ''))))
    return `**${W}** est un ++sujet++ : il fait l'action, avant le verbe.`
  if (['me', 'him', 'us', 'them', 'her', 'you', 'it'].includes(w)) return `**${W}** est un ++pronom complément++ : il reçoit l'action, après le verbe.`
  if (w === 'am') return '**am** va avec **I**.'
  if (w === 'is') return '**is** va avec **he**, **she**, **it**, ou une seule chose.'
  if (w === 'are') return '**are** va avec **you**, **we**, **they**, ou plusieurs choses.'
  return ''
}

// v10.72 (Raïssa 20/12) — erreur sur le nom au pluriel : on explique la règle (s, es, ies), pas seulement « on met X ».
const SPELL: Record<string, string> = { s: '[[s::esse]]', es: '[[es::e, esse]]', ies: '[[ies::i, e, esse]]', y: '[[y::i grec]]', x: '[[x::ixe]]', ch: '[[ch::cé, hache]]', sh: '[[sh::esse, hache]]', z: '[[z::zède]]' }
export function pluralWhy(right: string, wrong: string): string | null {
  const R = right.toLowerCase(), W = wrong.toLowerCase()
  const endEs = (w: string) => /(ch|sh|s|x|z)$/.exec(w)?.[1]
  const NOT_NOUN = ['it','its','her','hers','your','yours','our','ours','their','theirs','his','this','these','is','was','does','do','has','go','goes','i','he','she','we','they','you','me','us','him','them','my','mine','a','an','the','that','those']
  if (NOT_NOUN.includes(R) || NOT_NOUN.includes(W) || R.length < 3 || W.length < 3) return null
  // pluriels à apprendre par cœur (cours « Les pluriels spéciaux »)
  const IRR: Record<string, string> = { child: 'children', person: 'people', man: 'men', woman: 'women', foot: 'feet', tooth: 'teeth', mouse: 'mice', sheep: 'sheep', fish: 'fish', boy: 'boys', toy: 'toys', key: 'keys', day: 'days' }
  const sgOf = Object.keys(IRR).find(k => IRR[k] === R)
  if (sgOf && sgOf !== R && !/^(boy|toy|key|day)$/.test(sgOf)) {
    if (W === sgOf) return `Il y a plusieurs choses : le nom est au ++pluriel++. Au pluriel, **${sgOf}** devient **${R}**. C'est un mot à apprendre par cœur.`
    if (W === sgOf + 's' || W === sgOf + 'es') return `**${sgOf}** ne prend pas de ${SPELL.s} au pluriel : il devient **${R}**. C'est un mot à apprendre par cœur.`
    if (W === R + 's') return `**${R}** est déjà un pluriel : pas de ${SPELL.s} en plus.`
  }
  if (sgOf && sgOf === R && (W === R + 's' || W === R + 'es')) return `**${R}** ne change pas au pluriel : pas de ${SPELL.s}. C'est un mot à apprendre par cœur.`
  if (sgOf && /^(boy|toy|key|day)$/.test(sgOf) && W === sgOf.slice(0, -1) + 'ies') return `**${sgOf}** prend juste un ${SPELL.s} au pluriel : **${R}**. C'est un mot à apprendre par cœur.`
  // singulier choisi au lieu du pluriel
  if (R === W + 's') return `Il y a plusieurs choses : le nom est au ++pluriel++. **${W}** prend un ${SPELL.s} : **${R}**.`
  if (R === W + 'es' && endEs(W)) return `Il y a plusieurs choses : le nom est au ++pluriel++. **${W}** finit par ${SPELL[endEs(W)!]} : on ajoute ${SPELL.es}, **${R}**.`
  if (R.endsWith('ies') && W === R.slice(0, -3) + 'y') return `Il y a plusieurs choses : le nom est au ++pluriel++. **${W}** finit par ${SPELL.y} : le ${SPELL.y} devient ${SPELL.ies}, **${R}**.`
  // pluriel choisi au lieu du singulier
  if (W === R + 's' || (W === R + 'es' && endEs(R)) || (W.endsWith('ies') && R === W.slice(0, -3) + 'y')) return `Il y a une seule chose : le nom reste au singulier, **${R}**, sans ${SPELL.s}.`
  // pluriel mal formé
  if (R.endsWith('ies') && W === R.slice(0, -3) + 'ys') { const sg = R.slice(0, -3) + 'y'; return `**${sg}** finit par ${SPELL.y} : on n'ajoute pas juste un ${SPELL.s}. Le ${SPELL.y} devient ${SPELL.ies} : **${R}**.` }
  if (R.endsWith('es') && endEs(R.slice(0, -2)) && W === R.slice(0, -2) + 's') { const sg = R.slice(0, -2); return `**${sg}** finit par ${SPELL[endEs(sg)!]} : on n'ajoute pas juste un ${SPELL.s}. On ajoute ${SPELL.es} : **${R}**.` }
  return null
}

export function diagnoseEnglish(chosen: string, correct: string): string | null {
  const a = expandEn(chosen), b = expandEn(correct)
  if (/\bamn't\b/i.test(chosen.replace(/[’]/g, "'"))) return "**amn't** n'existe pas. On dit **I'm not**."
  if (!a.length || !b.length || a.join(' ') === b.join(' ')) return null
  // QA v10.58 — différence en multiensemble (« I am am » ≠ « I am » : un mot en trop, pas « mauvais ordre »)
  const diff = (x: string[], y: string[]) => { const rest = [...y]; return x.filter(w => { const k = rest.indexOf(w); if (k < 0) return true; rest.splice(k, 1); return false }) }
  const missing = diff(b, a), extra = diff(a, b)
  const negA = a.includes('not'), negB = b.includes('not')
  // « Il manque not » seulement si c'est la seule différence (sinon une phrase pas finie serait mal expliquée)
  if (negB && !negA && missing.every(w => w === 'not') && !extra.length) return 'Il manque **not** (ne… pas) : la phrase doit dire « non ».'
  if (!negB && negA && extra.every(w => w === 'not') && !missing.length) return 'Ici, pas de **not** : la phrase ne dit pas « non ».'
  const PR: Record<string, string> = { i: 'je', you: 'tu, ou vous', he: 'il', she: 'elle', it: 'ça', we: 'nous', they: 'ils, ou elles' }
  const BE = ['am', 'is', 'are']
  const subj = b.find(w => PR[w])
  if (!missing.length && !extra.length) {
    const v = b.find(w => BE.includes(w))
    if (/\?\s*$/.test(correct) && v && subj && b.indexOf(v) < b.indexOf(subj)) return `Dans une question, on met **${v}** avant **${showW([subj])}**.`
    return 'Les mots sont bons, mais pas dans le bon ordre.'
  }
  // Mauvais verbe être (She are → She is) : on rappelle avec quel sujet
  if (missing.length === 1 && extra.length === 1 && BE.includes(missing[0]) && BE.includes(extra[0]) && subj)
    return `Avec **${showW([subj])}** (${PR[subj]}), on dit **${missing[0]}**, pas **${extra[0]}**.`
  if (missing.length && extra.length && missing.length <= 2 && extra.length <= 2) {
    const QW: Record<string, string> = { who: 'qui, une personne', what: 'quoi, une chose', where: 'où', when: 'quand', why: 'pourquoi', how: 'comment', which: 'lequel' }
    const hint = [...missing, ...extra].filter(w => QW[w]).map(w => `**${w}** = ${QW[w]}`).join(' ; ')
    // v10.66 (Raïssa 20/12) — on explique le RÔLE de chaque mot (sujet, pronom complément, adjectif possessif…)
    const m0 = missing[0], e0 = extra[0], pair = [m0, e0].sort().join('/')
    const ART_MEAN: Record<string, string> = { a: '**a** : une chose que tu vois pour la première fois.', an: '**an** : une chose que tu vois pour la première fois.', the: '**the** : une chose précise, que tu connais déjà, ou une chose unique.' }
    const POSS_PAIRS = ['her/hers', 'my/mine', 'our/ours', 'their/theirs', 'your/yours']
    const roleW = (w: string, sent: string[], wrong: boolean) =>
      (pair === 'a/the' || pair === 'an/the') ? ART_MEAN[w]
      : POSS_PAIRS.includes(pair) && !/s$|^mine$/.test(w) ? `**${w}** est un ++adjectif possessif++ : il se met devant un nom.`
      : roleOf(w, sent, wrong)
    const roles = missing.length === 1 && extra.length === 1 ? [roleW(m0, b, false), roleW(e0, a, true)].filter(Boolean).join(' ') : ''
    // v10.72 — le s du verbe avec he, she, it (et sans s avec I, you, we, they)
    if (missing.length === 1 && extra.length === 1) {
      const prev = b[b.indexOf(m0) - 1] || ''
      const withS = m0 === e0 + 's' || m0 === e0 + 'es' || (m0.endsWith('ies') && e0 === m0.slice(0, -3) + 'y')
      const noS = e0 === m0 + 's' || e0 === m0 + 'es' || (e0.endsWith('ies') && m0 === e0.slice(0, -3) + 'y')
      if (withS && ['he', 'she', 'it'].includes(prev)) return `Ici, on met **${m0}**, pas **${e0}**. Avec **${prev}** (${PR[prev]}), on ajoute **toujours** un [[s::esse]] au verbe.`
      if (noS && ['i', 'you', 'we', 'they'].includes(prev)) return `Ici, on met **${m0}**, pas **${e0}**. Avec **${showW([prev])}** (${PR[prev]}), le verbe ne prend pas de [[s::esse]].`
    }
    if (missing.length === 1 && extra.length === 1) { const DET = ['the','these','those','this','that','my','your','his','her','its','our','their','some','two','three','many','a','an']; const pw = DET.includes(b[b.indexOf(m0) - 1] || '') ? pluralWhy(m0, e0) : null; if (pw) return `Ici, on met **${m0}**, pas **${e0}**. ${pw}` }
    if (missing.length === 1 && extra.length === 1) return `Ici, on met ${named(m0)}, pas ${named(e0)}.` + (roles ? ` ${roles}` : hint ? ` ${hint}.` : '')
    // deux mots changent (« is mine », pas « are my ») : on explique chaque paire
    if (missing.length === 2 && extra.length === 2) {
      const pr = [0, 1].map(k => { const mk = missing[k], ek = extra[k], pk = [mk, ek].sort().join('/'); return true ? [roleW(mk, b, false), roleW(ek, a, true)].filter(Boolean).join(' ') : '' }).filter(Boolean).join(' ')
      return `Ici, on dit **${showW(missing)}**, pas **${showW(extra)}**.` + (pr ? ` ${pr}` : '')
    }
    return `Ici, on dit **${showW(missing)}**, pas **${showW(extra)}**.` + (hint ? ` ${hint}.` : '')
  }
  if (missing.length === 1 && !extra.length) { const r = roleOf(missing[0], b); return `Il manque ${named(missing[0])}.` + (r ? ` ${r}` : '') }
  if (missing.length && !extra.length) return `Il manque **${showW(missing)}**.`
  if (!missing.length && extra.length) return `En trop : **${showW(extra)}**.`
  return null
}

function StepRecognition({
  step, onContinue, rate,
}: { step: StepV6; onContinue: (correct: boolean) => void; rate: number }) {
  const c = step.content_json as {
    audio_intro?: string; context_fr?: string; question_fr?: string; audio_full?: string;
    listen_en?: string; hide_text?: boolean;   // v10.47 — écoute sans texte : phrase dite 2 fois, jamais affichée
    options?: { text: string; correct: boolean; explanation_fr?: string }[];
    media?: { emoji?: string; image?: string };
    // v9.105 — Explication post-erreur (Raïssa : "marteler la règle"). Affiché + lu
    // après mauvaise réponse. Peut être au niveau du step (règle générale) ou par option.
    explanation_fr?: string;
  }
  // v9.108 — Shuffle des options à chaque mount pour que la bonne réponse ne soit
  // pas toujours en première position (problème UX remonté par Raïssa).
  const options = useMemo(() => shuffle(c.options || []), [step.id])
  const [picked, setPicked] = useState<number | null>(null)
  const [shown, setShown] = useState<'idle' | 'wrong'>('idle')

  // v10.45 — Oral-first : chaque option a une couleur fixe (🟦 🟩 🟨 🟪). À l'ouverture,
  // la consigne puis CHAQUE option sont dites (« Bleu : … »), avec surbrillance.
  // Toucher une option = l'entendre et la choisir ; le gros ✅ valide.
  const COLORS = [
    { dot: '🟦', name: 'Bleu', cls: 'border-blue-400 bg-blue-50' },
    { dot: '🟩', name: 'Vert', cls: 'border-green-400 bg-green-50' },
    { dot: '🟨', name: 'Jaune', cls: 'border-yellow-400 bg-yellow-50' },
    { dot: '🟪', name: 'Violet', cls: 'border-purple-400 bg-purple-50' },
  ]
  const [reading, setReading] = useState<number | null>(null)
  const [sel, setSel] = useState<number | null>(null)
  const [lastExpl, setLastExpl] = useState<string | null>(null)
  const attemptRef = useRef(0)
  const aliveR = useRef(true)
  useEffect(() => { aliveR.current = true; return () => { aliveR.current = false } }, [])
  const segments: SequenceSegment[] = useMemo(() => {
    const segs: SequenceSegment[] = []
    if (c.audio_intro && !/haut-parleur|clique/i.test(c.audio_intro)) segs.push({ text: c.audio_intro, lang: 'fr-FR', pauseAfter: 600 })
    if (c.context_fr) segs.push({ text: c.context_fr, lang: 'fr-FR', pauseAfter: 500 })
    if (c.listen_en) { if (!/^\s*écoute/i.test(c.audio_intro || '')) segs.push({ text: 'Écoute bien.', lang: 'fr-FR', pauseAfter: 300 }); segs.push({ text: c.listen_en, lang: 'en-GB', pauseAfter: 700 }); segs.push({ text: c.listen_en, lang: 'en-GB', pauseAfter: 600 }) }
    if (c.question_fr) segs.push({ text: c.question_fr.replace(/\bclique\b/gi, 'touche'), lang: 'fr-FR', pauseAfter: 600 })
    if (!c.audio_intro && !c.context_fr && !c.question_fr) segs.push({ text: 'Écoute, et choisis la bonne phrase.', lang: 'fr-FR', pauseAfter: 600 })
    options.forEach((o, i) => {
      segs.push({ text: COLORS[i % 4].name + ' :', lang: 'fr-FR', pauseAfter: 200 })
      segs.push({ text: o.text, lang: detectOptionLang(o.text), pauseAfter: 700 })
    })
    segs.push({ text: 'Touche la bonne couleur.', lang: 'fr-FR', pauseAfter: 0 })
    return segs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // Index de l'option en cours de lecture → surbrillance
  const optStart = segments.length - 1 - options.length * 2
  useAutoIntro(segments, rate, (idx) => {
    const k = idx - optStart
    setReading(k >= 0 && k < options.length * 2 ? Math.floor(k / 2) : null)
  })
  const replay = () => void speakSequence(segments, rate, (idx) => {
    const k = idx - optStart
    setReading(k >= 0 && k < options.length * 2 ? Math.floor(k / 2) : null)
  })

  // v10.48 — Toucher une couleur = la choisir : on entend la phrase choisie, puis la réponse
  // (plus de bouton « Valider » : il n'était pas dit à voix haute, retour de Raïssa).
  function choose(idx: number) {
    if (picked !== null && options[picked].correct) return
    blockAutoNext(); setSel(idx); setShown('idle'); setLastExpl(null)
    void pick(idx)
  }

  async function pick(idx: number) {
    if (picked !== null && options[picked].correct) return // déjà gagné, ignore
    stopSpeaking(); setReading(null)
    const att = ++attemptRef.current
    setPicked(idx)
    const lang = detectOptionLang(options[idx].text)
    if (options[idx].correct) {
      await speakSequence([{ text: options[idx].text, lang, pauseAfter: 300 }, { text: 'Bravo !', lang: 'fr-FR' }], rate)
      setTimeout(() => { if (aliveR.current && att === attemptRef.current) onContinue(true) }, 500)
    } else {
      const correctOpt = options.find(o => o.correct)
      const ci = correctOpt ? options.indexOf(correctOpt) : -1
      const diag = detectOptionLang(options[idx].text) === 'en-GB' && correctOpt && detectOptionLang(correctOpt.text) === 'en-GB' ? diagnoseEnglish(options[idx].text, correctOpt.text) : null
      // v10.68 (Raïssa 20/12) — l'explication écrite garde son contexte, et on ajoute toujours le rôle des mots
      const rolePart = diag ? diag.replace(/^[^.]*\.\s*/, '') : ''
      const written = options[idx].explanation_fr
      // v10.75 (Raïssa 21/12) — pas d'explication trop lourde : le rôle des mots n'est ajouté que si l'explication écrite est très courte
      const explanation = written ? (rolePart && written.length < 60 && !/\+\+|commence par/.test(written) ? `${written} ${rolePart}` : written) : (diag || c.explanation_fr)
      const correctLang = correctOpt ? detectOptionLang(correctOpt.text) : 'en-GB'
      const segs: SequenceSegment[] = [
        { text: options[idx].text, lang, pauseAfter: 300 },
        { text: 'Pas tout à fait. La bonne réponse, c\'est ' + (ci >= 0 ? COLORS[ci % 4].name.toLowerCase() : '') + ' :', lang: 'fr-FR', pauseAfter: 400 },
      ]
      if (correctOpt) segs.push({ text: correctOpt.text, lang: correctLang, pauseAfter: 600 })
      if (explanation) {
        segs.push({ text: 'Pourquoi ?', lang: 'fr-FR', pauseAfter: 300 })
        segs.push({ text: explanation, lang: 'fr-FR', pauseAfter: 600 })
      }
      segs.push({ text: 'Essaie encore !', lang: 'fr-FR', pauseAfter: 0 })
      setShown('wrong'); setLastExpl(explanation || null)
      await speakSequence(segs, rate)
      // v10.51 — l'explication reste affichée jusqu'au prochain choix
      setTimeout(() => { if (att === attemptRef.current) { setPicked(null); setSel(null); setShown('idle') } }, 800)
    }
  }

  const correctIdx = options.findIndex(o => o.correct)
  return (
    <div className="space-y-5">
      <StepHeader icon="🎯" label="Choisis la bonne phrase" onReplay={replay} />
      <div className="text-center space-y-2 py-2">
        {c.media?.image ? <img src={c.media.image} alt="" className="mx-auto h-24 w-24" /> : c.media?.emoji && <div className="text-5xl">{c.media.emoji}</div>}
        {c.context_fr && <MixedText text={c.context_fr} className="text-lg font-semibold text-primary-900 block" />}
        {c.listen_en && (
          <button onClick={() => { stopSpeaking(); blockAutoNext(); speak(c.listen_en!) }} aria-label="Réécouter la phrase"
            className="mx-auto flex items-center gap-2 px-5 min-h-[56px] rounded-full bg-blue-100 text-blue-900 font-bold text-lg">
            🔊 {c.hide_text === false ? c.listen_en : '👂 • • •'}
          </button>
        )}
        {c.question_fr && (
          <MixedText text={c.question_fr.replace(/\bclique\b/gi, 'touche')} className={`block ${c.context_fr ? 'text-sm text-gray-500 italic mt-1' : 'text-lg font-semibold text-primary-900'}`} />
        )}
      </div>
      <div className="space-y-2">
        {options.map((opt, idx) => {
          const col = COLORS[idx % 4]
          const isPicked = picked === idx
          const isWrong = isPicked && shown === 'wrong'
          const isCorrect = isPicked && opt.correct
          const showGood = shown === 'wrong' && idx === correctIdx
          return (
            <button key={idx} onClick={() => choose(idx)} disabled={isCorrect}
              aria-label={`${col.name} : ${opt.text}`} aria-pressed={sel === idx}
              className={`w-full flex items-center gap-3 p-4 rounded-2xl border-4 font-bold text-lg text-left transition-all ${col.cls} ${
                isCorrect ? 'ring-4 ring-green-500' : isWrong ? 'ring-4 ring-red-500 animate-shake' : showGood ? 'ring-4 ring-green-400' :
                sel === idx ? 'ring-4 ring-primary-500 scale-[1.02]' : reading === idx ? 'ring-4 ring-amber-400' : ''}`}>
              <span className="text-3xl shrink-0">{col.dot}</span>
              <span className="flex-1">{opt.text}</span>
              {reading === idx && <span aria-hidden>🔊</span>}
              {isCorrect && <span aria-hidden>✅</span>}
            </button>
          )
        })}
      </div>
      {lastExpl && (
        <div className="bg-yellow-50 border-l-4 border-warn p-3 rounded-r-lg text-base">
          <div className="font-bold text-warn mb-1">💡 Pourquoi ?</div>
          <MixedText text={lastExpl} className="text-gray-700" />
        </div>
      )}
    </div>
  )
}

// ============================================================================
// 4. PATTERN — tableau visuel sujet → verbe
// ============================================================================

// v10.72 (Raïssa 20/12) — ligne « transformation » : « dog » au singulier devient « dogs » au pluriel, ça veut dire chien.
type PatternRow = { subject: string; verb: string; marker?: string; fr: string; subject_color?: 'blue' | 'yellow' | 'red' | 'green' | 'purple'; marker_color?: string;
  subject_label_fr?: string; marker_label_fr?: string; link_fr?: string }
function rowSegs(r: PatternRow, meta?: Record<string, unknown>): SequenceSegment[] {
  if (r.subject_label_fr && r.marker) {
    const link = r.link_fr || 'devient'
    return [
      { text: r.subject, lang: 'en-GB', pauseAfter: 150, meta },
      { text: `${r.subject_label_fr}, ${link}`, lang: 'fr-FR', pauseAfter: 150, meta },
      { text: r.marker, lang: 'en-GB', pauseAfter: 150, meta },
      { text: `${r.marker_label_fr || ''}.`, lang: 'fr-FR', pauseAfter: 350, meta },
      { text: r.fr, lang: 'fr-FR', pauseAfter: 900, meta },
    ]
  }
  if (r.marker && !r.verb && /devien|remplac|reste/.test(r.fr)) return [
    { text: r.subject, lang: 'en-GB', pauseAfter: 150, meta },
    { text: 'devient', lang: 'fr-FR', pauseAfter: 150, meta },
    { text: r.marker, lang: 'en-GB', pauseAfter: 350, meta },
    { text: r.fr, lang: 'fr-FR', pauseAfter: 900, meta },
  ]
  return [
    { text: [r.subject, r.verb, r.marker].filter(Boolean).join(' '), lang: 'en-GB', pauseAfter: 350, meta },
    { text: r.fr, lang: 'fr-FR', pauseAfter: 900, meta },
  ]
}

function StepPattern({ step, onContinue, rate }: { step: StepV6; onContinue: () => void; rate: number }) {
  const c = step.content_json as {
    audio_intro?: string;
    pattern_rows?: PatternRow[];
    note_fr?: string;
  }
  const rows = c.pattern_rows || []
  // v10.48 — Lecture guidée : la ligne lue est en jaune ; les lignes pas encore lues sont
  // estompées (on sait où regarder) ; la voix attend un peu plus entre deux lignes.
  // Toucher une ligne : on l'entend, puis la lecture reprend là où elle était.
  const segments: SequenceSegment[] = useMemo(() => {
    const segs: SequenceSegment[] = []
    if (c.audio_intro) segs.push({ text: c.audio_intro, lang: 'fr-FR' as const, pauseAfter: 700 })
    rows.forEach((r, i) => { segs.push(...rowSegs(r, { row: i })) })
    if (c.note_fr) segs.push({ text: c.note_fr, lang: 'fr-FR' as const, pauseAfter: 0, meta: { note: true } })
    return segs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const g = useGuidedReader(segments, rate, onContinue)
  const hl = typeof g.meta?.row === 'number' ? g.meta.row as number : null
  let reachedRow = -1
  for (let i = 0; i <= Math.min(g.reached, segments.length - 1); i++) {
    const r = segments[i]?.meta?.row
    if (typeof r === 'number') reachedRow = Math.max(reachedRow, r as number)
  }
  const noteActive = !!g.meta?.note

  function playRow(r: PatternRow) {
    void g.tap(rowSegs(r).map(x => ({ ...x, meta: undefined })))
  }

  return (
    <div className="space-y-5">
      <StepHeader icon="📐" label="Le pattern" onReplay={g.replay} />
      <div className="bg-gray-50 rounded-xl p-3 space-y-2">
        {rows.map((r, i) => {
          const dim = !g.finished && i > reachedRow
          return (
            <button key={i} onClick={() => playRow(r)} data-guided-active={hl === i ? 'true' : undefined}
              className={`w-full flex flex-wrap items-center gap-1.5 px-2 py-2 min-h-[56px] rounded-lg border transition-all duration-300 ${hl === i ? 'bg-yellow-100 border-amber-400 ring-4 ring-amber-300 scale-[1.02]' : 'bg-white border-gray-200 hover:border-primary-300 hover:bg-primary-50'} ${dim ? 'opacity-30' : 'opacity-100'}`}>
              {/* v10.54 — mots serrés, la traduction prend toute la place restante (plus de colonne mot à mot) */}
              <span className="shrink-0 flex items-center gap-1">
                {r.subject_label_fr
                  ? <span className="flex flex-col items-center"><TokenChip token={{ text: r.subject, color: r.subject_color || 'blue' }} /><span className="text-[11px] text-gray-500 mt-0.5">{r.subject_label_fr}</span></span>
                  : <TokenChip token={{ text: r.subject, color: r.subject_color || 'blue' }} />}
                {r.verb && (<><span className="text-gray-300 text-sm">→</span><TokenChip token={{ text: r.verb, color: 'red' }} /></>)}
                {r.marker && (() => {
                  // v10.62 (Raïssa 17/12) — un article (a, an, the) est toujours jaune, le nom qui suit en vert
                  const m = /^(a|an|the)\s+(.+)$/i.exec(r.marker)
                  if (r.marker_label_fr) return (<><span className="text-gray-300 text-sm">→</span><span className="flex flex-col items-center"><TokenChip token={{ text: r.marker, color: (r.marker_color || 'yellow') as ColorToken['color'] }} /><span className="text-[11px] text-gray-500 mt-0.5">{r.marker_label_fr}</span></span></>)
                  return (<><span className="text-gray-300 text-sm">→</span>{m
                    ? (<><TokenChip token={{ text: m[1], color: 'yellow' }} /><TokenChip token={{ text: m[2], color: 'green' }} /></>)
                    : <TokenChip token={{ text: r.marker, color: ((r as { marker_color?: string }).marker_color || 'yellow') as ColorToken['color'] }} />}</>)
                })()}
              </span>
              <span className="flex-1 basis-[9rem] min-w-0 break-words text-right text-sm italic text-gray-600 leading-snug"><MixedText text={r.fr} /></span>{/* v10.63 : passe à la ligne au lieu de déborder */}
              <span className="shrink-0 text-primary-500">🔊</span>
            </button>
          )
        })}
      </div>
      {c.note_fr && (
        <div data-guided-active={noteActive ? 'true' : undefined}
          className={`border-l-4 p-3 rounded-r-lg text-sm transition-all ${noteActive ? 'bg-yellow-100 border-amber-500 ring-2 ring-amber-300' : 'bg-amber-50 border-amber-400'} ${!g.finished && !noteActive ? 'opacity-30' : ''}`}>
          <span className="font-bold text-amber-700">💡 </span>
          <MixedText text={c.note_fr} className="text-gray-700" />
        </div>
      )}
      <button onClick={g.next}
        className="w-full p-4 bg-primary-700 text-white rounded-xl font-semibold hover:bg-primary-900 text-lg">
        <span className="text-2xl">➡️</span> Suivant
      </button>
    </div>
  )
}

// ============================================================================
// 5. MATCH — tap-to-match 2 colonnes
// ============================================================================

function StepMatch({ step, onContinue, rate }: { step: StepV6; onContinue: (correct: boolean) => void; rate: number }) {
  const c = step.content_json as {
    audio_intro?: string;
    pairs?: { left: string; right: string }[];
    explanation_fr?: string;
  }
  const pairs = c.pairs || []
  // v8.19 — Refonte : keys numériques (index dans pairs[]) au lieu de left.text.
  // Avant v8.19, matches[left] écrasait les doublons (3 "Are" dans cours 3 étape 10
  // partageaient la même clé "Are" → bug bloquant). Maintenant chaque left a son
  // propre index unique.
  const [matches, setMatches] = useState<Record<number, number>>({})
  const [selectedLeft, setSelectedLeft] = useState<number | null>(null)
  const [selectedRight, setSelectedRight] = useState<{ idx: number; val: string } | null>(null)
  const [lastMatchedLeft, setLastMatchedLeft] = useState<number | null>(null)
  const [feedback, setFeedback] = useState<boolean | null>(null)

  const rightShuffled = useMemo(
    () => shuffle(pairs.map((p, i) => ({ idx: i, val: p.right }))),
    [pairs]
  )

  const segments: SequenceSegment[] = useMemo(() =>
    c.audio_intro ? [{ text: c.audio_intro, lang: 'fr-FR' }] : []
    // eslint-disable-next-line react-hooks/exhaustive-deps
  , [])
  useAutoIntro(segments, rate)

  function commitMatch(leftIdx: number, rightIdx: number) {
    const newMatches = { ...matches, [leftIdx]: rightIdx }
    setMatches(newMatches)
    setSelectedLeft(null)
    setSelectedRight(null)
    setLastMatchedLeft(leftIdx)
    if (Object.keys(newMatches).length === pairs.length) {
      setTimeout(() => {
        const allOk = pairs.every((p, i) => {
          const chosenIdx = newMatches[i]
          const chosenVal = rightShuffled.find(r => r.idx === chosenIdx)?.val
          return chosenVal === p.right
        })
        setFeedback(allOk)
      }, 600)
    }
  }

  function pickLeft(leftIdx: number, leftVal: string) {
    if (feedback !== null) return
    // v9.9 — Détection langue explicite (avant la voix EN lisait du FR comme
    // "passé affirmatif" en anglais → bug capture 19 de Raïssa)
    speak(leftVal, null, { lang: detectOptionLang(leftVal) })
    setLastMatchedLeft(null)
    if (selectedRight) {
      commitMatch(leftIdx, selectedRight.idx)
    } else if (matches[leftIdx] !== undefined) {
      undoMatch(leftIdx)
    } else {
      setSelectedLeft(leftIdx)
    }
  }

  function pickRight(idx: number, val: string) {
    if (feedback !== null) return
    if (Object.values(matches).includes(idx)) {
      const leftIdxToUndo = Object.keys(matches).find(k => matches[Number(k)] === idx)
      if (leftIdxToUndo !== undefined) {
        undoMatch(Number(leftIdxToUndo))
        // v9.9 — lang explicite
        speak(val, null, { lang: detectOptionLang(val) })
      }
      return
    }
    // v9.9 — lang explicite
    speak(val, null, { lang: detectOptionLang(val) })
    if (selectedLeft !== null) {
      commitMatch(selectedLeft, idx)
      return
    }
    if (lastMatchedLeft !== null && matches[lastMatchedLeft] !== undefined) {
      commitMatch(lastMatchedLeft, idx)
      return
    }
    setSelectedRight({ idx, val })
  }

  function undoMatch(leftIdx: number) {
    if (feedback !== null) return
    const next = { ...matches }
    delete next[leftIdx]
    setMatches(next)
    setSelectedLeft(leftIdx)
    setSelectedRight(null)
    setLastMatchedLeft(null)
  }

  function resetMatches() {
    if (feedback === true) return
    setMatches({})
    setSelectedLeft(null)
    setSelectedRight(null)
    setLastMatchedLeft(null)
    setFeedback(null)
  }

  return (
    <div className="space-y-4">
      <StepHeader icon="🔗" label="Relie les paires" />
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          {pairs.map((p, leftIdx) => {
            const matchedIdx = matches[leftIdx]
            const matchedVal = matchedIdx !== undefined
              ? rightShuffled.find(r => r.idx === matchedIdx)?.val : undefined
            const isSelected = selectedLeft === leftIdx
            const isCorrect = feedback !== null && matchedVal === p.right
            const isWrong = feedback !== null && matchedVal !== undefined && matchedVal !== p.right
            return (
              <button key={leftIdx}
                onClick={() => pickLeft(leftIdx, p.left)}
                disabled={feedback === true}
                className={`w-full p-3 rounded-xl border-2 font-bold text-lg transition-all ${
                  isCorrect ? 'border-ok bg-green-50 text-ok' :
                  isWrong ? 'border-warn bg-red-50 text-warn' :
                  matchedVal && selectedRight ? `${colorClass('blue')} ring-2 ring-amber-300` :
                  matchedVal ? `${colorClass('blue')} opacity-70` :
                  isSelected ? 'border-primary-500 bg-primary-100 text-primary-700' :
                  colorClass('blue')
                }`}>
                {p.left}
                {matchedVal && (
                  <span className="text-xs font-normal block mt-1">
                    → {matchedVal} {selectedRight
                      ? <span className="text-amber-700 font-bold">(toucher pour relier à {selectedRight.val})</span>
                      : '(toucher pour défaire)'}
                  </span>
                )}
              </button>
            )
          })}
        </div>
        <div className="space-y-2">
          {rightShuffled.map(r => {
            const used = Object.values(matches).includes(r.idx)
            // v8.6 — Highlight si ce right est sélectionné (en attente d'un left)
            const isSelectedRight = selectedRight?.idx === r.idx
            return (
              <button key={r.idx}
                onClick={() => pickRight(r.idx, r.val)}
                // v8.12 — disabled UNIQUEMENT en cas de feedback (validation finale).
                // Avant v8.12, les rights "used" étaient bloqués → bug remonté par
                // Raïssa : impossible de défaire en cliquant un right grisé.
                disabled={feedback !== null}
                className={`w-full p-3 rounded-xl border-2 font-bold text-lg transition-all ${
                  // v8.12 — Les rights matchés (used) restent cliquables mais visuellement
                  // grisés barrés. Le clic les défait (cf pickRight).
                  used ? 'bg-gray-100 text-gray-500 line-through border-rule hover:bg-gray-200 cursor-pointer' :
                  // v8.8 — selectedRight en jaune+pulse (clairement "en attente").
                  isSelectedRight ? 'border-amber-500 bg-amber-100 text-amber-900 ring-4 ring-amber-300 animate-pulse' :
                  selectedLeft ? `${colorClass('red')} hover:scale-105` :
                  colorClass('red')
                }`}>
                {r.val}
              </button>
            )
          })}
        </div>
      </div>
      {/* v8.5 — Plus de bouton manuel Valider. L'auto-validation se déclenche
          quand tous les matches sont faits (cf pickRight). L'utilisateur peut
          toujours cliquer sur une case déjà matchée pour la défaire avant la
          validation (~600ms de marge).
          Indication visuelle d'attente pendant le délai. */}
      {/* v8.11 — Message guide quand un mot de droite est sélectionné en attente
          d'un mot de gauche. Aide les apprenants à comprendre quoi faire ensuite. */}
      {feedback === null && selectedRight && (
        <div className="bg-amber-50 border-2 border-amber-300 rounded-lg p-3 text-center animate-pulse">
          <div className="text-base font-bold text-amber-900">
            👆 Touche un sujet à gauche pour le relier à <span className="text-amber-700">{selectedRight.val}</span>
          </div>
        </div>
      )}
      {/* v8.14 — Indicateur discret : montre qu'on peut corriger le dernier match
          en 1 clic sur un autre verbe. */}
      {feedback === null && !selectedRight && lastMatchedLeft !== null && matches[lastMatchedLeft] !== undefined && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-2 text-center">
          <div className="text-xs text-blue-700">
            💡 Pour corriger <strong>{pairs[lastMatchedLeft]?.left}</strong>, touche directement un autre verbe à droite.
          </div>
        </div>
      )}
      {feedback === null && Object.keys(matches).length > 0 && Object.keys(matches).length < pairs.length && (
        <div className="space-y-2">
          <div className="text-center text-sm text-gray-500">
            {pairs.length - Object.keys(matches).length} paire{pairs.length - Object.keys(matches).length > 1 ? 's' : ''} restante{pairs.length - Object.keys(matches).length > 1 ? 's' : ''}
          </div>
          {/* v8.8 — Bouton "Tout effacer" discret : permet de repartir à zéro
              quand l'utilisateur sent qu'il a fait trop d'erreurs. */}
          <button onClick={resetMatches}
            className="w-full p-2 text-sm text-gray-500 hover:text-gray-700 underline">
            Tout effacer et recommencer
          </button>
        </div>
      )}

      {feedback !== null && (
        <div className={`border-l-4 p-4 rounded-r-lg space-y-3 ${feedback ? 'border-ok bg-green-50' : 'border-warn bg-yellow-50'}`}>
          <div className={`text-base font-bold ${feedback ? 'text-ok' : 'text-warn'}`}>
            {feedback ? '✓ Tout est juste !' : '✗ Quelques erreurs.'}
          </div>
          {!feedback && (
            <div className="text-sm space-y-1">
              {pairs.map(p => (
                <div key={p.left}>
                  <span className="font-bold text-blue-700">{p.left}</span> → <span className="font-bold text-red-700">{p.right}</span>
                </div>
              ))}
            </div>
          )}
          {c.explanation_fr && (
            <div className="bg-amber-50 border-l-4 border-amber-400 p-4 rounded-r-lg flex items-start gap-3 mt-2">
              <div className="flex-1">
                <div className="text-[11px] uppercase font-bold text-amber-700 tracking-wide mb-1">
                  💡 À retenir
                </div>
                <div className="text-base font-semibold text-gray-900 leading-snug">
                  {c.explanation_fr.replace(/\*\*/g, '')}
                </div>
              </div>
              <button onClick={() => void speakSequence([{ text: c.explanation_fr!, lang: 'fr-FR' }], rate)}
                aria-label="Écouter l'astuce"
                className="shrink-0 w-10 h-10 rounded-full bg-amber-200 text-amber-900 hover:bg-amber-300 text-base">
                🔊
              </button>
            </div>
          )}
          {/* v8.4 — Si erreurs : 2 options : Réessayer OU Continuer quand même.
              Avant v8.4 on était obligé de réessayer (bloquant pour illettrés). */}
          {!feedback && (
            <div className="flex gap-2">
              <button onClick={resetMatches}
                className="flex-1 p-3 border-2 border-primary-300 text-primary-700 rounded-xl font-bold hover:bg-primary-50">
                Réessayer
              </button>
              <button onClick={() => onContinue(false)}
                className="flex-1 p-3 bg-primary-700 text-white rounded-xl font-bold hover:bg-primary-900">
                Continuer →
              </button>
            </div>
          )}
          {feedback && (
            <button onClick={() => onContinue(true)}
              className="w-full p-3 bg-primary-700 text-white rounded-xl font-bold hover:bg-primary-900">
              Continuer →
            </button>
          )}
        </div>
      )}
    </div>
  )
}

// ============================================================================
// 6. LISTEN_TARGET — écoute ciblée + MCQ
// ============================================================================

function StepListenTarget({ step, onContinue, rate }: { step: StepV6; onContinue: (correct: boolean) => void; rate: number }) {
  const c = step.content_json as {
    audio_intro?: string; audio_full?: string; question_fr?: string;
    options?: { text: string; correct: boolean }[];
  }
  const options = c.options || []
  const [picked, setPicked] = useState<number | null>(null)
  const [shown, setShown] = useState<'idle' | 'wrong'>('idle')

  const segments: SequenceSegment[] = useMemo(() => {
    const segs: SequenceSegment[] = []
    if (c.audio_intro) segs.push({ text: c.audio_intro, lang: 'fr-FR', pauseAfter: 1200 })
    if (c.audio_full) segs.push({ text: c.audio_full, lang: 'en-GB', pauseAfter: 600 })
    if (c.audio_full) segs.push({ text: c.audio_full, lang: 'en-GB' }) // Répète 2x
    return segs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useAutoIntro(segments, rate)
  const replay = () => c.audio_full && speak(c.audio_full)

  function pick(idx: number) {
    if (picked !== null && options[picked].correct) return
    setPicked(idx)
    // v8.16 — Détection auto FR/EN pour utiliser la bonne voix sur l'option cliquée
    speak(options[idx].text, null, { lang: detectOptionLang(options[idx].text) })
    if (options[idx].correct) {
      setTimeout(() => onContinue(true), 900)
    } else {
      setShown('wrong')
      setTimeout(() => { setPicked(null); setShown('idle') }, 1200)
    }
  }

  return (
    <div className="space-y-5">
      <StepHeader icon="👂" label="Écoute ciblée" />
      <div className="text-center py-4">
        <button onClick={replay}
          className="w-24 h-24 rounded-full bg-primary-700 text-white text-4xl hover:bg-primary-900 shadow-lg">
          🔊
        </button>
        <div className="text-xs mt-2 text-gray-500">Tape pour réécouter</div>
      </div>
      {c.question_fr && (
        <MixedText text={c.question_fr} className="text-center text-base font-semibold text-primary-900 block" />
      )}
      <div className="space-y-2">
        {options.map((opt, idx) => {
          const isPicked = picked === idx
          const isWrong = isPicked && shown === 'wrong'
          const isCorrect = isPicked && opt.correct
          return (
            <button key={idx}
              onClick={() => pick(idx)}
              disabled={isCorrect}
              className={`w-full p-4 rounded-xl border-2 font-bold text-lg ${
                isCorrect ? 'border-ok bg-green-50 text-ok' :
                isWrong ? 'border-warn bg-red-50 text-warn animate-shake' :
                colorClass('red')
              }`}>
              {opt.text}
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ============================================================================
// 7. TAP_BUILD — construire la phrase en cliquant sur les mots
// ============================================================================

const wordCount = (arr: { text: string }[]) => arr.reduce((n, t) => n + t.text.trim().split(/\s+/).filter(Boolean).length, 0)

function StepTapBuild({ step, onContinue, rate }: { step: StepV6; onContinue: (correct: boolean) => void; rate: number }) {
  const c = step.content_json as {
    audio_intro?: string; audio_target?: string; audio_target_fr?: string;
    expected_tokens?: ColorToken[]; distractors?: (ColorToken & { explanation_fr?: string })[];
    // v9.105 — Explication post-erreur. Affichée + lue après mauvaise composition.
    explanation_fr?: string;
  }
  const expected = c.expected_tokens || []
  // v10.65 (Raïssa 20/12) — si le 1er mot attendu a une majuscule (The…), le piège qui pourrait le remplacer
  // (a, an, my, his…) prend aussi une majuscule : la majuscule ne doit pas trahir la bonne réponse.
  const FIRST_WORDS = /^(a|an|the|my|your|his|her|its|our|their|this|that|these|those|some|any|me|him|us|them|mine|yours|hers|ours|theirs)$/i
  const firstUp = /^[A-Z]/.test(expected[0]?.text || '') && FIRST_WORDS.test(expected[0]?.text || '')
  const distractors = (c.distractors || []).map(t => firstUp && FIRST_WORDS.test(t.text) ? { ...t, text: t.text[0].toUpperCase() + t.text.slice(1) } : t)
  const allTokens = useMemo(
    () => shuffle([...expected, ...distractors].map((t, i) => ({ ...t, _idx: i }))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )
  const [picked, setPicked] = useState<typeof allTokens>([])
  const [feedback, setFeedback] = useState<boolean | null>(null)
  const aliveT = useRef(true)
  const wrongCount = useRef(0)
  const [why, setWhy] = useState('')
  useEffect(() => { aliveT.current = true; return () => { aliveT.current = false } }, [])

  const segments: SequenceSegment[] = useMemo(() => {
    const segs: SequenceSegment[] = []
    segs.push({ text: c.audio_intro || 'Touche les mots dans l\'ordre pour dire :', lang: 'fr-FR', pauseAfter: 600 })
    if (c.audio_target_fr) segs.push({ text: c.audio_target_fr, lang: 'fr-FR' })
    return segs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useAutoIntro(segments, rate)

  function pickToken(t: typeof allTokens[number]) {
    if (feedback !== null || wordCount(picked) >= wordCount(expected)) return
    speak(/^[A-Z]$/.test(t.text) && t.text !== 'I' ? t.text.toLowerCase() : t.text)
    setPicked([...picked, t])
  }
  function unpickToken(t: typeof allTokens[number]) {
    if (feedback !== null) return
    speak(/^[A-Z]$/.test(t.text) && t.text !== 'I' ? t.text.toLowerCase() : t.text)
    setPicked(picked.filter(p => p._idx !== t._idx))
  }
  // v10.45 — Validation automatique quand tous les mots sont posés (plus de « Valider » écrit)
  useEffect(() => {
    // v10.54 — on compte les MOTS (« are not » = 2 mots) : une phrase complète mais fausse est corrigée
    if (feedback === null && expected.length > 0 && wordCount(picked) >= wordCount(expected)) {
      const t = setTimeout(() => validate(), 700)
      return () => clearTimeout(t)
    }
    // v10.55 — phrase plus courte que prévu (ex. « I am tired » sans not) : on corrige après 5 s sans toucher
    if (feedback === null && picked.length > 0) {
      const t = setTimeout(() => validate(), 8000) // QA v10.58 : 8 s (5 s coupait les petits / non-lecteurs)
      return () => clearTimeout(t)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked])
  function validate() {
    const userText = picked.map(p => p.text).join(' ').toLowerCase().replace(/[.,]/g, '').trim()
    const expectedText = expected.map(p => p.text).join(' ').toLowerCase().replace(/[.,]/g, '').trim()
    const ok = userText === expectedText
    setFeedback(ok)
    if (ok) {
      void speakSequence([{ text: 'Bravo !', lang: 'fr-FR', pauseAfter: 200 }, ...(c.audio_target ? [{ text: c.audio_target, lang: 'en-GB' as const }] : [])], rate)
        .then(() => setTimeout(() => { if (aliveT.current) onContinue(true) }, 900))
    }
    // v9.105 — Mauvaise composition : lire "Pas tout à fait. La bonne réponse est X. Pourquoi ? [explication]"
    if (!ok) {
      const segs: SequenceSegment[] = [
        { text: 'Pas tout à fait. La bonne réponse est :', lang: 'fr-FR', pauseAfter: 400 },
      ]
      if (c.audio_target) segs.push({ text: c.audio_target, lang: 'en-GB', pauseAfter: 600 })
      // v10.72 (Raïssa 20/12) — « Ici, on met X, pas Y. » seul ne suffit pas : on ajoute toujours la raison
      // v10.73 — si l'élève a pris un piège qui a sa propre explication (cours rédigés 21/12), on la donne
      // v10.77 (Raïssa 26/12) — plusieurs erreurs : on explique CHAQUE morceau faux, pas seulement le premier
      const trapWhy = Array.from(new Set(picked
        .filter(p => p._idx >= expected.length && (p as { explanation_fr?: string }).explanation_fr)
        .map(p => (p as { explanation_fr?: string }).explanation_fr as string)))
      const d0 = diagnoseEnglish(picked.map(p => p.text).join(' '), expected.map(p => p.text).join(' '))
      const why = trapWhy.length ? trapWhy.join('\n') : !d0 ? (c.explanation_fr || '') : (/^Ici, on (met|dit) [^.]*\.$/.test(d0) && c.explanation_fr ? `${d0} ${c.explanation_fr}` : d0)
      setWhy(why)
      if (why) {
        segs.push({ text: 'Pourquoi ?', lang: 'fr-FR', pauseAfter: 300 })
        segs.push({ text: why, lang: 'fr-FR', pauseAfter: 600 })
      }
      // v10.50 — Non-lecteur : rien ne doit attendre un bouton écrit. 1re erreur : « Essaie encore ! »
      // et les mots reviennent tout seuls ; 2e erreur : on continue tout seul.
      const second = wrongCount.current >= 1
      wrongCount.current++
      segs.push(second ? { text: 'On continue.', lang: 'fr-FR' } : { text: 'Essaie encore !', lang: 'fr-FR' })
      const tok = autoNextToken()
      void speakSequence(segs, rate).then(() => setTimeout(() => {
        if (!aliveT.current || tok !== autoNextToken()) return
        if (second) onContinue(false); else reset()
      }, 900))
    }
  }
  function reset() {
    setPicked([])
    setFeedback(null)
  }

  return (
    <div className="space-y-4">
      <StepHeader icon="🧩" label="Construis la phrase" />
      {c.audio_target_fr && (
        <div className="text-center text-base font-semibold text-primary-900 bg-blue-50 p-3 rounded-lg">
          {toDisplay(c.audio_target_fr)}
        </div>
      )}

      {/* Zone de construction */}
      <div className="min-h-[68px] p-3 border-2 border-dashed border-primary-300 rounded-xl flex flex-wrap gap-2 items-center justify-center">
        {picked.length === 0 && <span className="text-gray-400 text-sm" aria-hidden>👆 …</span>}
        {picked.map(t => (
          <button key={t._idx} onClick={() => unpickToken(t)}
            className={`rounded-lg border-2 font-bold text-lg px-3 py-1.5 ${colorClass(t.color)}`}>
            {t.text}
          </button>
        ))}
      </div>

      {/* Pool de mots disponibles */}
      <div className="flex flex-wrap gap-2 justify-center">
        {allTokens.map(t => {
          const used = picked.find(p => p._idx === t._idx)
          return (
            <button key={t._idx} onClick={() => pickToken(t)}
              disabled={!!used || feedback !== null}
              className={`rounded-lg border-2 font-bold text-lg px-3 py-1.5 ${
                used ? 'bg-gray-100 text-gray-400 line-through border-gray-200' :
                colorClass(t.color)
              } hover:scale-105 transition-transform`}>
              {t.text}
            </button>
          )
        })}
      </div>

      {feedback === null && picked.length > 0 && (
        <div className="flex justify-center">
          <button onClick={() => setPicked([])} aria-label="Effacer et recommencer" className="w-14 h-14 rounded-full bg-gray-100 text-2xl">↩️</button>
        </div>
      )}

      {feedback !== null && (
        <div className={`border-l-4 p-4 rounded-r-lg space-y-3 ${feedback ? 'border-ok bg-green-50' : 'border-warn bg-yellow-50'}`}>
          <div className={`text-base font-bold ${feedback ? 'text-ok' : 'text-warn'}`}>
            {feedback ? '✓ Bravo !' : '✗ Pas tout à fait.'}
          </div>
          {!feedback && (
            <>
              <div className="text-sm">La bonne réponse :</div>
              <div className="flex flex-wrap gap-2">
                {expected.map((t, i) => <TokenChip key={i} token={t} />)}
              </div>
              {/* v9.105 — Explication post-erreur pour marteler la règle */}
              {why && (
                <div className="mt-3 bg-yellow-50 border-l-4 border-warn p-3 rounded-r-lg text-base">
                  <div className="font-bold text-warn mb-1">💡 Pourquoi ?</div>
                  <MixedText text={why} className="text-gray-700 whitespace-pre-line" />
                </div>
              )}
            </>
          )}
          <div className="flex gap-2">
            {!feedback && (
              <button onClick={() => { blockAutoNext(); stopSpeaking(); reset() }} aria-label="Recommencer"
                className="flex-1 min-h-[56px] p-3 border-2 border-primary-700 text-primary-700 rounded-xl font-bold"><span className="text-2xl">↩️</span> Recommencer</button>
            )}
            {!feedback && (
              <button onClick={() => { blockAutoNext(); stopSpeaking(); onContinue(feedback) }} aria-label="Continuer"
                className="flex-1 min-h-[56px] p-3 bg-primary-700 text-white rounded-xl font-bold"><span className="text-2xl">➡️</span> Continuer</button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

// ============================================================================
// 8. GAP_FILL — phrase à trou + 3 options
// ============================================================================

function StepGapFill({
  step, onContinue, rate,
  data,  // si fourni, override step.content_json (pour variants/recap)
}: {
  step: StepV6
  onContinue: (correct: boolean) => void
  rate: number
  data?: Record<string, unknown>
}) {
  const c = (data || step.content_json) as {
    audio_intro?: string;
    audio_intro_fr?: string;  // v6.1 — FR auto au mount pour les illettrés
    sentence_tokens?: ColorToken[];
    sentence_fr_tokens?: ColorToken[];
    sentence_fr?: string;
    options?: { text: string; correct: boolean; color?: string }[];
    explanation_fr?: string;
  }
  const options = c.options || []
  const sentence = c.sentence_tokens || []
  const sentenceFr = c.sentence_fr_tokens
  const [picked, setPicked] = useState<number | null>(null)
  const [shown, setShown] = useState<'idle' | 'wrong'>('idle')
  const [filled, setFilled] = useState<string | null>(null)

  // v6.1 — Audio FR auto au mount : on lit la phrase en français
  // pour que les illettrés comprennent ce qu'on attend AVANT de choisir.
  const segments: SequenceSegment[] = useMemo(() => {
    const segs: SequenceSegment[] = []
    if (c.audio_intro_fr) segs.push({ text: c.audio_intro_fr, lang: 'fr-FR' })
    else if (c.sentence_fr) segs.push({ text: c.sentence_fr, lang: 'fr-FR' })
    if (c.audio_intro) segs.push({ text: c.audio_intro, lang: 'fr-FR' })
    return segs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step.id])
  useAutoIntro(segments, rate)

  function pick(idx: number) {
    if (picked !== null && options[picked].correct) return
    const opt = options[idx]
    setPicked(idx)
    speak(opt.text)
    setFilled(opt.text)
    if (opt.correct) {
      // Lit la phrase complète corrigée
      setTimeout(() => {
        const full = sentence.map(t => t.is_gap ? opt.text : t.text).join(' ')
        speak(full)
      }, 600)
      setTimeout(() => onContinue(true), 1800)
    } else {
      setShown('wrong')
      setTimeout(() => { setPicked(null); setShown('idle'); setFilled(null) }, 1300)
    }
  }

  function renderTokens(tokens: ColorToken[], filledOverride: string | null) {
    return (
      <div className="flex flex-wrap items-center justify-center gap-2">
        {tokens.map((t, i) => {
          if (t.is_gap && filledOverride) {
            return <TokenChip key={i} token={{ text: filledOverride, color: t.color }} size="lg" />
          }
          return <TokenChip key={i} token={t} size="lg" />
        })}
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <StepHeader icon="✏️" label="Complète la phrase" />
      <div className="bg-white border-2 border-rule rounded-xl p-4 space-y-3">
        {renderTokens(sentence, filled)}
        {sentenceFr && (
          <>
            <div className="border-t border-gray-200 my-2" />
            {renderTokens(sentenceFr, filled ? translateOption(filled) : null)}
          </>
        )}
        {!sentenceFr && c.sentence_fr && (
          <div className="text-center text-sm italic text-gray-600 border-t border-gray-200 pt-2">→ {c.sentence_fr}</div>
        )}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {options.map((opt, idx) => {
          const isPicked = picked === idx
          const isWrong = isPicked && shown === 'wrong'
          const isCorrect = isPicked && opt.correct
          return (
            <button key={idx}
              onClick={() => pick(idx)}
              disabled={isCorrect}
              className={`p-4 rounded-xl border-2 font-bold text-xl ${
                isCorrect ? 'border-ok bg-green-50 text-ok' :
                isWrong ? 'border-warn bg-red-50 text-warn animate-shake' :
                colorClass(opt.color || 'red')
              } hover:scale-105 transition-transform`}>
              {opt.text}
            </button>
          )
        })}
      </div>
      {c.explanation_fr && picked !== null && options[picked].correct && (
        <div className="bg-amber-50 border-l-4 border-amber-400 p-4 rounded-r-lg flex items-start gap-3">
          <div className="flex-1">
            <div className="text-[11px] uppercase font-bold text-amber-700 tracking-wide mb-1">
              💡 À retenir
            </div>
            <div className="text-base font-semibold text-gray-900 leading-snug">
              {c.explanation_fr.replace(/\*\*/g, '')}
            </div>
          </div>
          {/* v7.3 — Bouton 🔊 mixed-aware (voix EN sur **xxx**) */}
          <button onClick={() => void speakSequence([{ text: c.explanation_fr!, lang: 'fr-FR' }], rate)}
            aria-label="Écouter l'astuce"
            className="shrink-0 w-10 h-10 rounded-full bg-amber-200 text-amber-900 hover:bg-amber-300 text-base">
            🔊
          </button>
        </div>
      )}
    </div>
  )
}

/** Helper : traduit am/is/are en français pour l'affichage du blanc rempli côté FR */
function translateOption(en: string): string {
  const map: Record<string, string> = {
    'am': 'suis', 'is': 'est', 'are': 'sommes',
    'I am': 'je suis', 'You are': 'tu es', 'He is': 'il est',
    'I’m': 'je suis', 'She’s': 'elle est', 'They’re': 'ils sont',
  }
  return map[en] || en
}

// ============================================================================
// 9. VARIANTS — 3 mini gap_fill enchaînés
// ============================================================================

function StepVariants({ step, onContinue, rate }: { step: StepV6; onContinue: (correct: boolean) => void; rate: number }) {
  const c = step.content_json as {
    audio_intro?: string;
    variants?: Record<string, unknown>[];
  }
  const variants = c.variants || []
  const [idx, setIdx] = useState(0)
  const [score, setScore] = useState(0)

  const segments: SequenceSegment[] = useMemo(() =>
    c.audio_intro ? [{ text: c.audio_intro, lang: 'fr-FR' }] : []
    // eslint-disable-next-line react-hooks/exhaustive-deps
  , [])
  useAutoIntro(segments, rate)

  function next(correct: boolean) {
    if (correct) setScore(s => s + 1)
    if (idx + 1 >= variants.length) {
      setTimeout(() => onContinue(score + (correct ? 1 : 0) >= variants.length / 2), 200)
    } else {
      setIdx(idx + 1)
    }
  }

  if (variants.length === 0) return null
  const v = variants[idx]

  // Pseudo-step pour réutiliser StepGapFill
  return (
    <div className="space-y-3">
      <div className="text-center text-xs text-gray-500">Question {idx + 1} / {variants.length}</div>
      <StepGapFill
        key={idx}
        step={step}
        rate={rate}
        data={v}
        onContinue={next}
      />
    </div>
  )
}

// ============================================================================
// 10. CONTRACTIONS_INTRO — animation full → contracté
// ============================================================================

function StepContractionsIntro({ step, onContinue, rate }: { step: StepV6; onContinue: () => void; rate: number }) {
  const c = step.content_json as {
    audio_intro?: string;
    transformations?: { full: string; short: string; fr: string }[];
    explanation_fr?: string;
  }
  const trans = c.transformations || []
  const segments: SequenceSegment[] = useMemo(() => {
    const segs: SequenceSegment[] = []
    if (c.audio_intro) segs.push({ text: c.audio_intro, lang: 'fr-FR', pauseAfter: 1000 })
    trans.forEach((t, i) => {
      segs.push({ text: t.full, lang: 'en-GB', pauseAfter: 400, meta: { row: i, part: 'full' } })
      segs.push({ text: t.short, lang: 'en-GB', pauseAfter: 900, meta: { row: i, part: 'short' } })
    })
    if (c.explanation_fr) segs.push({ text: c.explanation_fr, lang: 'fr-FR', pauseAfter: 0, meta: { note: true } })
    return segs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const g = useGuidedReader(segments, rate, onContinue)
  const hl = typeof g.meta?.row === 'number' ? g.meta.row as number : null
  const part = g.meta?.part
  return (
    <div className="space-y-5">
      <StepHeader icon="🔗" label="Les contractions" onReplay={g.replay} />
      <div className="bg-purple-50 border-2 border-purple-200 rounded-xl p-4 space-y-3">
        {trans.map((t, i) => (
          <button key={i} data-guided-active={hl === i ? 'true' : undefined}
            onClick={() => void g.tap([{ text: t.full, lang: 'en-GB', pauseAfter: 500 }, { text: t.short, lang: 'en-GB' }])}
            className={`w-full flex items-center gap-2 p-2 min-h-[56px] rounded-lg transition-all ${hl === i ? 'bg-yellow-100 ring-4 ring-amber-300' : 'hover:bg-white'}`}>
            <span className={`inline-block transition-transform ${hl === i && part === 'full' ? 'scale-125' : ''}`}><TokenChip token={{ text: t.full, color: 'blue' }} /></span>
            <span className="text-purple-500 text-2xl font-bold">→</span>
            <span className={`inline-block transition-transform ${hl === i && part === 'short' ? 'scale-125' : ''}`}><TokenChip token={{ text: t.short, color: 'purple' }} /></span>
            <span className="ml-auto text-sm italic text-gray-600">{t.fr}</span>
            <span className="text-primary-500">🔊</span>
          </button>
        ))}
      </div>
      {c.explanation_fr && (
        <div className={`border-l-4 p-3 rounded-r-lg text-sm ${g.meta?.note ? 'bg-yellow-100 border-amber-500' : 'bg-amber-50 border-amber-400'}`}>
          💡 <MixedText text={c.explanation_fr} />
        </div>
      )}
      <button onClick={g.next}
        className="w-full p-4 bg-primary-700 text-white rounded-xl font-bold hover:bg-primary-900 text-lg">
        <span className="text-2xl">➡️</span> Suivant
      </button>
    </div>
  )
}

// ============================================================================
// 11. CONTRACTIONS_RECOGNITION — écoute contraction + MCQ
// ============================================================================

function StepContractionsRecognition({ step, onContinue, rate }: { step: StepV6; onContinue: (correct: boolean) => void; rate: number }) {
  // Réutilise la logique de StepListenTarget
  return <StepListenTarget step={step} onContinue={onContinue} rate={rate} />
}

// ============================================================================
// 12. CONTRACTIONS_BUILD — réutilise StepTapBuild
// ============================================================================

function StepContractionsBuild({ step, onContinue, rate }: { step: StepV6; onContinue: (correct: boolean) => void; rate: number }) {
  return <StepTapBuild step={step} onContinue={onContinue} rate={rate} />
}

// ============================================================================
// 13. RECAP_CHALLENGE — 5 questions enchaînées
// ============================================================================

function StepRecapChallenge({ step, onContinue, rate }: { step: StepV6; onContinue: (correct: boolean) => void; rate: number }) {
  const c = step.content_json as {
    audio_intro?: string;
    challenges?: Record<string, unknown>[];
  }
  const chs = c.challenges || []
  const [idx, setIdx] = useState(0)
  const [score, setScore] = useState(0)

  const segments: SequenceSegment[] = useMemo(() =>
    c.audio_intro ? [{ text: c.audio_intro, lang: 'fr-FR' }] : []
    // eslint-disable-next-line react-hooks/exhaustive-deps
  , [])
  useAutoIntro(segments, rate)

  function next(correct: boolean) {
    const newScore = score + (correct ? 1 : 0)
    setScore(newScore)
    if (idx + 1 >= chs.length) {
      setTimeout(() => onContinue(newScore >= chs.length * 0.6), 300)
    } else {
      setIdx(idx + 1)
    }
  }

  if (chs.length === 0) return null
  const ch = chs[idx]
  const chType = ch.type as string

  return (
    <div className="space-y-3">
      <div className="text-center text-xs text-gray-500">Challenge {idx + 1} / {chs.length} · Score {score}</div>
      {chType === 'recognition' && (
        <StepRecognition
          key={idx}
          step={{ ...step, content_json: ch }}
          rate={rate}
          onContinue={next}
        />
      )}
      {chType === 'gap_fill' && (
        <StepGapFill
          key={idx}
          step={step}
          rate={rate}
          data={ch}
          onContinue={next}
        />
      )}
    </div>
  )
}

// ============================================================================
// COMPOSANT PRINCIPAL — router selon le type
// ============================================================================

export function GrammarStepV6({ step, onContinue, onBack, isLast, canGoBack, mode = 'complete', userName, topicTitle }: Props) {
  const rate = mode === 'speaking' ? 0.8 : 0.9

  function handleContinue(correct?: boolean) {
    onContinue(correct)
  }

  return (
    <div className="space-y-4">
      {step.type === 'intro' && <StepIntro step={step} onContinue={() => handleContinue()} rate={rate} />}
      {step.type === 'role_explanation' && <StepRoleExplanation step={step} onContinue={() => handleContinue()} rate={rate} />}
      {step.type === 'repeat' && <StepRepeat step={step} onContinue={() => handleContinue()} rate={rate} userName={userName} />}
      {step.type === 'dialog' && <StepDialog step={step} onContinue={() => handleContinue()} rate={rate} />}
      {step.type === 'validation_final' && <StepValidationFinal step={step} onContinue={() => handleContinue()} rate={rate} userName={userName} topicTitle={topicTitle} />}
      {step.type === 'immersion' && <StepImmersion step={step} onContinue={() => handleContinue()} rate={rate} />}
      {step.type === 'discover_text' && <StepDiscoverText step={step} onContinue={() => handleContinue()} rate={rate} />}
      {step.type === 'recognition' && <StepRecognition step={step} onContinue={handleContinue} rate={rate} />}
      {step.type === 'pattern' && <StepPattern step={step} onContinue={() => handleContinue()} rate={rate} />}
      {step.type === 'match' && <StepMatch step={step} onContinue={handleContinue} rate={rate} />}
      {step.type === 'listen_target' && <StepListenTarget step={step} onContinue={handleContinue} rate={rate} />}
      {step.type === 'tap_build' && <StepTapBuild step={step} onContinue={handleContinue} rate={rate} />}
      {step.type === 'gap_fill' && <StepGapFill step={step} onContinue={handleContinue} rate={rate} />}
      {step.type === 'variants' && <StepVariants step={step} onContinue={handleContinue} rate={rate} />}
      {step.type === 'contractions_intro' && <StepContractionsIntro step={step} onContinue={() => handleContinue()} rate={rate} />}
      {step.type === 'contractions_recognition' && <StepContractionsRecognition step={step} onContinue={handleContinue} rate={rate} />}
      {step.type === 'contractions_build' && <StepContractionsBuild step={step} onContinue={handleContinue} rate={rate} />}
      {step.type === 'recap_challenge' && <StepRecapChallenge step={step} onContinue={handleContinue} rate={rate} />}

      {canGoBack && onBack && (
        <button onClick={onBack}
          className="w-full p-2 text-sm text-gray-500 hover:text-primary-700 hover:bg-gray-50 rounded-lg">
          ← Étape précédente
        </button>
      )}

      {isLast && step.type !== 'recap_challenge' && (
        <div className="text-xs text-center text-gray-400">Dernière étape</div>
      )}

      <div className="flex items-center justify-center gap-2 text-[10px] text-gray-400 select-none">
        <span data-tts-version={TTS_VERSION}>TTS {TTS_VERSION}</span>
        <span>·</span>
        <span>Parcours : {mode === 'speaking' ? '🎧 Speaking pur' : '📘 Complet'}</span>
      </div>
    </div>
  )
}
