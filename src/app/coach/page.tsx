'use client'

/**
 * v10.1 — Tuteur vocal Dodo.
 *
 * Parcours :
 *   Accueil (Discuter / Surprends-moi + 7 thèmes)
 *     → Thème (3-4 situations)
 *       → Situation : 🗣️ Apprendre les phrases (6 phrases, écoute + répétition notée)
 *                     🎭 Jouer la scène (jeu de rôle qui réutilise les phrases apprises)
 *
 * En conversation :
 *  - micro : on parle, Dodo attend 3,5 s de silence avant d'envoyer (■ pour envoyer tout de suite),
 *  - chaque phrase de l'élève est vérifiée en arrière-plan : ✓ si c'est bien, « ✏️ 1 correction » sinon,
 *  - 🔊 réécouter, 🇫🇷 traduction lue, 💡 Aide-moi (2 phrases possibles), clavier de secours.
 *  - Visite guidée parlée à la première utilisation (rejouable avec ❓).
 *
 * Accessibilité orale : toute consigne, carte et correction peut être lue à voix haute.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { Container } from '@/components/ui/Container'
import { Mascot } from '@/components/Mascot'
import { speak, stopSpeaking, recognizeSpeech } from '@/components/games/utils'
import { FREE_SCENES, TUTOR_THEMES, type TutorScene, type TutorTheme } from '@/lib/tutor'
import { SCENE_CONTENT, type DrillItem } from '@/lib/tutor-content'

type Status = 'idle' | 'listening' | 'thinking' | 'speaking'
type View = 'home' | 'theme' | 'scene' | 'drill' | 'chat'
type Seg = { text: string; lang: 'en-GB' | 'fr-FR' }

interface Feedback {
  ok: boolean
  successFr: string
  original: string
  betterEn: string
  betterFr: string
  explanationFr: string
  ruleFr: string
}

interface Turn {
  id: string
  role: 'user' | 'model'
  en: string
  fr?: string
  showFr?: boolean
  fb?: { state: 'checking' | 'ready' | 'error'; data?: Feedback; open?: boolean }
  repeat?: { state: 'listening' | 'done'; score?: number; heard?: string }
}

interface Phrase { en: string; fr: string }
interface ReviewItem { key: string; original: string; corrected: string; fr: string; rule?: string; reason?: string }

declare global {
  interface Window { webkitSpeechRecognition?: any; SpeechRecognition?: any }
}

const SILENCE_MS = 3500        // silence toléré avant l'envoi automatique
const NO_SPEECH_MS = 9000      // délai max sans aucune parole
const PASS_SCORE = 75
const TOUR_KEY = 'dodo_tutor_tour_v2'
const HOLD_MS = 450          // au-delà : mode « maintenir puis lâcher »

const STATUS_UI: Record<Status, { label: string; cls: string; pose: 'idle' | 'happy' | 'study' | 'listen' }> = {
  idle:      { label: 'À toi de parler', cls: 'bg-emerald-100 text-emerald-800', pose: 'idle' },
  listening: { label: 'Je t\'écoute…',     cls: 'bg-blue-100 text-blue-800 animate-pulse', pose: 'listen' },
  thinking:  { label: 'Dodo réfléchit…',  cls: 'bg-amber-100 text-amber-800', pose: 'study' },
  speaking:  { label: 'Dodo parle',        cls: 'bg-primary-100 text-primary-900', pose: 'happy' },
}

const TOUR: { emoji: string; title: string; say: string }[] = [
  { emoji: '🎤', title: 'Garde ton doigt sur le micro pendant que tu parles, puis lâche',
    say: 'Pour parler, appuie sur le gros micro bleu et garde ton doigt dessus. Parle en anglais. Quand tu as fini, lâche le bouton : Dodo t\'écoute et te répond.' },
  { emoji: '🔊', title: '🔊 pour réécouter, 🇫🇷 pour comprendre',
    say: 'Sous chaque phrase de Dodo, touche le haut-parleur pour réécouter, et le drapeau français pour entendre la traduction.' },
  { emoji: '💡', title: '« Aide-moi » si tu ne sais pas quoi dire',
    say: 'Si tu ne sais pas quoi répondre, touche Aide-moi. Dodo te propose deux phrases. Écoute-les, puis dis-en une au micro.' },
  { emoji: '✏️', title: 'Dodo t\'aide à t\'améliorer',
    say: 'Quand une phrase peut être améliorée, un bouton orange apparaît sous ta phrase. Touche-le pour entendre la correction, puis répète-la.' },
  { emoji: '🏁', title: 'Touche « Terminer » à la fin',
    say: 'Quand tu as fini, touche le drapeau Terminer. Dodo te dit ce qu\'il faut revoir, et tu choisis de l\'ajouter à tes révisions, ou pas.' },
]

let turnSeq = 0
const newId = () => `t${Date.now()}_${turnSeq++}`

function punctuate(raw: string): string {
  const t = raw.replace(/\s+/g, ' ').trim()
  if (!t) return ''
  let out = t.charAt(0).toUpperCase() + t.slice(1)
  if (!/[.!?]$/.test(out)) {
    out += /^(who|what|when|where|why|how|do|does|did|can|could|is|are|am|will|would|should)\b/i.test(t) ? '?' : '.'
  }
  return out
}

export default function TutorPage() {
  const [view, setView] = useState<View>('home')
  const [theme, setTheme] = useState<TutorTheme | null>(null)
  const [scene, setScene] = useState<TutorScene | null>(null)
  const [turns, setTurns] = useState<Turn[]>([])
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState<string | null>(null)
  const [interim, setInterim] = useState('')
  const [voiceOn, setVoiceOn] = useState(true)
  const [keyboard, setKeyboard] = useState(false)
  const [draft, setDraft] = useState('')
  const [help, setHelp] = useState<{ state: 'loading' | 'ready' | 'error'; items?: Phrase[] } | null>(null)
  const [tourStep, setTourStep] = useState<number | null>(null)

  // Atelier « Apprendre les phrases »
  const [phrases, setPhrases] = useState<DrillItem[] | null>(null)
  const [drillIdx, setDrillIdx] = useState(0)
  const [drillTry, setDrillTry] = useState<{ state: 'listening' | 'done'; score?: number; heard?: string } | null>(null)
  const [drillScores, setDrillScores] = useState<number[]>([])
  const [learned, setLearned] = useState<string[]>([])
  // Bilan + ajout aux révisions (proposé, l'élève accepte ou non)
  const [recap, setRecap] = useState<{ items: ReviewItem[]; picked: string[]; state: 'ask' | 'saving' | 'saved' | 'declined' | 'error' } | null>(null)
  const pressRef = useRef<number | null>(null)

  const turnsRef = useRef<Turn[]>([])
  turnsRef.current = turns
  const speakTokenRef = useRef(0)
  const scrollRef = useRef<HTMLDivElement>(null)
  const atBottomRef = useRef(true)
  const pendingStartRef = useRef<(() => void) | null>(null)

  // Micro (écoute continue + fin sur silence)
  const micRef = useRef<{ rec: any; buffer: string; session: string; done: boolean; cancelled: boolean; timer: number | null; holding: boolean; restarts: number; lastStart: number } | null>(null)
  const sendingRef = useRef(false)

  // ---------- Voix ----------

  const say = useCallback((segments: Seg[], opts: { force?: boolean } = {}) => {
    const list = segments.filter(s => s.text && s.text.trim())
    return new Promise<boolean>(resolve => {
      if ((!voiceOn && !opts.force) || !list.length || typeof window === 'undefined' || !window.speechSynthesis) return resolve(true)
      const token = ++speakTokenRef.current
      setStatus(s => (s === 'listening' ? s : 'speaking'))
      let i = 0
      const next = () => {
        if (token !== speakTokenRef.current) return resolve(false)   // interrompue
        if (i >= list.length) { setStatus(s => (s === 'speaking' ? 'idle' : s)); return resolve(true) }
        const seg = list[i++]
        let ended = false
        const guard = window.setTimeout(() => { if (!ended) { ended = true; next() } }, 1500 + seg.text.length * 110)
        speak(seg.text, null, {
          lang: seg.lang,
          onend: () => { if (!ended) { ended = true; window.clearTimeout(guard); window.setTimeout(next, 150) } },
        })
      }
      next()
    })
  }, [voiceOn])

  const silence = useCallback(() => {
    speakTokenRef.current++
    stopSpeaking()
    setStatus(s => (s === 'speaking' ? 'idle' : s))
  }, [])

  useEffect(() => () => {
    silence()
    const m = micRef.current
    if (m) { m.done = true; m.cancelled = true; try { m.rec?.abort?.() } catch {} }
  }, [silence])

  useEffect(() => {
    const el = scrollRef.current
    if (el && atBottomRef.current) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [turns, help, interim, status])

  // ---------- API ----------

  async function callTutor(payload: Record<string, unknown>, sceneId = scene?.id) {
    const res = await fetch('/api/tutor', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sceneId, ...payload }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(data.error || 'Dodo n\'arrive pas à répondre.')
    return data
  }

  const historyFor = (list: Turn[]) => list.map(t => ({ role: t.role, text: t.en }))

  function patchTurn(id: string, patch: Partial<Turn> | ((t: Turn) => Partial<Turn>)) {
    setTurns(prev => prev.map(t => (t.id === id ? { ...t, ...(typeof patch === 'function' ? patch(t) : patch) } : t)))
  }

  // ---------- Navigation ----------

  function goHome() {
    silence(); stopMic(true)
    setView('home'); setTheme(null); setScene(null); setTurns([]); setHelp(null); setError(null); setRecap(null)
  }

  function openTheme(t: TutorTheme) {
    silence()
    setTheme(t); setView('theme')
    say([{ text: t.say, lang: 'fr-FR' }])
  }

  function openScene(s: TutorScene) {
    silence()
    if (s.drill === false) { startChat(s, []); return }
    setScene(s); setView('scene'); setLearned([])
    say([{ text: `${s.say} Tu veux d'abord apprendre les phrases, ou jouer directement la scène ?`, lang: 'fr-FR' }])
  }

  // ---------- Conversation ----------

  async function startChat(s: TutorScene, learnedList: string[]) {
    const run = async () => {
      silence()
      setScene(s); setView('chat'); setTurns([]); setHelp(null); setError(null); setRecap(null)
      setStatus('thinking')
      const request = callTutor({ action: 'start', messages: [], learned: learnedList }, s.id)
      await say([{ text: learnedList.length ? 'À toi de jouer la scène !' : s.say, lang: 'fr-FR' }])
      setStatus(st => (st === 'listening' ? st : 'thinking'))
      try {
        const data = await request
        const t: Turn = { id: newId(), role: 'model', en: data.replyEn, fr: data.replyFr }
        setTurns(prev => [t, ...prev])
        await say([{ text: t.en, lang: 'en-GB' }])
      } catch (e: any) {
        setError(e.message); setStatus('idle')
      }
    }
    // Visite guidée à la toute première conversation
    let tourDone = true
    try { tourDone = localStorage.getItem(TOUR_KEY) === '1' } catch {}
    if (!tourDone) {
      setScene(s); setView('chat'); setTurns([])
      pendingStartRef.current = run
      setTourStep(0)
      say([{ text: TOUR[0].say, lang: 'fr-FR' }], { force: true })
      return
    }
    await run()
  }

  function tourNext() {
    silence()
    const i = (tourStep ?? 0) + 1
    if (i < TOUR.length) {
      setTourStep(i)
      say([{ text: TOUR[i].say, lang: 'fr-FR' }], { force: true })
    } else {
      setTourStep(null)
      try { localStorage.setItem(TOUR_KEY, '1') } catch {}
      const run = pendingStartRef.current
      pendingStartRef.current = null
      if (run) run()
    }
  }

  function checkSentence(turn: Turn, context: string) {
    patchTurn(turn.id, { fb: { state: 'checking' } })
    callTutor({ action: 'feedback', target: turn.en, context })
      .then((data: Feedback) => patchTurn(turn.id, { fb: { state: 'ready', data, open: false } }))
      .catch(() => patchTurn(turn.id, { fb: { state: 'error' } }))
  }

  async function sendUser(text: string) {
    const clean = punctuate(text)
    if (!clean || !scene || sendingRef.current) return
    sendingRef.current = true
    silence()
    setHelp(null); setError(null)
    const prevModel = [...turnsRef.current].reverse().find(t => t.role === 'model')?.en || ''
    const userTurn: Turn = { id: newId(), role: 'user', en: clean }
    const next = [...turnsRef.current, userTurn]
    setTurns(next)
    setStatus('thinking')
    checkSentence(userTurn, prevModel)          // vérification silencieuse, en parallèle
    try {
      const data = await callTutor({ action: 'reply', messages: historyFor(next), learned })
      const t: Turn = { id: newId(), role: 'model', en: data.replyEn, fr: data.replyFr }
      setTurns(prev => [...prev, t])
      sendingRef.current = false
      setStatus(s => (s === 'thinking' ? 'idle' : s))
      await say([{ text: t.en, lang: 'en-GB' }])
    } catch (e: any) {
      setError(e.message); setStatus(s => (s === 'thinking' ? 'idle' : s))
    } finally {
      sendingRef.current = false
    }
  }

  async function retryLast() {
    const list = turnsRef.current
    const last = list[list.length - 1]
    if (!last || last.role !== 'user') return
    setTurns(list.slice(0, -1))
    await sendUser(last.en)
  }

  async function askHelp() {
    if (!scene || status === 'thinking') return
    silence()
    setHelp({ state: 'loading' })
    try {
      const data = await callTutor({ action: 'help', messages: historyFor(turnsRef.current) })
      setHelp({ state: 'ready', items: data.suggestions })
      await say([{ text: 'Tu peux dire par exemple :', lang: 'fr-FR' }, ...data.suggestions.map((s: Phrase) => ({ text: s.en, lang: 'en-GB' as const }))])
    } catch (e: any) {
      setHelp({ state: 'error' }); setError(e.message)
    }
  }

  async function openCorrection(turn: Turn) {
    const d = turn.fb?.data
    if (!d) return
    if (turn.fb?.open) { patchTurn(turn.id, t => ({ fb: { ...t.fb!, open: false }, repeat: undefined })); return }
    silence()
    patchTurn(turn.id, t => ({ fb: { ...t.fb!, open: true } }))
    await say([
      { text: d.explanationFr, lang: 'fr-FR' },
      { text: 'On dit :', lang: 'fr-FR' },
      { text: d.betterEn, lang: 'en-GB' },
    ], { force: true })
  }

  async function repeatCorrection(turn: Turn) {
    const target = turn.fb?.data?.betterEn
    if (!target || micRef.current) return
    silence()
    patchTurn(turn.id, { repeat: { state: 'listening' } })
    const r = await recognizeSpeech(target, 'en-GB')
    if (r.unsupported) {
      patchTurn(turn.id, { repeat: undefined })
      setError('Le micro n\'est pas disponible sur ce navigateur.')
      return
    }
    const score = Math.round((r.similarity || 0) * 100)
    patchTurn(turn.id, { repeat: { state: 'done', score, heard: r.transcript } })
    await say([{ text: score >= PASS_SCORE ? 'Bravo, c\'est très bien !' : r.transcript ? 'Presque ! Écoute et réessaie.' : 'Je n\'ai rien entendu. Réessaie.', lang: 'fr-FR' }], { force: true })
  }

  async function toggleFr(turn: Turn) {
    const show = !turn.showFr
    patchTurn(turn.id, { showFr: show })
    if (show && turn.fr) { silence(); await say([{ text: turn.fr, lang: 'fr-FR' }], { force: true }) }
  }

  // ---------- Micro : écoute continue, envoi après 3,5 s de silence ----------

  type Mic = { rec: any; buffer: string; session: string; done: boolean; cancelled: boolean; timer: number | null; holding: boolean; restarts: number; lastStart: number }

  function armTimer(ms: number) {
    const m = micRef.current
    if (!m || m.holding) return   // doigt posé : on attend qu'il lâche
    if (m.timer) window.clearTimeout(m.timer)
    m.timer = window.setTimeout(() => stopMic(false), ms)
  }

  function launchRecognition(m: Mic) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR || micRef.current !== m) return
    const rec = new SR()
    rec.lang = 'en-GB'
    // Chrome Android renvoie des résultats cumulés en mode continu (mots en double) :
    // on y reste en mode simple, la relance automatique prend le relais.
    rec.continuous = !/Android/i.test(navigator.userAgent)
    rec.interimResults = true
    rec.maxAlternatives = 1
    m.rec = rec
    m.session = ''
    m.lastStart = Date.now()
    rec.onresult = (e: any) => {
      if (micRef.current !== m) return
      let finals = ''
      let partial = ''
      for (let i = 0; i < e.results.length; i++) {
        const txt = e.results[i][0].transcript
        if (e.results[i].isFinal) finals += txt + ' '
        else partial += txt
      }
      // On garde aussi le provisoire (Safari ne marque pas toujours la fin)
      m.session = (finals + partial).replace(/\s+/g, ' ').trim()
      setInterim((m.buffer + ' ' + m.session).replace(/\s+/g, ' ').trim())
      armTimer(SILENCE_MS)
    }
    rec.onerror = (e: any) => {
      if (micRef.current !== m) return
      if (['not-allowed', 'service-not-allowed', 'audio-capture', 'network'].includes(e.error)) {
        m.done = true
        if (!m.buffer.trim() && !m.session.trim()) {
          m.cancelled = true
          if (e.error === 'network') setError('Pas de connexion internet pour le micro. Réessaie.')
          else { setKeyboard(true); setError('Le micro est bloqué. Autorise-le dans les réglages, ou écris ta réponse.') }
        }
      }
    }
    rec.onend = () => {
      if (micRef.current !== m) return
      m.buffer = (m.buffer + ' ' + m.session).replace(/\s+/g, ' ').trim()
      m.session = ''
      if (!m.done) {
        // Coupure du navigateur (pause, iPhone…) : on relance, avec une limite anti-boucle
        if (++m.restarts > 12 || Date.now() - m.lastStart < 300) { m.done = true; finishMic(m); return }
        try { launchRecognition(m) } catch { finishMic(m) }
        return
      }
      finishMic(m)
    }
    try { rec.start() } catch { finishMic(m) }
  }

  function finishMic(m: Mic | null = micRef.current) {
    if (!m || micRef.current !== m) return
    if (m.timer) window.clearTimeout(m.timer)
    micRef.current = null
    setInterim('')
    setStatus(s => (s === 'listening' ? 'idle' : s))
    const text = (m.buffer + ' ' + m.session).replace(/\s+/g, ' ').trim()
    if (!m.cancelled) {
      if (text) sendUser(text)
      else setError('Je n\'ai rien entendu. Garde ton doigt sur le micro et parle.')
    }
  }

  function startMic() {
    if (status === 'thinking' || micRef.current || sendingRef.current) return
    silence()
    setError(null); setHelp(null)
    if (typeof window === 'undefined' || !(window.SpeechRecognition || window.webkitSpeechRecognition)) {
      setKeyboard(true)
      setError('Le micro n\'est pas disponible ici. Tu peux écrire ta réponse.')
      return
    }
    const m: Mic = { rec: null, buffer: '', session: '', done: false, cancelled: false, timer: null, holding: true, restarts: 0, lastStart: Date.now() }
    micRef.current = m
    setStatus('listening'); setInterim('')
    launchRecognition(m)
  }

  function stopMic(cancel: boolean) {
    const m = micRef.current
    if (!m) return
    m.done = true
    m.cancelled = cancel
    if (m.timer) window.clearTimeout(m.timer)
    try { m.rec?.stop() } catch { finishMic(m); return }
    // Sécurité si onend n'arrive pas (Chrome Android peut être lent)
    window.setTimeout(() => finishMic(m), 2500)
  }

  function submitDraft() {
    const t = draft.trim()
    if (!t || status === 'thinking' || status === 'listening' || sendingRef.current) return
    setDraft('')
    sendUser(t)
  }

  // ---------- Bilan de fin + révisions ----------

  async function finishChat() {
    silence(); stopMic(true)
    const userTurns = turnsRef.current.filter(t => t.role === 'user')
    const items: ReviewItem[] = userTurns
      .filter(t => t.fb?.state === 'ready' && t.fb.data && !t.fb.data.ok)
      .map(t => ({ key: t.id, original: t.fb!.data!.original, corrected: t.fb!.data!.betterEn, fr: t.fb!.data!.betterFr, rule: t.fb!.data!.ruleFr, reason: t.fb!.data!.explanationFr }))
    const good = userTurns.filter(t => t.fb?.state === 'ready' && t.fb.data?.ok).length
    setRecap({ items, picked: items.map(i => i.key), state: items.length ? 'ask' : 'declined' })
    await say([
      { text: userTurns.length ? `Bravo ! Tu as dit ${userTurns.length} phrases en anglais. ${good} étaient très bien.` : 'À bientôt !', lang: 'fr-FR' },
      ...(items.length ? [{ text: `Je te propose de revoir ${items.length} phrase${items.length > 1 ? 's' : ''}. Tu veux les ajouter à tes révisions ?`, lang: 'fr-FR' as const }] : []),
    ], { force: true })
  }

  async function saveRecap() {
    if (!recap) return
    const chosen = recap.items.filter(i => recap.picked.includes(i.key))
    if (!chosen.length) { setRecap({ ...recap, state: 'declined' }); return }
    setRecap({ ...recap, state: 'saving' })
    try {
      await callTutor({ action: 'review', items: chosen })
      setRecap(r => r && { ...r, state: 'saved' })
      say([{ text: 'C\'est noté ! Tu les retrouveras dans tes révisions.', lang: 'fr-FR' }], { force: true })
    } catch {
      setRecap(r => r && { ...r, state: 'error' })
    }
  }

  function togglePick(key: string) {
    setRecap(r => r && { ...r, picked: r.picked.includes(key) ? r.picked.filter(k => k !== key) : [...r.picked, key] })
  }

  const recapPanel = (title: string) => recap && recap.items.length > 0 && (
    <div className="rounded-2xl border-2 border-accent-500/50 bg-accent-50 p-4 space-y-3 text-left">
      <div className="font-bold text-primary-900">📚 {title}</div>
      {recap.items.map(i => (
        <div key={i.key} className="flex items-center gap-2 bg-white rounded-xl p-2 border border-rule">
          {recap.state === 'ask' && (
            <input type="checkbox" checked={recap.picked.includes(i.key)} onChange={() => togglePick(i.key)}
              className="w-6 h-6 accent-primary-700 shrink-0" aria-label={`Garder ${i.corrected}`} />
          )}
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-gray-900">{i.corrected}</div>
            {i.fr && <div className="text-xs text-muted italic">🇫🇷 {i.fr}</div>}
          </div>
          <button onClick={() => { silence(); say([{ text: i.corrected, lang: 'en-GB' }], { force: true }) }}
            className="w-10 h-10 shrink-0 rounded-full bg-primary-50 text-lg" aria-label="Écouter">🔊</button>
        </div>
      ))}
      {recap.state === 'ask' && (
        <div className="flex gap-2">
          <button onClick={() => setRecap({ ...recap, state: 'declined' })} className="flex-1 py-3 rounded-xl bg-white border border-rule font-semibold">Non merci</button>
          <button onClick={saveRecap} className="flex-[2] py-3 rounded-xl bg-primary-700 text-white font-bold">✅ Ajouter à mes révisions</button>
        </div>
      )}
      {recap.state === 'saving' && <div className="text-sm text-muted">Enregistrement…</div>}
      {recap.state === 'saved' && <div className="text-sm font-bold text-ok">✅ Ajouté à tes révisions</div>}
      {recap.state === 'error' && <div className="text-sm text-warn">Impossible d&apos;enregistrer pour le moment. <button onClick={saveRecap} className="underline">Réessayer</button></div>}
    </div>
  )

  // ---------- Atelier « Apprendre les phrases » ----------

  async function startDrill() {
    if (!scene) return
    silence()
    setView('drill'); setDrillIdx(0); setDrillTry(null); setDrillScores([]); setError(null); setRecap(null)
    const curated = SCENE_CONTENT[scene.id]
    if (curated?.length) {
      setPhrases(curated)
      await say([{ text: 'Écoute, puis répète.', lang: 'fr-FR' }, { text: curated[0].fr, lang: 'fr-FR' }, { text: curated[0].en, lang: 'en-GB' }])
      return
    }
    setPhrases(null)
    try {
      const data = await callTutor({ action: 'phrases', messages: [] })
      const items: DrillItem[] = data.phrases.map((x: Phrase) => ({ ...x, kind: 'phrase' as const }))
      setPhrases(items)
      await say([{ text: 'Écoute, puis répète.', lang: 'fr-FR' }, { text: items[0].fr, lang: 'fr-FR' }, { text: items[0].en, lang: 'en-GB' }])
    } catch (e: any) {
      setError(e.message)
    }
  }

  async function playPhrase(i: number) {
    if (!phrases?.[i]) return
    silence()
    await say([{ text: phrases[i].fr, lang: 'fr-FR' }, { text: phrases[i].en, lang: 'en-GB' }], { force: true })
  }

  async function tryPhrase() {
    if (!phrases) return
    const p = phrases[drillIdx]
    silence()
    setDrillTry({ state: 'listening' })
    const r = await recognizeSpeech(p.en, 'en-GB')
    if (r.unsupported) { setDrillTry(null); setError('Le micro n\'est pas disponible sur ce navigateur.'); return }
    const score = Math.round((r.similarity || 0) * 100)
    setDrillTry({ state: 'done', score, heard: r.transcript })
    if (score >= PASS_SCORE) {
      await say([{ text: score >= 90 ? 'Parfait !' : 'Bravo !', lang: 'fr-FR' }], { force: true })
      window.setTimeout(() => nextPhrase(score), 400)
    } else {
      await say([{ text: r.transcript ? 'Presque ! Écoute encore une fois.' : 'Je n\'ai rien entendu. Réessaie.', lang: 'fr-FR' }, { text: p.en, lang: 'en-GB' }], { force: true })
    }
  }

  function nextPhrase(score: number) {
    if (!phrases) return
    const scores = [...drillScores]
    scores[drillIdx] = score
    setDrillScores(scores)
    setDrillTry(null)
    const i = drillIdx + 1
    setDrillIdx(i)
    if (i < phrases.length) {
      say([{ text: phrases[i].fr, lang: 'fr-FR' }, { text: phrases[i].en, lang: 'en-GB' }])
    } else {
      const ok = scores.filter(s => (s || 0) >= PASS_SCORE).length
      setLearned(phrases.filter(p => p.kind === 'phrase').map(p => p.en))
      const missed: ReviewItem[] = phrases
        .filter((_, k) => (scores[k] || 0) < PASS_SCORE)
        .map(p => ({ key: p.en, original: p.en, corrected: p.en, fr: p.fr }))
      if (missed.length) setRecap({ items: missed, picked: missed.map(m => m.key), state: 'ask' })
      say([{ text: `Bravo ! Tu as réussi ${ok} sur ${phrases.length}.`, lang: 'fr-FR' },
        ...(missed.length ? [{ text: `Tu veux ajouter les ${missed.length} à revoir dans tes révisions ?`, lang: 'fr-FR' as const }] : []),
        { text: 'Ensuite, joue la scène avec Dodo !', lang: 'fr-FR' }])
    }
  }

  // ======================= RENDU =======================

  const speakerBtn = (text: string, lang: 'en-GB' | 'fr-FR' = 'fr-FR', label = 'Écouter') => (
    <button onClick={() => { silence(); say([{ text, lang }], { force: true }) }}
      className="w-11 h-11 shrink-0 rounded-full bg-primary-700 text-white text-lg shadow-soft" aria-label={label}>🔊</button>
  )

  const backBtn = (onClick: () => void) => (
    <button onClick={onClick} className="w-10 h-10 shrink-0 rounded-full bg-white border border-rule text-lg" aria-label="Retour">←</button>
  )

  // ----- Accueil -----
  if (view === 'home') {
    return (
      <Container className="space-y-4 pb-6">
        <div className="flex items-center gap-3 pt-1">
          <Mascot pose="happy" size={64} animation="wave" />
          <div className="flex-1">
            <h1 className="text-xl font-display font-bold text-primary-900">Parler avec Dodo</h1>
            <p className="text-sm text-muted">Touche une image pour commencer.</p>
          </div>
          {speakerBtn('Bonjour ! Pour discuter avec moi, touche la bulle. Pour apprendre à parler dans une situation, choisis une image : le restaurant, le voyage, le travail…', 'fr-FR', 'Écouter la consigne')}
        </div>

        <div className="grid grid-cols-2 gap-3">
          {FREE_SCENES.map(s => (
            <button key={s.id} onClick={() => openScene(s)}
              className={`rounded-2xl p-4 min-h-[100px] flex flex-col items-center justify-center gap-1.5 border-2 shadow-soft active:scale-95 transition
                ${s.id === 'surprise' ? 'border-accent-500 bg-accent-50' : 'border-primary-300 bg-primary-50'}`}>
              <span className="text-4xl" aria-hidden>{s.emoji}</span>
              <span className="text-sm font-bold text-primary-900">{s.label}</span>
            </button>
          ))}
        </div>

        <div className="text-xs font-bold uppercase text-muted pt-1">Apprendre à parler dans une situation</div>
        <div className="grid grid-cols-2 gap-3">
          {TUTOR_THEMES.map(t => (
            <button key={t.id} onClick={() => openTheme(t)}
              className={`rounded-2xl p-4 min-h-[100px] flex flex-col items-center justify-center gap-1.5 border-2 shadow-soft active:scale-95 transition ${t.color.card} ${t.color.border}`}>
              <span className="text-4xl" aria-hidden>{t.emoji}</span>
              <span className={`text-sm font-bold text-center leading-tight ${t.color.text}`}>{t.label}</span>
            </button>
          ))}
        </div>
      </Container>
    )
  }

  // ----- Thème : liste des situations -----
  if (view === 'theme' && theme) {
    return (
      <Container className="space-y-4 pb-6">
        <div className="flex items-center gap-3 pt-1">
          {backBtn(goHome)}
          <span className="text-3xl" aria-hidden>{theme.emoji}</span>
          <h1 className={`flex-1 text-lg font-display font-bold ${theme.color.text}`}>{theme.label}</h1>
          {speakerBtn(`${theme.say} Ici, tu apprends : ${theme.desc} Choisis une situation.`)}
        </div>
        <div className={`rounded-2xl p-3 text-sm ${theme.color.card} ${theme.color.text}`}>
          Tu apprends les mots et les phrases courtes pour : {theme.desc}
        </div>
        <div className="space-y-3">
          {theme.scenes.map(s => (
            <button key={s.id} onClick={() => openScene(s)}
              className={`w-full flex items-center gap-4 rounded-2xl p-4 border-2 bg-white shadow-soft active:scale-[0.98] transition text-left ${theme.color.border}`}>
              <span className="text-4xl" aria-hidden>{s.emoji}</span>
              <span className={`flex-1 font-semibold ${theme.color.text}`}>{s.label}</span>
              <span className={`text-2xl ${theme.color.text}`} aria-hidden>›</span>
            </button>
          ))}
        </div>
      </Container>
    )
  }

  // ----- Situation : apprendre ou jouer -----
  if (view === 'scene' && scene) {
    return (
      <Container className="space-y-5 pb-6">
        <div className="flex items-center gap-3 pt-1">
          {backBtn(() => { silence(); setView(theme ? 'theme' : 'home') })}
          <span className="text-3xl" aria-hidden>{scene.emoji}</span>
          <h1 className="flex-1 text-lg font-display font-bold text-primary-900">{scene.label}</h1>
          {speakerBtn(`${scene.say} Tu veux d'abord apprendre les phrases, ou jouer directement la scène ?`)}
        </div>
        <div className="flex justify-center"><Mascot pose="happy" size={120} animation="breathe" /></div>
        <button onClick={startDrill}
          className="w-full rounded-2xl p-5 bg-emerald-500 text-white shadow-soft active:scale-[0.98] transition flex items-center gap-4 text-left">
          <span className="text-4xl" aria-hidden>🗣️</span>
          <span><span className="block text-lg font-bold">Apprendre les mots et les phrases</span><span className="text-sm opacity-90">{SCENE_CONTENT[scene.id] ? `${SCENE_CONTENT[scene.id].filter(x => x.kind === 'word').length} mots + ${SCENE_CONTENT[scene.id].filter(x => x.kind === 'phrase').length} phrases courtes à répéter` : 'Écoute et répète les phrases utiles'}</span></span>
        </button>
        <button onClick={() => startChat(scene, learned)}
          className="w-full rounded-2xl p-5 bg-primary-700 text-white shadow-soft active:scale-[0.98] transition flex items-center gap-4 text-left">
          <span className="text-4xl" aria-hidden>🎭</span>
          <span><span className="block text-lg font-bold">Jouer la scène</span><span className="text-sm opacity-90">Parle avec Dodo comme en vrai</span></span>
        </button>
      </Container>
    )
  }

  // ----- Atelier phrases -----
  if (view === 'drill' && scene) {
    const done = !!phrases && drillIdx >= phrases.length
    const p = phrases && !done ? phrases[drillIdx] : null
    const okCount = drillScores.filter(s => (s || 0) >= PASS_SCORE).length
    return (
      <Container className="space-y-4 pb-6">
        <div className="flex items-center gap-3 pt-1">
          {backBtn(() => { silence(); setView('scene') })}
          <span className="text-2xl" aria-hidden>{scene.emoji}</span>
          <h1 className="flex-1 text-base font-display font-bold text-primary-900">{scene.label}</h1>
        </div>

        {phrases && (
          <div className="flex gap-1.5" aria-label={`Phrase ${Math.min(drillIdx + 1, phrases.length)} sur ${phrases.length}`}>
            {phrases.map((_, i) => (
              <div key={i} className={`h-2 flex-1 rounded-full ${i < drillIdx ? ((drillScores[i] || 0) >= PASS_SCORE ? 'bg-emerald-500' : 'bg-accent-500') : i === drillIdx ? 'bg-primary-500' : 'bg-rule'}`} />
            ))}
          </div>
        )}

        {!phrases && !error && <div className="text-center py-12"><Mascot pose="study" size={110} animation="breathe" /><p className="text-muted mt-2">Dodo prépare tes phrases…</p></div>}
        {error && !phrases && (
          <div className="text-sm text-warn bg-red-50 rounded-xl p-3 flex items-center justify-between gap-2">
            <span>{error}</span><button onClick={startDrill} className="px-3 py-1.5 rounded-full bg-warn text-white text-xs font-semibold">Réessayer</button>
          </div>
        )}

        {p && (
          <div className="space-y-4">
            <button onClick={() => playPhrase(drillIdx)}
              className="w-full rounded-3xl bg-white border-2 border-primary-100 shadow-soft p-6 text-center active:scale-[0.99] transition">
              <div className={`inline-block text-[11px] font-bold uppercase px-2 py-0.5 rounded-full mb-2 ${p.kind === 'word' ? 'bg-emerald-100 text-emerald-800' : 'bg-primary-100 text-primary-900'}`}>{p.kind === 'word' ? 'Mot' : 'Phrase'}</div>
              <div className="text-sm font-semibold text-muted mb-1">🇫🇷 {p.fr}</div>
              <div className="text-2xl font-bold text-primary-900 leading-snug">{p.en}</div>
              <div className="mt-3 text-sm text-primary-700 font-semibold">🔊 Touche pour réécouter</div>
            </button>

            <div className="flex flex-col items-center gap-2">
              <button onClick={tryPhrase} disabled={drillTry?.state === 'listening'}
                className={`w-24 h-24 rounded-full text-white text-4xl shadow-lg ${drillTry?.state === 'listening' ? 'bg-warn animate-pulse' : 'bg-primary-700 animate-breath'}`}
                aria-label="Répéter la phrase">🎤</button>
              <div className="text-sm text-muted">{drillTry?.state === 'listening' ? 'Parle maintenant…' : 'Touche et répète la phrase'}</div>
            </div>

            {drillTry?.state === 'done' && (
              <div className={`rounded-2xl p-3 text-center font-bold ${(drillTry.score || 0) >= PASS_SCORE ? 'bg-emerald-50 text-ok' : 'bg-accent-50 text-accent-700'}`}>
                {(drillTry.score || 0) >= PASS_SCORE ? `🎉 Bravo ! ${drillTry.score} %` : drillTry.heard ? `💪 ${drillTry.score} % — réessaie` : '🎤 Rien entendu — réessaie'}
                {drillTry.heard && (drillTry.score || 0) < PASS_SCORE && <div className="text-xs font-normal text-muted mt-1">J&apos;ai entendu : « {drillTry.heard} »</div>}
              </div>
            )}
            {drillTry?.state === 'done' && (drillTry.score || 0) < PASS_SCORE && (
              <button onClick={() => nextPhrase(drillTry.score || 0)} className="w-full text-sm text-muted underline">Passer à la phrase suivante ›</button>
            )}
          </div>
        )}

        {done && phrases && (
          <div className="text-center space-y-4 pt-2">
            <Mascot pose={okCount >= phrases.length - 1 ? 'champion' : 'happy'} size={130} animation="celebrate" />
            <div className="text-xl font-bold text-primary-900">{okCount} / {phrases.length} réussis</div>
            {recapPanel('À revoir')}
            <button onClick={() => startChat(scene, phrases.map(x => x.en))}
              className="w-full rounded-2xl p-4 bg-primary-700 text-white font-bold text-lg shadow-soft">🎭 Jouer la scène</button>
            <button onClick={startDrill} className="w-full rounded-2xl p-3 bg-white border border-rule font-semibold">🔁 Recommencer</button>
          </div>
        )}
      </Container>
    )
  }

  // ----- Conversation -----
  if (!scene) return null
  const ui = STATUS_UI[status]
  const lastTurn = turns[turns.length - 1]
  const canRetry = !!error && lastTurn?.role === 'user' && status === 'idle'

  return (
    <Container className="relative flex flex-col h-[calc(100dvh-146px-env(safe-area-inset-top)-env(safe-area-inset-bottom))] overflow-hidden">
      {/* Bandeau tuteur */}
      <div className="flex items-center gap-2 py-2">
        {backBtn(() => { silence(); stopMic(true); setTurns([]); setView(scene.drill === false ? 'home' : 'scene') })}
        <Mascot pose={ui.pose} size={52} animation={status === 'speaking' ? 'bounce' : 'breathe'} />
        <div className="flex-1 min-w-0">
          <div className="text-sm font-bold text-primary-900 truncate">Dodo · {scene.emoji} {scene.label}</div>
          <span className={`inline-block mt-0.5 text-[11px] px-2 py-0.5 rounded-full font-semibold ${ui.cls}`}>{ui.label}</span>
        </div>
        <button onClick={() => { silence(); setTourStep(0); say([{ text: TOUR[0].say, lang: 'fr-FR' }], { force: true }) }}
          className="w-10 h-10 rounded-full bg-white border border-rule text-lg" aria-label="Comment ça marche ?">❓</button>
        <button onClick={finishChat} disabled={turns.length < 2 || status === 'thinking' || turns.some(t => t.fb?.state === 'checking')}
          className="h-10 px-3 rounded-full bg-accent-500 text-white text-sm font-bold disabled:opacity-40" aria-label="Terminer la conversation">🏁</button>
        <button onClick={() => { if (voiceOn) silence(); setVoiceOn(v => !v) }}
          className={`w-10 h-10 rounded-full text-lg ${voiceOn ? 'bg-primary-700 text-white' : 'bg-white border border-rule'}`}
          aria-label={voiceOn ? 'Couper la voix' : 'Activer la voix'}>{voiceOn ? '🔊' : '🔇'}</button>
      </div>

      {/* Fil */}
      <div ref={scrollRef}
        onScroll={e => { const el = e.currentTarget; atBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80 }}
        className="flex-1 overflow-y-auto space-y-3 py-2 px-1">
        {turns.map(t => t.role === 'model' ? (
          <div key={t.id} className="max-w-[88%] mr-auto">
            <div className="p-3 rounded-2xl rounded-bl-md bg-white border border-rule shadow-sm text-[15px] text-gray-900">
              {t.en}
              {t.showFr && t.fr && <div className="mt-2 pt-2 border-t border-rule text-sm text-muted italic">🇫🇷 {t.fr}</div>}
            </div>
            <div className="flex gap-2 mt-1">
              <button onClick={() => { silence(); say([{ text: t.en, lang: 'en-GB' }], { force: true }) }}
                className="text-xs px-3 py-1.5 rounded-full bg-primary-50 text-primary-900 font-semibold">🔊 Réécouter</button>
              {t.fr && (
                <button onClick={() => toggleFr(t)}
                  className={`text-xs px-3 py-1.5 rounded-full font-semibold ${t.showFr ? 'bg-primary-700 text-white' : 'bg-primary-50 text-primary-900'}`}>🇫🇷 Traduire</button>
              )}
            </div>
          </div>
        ) : (
          <div key={t.id} className="max-w-[88%] ml-auto">
            <div className="p-3 rounded-2xl rounded-br-md bg-primary-700 text-white text-[15px]">{t.en}</div>
            <div className="flex justify-end items-center gap-2 mt-1 min-h-[30px]">
              {t.fb?.state === 'checking' && <span className="text-[11px] text-muted">…</span>}
              {t.fb?.state === 'ready' && t.fb.data?.ok && <span className="text-xs px-2 py-1 rounded-full bg-emerald-50 text-emerald-700 font-semibold">✓ Bien dit</span>}
              {t.fb?.state === 'ready' && t.fb.data && !t.fb.data.ok && (
                <button onClick={() => openCorrection(t)}
                  className={`text-xs px-3 py-1.5 rounded-full font-bold border ${t.fb.open ? 'bg-white text-accent-700 border-accent-500/40' : 'bg-accent-500 text-white border-accent-500 shadow-soft'}`}>
                  {t.fb.open ? '✕ Fermer' : '✏️ 1 correction'}
                </button>
              )}
            </div>

            {t.fb?.state === 'ready' && t.fb.open && t.fb.data && (
              <div className="mt-1 rounded-2xl border-2 border-accent-500/50 bg-accent-50 p-3 space-y-2 text-sm text-gray-900">
                <div className="line-through text-muted">{t.fb.data.original}</div>
                <div className="text-base font-bold text-emerald-800">✅ {t.fb.data.betterEn}</div>
                {t.fb.data.betterFr && <div className="text-xs text-muted italic">🇫🇷 {t.fb.data.betterFr}</div>}
                {t.fb.data.explanationFr && <div className="text-[13px]">💡 {t.fb.data.explanationFr}</div>}
                <div className="flex gap-2 pt-1">
                  <button onClick={() => { silence(); say([{ text: t.fb!.data!.betterEn, lang: 'en-GB' }], { force: true }) }}
                    className="flex-1 py-2.5 rounded-xl bg-white border border-rule font-semibold">🔊 Écouter</button>
                  <button onClick={() => repeatCorrection(t)} disabled={t.repeat?.state === 'listening' || status === 'listening'}
                    className={`flex-1 py-2.5 rounded-xl font-semibold text-white ${t.repeat?.state === 'listening' ? 'bg-warn animate-pulse' : 'bg-primary-700'}`}>
                    {t.repeat?.state === 'listening' ? '🎤 Parle…' : '🎤 Répéter'}
                  </button>
                </div>
                {t.repeat?.state === 'done' && (
                  <div className={`text-center font-bold ${(t.repeat.score || 0) >= PASS_SCORE ? 'text-ok' : 'text-accent-700'}`}>
                    {(t.repeat.score || 0) >= PASS_SCORE ? `🎉 Bravo ! ${t.repeat.score} %` : t.repeat.heard ? `💪 ${t.repeat.score} % — réessaie` : '🎤 Rien entendu — réessaie'}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}

        {status === 'thinking' && <div className="text-sm text-muted italic px-2">Dodo réfléchit…</div>}
        {interim && <div className="max-w-[88%] ml-auto p-3 rounded-2xl bg-primary-100 text-primary-900 italic">{interim}</div>}

        {help && (
          <div className="rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-emerald-800">💡 Tu peux dire :</span>
              <button onClick={() => setHelp(null)} className="text-xs text-muted px-2" aria-label="Fermer l'aide">✕</button>
            </div>
            {help.state === 'loading' && <div className="text-sm text-muted">Je cherche des idées…</div>}
            {help.state === 'ready' && help.items?.map((s, i) => (
              <button key={i} onClick={() => { silence(); say([{ text: s.en, lang: 'en-GB' }, { text: s.fr, lang: 'fr-FR' }], { force: true }) }}
                className="w-full text-left p-3 rounded-xl bg-white border border-emerald-200 active:scale-[0.98] transition">
                <div className="font-semibold text-gray-900">🔊 {s.en}</div>
                {s.fr && <div className="text-xs text-muted italic mt-0.5">🇫🇷 {s.fr}</div>}
              </button>
            ))}
          </div>
        )}

        {error && (
          <div className="text-sm text-warn bg-red-50 rounded-xl p-3 flex items-center justify-between gap-2">
            <span>{error}</span>
            {canRetry && <button onClick={retryLast} className="shrink-0 px-3 py-1.5 rounded-full bg-warn text-white text-xs font-semibold">Renvoyer</button>}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="pt-2 border-t border-rule space-y-2">
        {keyboard && (
          <div className="flex gap-2">
            <input value={draft} onChange={e => setDraft(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); submitDraft() } }}
              placeholder="Écris en anglais…" aria-label="Ta réponse écrite"
              className="flex-1 px-4 py-3 border border-rule rounded-full text-[15px]" />
            <button onClick={submitDraft} disabled={!draft.trim() || status === 'thinking'}
              className="px-4 rounded-full bg-primary-700 text-white font-semibold disabled:opacity-40">Envoyer</button>
          </div>
        )}
        <div className="flex items-center justify-between gap-2">
          <button onClick={askHelp} disabled={status === 'thinking' || status === 'listening' || turns.length === 0}
            className="h-12 px-4 rounded-full bg-emerald-100 text-emerald-800 font-semibold text-sm disabled:opacity-40">💡 Aide-moi</button>
          <button
            disabled={status === 'thinking' || turns.length === 0}
            onContextMenu={e => e.preventDefault()}
            onPointerDown={e => {
              e.preventDefault()
              try { e.currentTarget.setPointerCapture(e.pointerId) } catch {}
              if (micRef.current) { stopMic(false); pressRef.current = null; return }   // 2e toucher = envoyer
              pressRef.current = Date.now()
              startMic()
            }}
            onPointerUp={() => {
              const t0 = pressRef.current
              pressRef.current = null
              const m = micRef.current
              if (t0 === null || !m) return
              if (Date.now() - t0 >= HOLD_MS) stopMic(false)                       // maintenu puis lâché = envoyer
              else { m.holding = false; armTimer(NO_SPEECH_MS) }                   // simple toucher = écoute libre
            }}
            onPointerCancel={() => { const m = micRef.current; pressRef.current = null; if (m) { m.holding = false; armTimer(SILENCE_MS) } }}
            style={{ touchAction: 'none', WebkitUserSelect: 'none', userSelect: 'none', WebkitTouchCallout: 'none' } as React.CSSProperties}
            className={`w-20 h-20 rounded-full text-white text-3xl shadow-lg disabled:opacity-40 select-none ${status === 'listening' ? 'bg-warn scale-110 animate-pulse' : 'bg-primary-700'} ${status === 'idle' ? 'animate-breath' : ''}`}
            aria-label={status === 'listening' ? 'Lâche pour envoyer' : 'Maintiens pour parler'}>
            {status === 'listening' ? '🎙️' : '🎤'}
          </button>
          {status === 'listening' ? (
            <button onClick={() => stopMic(true)} className="h-12 px-4 rounded-full bg-white border border-rule text-sm font-semibold">Annuler</button>
          ) : (
            <button onClick={() => setKeyboard(k => !k)}
              className={`h-12 w-12 rounded-full text-lg ${keyboard ? 'bg-primary-700 text-white' : 'bg-white border border-rule'}`}
              aria-label={keyboard ? 'Masquer le clavier' : 'Écrire au clavier'}>⌨️</button>
          )}
        </div>
        <div className="text-center text-[11px] text-muted">
          {status === 'listening' ? 'Je t\'écoute… Lâche le bouton quand tu as fini' : 'Garde ton doigt sur 🎤 pendant que tu parles, puis lâche'}
        </div>
      </div>

      {/* Bilan de fin */}
      {recap && view === 'chat' && (
        <div className="absolute inset-0 z-10 bg-black/40 flex items-end justify-center p-3">
          <div className="w-full max-w-md max-h-full overflow-y-auto bg-white rounded-3xl p-5 space-y-4 shadow-xl">
            <div className="flex items-center gap-3">
              <Mascot pose="champion" size={64} animation="celebrate" />
              <div>
                <div className="text-lg font-bold text-primary-900">Bravo !</div>
                <div className="text-sm text-muted">
                  {turns.filter(t => t.role === 'user').length} phrases dites · {turns.filter(t => t.role === 'user' && t.fb?.data?.ok).length} ✓
                </div>
              </div>
            </div>
            {recap.items.length ? recapPanel('Dodo te propose de revoir :') : <div className="text-sm text-ok font-semibold">✅ Rien à revoir, toutes tes phrases étaient bien !</div>}
            <div className="flex gap-2">
              <button onClick={() => { setRecap(null); startChat(scene, learned) }} className="flex-1 py-3 rounded-xl bg-white border border-rule font-semibold">🔁 Rejouer</button>
              <button onClick={goHome} className="flex-1 py-3 rounded-xl bg-primary-700 text-white font-bold">🏠 Accueil</button>
            </div>
          </div>
        </div>
      )}

      {/* Visite guidée */}
      {tourStep !== null && (
        <div className="absolute inset-0 z-20 bg-black/40 flex items-end sm:items-center justify-center p-3">
          <div className="w-full max-w-md bg-white rounded-3xl p-5 space-y-4 shadow-xl">
            <div className="flex items-center gap-3">
              <Mascot pose="happy" size={56} animation="wave" />
              <div className="text-xs font-bold text-muted">{tourStep + 1} / {TOUR.length}</div>
            </div>
            <div className="text-5xl text-center" aria-hidden>{TOUR[tourStep].emoji}</div>
            <div className="text-lg font-bold text-primary-900 text-center">{TOUR[tourStep].title}</div>
            <div className="flex gap-2">
              <button onClick={() => { silence(); say([{ text: TOUR[tourStep].say, lang: 'fr-FR' }], { force: true }) }}
                className="w-14 h-14 rounded-2xl bg-primary-50 text-2xl" aria-label="Réécouter">🔊</button>
              <button onClick={tourNext} className="flex-1 h-14 rounded-2xl bg-primary-700 text-white font-bold text-lg">
                {tourStep + 1 < TOUR.length ? 'Suivant ›' : 'C\'est parti !'}
              </button>
            </div>
          </div>
        </div>
      )}
    </Container>
  )
}
