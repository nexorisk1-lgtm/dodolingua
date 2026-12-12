'use client'

/**
 * v10.3 — Tuteur vocal Dodo (micro par enregistrement + transcription serveur, visite « projecteur », mode appel).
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
import { createPortal } from 'react-dom'
import { Container } from '@/components/ui/Container'
import { Mascot } from '@/components/Mascot'
import { createClient } from '@/lib/supabase/client'
import { speak, stopSpeaking, recognizeSpeech, speechSimilarity, unlockSpeech } from '@/components/games/utils'
import { VoiceRecorder, recorderSupported, transcribe } from '@/lib/voice-recorder'
import { FREE_SCENES, TUTOR_THEMES, type TutorScene, type TutorTheme } from '@/lib/tutor'
import { TutorTour, type TourStep } from '@/components/coach/TutorTour'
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
  repeat?: { state: 'listening' | 'checking' | 'done'; score?: number; heard?: string }
}

interface Phrase { en: string; fr: string }
interface ReviewItem { key: string; original: string; corrected: string; fr: string; rule?: string; reason?: string }

declare global {
  interface Window { webkitSpeechRecognition?: any; SpeechRecognition?: any }
}

const SILENCE_MS = 3500        // silence toléré avant l'envoi automatique
const PASS_SCORE = 75
const TOUR_KEY = 'dodo_tutor_tour_v3'
const RATE_KEY = 'dodo_tutor_rate'
const HOLD_MS = 450          // au-delà : mode « maintenir puis lâcher »

const STATUS_UI: Record<Status, { label: string; cls: string; pose: 'idle' | 'happy' | 'study' | 'listen' }> = {
  idle:      { label: 'À toi de parler', cls: 'bg-emerald-100 text-emerald-800', pose: 'idle' },
  listening: { label: 'Je t\'écoute…',     cls: 'bg-blue-100 text-blue-800 animate-pulse', pose: 'listen' },
  thinking:  { label: 'Dodo réfléchit…',  cls: 'bg-amber-100 text-amber-800', pose: 'study' },
  speaking:  { label: 'Dodo parle',        cls: 'bg-primary-100 text-primary-900', pose: 'happy' },
}

const TOUR: TourStep[] = [
  { target: 'mic', title: 'Pour parler : garde ton doigt ici',
    say: 'Pour parler, appuie ici, sur le gros micro, et garde ton doigt dessus. Parle en anglais. Quand tu as fini, lâche.' },
  { target: 'replay', title: 'Pour réécouter Dodo', say: 'Ici, tu réécoutes ce que Dodo a dit.' },
  { target: 'translate', title: 'Pour comprendre en français', say: 'Ici, Dodo te dit sa phrase en français.' },
  { target: 'help', title: 'Si tu ne sais pas quoi dire', say: 'Si tu ne sais pas quoi répondre, touche ici. Dodo te propose deux phrases à dire.' },
  { target: 'keyboard', title: 'Pour écrire', say: 'Si tu préfères écrire, touche le clavier.' },
  { target: 'speed', title: 'Dodo parle trop vite ?', say: 'Si Dodo parle trop vite, touche la tortue. Il parlera plus lentement.' },
  { target: 'voice', title: 'Couper la voix', say: 'Ici, tu coupes ou tu remets la voix de Dodo.' },
  { target: 'question', title: 'Revoir les explications', say: 'Le point d\'interrogation, c\'est pour réécouter toutes ces explications quand tu veux.' },
  { target: 'finish', title: 'Pour terminer', say: 'Quand tu as fini, touche le drapeau. Dodo te dit ce qu\'il faut revoir.' },
  { target: 'back', title: 'Pour revenir', say: 'Et la flèche, c\'est pour revenir en arrière.' },
]

const HOME_TOUR: TourStep[] = [
  { target: 'h-libre', title: 'Discuter', say: 'Pour discuter librement avec Dodo, touche ici.' },
  { target: 'h-surprise', title: 'Surprends-moi', say: 'Pour que Dodo te fasse une surprise, touche ici.' },
  { target: 'h-presenter', title: 'Se présenter', say: 'Pour apprendre à dire bonjour et parler de toi, touche ici.' },
  { target: 'h-restaurant', title: 'Au restaurant', say: 'Pour apprendre à commander et payer au restaurant, touche ici.' },
  { target: 'h-voyage', title: 'En voyage', say: 'Pour te débrouiller en voyage, à l\'aéroport ou à l\'hôtel, touche ici.' },
  { target: 'h-courses', title: 'Les courses', say: 'Pour faire les courses et demander les prix, touche ici.' },
  { target: 'h-sante', title: 'La santé', say: 'Pour aller chez le médecin ou à la pharmacie, touche ici.' },
  { target: 'h-travail', title: 'Au travail', say: 'Pour parler anglais au travail, touche ici.' },
  { target: 'h-quotidien', title: 'La vie de tous les jours', say: 'Pour parler de ta journée et de la météo, touche ici.' },
  { target: 'h-guide', title: 'Réécouter', say: 'Et ici, tu peux réécouter ces explications quand tu veux.' },
]
const HOME_TOUR_KEY = 'dodo_home_tour_v1'
const READER_KEY = 'dodo_reading_mode'

/** Score 0-100 → 0 à 3 étoiles (plus parlant qu'un pourcentage pour un enfant). */
const stars = (score?: number) => (score || 0) >= 90 ? 3 : (score || 0) >= 75 ? 2 : (score || 0) >= 45 ? 1 : 0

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
  const [tourSteps, setTourSteps] = useState<TourStep[]>(TOUR)
  const [tourKey, setTourKey] = useState(TOUR_KEY)
  const tourTokenRef = useRef(0)
  // Parcours : 'lecteur' (sait lire) ou 'oral' (tout à l'écoute). null = pas encore demandé.
  const [reader, setReader] = useState<'lecteur' | 'oral' | null | undefined>(undefined)
  const [micHelp, setMicHelp] = useState<null | 'denied' | 'nomic'>(null)
  const [level, setLevel] = useState(0)
  const [slow, setSlow] = useState(false)
  useEffect(() => { try { setSlow(localStorage.getItem(RATE_KEY) === 'slow') } catch {} }, [])
  useEffect(() => {
    let local: string | null = null
    try { local = localStorage.getItem(READER_KEY) } catch {}
    if (local === 'lecteur' || local === 'oral') { setReader(local); return }
    ;(async () => {
      try {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) { setReader(null); return }
        const { data } = await supabase.from('user_preferences').select('reading_mode').eq('user_id', user.id).maybeSingle()
        const v = (data as any)?.reading_mode
        setReader(v === 'lecteur' || v === 'oral' ? v : null)
      } catch { setReader(null) }
    })()
  }, [])

  // Atelier « Apprendre les phrases »
  const [phrases, setPhrases] = useState<DrillItem[] | null>(null)
  const [drillIdx, setDrillIdx] = useState(0)
  const [drillTry, setDrillTry] = useState<{ state: 'listening' | 'checking' | 'done'; score?: number; heard?: string } | null>(null)
  const [drillScores, setDrillScores] = useState<number[]>([])
  const drillFailsRef = useRef(0)
  const [learned, setLearned] = useState<string[]>([])
  // Bilan + ajout aux révisions (proposé, l'élève accepte ou non)
  const [recap, setRecap] = useState<{ items: ReviewItem[]; picked: string[]; state: 'ask' | 'saving' | 'saved' | 'declined' | 'error' } | null>(null)
  const pressRef = useRef<number | null>(null)

  const turnsRef = useRef<Turn[]>([])
  turnsRef.current = turns
  const speakTokenRef = useRef(0)
  const scrollRef = useRef<HTMLDivElement>(null)
  const atBottomRef = useRef(true)

  // Micro : enregistrement audio + transcription serveur (fiable iPhone / Android / ordinateur)
  const micRef = useRef<VoiceRecorder | null>(null)
  const drillRecRef = useRef<VoiceRecorder | null>(null)
  const drillBusyRef = useRef(false)
  const lastCancelRef = useRef(0)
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
          rate: seg.lang === 'en-GB' && slow ? 0.75 : 1,
          onend: () => { if (!ended) { ended = true; window.clearTimeout(guard); window.setTimeout(next, 150) } },
        })
      }
      // iPhone avale une phrase lancée juste après une annulation : petite pause
      const sinceCancel = Date.now() - lastCancelRef.current
      if (sinceCancel < 150) window.setTimeout(next, 150 - sinceCancel)
      else next()
    })
  }, [voiceOn, slow])

  const silence = useCallback(() => {
    speakTokenRef.current++
    lastCancelRef.current = Date.now()
    stopSpeaking()
    setStatus(s => (s === 'speaking' ? 'idle' : s))
  }, [])

  useEffect(() => () => {
    silence()
    micRef.current?.stop(true)
    drillRecRef.current?.stop(true)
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

  /** Affiche ET dit l'erreur, avec l'action à faire (parcours non-lecteur). */
  function fail(msg: string, retry = false) {
    setError(msg)
    say([{ text: msg, lang: 'fr-FR' }, ...(retry ? [{ text: 'Touche la flèche ronde pour réessayer.', lang: 'fr-FR' as const }] : [])], { force: true })
  }

  function patchTurn(id: string, patch: Partial<Turn> | ((t: Turn) => Partial<Turn>)) {
    setTurns(prev => prev.map(t => (t.id === id ? { ...t, ...(typeof patch === 'function' ? patch(t) : patch) } : t)))
  }

  // ---------- Navigation ----------

  function goHome() {
    silence(); stopAllRecording()
    setView('home'); setTheme(null); setScene(null); setTurns([]); setHelp(null); setError(null); setRecap(null)
  }

  function openTheme(t: TutorTheme) {
    silence()
    setTheme(t); setView('theme')
    let seen = false
    try { seen = localStorage.getItem('dodo_theme_tour_v1') === '1' } catch {}
    if (reader === 'oral' && !seen) {
      window.setTimeout(() => runTour(t.scenes.map(x => ({ target: `s-${x.id}`, title: x.label, say: `${x.say} Touche ici.` })), 'dodo_theme_tour_v1'), 350)
      return
    }
    say([{ text: `${t.say} ${t.scenes.map(x => x.say).join(' ')} Choisis une image.`, lang: 'fr-FR' }])
  }

  function openScene(s: TutorScene) {
    silence()
    if (s.drill === false) { startChat(s, []); return }
    setScene(s); setView('scene'); setLearned([])
    let seen = false
    try { seen = localStorage.getItem('dodo_scene_tour_v1') === '1' } catch {}
    if (reader === 'oral' && !seen) {
      window.setTimeout(() => runTour([
        { target: 'learn', title: 'Apprendre', say: 'Pour apprendre les mots et les phrases, touche ici, le bouton vert.' },
        { target: 'play', title: 'Jouer', say: 'Pour jouer la scène avec Dodo, touche ici, le bouton bleu.' },
      ], 'dodo_scene_tour_v1'), 350)
      return
    }
    say([{ text: `${s.say} Pour apprendre les mots, touche le bouton vert, avec la tête qui parle. Pour jouer la scène avec Dodo, touche le bouton bleu, avec le masque.`, lang: 'fr-FR' }])
  }

  // ---------- Conversation ----------

  async function startChat(s: TutorScene, learnedList: string[]) {
    unlockSpeech()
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
      await say([{ text: t.en, lang: 'en-GB' }, ...(reader === 'oral' && t.fr ? [{ text: t.fr, lang: 'fr-FR' as const }] : [])])
      // Visite guidée (une seule fois), une fois que les boutons sont visibles
      let tourDone = true
      try { tourDone = localStorage.getItem(TOUR_KEY) === '1' } catch {}
      if (!tourDone) startTour()
    } catch (e: any) {
      fail(e.message); setStatus('idle')
    }
  }

  /** Lance une visite guidée ; elle avance seule après chaque explication. */
  function runTour(all: TourStep[], key: string) {
    silence()
    const steps = all.filter(st => typeof document !== 'undefined' && document.querySelector(`[data-tour="${st.target}"]`))
    if (!steps.length) return
    setTourSteps(steps); setTourKey(key)
    tourGoWith(steps, key, 0)
  }

  function startTour(full = false) {
    // Lecteur : l'essentiel (3 étapes + ❓) ; non-lecteur : tous les boutons
    const essentials = ['mic', 'help', 'finish', 'question']
    runTour(full || reader === 'oral' ? TOUR : TOUR.filter(t => essentials.includes(t.target)), TOUR_KEY)
  }

  function tourGoWith(steps: TourStep[], key: string, i: number | null) {
    const token = ++tourTokenRef.current
    silence()
    if (i === null || i >= steps.length) {
      setTourStep(null)
      try { localStorage.setItem(key, '1') } catch {}
      return
    }
    setTourStep(i)
    say([{ text: steps[i].say, lang: 'fr-FR' }], { force: true }).then(done => {
      // Passe tout seul à l'étape suivante (personne n'a besoin de lire « Suivant »)
      if (done && tourTokenRef.current === token) {
        window.setTimeout(() => { if (tourTokenRef.current === token) tourGoWith(steps, key, i + 1) }, 900)
      }
    })
  }

  function tourGo(i: number | null) { tourGoWith(tourSteps, tourKey, i) }

  async function chooseReader(v: 'lecteur' | 'oral') {
    unlockSpeech()
    setReader(v)
    try { localStorage.setItem(READER_KEY, v) } catch {}
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (user) await supabase.from('user_preferences').update({ reading_mode: v } as any).eq('user_id', user.id)
    } catch {}
    await say([{ text: v === 'oral' ? 'D\'accord ! Je vais tout te dire à voix haute.' : 'Très bien !', lang: 'fr-FR' }], { force: true })
    let done = false
    try { done = localStorage.getItem(HOME_TOUR_KEY) === '1' } catch {}
    if (!done) window.setTimeout(() => runTour(HOME_TOUR, HOME_TOUR_KEY), 300)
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
      const done = await say([{ text: t.en, lang: 'en-GB' }, ...(reader === 'oral' && t.fr ? [{ text: t.fr, lang: 'fr-FR' as const }] : [])])
      if (done && reader === 'oral') {
        const mine = turnsRef.current.find(x => x.id === userTurn.id)
        const hint = mine?.fb?.state === 'ready' && mine.fb.data && !mine.fb.data.ok ? 'Petite correction : touche le crayon orange. ' : ''
        await say([{ text: `${hint}À toi !`, lang: 'fr-FR' }])
      }
    } catch (e: any) {
      fail(e.message, true); setStatus(s => (s === 'thinking' ? 'idle' : s))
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
      await say([{ text: 'Tu peux dire par exemple :', lang: 'fr-FR' },
        ...data.suggestions.flatMap((s: Phrase) => [{ text: s.en, lang: 'en-GB' as const }, ...(reader === 'oral' && s.fr ? [{ text: s.fr, lang: 'fr-FR' as const }] : [])]),
        { text: 'Touche une phrase pour la réécouter, puis répète-la au micro.', lang: 'fr-FR' }])
    } catch (e: any) {
      setHelp({ state: 'error' }); fail(e.message)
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

  /** Enregistre une courte réponse (arrêt auto au silence) et la compare à la phrase attendue. */
  async function recordAndScore(expected: string, onChecking?: () => void): Promise<{ score: number; heard: string } | null> {
    unlockSpeech()
    silence()
    if (!recorderSupported()) {
      const r = await recognizeSpeech(expected, 'en-GB')
      if (r.unsupported) { fail('Le micro n\'est pas disponible sur ce navigateur.'); return null }
      return { score: Math.round((r.similarity || 0) * 100), heard: r.transcript }
    }
    const rec = new VoiceRecorder({ silenceMs: 1300, noSpeechMs: 7000, maxMs: 15000, onLevel: setLevel })
    drillRecRef.current = rec
    try { await rec.start() } catch (err: any) {
      drillRecRef.current = null
      showMicHelp(err?.name === 'NotFoundError' ? 'nomic' : 'denied')
      return null
    }
    const res = await rec.done
    if (drillRecRef.current === rec) drillRecRef.current = null
    if (res.cancelled) return null
    if (!res.blob || !res.hadSpeech) return { score: 0, heard: '' }
    onChecking?.()
    try {
      const heard = await transcribe(res.blob)
      return { score: Math.round(speechSimilarity(heard, expected) * 100), heard }
    } catch (e: any) {
      fail(e.message); return null
    }
  }

  async function repeatCorrection(turn: Turn) {
    const target = turn.fb?.data?.betterEn
    if (!target || micRef.current) return
    if (drillRecRef.current) { drillRecRef.current.stop(); return }   // 2e toucher = j'ai fini
    if (drillBusyRef.current) return
    drillBusyRef.current = true
    patchTurn(turn.id, { repeat: { state: 'listening' } })
    let r: { score: number; heard: string } | null = null
    try { r = await recordAndScore(target, () => patchTurn(turn.id, { repeat: { state: 'checking' } })) } finally { drillBusyRef.current = false }
    if (!r) { patchTurn(turn.id, { repeat: undefined }); return }
    patchTurn(turn.id, { repeat: { state: 'done', score: r.score, heard: r.heard } })
    await say([{ text: r.score >= PASS_SCORE ? 'Bravo, c\'est très bien !' : r.heard ? 'Presque ! Écoute et réessaie.' : 'Je n\'ai rien entendu. Réessaie.', lang: 'fr-FR' }], { force: true })
  }

  async function toggleFr(turn: Turn) {
    const show = !turn.showFr
    patchTurn(turn.id, { showFr: show })
    if (show && turn.fr) { silence(); await say([{ text: turn.fr, lang: 'fr-FR' }], { force: true }) }
  }

  // ---------- Micro du chat : maintenir puis lâcher (ou toucher = arrêt au silence) ----------

  function startMic() {
    if (status === 'thinking' || micRef.current || sendingRef.current || drillRecRef.current) return
    unlockSpeech()
    silence()
    setError(null); setHelp(null)
    if (!recorderSupported()) {
      setKeyboard(true)
      fail('Le micro n\'est pas disponible ici. Tu peux écrire ta réponse.')
      return
    }
    const rec = new VoiceRecorder({ silenceMs: null, noSpeechMs: 12000, maxMs: 60000, onLevel: setLevel })
    micRef.current = rec
    setStatus('listening')
    rec.start().catch((err: any) => {
      if (micRef.current === rec) micRef.current = null
      setStatus('idle')
      showMicHelp(err?.name === 'NotFoundError' || err?.name === 'OverconstrainedError' ? 'nomic' : 'denied')
    })
    rec.done.then(async res => {
      if (micRef.current === rec) micRef.current = null
      setLevel(0)
      if (res.cancelled) { setStatus(st => (st === 'listening' ? 'idle' : st)); return }
      if (!res.blob || !res.hadSpeech) {
        setStatus('idle')
        fail('Je n\'ai rien entendu. Garde ton doigt sur le micro pendant que tu parles.')
        return
      }
      setStatus('thinking'); setInterim('…')
      try {
        const text = await transcribe(res.blob)
        setInterim('')
        if (!text) { setStatus('idle'); fail('Je n\'ai pas compris. Parle un peu plus fort, et réessaie.'); return }
        setStatus('idle')
        sendUser(text)
      } catch (e: any) {
        setInterim(''); setStatus('idle'); fail(e.message)
      }
    })
  }

  function showMicHelp(kind: 'denied' | 'nomic') {
    setMicHelp(kind)
    say([{ text: kind === 'nomic'
      ? 'Je ne trouve pas de micro sur cet appareil. Tu peux écrire ta réponse avec le clavier.'
      : 'Je n\'arrive pas à utiliser le micro. Si tu as ouvert DodoLingua depuis une autre application, ouvre-le plutôt dans Safari ou Chrome. Sinon, montre cet écran à quelqu\'un qui sait lire : il pourra t\'aider. Ensuite, touche le bouton vert.',
      lang: 'fr-FR' }], { force: true })
  }

  function stopMic(cancel: boolean) {
    micRef.current?.stop(cancel)
  }

  function stopAllRecording() {
    micRef.current?.stop(true)
    drillRecRef.current?.stop(true)
  }

  function submitDraft() {
    const t = draft.trim()
    if (!t || status === 'thinking' || status === 'listening' || sendingRef.current) return
    setDraft('')
    sendUser(t)
  }

  // ---------- Bilan de fin + révisions ----------

  async function finishChat() {
    silence(); stopAllRecording()
    const userTurns = turnsRef.current.filter(t => t.role === 'user')
    if (!userTurns.length) { say([{ text: 'Dis d\'abord une phrase à Dodo.', lang: 'fr-FR' }], { force: true }); return }
    if (turnsRef.current.some(t => t.fb?.state === 'checking') || status === 'thinking') {
      say([{ text: 'Attends, je vérifie tes phrases.', lang: 'fr-FR' }], { force: true }); return
    }
    const items: ReviewItem[] = userTurns
      .filter(t => t.fb?.state === 'ready' && t.fb.data && !t.fb.data.ok)
      .map(t => ({ key: t.id, original: t.fb!.data!.original, corrected: t.fb!.data!.betterEn, fr: t.fb!.data!.betterFr, rule: t.fb!.data!.ruleFr, reason: t.fb!.data!.explanationFr }))
    const good = userTurns.filter(t => t.fb?.state === 'ready' && t.fb.data?.ok).length
    setRecap({ items, picked: items.map(i => i.key), state: items.length ? 'ask' : 'declined' })
    await say([
      { text: userTurns.length ? `Bravo ! Tu as dit ${userTurns.length} phrases en anglais. ${good} étaient très bien.` : 'À bientôt !', lang: 'fr-FR' },
      ...(items.length ? [{ text: `Je te propose de réentraîner ${items.length} phrase${items.length > 1 ? 's' : ''}. Pour les garder, touche le pouce en haut. Sinon, le pouce en bas.`, lang: 'fr-FR' as const }]
        : [{ text: 'Pour rejouer, touche les flèches. Pour revenir au début, touche la maison.', lang: 'fr-FR' as const }]),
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
      say([{ text: 'C\'est noté ! Tu les retrouveras dans tes révisions.', lang: 'fr-FR' }, { text: view === 'drill' ? 'Pour jouer la scène, touche le masque. Pour recommencer, touche les flèches.' : 'Pour rejouer, touche les flèches. Pour revenir au début, touche la maison.', lang: 'fr-FR' }], { force: true })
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
          {recap.state === 'ask' && reader !== 'oral' && (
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
          <button onClick={() => { setRecap({ ...recap, state: 'declined' }); say([{ text: view === 'drill' ? 'D\'accord. Pour jouer la scène, touche le masque.' : 'D\'accord. Pour rejouer, touche les flèches. Pour revenir au début, touche la maison.', lang: 'fr-FR' }], { force: true }) }}
            className="flex-1 py-3 rounded-xl bg-white border border-rule font-semibold flex flex-col items-center" aria-label="Non, ne pas garder"><span className="text-3xl">👎</span><span className="text-xs">Non merci</span></button>
          <button onClick={saveRecap} className="flex-[2] py-3 rounded-xl bg-primary-700 text-white font-bold flex flex-col items-center" aria-label="Oui, je veux les réentraîner"><span className="text-3xl">👍</span><span className="text-xs">Je veux les réentraîner</span></button>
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
      await say([{ text: 'Écoute, puis touche le micro et répète.', lang: 'fr-FR' }, { text: curated[0].fr, lang: 'fr-FR' }, { text: curated[0].en, lang: 'en-GB' }])
      return
    }
    setPhrases(null)
    try {
      const data = await callTutor({ action: 'phrases', messages: [] })
      const items: DrillItem[] = data.phrases.map((x: Phrase) => ({ ...x, kind: 'phrase' as const }))
      setPhrases(items)
      await say([{ text: 'Écoute, puis touche le micro et répète.', lang: 'fr-FR' }, { text: items[0].fr, lang: 'fr-FR' }, { text: items[0].en, lang: 'en-GB' }])
    } catch (e: any) {
      fail(e.message, true)
    }
  }

  async function playPhrase(i: number) {
    if (!phrases?.[i]) return
    silence()
    await say([{ text: phrases[i].fr, lang: 'fr-FR' }, { text: phrases[i].en, lang: 'en-GB' }], { force: true })
  }

  async function tryPhrase() {
    if (!phrases) return
    if (drillRecRef.current) { drillRecRef.current.stop(); return }   // 2e toucher = j'ai fini
    if (drillBusyRef.current) return
    drillBusyRef.current = true
    const p = phrases[drillIdx]
    setDrillTry({ state: 'listening' })
    let r: { score: number; heard: string } | null = null
    try { r = await recordAndScore(p.en, () => setDrillTry({ state: 'checking' })) } finally { drillBusyRef.current = false }
    if (!r) { setDrillTry(null); return }
    setDrillTry({ state: 'done', score: r.score, heard: r.heard })
    if (r.score >= PASS_SCORE) {
      await say([{ text: r.score >= 90 ? 'Parfait !' : 'Bravo !', lang: 'fr-FR' }], { force: true })
      window.setTimeout(() => nextPhrase(r.score), 400)
    } else {
      drillFailsRef.current++
      await say([{ text: r.heard ? 'Presque ! Écoute encore une fois.' : 'Je n\'ai rien entendu. Touche le micro et répète.', lang: 'fr-FR' }, { text: p.en, lang: 'en-GB' },
        ...(drillFailsRef.current >= 2 ? [{ text: 'Ce n\'est pas grave. Pour passer à la suite, touche la double flèche.', lang: 'fr-FR' as const }] : [])], { force: true })
    }
  }

  function nextPhrase(score: number) {
    if (!phrases) return
    const scores = [...drillScores]
    scores[drillIdx] = score
    setDrillScores(scores)
    setDrillTry(null)
    drillFailsRef.current = 0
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

  const tourOverlay = tourStep !== null && tourSteps[tourStep] ? (
    <TutorTour steps={tourSteps} index={tourStep} onGo={tourGo}
      onReplay={() => { silence(); say([{ text: tourSteps[tourStep].say, lang: 'fr-FR' }], { force: true }) }} />
  ) : null

  const micHelpPanel = micHelp && (

          <div className="rounded-2xl border-2 border-warn/40 bg-red-50 p-4 space-y-3">
            <div className="flex items-center gap-3">
              <span className="text-4xl" aria-hidden>🎤🚫</span>
              <button onClick={() => showMicHelp(micHelp)} className="w-12 h-12 rounded-full bg-white text-xl shadow" aria-label="Réécouter">🔊</button>
            </div>
            {micHelp === 'denied' ? (
              <ol className="text-sm text-gray-900 space-y-1.5 list-decimal pl-5">
                <li>Ouvert depuis une autre appli (Claude, WhatsApp…) ? Touche <b>⋯</b> ou <b>⤴︎</b> puis <b>« Ouvrir dans Safari »</b>.</li>
                <li>Dans Safari : touche <b>ᴀA</b> (à gauche de l&apos;adresse) → <b>Réglages du site web</b> → <b>Micro</b> → <b>Autoriser</b>.</li>
                <li>Sinon : <b>Réglages</b> de l&apos;iPhone → <b>Safari</b> → <b>Micro</b> → <b>Autoriser</b>.</li>
              </ol>
            ) : (
              <div className="text-sm">Aucun micro trouvé. Tu peux écrire ta réponse avec le clavier ⌨️.</div>
            )}
            <div className="flex gap-2">
              {view === 'chat' && <button onClick={() => { setMicHelp(null); setKeyboard(true) }} className="flex-1 py-3 rounded-xl bg-white border border-rule text-2xl" aria-label="Écrire au clavier">⌨️</button>}
              <button onClick={() => { setMicHelp(null); if (view === 'drill') tryPhrase(); else startMic() }} className="flex-[2] py-3 rounded-xl bg-emerald-500 text-white font-bold text-lg" aria-label="Réessayer le micro">🎤 ↻</button>
            </div>
          </div>
        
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
          <button onClick={() => { const v = reader === 'oral' ? 'lecteur' : 'oral'; setReader(v); try { localStorage.setItem(READER_KEY, v) } catch {}
              ;(async () => { try { const sb = createClient(); const { data: { user } } = await sb.auth.getUser(); if (user) await sb.from('user_preferences').update({ reading_mode: v } as any).eq('user_id', user.id) } catch {} })()
              unlockSpeech(); say([{ text: v === 'oral' ? 'Mode écoute : je te dis tout à voix haute.' : 'Mode lecture.', lang: 'fr-FR' }], { force: true }) }}
            className="w-12 h-12 shrink-0 rounded-full bg-white border-2 border-rule text-2xl" aria-label={reader === 'oral' ? 'Mode écoute (changer)' : 'Mode lecture (changer)'}>{reader === 'oral' ? '👂' : '📖'}</button>
          <button data-tour="h-guide" onClick={() => { unlockSpeech(); runTour(HOME_TOUR, HOME_TOUR_KEY) }}
            className="w-12 h-12 shrink-0 rounded-full bg-primary-700 text-white text-xl shadow-soft animate-breath" aria-label="Écouter les explications">🔊</button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {FREE_SCENES.map(s => (
            <button key={s.id} data-tour={`h-${s.id}`} onClick={() => openScene(s)}
              className={`rounded-2xl p-4 min-h-[100px] flex flex-col items-center justify-center gap-1.5 border-2 shadow-soft active:scale-95 transition
                ${s.id === 'surprise' ? 'border-accent-500 bg-accent-50' : 'border-primary-300 bg-primary-50'}`}>
              <span className="text-4xl" aria-hidden>{s.emoji}</span>
              <span className="text-sm font-bold text-primary-900">{s.label}</span>
            </button>
          ))}
        </div>

        <div className="text-xs font-bold uppercase text-muted pt-1">Apprendre à parler dans une situation</div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {TUTOR_THEMES.map(t => (
            <button key={t.id} data-tour={`h-${t.id}`} onClick={() => openTheme(t)}
              className={`rounded-2xl p-4 min-h-[100px] flex flex-col items-center justify-center gap-1.5 border-2 shadow-soft active:scale-95 transition ${t.color.card} ${t.color.border}`}>
              <span className="text-4xl" aria-hidden>{t.emoji}</span>
              <span className={`text-sm font-bold text-center leading-tight ${t.color.text}`}>{t.label}</span>
            </button>
          ))}
        </div>
        {/* Question « sais-tu lire ? » (une seule fois) */}
        {reader === null && typeof document !== 'undefined' && createPortal(
          <div className="fixed inset-0 z-[55] bg-white flex flex-col items-center justify-center gap-6 p-6">
            <button onClick={() => { unlockSpeech(); say([{ text: 'Bonjour, je suis Dodo ! Est-ce que tu sais lire ? Si tu sais lire, touche le livre. Si tu préfères tout écouter, touche l\'oreille.', lang: 'fr-FR' }], { force: true }) }}
              className="flex flex-col items-center gap-2 animate-breath" aria-label="Écouter la question">
              <Mascot pose="happy" size={140} animation="wave" />
              <span className="text-5xl" aria-hidden>👆🔊</span>
            </button>
            <div className="grid grid-cols-2 gap-4 w-full max-w-sm">
              <button onClick={() => chooseReader('lecteur')}
                className="rounded-3xl border-4 border-primary-300 bg-primary-50 p-5 flex flex-col items-center gap-2 active:scale-95 transition" aria-label="Je sais lire">
                <span className="text-6xl" aria-hidden>📖</span>
                <span className="text-sm font-bold text-primary-900">Je sais lire</span>
              </button>
              <button onClick={() => chooseReader('oral')}
                className="rounded-3xl border-4 border-emerald-300 bg-emerald-50 p-5 flex flex-col items-center gap-2 active:scale-95 transition" aria-label="Je préfère tout écouter">
                <span className="text-6xl" aria-hidden>👂</span>
                <span className="text-sm font-bold text-emerald-900">Tout écouter</span>
              </button>
            </div>
          </div>,
          document.body,
        )}
        {tourOverlay}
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
            <button key={s.id} data-tour={`s-${s.id}`} onClick={() => openScene(s)}
              className={`w-full flex items-center gap-4 rounded-2xl p-4 border-2 bg-white shadow-soft active:scale-[0.98] transition text-left ${theme.color.border}`}>
              <span className="text-4xl" aria-hidden>{s.emoji}</span>
              <span className={`flex-1 font-semibold ${theme.color.text}`}>{s.label}</span>
              <span className={`text-2xl ${theme.color.text}`} aria-hidden>›</span>
            </button>
          ))}
        </div>
        {tourOverlay}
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
        <button data-tour="learn" onClick={startDrill}
          className="w-full rounded-2xl p-5 bg-emerald-500 text-white shadow-soft active:scale-[0.98] transition flex items-center gap-4 text-left">
          <span className="text-4xl" aria-hidden>🗣️</span>
          <span><span className="block text-lg font-bold">Apprendre les mots et les phrases</span><span className="text-sm opacity-90">{SCENE_CONTENT[scene.id] ? `${SCENE_CONTENT[scene.id].filter(x => x.kind === 'word').length} mots + ${SCENE_CONTENT[scene.id].filter(x => x.kind === 'phrase').length} phrases courtes à répéter` : 'Écoute et répète les phrases utiles'}</span></span>
        </button>
        <button data-tour="play" onClick={() => startChat(scene, learned)}
          className="w-full rounded-2xl p-5 bg-primary-700 text-white shadow-soft active:scale-[0.98] transition flex items-center gap-4 text-left">
          <span className="text-4xl" aria-hidden>🎭</span>
          <span><span className="block text-lg font-bold">Jouer la scène</span><span className="text-sm opacity-90">Parle avec Dodo comme en vrai</span></span>
        </button>
        {tourOverlay}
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
          {backBtn(() => { silence(); stopAllRecording(); setView('scene') })}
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

        {micHelpPanel}
        {!phrases && !error && <div className="text-center py-12"><Mascot pose="study" size={110} animation="breathe" /><p className="text-muted mt-2">Dodo prépare tes phrases…</p></div>}
        {error && !phrases && (
          <div className="text-sm text-warn bg-red-50 rounded-xl p-3 flex items-center justify-between gap-2">
            <span>{error}</span><button onClick={startDrill} className="w-12 h-12 rounded-full bg-warn text-white text-xl" aria-label="Réessayer">🔁</button>
          </div>
        )}

        {p && (
          <div className="space-y-4">
            <button onClick={() => playPhrase(drillIdx)}
              className="w-full rounded-3xl bg-white border-2 border-primary-100 shadow-soft p-6 text-center active:scale-[0.99] transition">
              <div className={`inline-block text-sm font-bold px-3 py-1 rounded-full mb-2 ${p.kind === 'word' ? 'bg-emerald-100 text-emerald-800' : 'bg-primary-100 text-primary-900'}`}>{p.kind === 'word' ? '🔤 Mot' : '💬 Phrase'}</div>
              <div className="text-sm font-semibold text-muted mb-1">🇫🇷 {p.fr}</div>
              <div className="text-2xl font-bold text-primary-900 leading-snug">{p.en}</div>
              <div className="mt-3 text-sm text-primary-700 font-semibold">🔊 Touche pour réécouter</div>
            </button>

            <div className="flex flex-col items-center gap-2">
              <button onClick={tryPhrase} disabled={drillTry?.state === 'checking'}
                className={`w-24 h-24 rounded-full text-white text-4xl shadow-lg ${drillTry?.state === 'listening' ? 'bg-warn' : 'bg-primary-700 animate-breath'}`}
                style={{ transform: `scale(${drillTry?.state === 'listening' ? 1 + level * 0.25 : 1})`, transition: 'transform 100ms' }}
                aria-label={drillTry?.state === 'listening' ? 'J\'ai fini' : 'Répéter'}>{drillTry?.state === 'listening' ? '🎙️' : '🎤'}</button>
              <div className="text-sm text-muted">{drillTry?.state === 'listening' ? 'Parle maintenant… (touche encore quand tu as fini)' : drillTry?.state === 'checking' ? 'Je vérifie…' : 'Touche 🎤 et répète'}</div>
            </div>

            {drillTry?.state === 'done' && (
              <div className={`rounded-2xl p-3 text-center font-bold ${(drillTry.score || 0) >= PASS_SCORE ? 'bg-emerald-50 text-ok' : 'bg-accent-50 text-accent-700'}`}>
                {(drillTry.score || 0) >= PASS_SCORE ? `🎉 Bravo ! ${'⭐'.repeat(stars(drillTry.score))}` : drillTry.heard ? `💪 ${'⭐'.repeat(stars(drillTry.score))}${'☆'.repeat(3 - stars(drillTry.score))} — réessaie` : '🎤 Rien entendu — réessaie'}
                {drillTry.heard && (drillTry.score || 0) < PASS_SCORE && <div className="text-xs font-normal text-muted mt-1">J&apos;ai entendu : « {drillTry.heard} »</div>}
              </div>
            )}
            {drillTry?.state !== 'listening' && drillTry?.state !== 'checking' && (
              <div className="flex justify-center"><button onClick={() => nextPhrase(drillTry?.score || 0)} className="w-14 h-14 rounded-full bg-white border border-rule text-2xl shadow-soft" aria-label="Passer à la suite">⏭️</button></div>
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
        {tourOverlay}
      </Container>
    )
  }

  // ----- Conversation -----
  if (!scene) return null
  const ui = STATUS_UI[status]
  const lastTurn = turns[turns.length - 1]
  const canRetry = !!error && lastTurn?.role === 'user' && status === 'idle'
  const sceneTheme = TUTOR_THEMES.find(th => th.scenes.some(x => x.id === scene.id)) || null
  const callBg: Record<string, string> = {
    presenter: 'from-amber-300 to-amber-600', restaurant: 'from-rose-300 to-rose-600', voyage: 'from-sky-300 to-sky-600',
    courses: 'from-lime-300 to-lime-700', sante: 'from-teal-300 to-teal-600', travail: 'from-indigo-300 to-indigo-700',
    quotidien: 'from-violet-300 to-violet-600',
  }
  const firstModelId = turns.find(t => t.role === 'model')?.id

  return (
    <Container className="relative flex flex-col h-[calc(100dvh-146px-env(safe-area-inset-top)-env(safe-area-inset-bottom))] overflow-hidden">
      {/* Barre d'outils */}
      <div className="flex items-center gap-2 pt-1 pb-2">
        <div data-tour="back">{backBtn(() => { silence(); stopAllRecording(); setTurns([]); setView(scene.drill === false ? 'home' : 'scene') })}</div>
        <div className="flex-1 min-w-0 text-sm font-bold text-primary-900 truncate">{scene.emoji} {scene.label}</div>
        <button onClick={() => startTour(true)}
          data-tour="question" className="w-10 h-10 rounded-full bg-white border border-rule text-lg" aria-label="Comment ça marche ?">❓</button>
        <button data-tour="speed" onClick={() => { const v = !slow; setSlow(v); try { localStorage.setItem(RATE_KEY, v ? 'slow' : 'normal') } catch {} }}
          className={`w-10 h-10 rounded-full text-lg ${slow ? 'bg-emerald-500 text-white' : 'bg-white border border-rule'}`}
          aria-label={slow ? 'Dodo parle lentement' : 'Faire parler Dodo plus lentement'}>🐢</button>
        <button data-tour="voice" onClick={() => { if (voiceOn) silence(); setVoiceOn(v => !v) }}
          className={`w-10 h-10 rounded-full text-lg ${voiceOn ? 'bg-primary-700 text-white' : 'bg-white border border-rule'}`}
          aria-label={voiceOn ? 'Couper la voix' : 'Activer la voix'}>{voiceOn ? '🔊' : '🔇'}</button>
        <button data-tour="finish" onClick={finishChat} disabled={turns.length < 2 || status === 'thinking' || turns.some(t => t.fb?.state === 'checking')}
          className="h-10 px-3 rounded-full bg-accent-500 text-white text-sm font-bold disabled:opacity-40" aria-label="Terminer la conversation">🏁</button>
      </div>

      {/* « Appel vidéo » avec Dodo */}
      <div className={`relative shrink-0 rounded-3xl overflow-hidden ${keyboard ? 'h-20' : 'h-40 sm:h-48 md:h-56 [@media(max-height:620px)]:h-20'} flex items-center justify-center bg-gradient-to-br ${sceneTheme ? callBg[sceneTheme.id] || 'from-primary-500 to-primary-900' : 'from-primary-500 to-primary-900'}`}>
        {/* Halos qui réagissent à la voix */}
        <div className={`absolute rounded-full bg-white/15 transition-transform duration-150 ${status === 'speaking' ? 'animate-ping' : ''}`}
          style={{ width: 150, height: 150, transform: `scale(${status === 'listening' ? 1 + level * 0.9 : 1})` }} />
        <div className="absolute rounded-full bg-white/20" style={{ width: 120, height: 120, transform: `scale(${status === 'listening' ? 1 + level * 0.5 : 1})`, transition: 'transform 120ms' }} />
        <div className="relative z-10"><Mascot pose={ui.pose} size={keyboard ? 64 : 130} animation={status === 'speaking' ? 'bounce' : status === 'listening' ? 'none' : 'breathe'} /></div>
        <div className="absolute top-2 left-3 text-white/90 text-xs font-bold drop-shadow">Dodo</div>
        <span className={`absolute bottom-2 left-1/2 -translate-x-1/2 text-[11px] px-2.5 py-1 rounded-full font-bold shadow ${ui.cls}`}>
          {status === 'thinking' ? 'Dodo réfléchit…' : ui.label}
        </span>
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
              <button data-tour={t.id === firstModelId ? 'replay' : undefined} onClick={() => { silence(); say([{ text: t.en, lang: 'en-GB' }], { force: true }) }}
                className="text-xs px-3 py-1.5 rounded-full bg-primary-50 text-primary-900 font-semibold">🔊 Réécouter</button>
              {t.fr && (
                <button data-tour={t.id === firstModelId ? 'translate' : undefined} onClick={() => toggleFr(t)}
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
                  <button onClick={() => repeatCorrection(t)} disabled={status === 'listening' || t.repeat?.state === 'checking'}
                    className={`flex-1 py-2.5 rounded-xl font-semibold text-white ${t.repeat?.state === 'listening' ? 'bg-warn animate-pulse' : 'bg-primary-700'}`}>
                    {t.repeat?.state === 'listening' ? '🎤 Parle… (touche = fini)' : t.repeat?.state === 'checking' ? 'Je vérifie…' : '🎤 Répéter'}
                  </button>
                </div>
                {t.repeat?.state === 'done' && (
                  <div className={`text-center font-bold ${(t.repeat.score || 0) >= PASS_SCORE ? 'text-ok' : 'text-accent-700'}`}>
                    {(t.repeat.score || 0) >= PASS_SCORE ? `🎉 Bravo ! ${'⭐'.repeat(stars(t.repeat.score))}` : t.repeat.heard ? `💪 ${'⭐'.repeat(stars(t.repeat.score))}${'☆'.repeat(3 - stars(t.repeat.score))} — réessaie` : '🎤 Rien entendu — réessaie'}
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
              <button onClick={() => setHelp(null)} className="w-11 h-11 rounded-full bg-white text-lg" aria-label="Fermer l'aide">✕</button>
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

        {micHelpPanel}

        {error && (
          <div className="text-sm text-warn bg-red-50 rounded-xl p-3 flex items-center justify-between gap-2">
            <span>{error}</span>
            {canRetry && <button onClick={retryLast} className="shrink-0 w-12 h-12 rounded-full bg-warn text-white text-xl" aria-label="Réessayer">🔁</button>}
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
          <button data-tour="help" onClick={askHelp} disabled={status === 'thinking' || status === 'listening' || turns.length === 0}
            className="h-12 px-4 rounded-full bg-emerald-100 text-emerald-800 font-semibold text-sm disabled:opacity-40">💡 Aide-moi</button>
          <button
            data-tour="mic"
            disabled={status === 'thinking' || turns.length === 0}
            onContextMenu={e => e.preventDefault()}
            onPointerDown={e => {
              if (e.button !== 0) return
              e.preventDefault()
              try { e.currentTarget.setPointerCapture(e.pointerId) } catch {}
              if (drillRecRef.current) return
              if (micRef.current) { stopMic(false); pressRef.current = null; return }   // 2e toucher = envoyer
              pressRef.current = Date.now()
              startMic()
            }}
            onPointerUp={() => {
              const t0 = pressRef.current
              pressRef.current = null
              const rec = micRef.current
              if (t0 === null || !rec) return
              if (Date.now() - t0 >= HOLD_MS && rec.recording) rec.stop()   // maintenu puis lâché = envoyer
              else rec.setSilenceMs(SILENCE_MS)                     // simple toucher = arrêt au silence
            }}
            onPointerCancel={() => { pressRef.current = null; micRef.current?.setSilenceMs(SILENCE_MS) }}
            style={{ touchAction: 'none', WebkitUserSelect: 'none', userSelect: 'none', WebkitTouchCallout: 'none' } as React.CSSProperties}
            className={`w-20 h-20 rounded-full text-white text-3xl shadow-lg disabled:opacity-40 select-none transition-transform ${status === 'listening' ? 'bg-warn' : 'bg-primary-700'} ${status === 'idle' ? 'animate-breath' : ''}`}
            aria-label={status === 'listening' ? 'Lâche pour envoyer' : 'Maintiens pour parler'}>
            <span style={{ display: 'inline-block', transform: `scale(${status === 'listening' ? 1 + level * 0.4 : 1})`, transition: 'transform 100ms' }}>{status === 'listening' ? '🎙️' : '🎤'}</span>
          </button>
          {status === 'listening' ? (
            <button onClick={() => stopMic(true)} className="h-12 w-12 rounded-full bg-white border border-rule text-xl" aria-label="Annuler, ne pas envoyer">🗑️</button>
          ) : (
            <button data-tour="keyboard" onClick={() => setKeyboard(k => !k)}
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
            {recap.items.length ? recapPanel('Dodo te propose de revoir :') : <div className="text-sm text-ok font-semibold">✅ Bravo, toutes tes phrases étaient bien !</div>}
            <div className="flex gap-2">
              <button onClick={() => { setRecap(null); startChat(scene, learned) }} className="flex-1 py-3 rounded-xl bg-white border border-rule font-semibold">🔁 Rejouer</button>
              <button onClick={goHome} className="flex-1 py-3 rounded-xl bg-primary-700 text-white font-bold">🏠 Accueil</button>
            </div>
          </div>
        </div>
      )}

      {/* Visite guidée « projecteur » */}
      {tourOverlay}
    </Container>
  )
}
