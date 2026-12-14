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

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'
import { Container } from '@/components/ui/Container'
import { Mascot } from '@/components/Mascot'
import { Emo } from '@/components/coach/Emo'
import { TalkingFace, preloadFace } from '@/components/coach/TalkingFace'
import { FlagUK, FlagFR, FlagUS, FlagScot, FlagNG } from '@/components/coach/Flag'
import { PARTNERS, partnerSample, getPartner, type Partner, type PartnerVoiceKind } from '@/lib/partners'
import { assignPartnerVoices, ACCENT_FR, voiceLabel, type PartnerVoice } from '@/lib/partner-voice'
import { fetchReadingMode, saveReadingMode, currentUserId, READER_EVENT, type ReadingMode } from '@/lib/reading-mode'
import { speak, stopSpeaking, recognizeSpeech, speechSimilarity, unlockSpeech, isSpeechUnlocked, waitForVoices } from '@/components/games/utils'
import { VoiceRecorder, recorderSupported, transcribe } from '@/lib/voice-recorder'
import { FREE_SCENES, TUTOR_THEMES, type TutorScene, type TutorTheme } from '@/lib/tutor'
import { TutorTour, type TourStep } from '@/components/coach/TutorTour'
import { SCENE_CONTENT, type DrillItem } from '@/lib/tutor-content'

type Status = 'idle' | 'listening' | 'thinking' | 'speaking'
type View = 'home' | 'theme' | 'scene' | 'drill' | 'lang' | 'partner' | 'level' | 'chat'
/** Langue de la conversation : tout en anglais, ou anglais avec aide en français. */
type ConvLang = 'en' | 'fr'
type Seg = { text: string; lang: 'en-GB' | 'fr-FR'; voice?: PartnerVoice | null
  /** v10.17 — voix expressive (Orpheus) : identifiant de voix et ton ; sinon voix du téléphone */
  expr?: string | null; mood?: string }

const FLAG: Record<PartnerVoiceKind, (p: { size?: number }) => JSX.Element> = { gb: FlagUK, us: FlagUS, scot: FlagScot, ng: FlagNG }

interface Feedback {
  ok: boolean
  successFr: string
  original: string
  betterEn: string
  betterFr: string
  explanationFr: string
  explanationEn?: string
  /** Phrase juste, simple conseil (ex. poser la question à son tour) : pas compté comme une erreur. */
  tip?: boolean
  ruleFr: string
  /** v10.31 — le point précis (quelques mots) et son type */
  focusWrong?: string
  focusRight?: string
  kind?: 'grammar' | 'vocab'
}

interface Turn {
  id: string
  role: 'user' | 'model'
  en: string
  fr?: string
  /** ton de la réplique du partenaire (IA) : sert aux réactions du visage */
  mood?: string
  showFr?: boolean
  fb?: { state: 'checking' | 'ready' | 'error'; data?: Feedback; open?: boolean }
  repeat?: { state: 'listening' | 'checking' | 'done'; score?: number; heard?: string }
}

interface Phrase { en: string; fr: string }
interface ReviewItem { key: string; original: string; corrected: string; fr: string; rule?: string; reason?: string; /** v10.31 — point à retravailler (conversation libre) : ex. « I go → I went » */ point?: { wrong: string; right: string; times: number; example: string } }

/** v10.31 — ce que le bilan propose de revoir.
 *  Conversation libre : LE POINT (forme ou mot), regroupé par règle, 3 au plus — pas la phrase hors contexte.
 *  Conversation guidée : la phrase utile du thème. */
function buildReviewItems(sceneId: string | undefined, userTurns: Turn[]): ReviewItem[] {
    const errs = userTurns.filter(t => t.fb?.state === 'ready' && t.fb.data && !t.fb.data.ok && !t.fb.data.tip).map(t => t.fb!.data!)
  // conversation libre : on ne garde pas la phrase (hors contexte), mais LE POINT à retravailler
    // (une forme ou un mot), regroupé par règle ; les plus fréquents d'abord, 3 au plus.
    // Conversation guidée (restaurant, voyage…) : la phrase utile du thème reste pertinente.
    const freeTalk = FREE_SCENES.some(f => f.id === sceneId)
    let items: ReviewItem[]
    if (freeTalk) {
      const groups = new Map<string, ReviewItem>()
      for (const d of errs) {
        let wrong = (d.focusWrong || '').trim(), right = (d.focusRight || '').trim()
        // Point incomplet (mot manquant, champ oublié) : on garde la phrase entière plutôt qu'une fiche fausse
        if (!wrong || !right) { wrong = d.original; right = d.betterEn }
        if (!right) continue
        const rule = (d.ruleFr || (d.kind === 'vocab' ? 'Vocabulaire' : 'Grammaire')).trim()
        const k = rule.toLowerCase()
        const g = groups.get(k)
        if (g?.point) g.point.times++
        else groups.set(k, { key: `pt-${k}`, original: wrong || d.original, corrected: right, fr: d.explanationFr, rule, reason: d.explanationFr,
          point: { wrong, right, times: 1, example: d.betterEn } })
      }
      items = [...groups.values()].sort((a, b) => (b.point!.times - a.point!.times)).slice(0, 3)
    } else {
      items = errs.map((d, i) => ({ key: `s-${i}`, original: d.original, corrected: d.betterEn, fr: d.betterFr, rule: d.ruleFr, reason: d.explanationFr }))
    }
    return items
}

declare global {
  interface Window { webkitSpeechRecognition?: any; SpeechRecognition?: any }
}

const SILENCE_MS = 3500        // silence toléré avant l'envoi automatique
const PASS_SCORE = 75
const TOUR_KEY = 'dodo_tutor_tour_v3'
const PENDING_BILAN_KEY = 'dodo_pending_bilan'   // v10.31 — appel quitté d'un coup : bilan proposé au retour
/** Par compte : sur un téléphone familial partagé, chacun retrouve SES points */
const pendingKey = () => `${PENDING_BILAN_KEY}_${currentUserId() || 'anon'}`
const RATE_KEY = 'dodo_tutor_rate'
/** v10.16 — mains libres : silence toléré avant l'envoi (débutant qui cherche ses mots) */
const HF_SILENCE_MS = 1400   // v10.36 — fin de tour plus rapide (était 1,8 s)
/** Phrase de l'élève qui appelle de l'empathie (le partenaire compatit au lieu de sourire) */
const SAD = /\b(tired|sick|sad|bad|not (?:good|great|well)|difficult|hard|worried|stressed|ill|hurt|lonely|bored|upset|angry)\b/i
/** Mains libres : sans parole pendant ce délai, le micro se met en pause (sans message) */
const HF_NO_SPEECH_MS = 25000
const HOLD_MS = 450          // au-delà : mode « maintenir puis lâcher »

const STATUS_UI: Record<Status, { label: string; cls: string; pose: 'idle' | 'happy' | 'study' | 'listen' }> = {
  idle:      { label: 'À toi de parler', cls: 'bg-emerald-100 text-emerald-800', pose: 'idle' },
  listening: { label: 'Je t\'écoute…',     cls: 'bg-blue-100 text-blue-800 animate-pulse', pose: 'listen' },
  thinking:  { label: 'Dodo réfléchit…',  cls: 'bg-amber-100 text-amber-800', pose: 'study' },
  speaking:  { label: 'Dodo parle',        cls: 'bg-primary-100 text-primary-900', pose: 'happy' },
}

const TOUR: TourStep[] = [
  { target: 'mic', title: 'Pour parler : touche le micro',
    say: 'Pour parler, touche le gros micro, puis parle en anglais. Quand tu as fini, touche encore le micro pour envoyer.' },
  { target: 'replay', title: 'Réécouter', say: 'Ici, tu réécoutes la dernière phrase de Dodo.' },
  { target: 'slow', title: 'Plus lentement', say: 'Ici, la tortue : Dodo répète sa phrase plus lentement.' },
  { target: 'help', title: 'Une idée', say: 'L\'ampoule : si tu ne sais pas quoi répondre, Dodo te donne une idée de réponse.' },
  { target: 'stuck', title: 'Je suis bloqué', say: 'La main levée : si tu es bloqué, tu entends des phrases pour demander de l\'aide, comme : tu peux répéter ?' },
  { target: 'other', title: 'Autre sujet', say: 'Le bouton avec les flèches croisées : Dodo choisit un autre sujet.' },
  { target: 'keyboard', title: 'Écrire', say: 'Si tu préfères écrire, touche le clavier.' },
  { target: 'lang', title: 'Langue', say: 'Le drapeau anglais : touche-le pour choisir tout en anglais, ou l\'aide en français.' },
  { target: 'fix', title: 'Corrige-moi', say: 'Le crayon : pour entendre la bonne façon de dire ta dernière phrase.' },
  { target: 'history', title: 'La conversation écrite', say: 'La bulle blanche : touche-la pour lire tous les mots de l\'appel. Touche-la encore pour revoir le visage.' },
  { target: 'handsfree', title: 'Micro automatique', say: 'Le petit micro, en haut : quand il est allumé, tu n\'as rien à toucher. Le micro s\'ouvre tout seul, tu parles, et ta phrase part quand tu as fini. Pour couper la parole, touche le visage.' },
  { target: 'voice', title: 'Couper le son', say: 'Ici, tu coupes ou tu remets la voix de Dodo.' },
  { target: 'level', title: 'Ta classe', say: 'Ce bouton montre ta classe. Touche-le pour la changer.' },
  { target: 'question', title: 'Comment utiliser cet écran', say: 'Le point d\'interrogation : touche-le quand tu veux, pour réécouter comment utiliser cet écran.' },
  { target: 'finish', title: 'Terminer', say: 'Quand tu as fini, touche le drapeau à damiers, à droite. Dodo te dit ce que tu as bien fait, et ce qu\'il faut revoir.' },
  { target: 'back', title: 'Revenir', say: 'Et la flèche, c\'est pour revenir en arrière. Maintenant, on commence !' },
]

const HOME_TOUR: TourStep[] = [
  { target: 'h-libre', title: 'Discuter librement', say: 'Pour discuter librement avec Dodo, du sujet que tu veux, touche ici.' },
  { target: 'h-devoirs', title: 'Aide aux devoirs', say: 'Pour te faire aider dans tes devoirs d\'anglais par Dodo, ton professeur, touche ici.' },
  { target: 'h-surprise', title: 'Surprends-moi', say: 'Surprends-moi : Dodo choisit un sujet pour toi, au hasard. Touche ici.' },
  { target: 'h-presenter', title: 'Se présenter', say: 'Pour apprendre à dire bonjour et parler de toi, touche ici.' },
  { target: 'h-restaurant', title: 'Au restaurant', say: 'Pour apprendre à commander et payer au restaurant, touche ici.' },
  { target: 'h-voyage', title: 'Voyage et déplacements', say: 'Pour prendre l\'avion, le train, le bus, le taxi, ou trouver ton chemin, touche ici.' },
  { target: 'h-courses', title: 'Courses et shopping', say: 'Pour faire les courses et du shopping, touche ici.' },
  { target: 'h-sante', title: 'La santé', say: 'Pour aller chez le médecin ou à la pharmacie, touche ici.' },
  { target: 'h-travail', title: 'Au travail', say: 'Pour parler anglais au travail, touche ici.' },
  { target: 'h-quotidien', title: 'La vie de tous les jours', say: 'Pour parler de ta journée, de la météo, ou téléphoner, touche ici.' },
  { target: 'h-card-speaker', title: 'Écouter une image', say: 'Sur chaque image, il y a un petit haut-parleur : touche-le pour savoir ce qu\'elle fait, sans l\'ouvrir.' },
  { target: 'reader', title: 'Mode écoute ou lecture', say: 'Ce bouton change le mode. L\'oreille : je te dis tout à voix haute. Le livre : tu lis toi-même.' },
  { target: 'h-guide', title: 'Réécouter', say: 'Et ce gros haut-parleur : touche-le quand tu veux, pour réécouter comment utiliser cet écran.' },
]
const STUCK_PHRASES = [
  { en: 'Could you say that again, please?', fr: 'Tu peux répéter, s\'il te plaît ?' },
  { en: 'Could you speak more slowly, please?', fr: 'Tu peux parler plus lentement, s\'il te plaît ?' },
  { en: 'I don\'t understand.', fr: 'Je ne comprends pas.' },
]

const HOME_TOUR_KEY = 'dodo_home_tour_v2'

/** Aide aux devoirs : niveau scolaire (retenu jusqu'à la rentrée suivante, le 1er septembre). */
type SchoolLevel = 'primaire' | 'college' | 'lycee' | 'universite'
const LEVELS: { id: SchoolLevel; emoji: string; label: string; say: string }[] = [
  { id: 'primaire', emoji: '🧒', label: 'École primaire', say: 'École primaire : du cé pé au cé emme deux.' },
  { id: 'college', emoji: '🎒', label: 'Collège', say: 'Collège : de la sixième à la troisième.' },
  { id: 'lycee', emoji: '📝', label: 'Lycée', say: 'Lycée : seconde, première et terminale.' },
  { id: 'universite', emoji: '🎓', label: 'Université', say: 'Université ou études supérieures.' },
]
/** Date de la dernière rentrée (1er septembre) */
const lastRentree = () => { const d = new Date(); const y = d.getMonth() >= 8 ? d.getFullYear() : d.getFullYear() - 1; return new Date(y, 8, 1).getTime() }

const addVoiceSay = () => {
  const android = typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent)
  return 'Ça, c\'est un travail pour un adulte qui sait lire. Montre-lui cet écran. ' + (android
    ? 'Il faut ouvrir Paramètres, chercher synthèse vocale, et installer des voix anglaises.'
    : 'Il faut ouvrir Réglages, chercher Contenu énoncé, puis Voix, puis Anglais, et télécharger une voix anglaise du Royaume-Uni.') + ' Ensuite, ferme DodoLingua et rouvre-le.'
}

const sceneThemeOf = (sc: TutorScene | null) => (sc ? TUTOR_THEMES.find(th => th.scenes.some(x => x.id === sc.id)) || null : null)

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

/** Texte français contenant des mots anglais entre guillemets → chaque partie lue avec la bonne voix. */
function frMix(text: string): { text: string; lang: 'fr-FR' | 'en-GB' }[] {
  const out: { text: string; lang: 'fr-FR' | 'en-GB' }[] = []
  const re = /["“‘]\s*([^"”’]+?)\s*["”’]/g
  let last = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) {
    if (m.index > last) out.push({ text: text.slice(last, m.index), lang: 'fr-FR' })
    // Voix anglaise seulement pour un court passage sans accent (guillemet oublié → reste en français)
    const en = m[1].split(/\s+/).length <= 6 && !/[éèêëàâîïôûùç]/i.test(m[1])
    out.push({ text: m[1], lang: en ? 'en-GB' : 'fr-FR' })   // les « … » restent en voix française
    last = re.lastIndex
  }
  if (last < text.length) out.push({ text: text.slice(last), lang: 'fr-FR' })
  return out
}

export default function TutorPage() {
  const [stuck, setStuck] = useState(false)
  return (
    <>
      <TutorInner onStuck={setStuck} />
      {stuck && <VoiceStuckBanner onClose={() => setStuck(false)} />}
    </>
  )
}

/** Bandeau « voix bloquée » : grands pictogrammes pour les non-lecteurs (la voix du navigateur ne marche plus). */
function VoiceStuckBanner({ onClose }: { onClose: () => void }) {
  const touch = typeof window !== 'undefined' && window.matchMedia?.('(pointer:coarse)').matches
  return (
    <div role="alert" className="fixed left-3 right-3 z-50 rounded-2xl bg-red-600 text-white p-3 shadow-lg" style={{ top: 'calc(env(safe-area-inset-top) + 8px)' }}>
      <div className="flex items-center gap-3">
        <span className="text-4xl" aria-hidden>🔇</span>
        <div className="flex-1 flex items-center justify-center gap-2 text-2xl font-black" aria-hidden>
          {touch ? <><span>⬆️</span><span>📱</span></> : <><kbd className="rounded-lg bg-white text-red-700 px-2.5 py-1">⌘</kbd><span>+</span><kbd className="rounded-lg bg-white text-red-700 px-2.5 py-1">Q</kbd></>}
          <span>→</span><span>↻</span><img src="/icon-192.png" alt="" className="w-10 h-10 rounded-xl" />
        </div>
        <button onClick={onClose} className="w-11 h-11 rounded-full bg-white/20 text-lg shrink-0" aria-label="Fermer">✕</button>
      </div>
      <p className="mt-2 text-sm font-semibold">
        {touch ? 'La voix est bloquée. Ferme complètement l\'application (glisse-la vers le haut), puis rouvre DodoLingua.'
          : 'La voix de ce navigateur est bloquée. Quitte complètement le navigateur (⌘Q sur Mac, Ctrl+Q sur PC), puis rouvre DodoLingua.'}
      </p>
    </div>
  )
}

function TutorInner({ onStuck }: { onStuck: (v: boolean) => void }) {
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
  const afterTourRef = useRef<(() => void) | null>(null)
  const convIdRef = useRef(0)          // change à chaque nouvelle conversation / sortie d'écran
  const navTimerRef = useRef<number | null>(null)
  const mountedRef = useRef(true)
  const tourActiveRef = useRef(false)
  const [stuck, setStuck] = useState(false)
  const [recapNext, setRecapNext] = useState('')
  // Parcours : 'lecteur' (sait lire) ou 'oral' (tout à l'écoute). null = pas encore demandé.
  const [reader, setReader] = useState<'lecteur' | 'oral' | null | undefined>(undefined)
  const [micHelp, setMicHelp] = useState<null | 'denied' | 'nomic'>(null)
  const [convLang, setConvLang] = useState<ConvLang>('fr')
  const convLangRef = useRef<ConvLang>('fr')
  /** Lu au moment de parler (et non figé au rendu) : le choix fait juste avant est bien appliqué. */
  const isFr = () => convLangRef.current === 'fr'
  /** Consigne « où toucher » : en français pour un non-lecteur, même en mode tout en anglais. */
  const guide = (frText: string, enText: string) => (isFr() || reader === 'oral') ? { text: frText, lang: 'fr-FR' as const } : { text: enText, lang: 'en-GB' as const }
  const langKey = () => `dodo_conv_lang_${currentUserId() || 'anon'}`
  useEffect(() => { try { const v = localStorage.getItem(langKey()); if (v === 'en' || v === 'fr') { convLangRef.current = v; setConvLang(v) } } catch {} }, [reader])
  // v10.8 — Partenaires de conversation (Discuter / Surprends-moi)
  const [partner, setPartner] = useState<Partner | null>(null)
  const [voiceMap, setVoiceMap] = useState<Record<string, PartnerVoice | null>>({})
  const [voicesReady, setVoicesReady] = useState(false)
  const [voiceHelp, setVoiceHelp] = useState(false)
  const schoolLevelRef = useRef<SchoolLevel | null>(null)
  const levelKey = () => `dodo_school_level_${currentUserId() || 'anon'}`
  function readLevel(): SchoolLevel | null {
    try {
      const raw = JSON.parse(localStorage.getItem(levelKey()) || 'null')
      if (raw && raw.level && raw.at >= lastRentree()) return raw.level as SchoolLevel
    } catch {}
    return null
  }
  // Les voix arrivent parfois tard (iPhone) : on recalcule quand la liste change
  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return
    const on = () => { const m = assignPartnerVoices(); if (Object.values(m).some(Boolean)) { setVoiceMap(m); setVoicesReady(true) } }
    window.speechSynthesis.addEventListener('voiceschanged', on)
    return () => window.speechSynthesis.removeEventListener('voiceschanged', on)
  }, [])
  const [showHistory, setShowHistory] = useState(false)
  /** Le partenaire parle VRAIMENT (sa voix est en cours) : pilote la bouche animée */
  const [partnerTalking, setPartnerTalking] = useState(false)
  const onWordRef = useRef<((word?: string, rate?: number) => void) | null>(null)
  /** Appel : « Tu veux un petit bilan ? » après avoir raccroché */
  const [offerBilan, setOfferBilan] = useState(false)
  /** v10.30 — correction montrée pendant l'appel (❌ phrase dite → ✅ bonne phrase), quelques secondes */
  const [callFix, setCallFix] = useState<{ wrong: string; right: string } | null>(null)
  const callFixTimerRef = useRef<number | null>(null)
  /** v10.30 — on veut quitter un appel sans bilan : on propose d'abord le bilan */
  const [leaveAsk, setLeaveAsk] = useState<{ proceed: () => void } | null>(null)
  const router = useRouter()
  const leaveGuardRef = useRef<{ need: () => boolean; guard: (p: () => void) => void } | null>(null)
  // Liens de l'application (Retour, onglets du bas) pendant un appel sans bilan : on propose d'abord le bilan
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      const g = leaveGuardRef.current
      if (!a || !g || !g.need() || a.target === '_blank') return
      const href = a.getAttribute('href') || '/'
      if (!href.startsWith('/') || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      e.preventDefault(); e.stopPropagation()
      g.guard(() => router.push(href))
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [router])
  const activePartnerRef = useRef<Partner | null>(null)
  const activeVoiceRef = useRef<PartnerVoice | null>(null)
  const partnerKey = () => `dodo_partner_${currentUserId() || 'anon'}`
  const hasLangPref = () => { try { return !!localStorage.getItem(langKey()) } catch { return false } }
  /** Réponse mal comprise par le micro : on la montre avant de l'envoyer. */
  const [heardCheck, setHeardCheck] = useState<string | null>(null)
  /** Clé de visite propre à l'utilisateur ET au mode (appareil partagé en famille). */
  const tk = (key: string) => `${key}_${currentUserId() || 'anon'}_${reader || 'lecteur'}`
  const [level, setLevel] = useState(0)
  const [slow, setSlow] = useState(false)
  useEffect(() => { try { setSlow(localStorage.getItem(RATE_KEY) === 'slow') } catch {} }, [])
  useEffect(() => {
    fetchReadingMode().then(v => setReader(v ?? null))
    const on = (e: Event) => setReader((e as CustomEvent).detail as ReadingMode)
    window.addEventListener(READER_EVENT, on)
    return () => window.removeEventListener(READER_EVENT, on)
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
  const firstSayRef = useRef(true)
  const healFailsRef = useRef(0)
  const setVoiceStuck = onStuck
  const bilanBusyRef = useRef(false)
  const endedRef = useRef<number | null>(null)
  const [sceneDone, setSceneDone] = useState(false)
  const prevTopicRef = useRef('')
  const correctionBusyRef = useRef(false)
  const replayedRef = useRef<Set<string>>(new Set())
  const scrollRef = useRef<HTMLDivElement>(null)
  const atBottomRef = useRef(true)

  // Micro : enregistrement audio + transcription serveur (fiable iPhone / Android / ordinateur)
  const micRef = useRef<VoiceRecorder | null>(null)
  // v10.16 — mains libres pendant l'appel
  const [handsFree, setHandsFreeState] = useState(true)
  const handsFreeRef = useRef(true)
  const autoPausedRef = useRef(false)
  const [autoPaused, setAutoPaused] = useState(false)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const autoArmRef = useRef<(() => void) | null>(null)
  const autoMissRef = useRef(0)
  const autoRecRef = useRef(false)
  /** Expression du partenaire (sourire d'écoute, regard pensif), liée aux états réels de l'appel */
  const [mood, setMood] = useState<string | null>(null)
  const [pose, setPose] = useState<string | null>(null)
  /** v10.28 — compteur de petits hochements de tête du partenaire */
  const [nod, setNod] = useState(0)
  const reactTokenRef = useRef(0)
  const reactedIdRef = useRef<string | null>(null)
  const lastReactRef = useRef<{ k: string; n: number }>({ k: '', n: 0 })
  const prevStatusRef = useRef<Status>('idle')
  /** Mesure des délais d'un tour : fin de parole → arrêt micro → texte → réponse IA → premier son */
  const latRef = useRef<{ end: number; stop: number; stt?: number; reply?: number; first?: number } | null>(null)
  const drillRecRef = useRef<VoiceRecorder | null>(null)
  const drillBusyRef = useRef(false)
  const lastCancelRef = useRef(0)
  const sendingRef = useRef(false)

  // ---------- Voix ----------

  // v10.17 — voix expressive (essai Orpheus) : lue par le son du navigateur (WebAudio)
  const exprSrcRef = useRef<AudioBufferSourceNode | null>(null)
  const exprOffRef = useRef(false)          // quota gratuit épuisé ou panne : voix du téléphone pour la suite
  const exprCacheRef = useRef(new Map<string, ArrayBuffer>())

  const exprPauseUntilRef = useRef(0)      // refus passager de Groq (10 phrases/minute) : pause d'une minute
  const exprFailRef = useRef(0)             // pannes répétées : voix du téléphone pour la suite

  /** Morceaux de 175 caractères max (limite du modèle : 200, ton compris), coupés en fin de phrase ou de mot. */
  function splitForTts(text: string): string[] {
    const out: string[] = []
    const push = (t: string) => {
      t = t.trim()
      while (t.length > 175) {
        const cut = Math.max(t.lastIndexOf(', ', 175), t.lastIndexOf(' ', 175))
        const at = cut > 40 ? cut + 1 : 175
        out.push(t.slice(0, at).trim()); t = t.slice(at).trim()
      }
      if (t) out.push(t)
    }
    let cur = ''
    for (const p of text.match(/[^.!?]+[.!?]*\s*/g) || [text]) {
      if ((cur + p).length > 175 && cur) { push(cur); cur = '' }
      cur += p
    }
    push(cur)
    return out
  }

  async function fetchTts(text: string, voice: string, mood?: string): Promise<ArrayBuffer | null> {
    const key = `${voice}|${text}`   // la réécoute redonne le même son (même ton), sans nouvelle requête
    const hit = exprCacheRef.current.get(key)
    if (hit) return hit.slice(0)
    const ac = new AbortController()
    const to = window.setTimeout(() => ac.abort(), 8000)
    const res = await fetch('/api/tutor/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, voice, mood }), signal: ac.signal }).catch(() => null)
    window.clearTimeout(to)
    if (!res || !res.ok) {
      if (res?.status === 429) exprOffRef.current = true                    // notre quota du jour
      else if (res?.status === 503) exprPauseUntilRef.current = Date.now() + 60000   // Groq : limite passagère
      else if (++exprFailRef.current >= 2) exprOffRef.current = true
      return null
    }
    exprFailRef.current = 0
    const buf = await res.arrayBuffer()
    if (exprCacheRef.current.size > 40) exprCacheRef.current.clear()
    exprCacheRef.current.set(key, buf.slice(0))
    return buf
  }

  /** Joue une phrase avec la voix expressive. En cas d'échec, `rest` = ce qui reste à dire avec la voix du téléphone. */
  async function playExpressive(text: string, voice: string, mood: string | undefined, token: number, onFirst: () => void): Promise<{ r: 'done' | 'fail' | 'cancel'; rest?: string }> {
    const ctx = audioCtxRef.current
    if (!ctx || exprOffRef.current) return { r: 'fail', rest: text }
    try { if (ctx.state !== 'running') await Promise.race([ctx.resume(), new Promise(r => setTimeout(r, 400))]) } catch {}
    if (ctx.state !== 'running') return { r: 'fail', rest: text }
    const chunks = splitForTts(text)
    const pending = chunks.map((c, i) => fetchTts(c, voice, i === 0 ? mood : undefined))   // téléchargées en parallèle
    for (let k = 0; k < pending.length; k++) {
      const raw = await pending[k]
      if (token !== speakTokenRef.current) return { r: 'cancel' }
      const rest = chunks.slice(k).join(' ')
      if (!raw) return { r: 'fail', rest }
      let audio: AudioBuffer
      try { audio = await ctx.decodeAudioData(raw) } catch { return { r: 'fail', rest } }
      if (token !== speakTokenRef.current) return { r: 'cancel' }
      const src = ctx.createBufferSource()
      src.buffer = audio
      const an = ctx.createAnalyser(); an.fftSize = 512
      src.connect(an); an.connect(ctx.destination)
      exprSrcRef.current = src
      const data = new Float32Array(512)
      // Bouche calée sur le volume réel de la voix
      const tick = window.setInterval(() => {
        an.getFloatTimeDomainData(data)
        let sum = 0
        for (let q = 0; q < data.length; q++) sum += data[q] * data[q]
        if (Math.sqrt(sum / data.length) > 0.03) onWordRef.current?.()
      }, 60)
      // iPhone : lecture même avec l'interrupteur silencieux, et par le haut-parleur
      try { (navigator as any).audioSession && ((navigator as any).audioSession.type = 'playback') } catch {}
      const ended = new Promise<void>(r => { src.onended = () => r(); window.setTimeout(r, audio.duration * 1000 + 1500) })
      src.start()
      if (k === 0) onFirst()
      await ended
      window.clearInterval(tick)
      try { src.disconnect(); an.disconnect() } catch {}
      if (exprSrcRef.current === src) exprSrcRef.current = null
      if (token !== speakTokenRef.current) return { r: 'cancel' }
    }
    return { r: 'done' }
  }

  const say = useCallback((segments: Seg[], opts: { force?: boolean; rate?: number } = {}) => {
    const list = segments.filter(s => s.text && /[\p{L}\d]/u.test(s.text))
    return new Promise<boolean>(resolve => {
      if (!mountedRef.current) return resolve(false)
      if ((!voiceOn && !opts.force) || !list.length || typeof window === 'undefined' || !window.speechSynthesis) { window.setTimeout(() => autoArmRef.current?.(), 350); return resolve(true) }
      if (micRef.current) micRef.current.stop(true)   // jamais de voix de l'appli pendant que le micro écoute
      const token = ++speakTokenRef.current
      try { exprSrcRef.current?.stop() } catch {}
      exprSrcRef.current = null
      setStatus(s => (s === 'listening' ? s : 'speaking'))
      let i = 0
      const next = () => {
        if (token !== speakTokenRef.current) return resolve(false)   // interrompue
        if (i >= list.length) { setPartnerTalking(false); setStatus(s => (s === 'speaking' ? 'idle' : s)); window.setTimeout(() => autoArmRef.current?.(), 350); return resolve(true) }
        const seg = list[i++]
        // Voix expressive : segment anglais d'un partenaire qui en a une (ou échantillon du sélecteur)
        const exprVoice = seg.expr !== undefined ? seg.expr
          : (seg.lang === 'en-GB' && seg.voice === undefined && activeVoiceRef.current ? activePartnerRef.current?.expressive : null)
        if (exprVoice && !exprOffRef.current && exprPauseUntilRef.current < Date.now() && !opts.rate && !slow) {
          if (activePartnerRef.current && token === speakTokenRef.current) setPartnerTalking(true)
          playExpressive(seg.text, exprVoice, seg.mood, token, () => {
            const lat = latRef.current
            if (lat && lat.reply && !lat.first) {
              lat.first = Date.now()
              const m = { finTour: lat.stop - lat.end, texte: (lat.stt || lat.stop) - lat.stop, reponse: lat.reply - (lat.stt || lat.stop), voix: lat.first - lat.reply, total: lat.first - lat.end, expressive: true }
              try { ((window as any).__dodoLat ||= []).push(m) } catch {}
              console.log('[lat]', JSON.stringify(m))
            }
          }).then(({ r, rest }) => {
            if (r === 'cancel') return next()
            if (r === 'done') { if (token === speakTokenRef.current) setPartnerTalking(false); window.setTimeout(next, 120); return }
            i--; list[i] = { ...seg, text: rest || seg.text, expr: null }; next()   // la suite avec la voix du téléphone
          })
          return
        }
        let ended = false
        let started = false
        let attempt = 0
        const finish = () => { if (!ended) { ended = true; window.clearTimeout(guard); window.clearTimeout(heal); window.setTimeout(next, 150) } }
        const launch = () => {
          const n = ++attempt
          // Anglais pendant un appel : voix et accent du partenaire choisi
          const pv = seg.voice !== undefined ? seg.voice : (seg.lang === 'en-GB' ? activeVoiceRef.current : null)
          const pRate = pv ? pv.rate : 1
          // Certains navigateurs n'envoient pas « onstart » : la bouche démarre dès le lancement de la phrase
          if (pv && activePartnerRef.current && token === speakTokenRef.current) setPartnerTalking(true)
          const lat = latRef.current
          if (lat && lat.reply && !lat.first) {
            lat.first = Date.now()
            const m = { finTour: lat.stop - lat.end, texte: (lat.stt || lat.stop) - lat.stop, reponse: lat.reply - (lat.stt || lat.stop), voix: lat.first - lat.reply, total: lat.first - lat.end }
            try { ((window as any).__dodoLat ||= []).push(m) } catch {}
            console.log('[lat]', JSON.stringify(m))
          }
          speak(seg.text, null, {
            lang: seg.lang,
            voice: pv?.voice || null,
            pitch: pv?.pitch,
            rate: opts.rate ?? (seg.lang === 'en-GB' ? (slow ? 0.75 : 1) * pRate : 1),
            onstart: () => { started = true; healFailsRef.current = 0; setVoiceStuck(false); if (pv && activePartnerRef.current && token === speakTokenRef.current) setPartnerTalking(true) },
            onboundary: ((e?: SpeechSynthesisEvent) => {
              started = true; healFailsRef.current = 0
              if (!pv) return
              if ((e as any)?.name === 'sentence') return   // repère de phrase : la boucle habituelle garde la main
              // v10.29 — on transmet le mot réellement prononcé : la bouche suit ses voyelles et ses M/B/P
              let word: string | undefined
              if (e && (e as any).name !== 'sentence' && typeof e.charIndex === 'number') {
                const rest = seg.text.slice(e.charIndex)
                word = (e.charLength > 0 ? rest.slice(0, e.charLength) : '').match(/[\p{L}']+/u)?.[0] || rest.match(/[\p{L}']+/u)?.[0]
              }
              onWordRef.current?.(word, opts.rate ?? (seg.lang === 'en-GB' ? (slow ? 0.75 : 1) * pRate : 1))
            }),
            onend: () => { if (started) { healFailsRef.current = 0; setVoiceStuck(false) } if (pv && token === speakTokenRef.current) setPartnerTalking(false); if (n === attempt) finish() },
          })
        }
        const guard = window.setTimeout(() => { if (!ended) {
          // Délai largement dépassé, aucun signe de vie et la voix se dit « en train de parler » :
          // c'est le blocage de Chrome (aucun son) → alerte.
          if (!started && window.speechSynthesis.speaking) {
            healFailsRef.current = 2
            setVoiceStuck(true)
            try { window.speechSynthesis.cancel() } catch {}
          }
          ended = true; window.clearTimeout(heal); if (token === speakTokenRef.current) setPartnerTalking(false); next() } }, 4000 + seg.text.length * 110)
        // v10.6 — Chrome (Mac) peut rester bloqué après une coupure : la voix ne démarre plus.
        // Si rien n'a commencé au bout de 2,5 s, on débloque la synthèse et on relance une fois.
        const heal = window.setTimeout(() => {
          if (started || ended || token !== speakTokenRef.current) return
          // Déjà en train de parler (moteur qui n'envoie pas « onstart ») : on ne coupe pas
          if (window.speechSynthesis.speaking && !window.speechSynthesis.pending) return
          attempt++
          // On ne compte un échec que si la file de lecture reste coincée (pas une phrase déjà finie sans événements)
          if (window.speechSynthesis.speaking || window.speechSynthesis.pending) healFailsRef.current++
          // Plusieurs relances sans aucun son : le moteur de voix du navigateur est bloqué
          if (healFailsRef.current >= 2) setVoiceStuck(true)
          try { window.speechSynthesis.cancel(); window.speechSynthesis.resume() } catch {}
          window.setTimeout(() => { if (!ended && token === speakTokenRef.current) launch() }, 200)
        }, firstSayRef.current ? 3500 : 2500)
        firstSayRef.current = false
        try { if (window.speechSynthesis.paused) window.speechSynthesis.resume() } catch {}
        launch()
      }
      // iPhone avale une phrase lancée juste après une annulation : petite pause
      const sinceCancel = Date.now() - lastCancelRef.current
      if (sinceCancel < 150) window.setTimeout(next, 150 - sinceCancel)
      else next()
    })
  }, [voiceOn, slow])

  const silence = useCallback(() => {
    setPartnerTalking(false)
    try { exprSrcRef.current?.stop() } catch {}
    exprSrcRef.current = null
    speakTokenRef.current++
    lastCancelRef.current = Date.now()
    stopSpeaking()
    setStatus(s => (s === 'speaking' ? 'idle' : s))
  }, [])

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false; tourTokenRef.current++; convIdRef.current++ }
  }, [])

  // v10.18 — réactions du partenaire, déclenchées par les états réels de l'appel (expressions + gestes)
  /** Expression et/ou geste pendant `ms`, puis retour au repos (annulé par la réaction suivante). */
  function react(next: { mood?: string | null; pose?: string | null }, ms: number) {
    const tok = ++reactTokenRef.current
    if (next.mood !== undefined) setMood(next.mood)
    if (next.pose !== undefined) setPose(next.pose)
    window.setTimeout(() => { if (tok === reactTokenRef.current) { setMood(null); setPose(null) } }, ms)
  }
  useEffect(() => {
    const prev = prevStatusRef.current
    prevStatusRef.current = status
    if ((window as any).__dodoDebug) console.log('[react]', prev, '→', status, turnsRef.current.length, turnsRef.current[turnsRef.current.length - 1]?.role)
    if (!partner || view !== 'chat') { reactTokenRef.current++; setMood(null); setPose(null); return }
    const list = turnsRef.current
    const lastModel = [...list].reverse().find(t => t.role === 'model')
    if (status === 'thinking') {
      reactTokenRef.current++
      setPose(null)
      // L'élève a fini : petit hochement (« compris »), bref sourire (ou empathie), puis léger regard pensif
      if (prev === 'listening') setNod(n => n + 1)
      setMood(m => (m === 'empathy' ? m : 'smile'))
      const t1 = window.setTimeout(() => setMood(m => (m === 'empathy' ? m : 'think')), 900)
      return () => { window.clearTimeout(t1) }
    }
    if (status === 'listening') {
      reactTokenRef.current++
      setMood(null); setPose(null)   // écoute : repos chaleureux, bouche au repos, clignements
      return
    }
    if (status === 'speaking') { reactTokenRef.current++; setMood(null); setPose(null); return }
    // Fin de la réplique du partenaire : petite réaction adaptée, puis repos
    if (prev === 'speaking' && lastModel && list[list.length - 1]?.id === lastModel.id) {
      // Une seule réaction par réplique du partenaire (pas après les phrases de Dodo, l'aide, la réécoute…)
      if (offerBilan || reactedIdRef.current === lastModel.id) return
      reactedIdRef.current = lastModel.id
      // Réactions possibles, par ordre de priorité ; on prend la première qui ne se répète pas
      const cand: { k: string; r: { mood?: string; pose?: string }; ms: number }[] = []
      // v10.19 — une seule réaction sobre : un sourire court quand le ton est chaleureux
      if (lastModel.mood && lastModel.mood !== 'casual') cand.push({ k: 'smile', r: { mood: 'smile' }, ms: 1100 })
      // Pas deux fois la même réaction de suite
      const n = list.length
      const pick = cand.find(c => c.k !== lastReactRef.current.k)
      if (!pick) return
      lastReactRef.current = { k: pick.k, n }
      const { r, ms } = pick
      react(r, ms)
      return
    }
    // Écoute terminée sans envoi (micro annulé, rien entendu…) : on redresse la tête
    if (prev === 'listening') { reactTokenRef.current++; setPose(null) }
    if (prev === 'thinking') { reactTokenRef.current++; setMood(null); setPose(null) }
  }, [status, partner, view, offerBilan])
  // Arrivée dans l'appel : salut de la main (pendant la consigne de Dodo), puis repos
  useEffect(() => {
    if (!partner || view !== 'chat' || turns.length !== 0) return
    reactedIdRef.current = null; lastReactRef.current = { k: '', n: 0 }
    // Salut de la main, puis sourire de bienvenue qui retombe doucement
    react({ pose: 'wave' }, 3600)
    const tok = reactTokenRef.current
    const t = window.setTimeout(() => { if (tok === reactTokenRef.current) { setPose(null); setMood('welcome') } }, 1700)
    return () => window.clearTimeout(t)
  }, [partner, view, turns.length])

  // v10.31 — appli fermée d'un coup pendant un appel : on garde les points à revoir pour les proposer au retour
  useEffect(() => {
    if (view !== 'chat' || !partner || recap || offerBilan) return
    const items = buildReviewItems(scene?.id, turns.filter(t => t.role === 'user'))
    try {
      if (items.length) localStorage.setItem(pendingKey(), JSON.stringify({ items, who: partner.name, at: Date.now() }))
    } catch {}
  }, [turns, view, partner, recap, offerBilan, scene])
  useEffect(() => {
    if (view !== 'home') return
    let p: { items: ReviewItem[]; who: string; at: number } | null = null
    try { p = JSON.parse(localStorage.getItem(pendingKey()) || 'null'); localStorage.removeItem(pendingKey()) } catch {}
    if (!p?.items?.length || Date.now() - p.at > 7 * 86400000) return
    setRecap({ items: p.items, picked: p.items.map(i => i.key), state: 'ask' })
    setRecapNext('Touche une image pour choisir une conversation.')
    const pts = !!p.items[0].point
    window.setTimeout(() => say([{ text: `La dernière fois, avec ${p!.who}, tu es parti sans faire le bilan. Je te propose de retravailler ${p!.items.length > 1 ? `${p!.items.length} ${pts ? 'points' : 'phrases'}` : pts ? 'ce point' : 'cette phrase'}. Pour ${p!.items.length > 1 ? 'les' : pts ? 'le' : 'la'} garder, touche le pouce en haut. Sinon, le pouce en bas.`, lang: 'fr-FR' }], { force: true }), 700)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view])

  // v10.16 — préférence mains libres ; appli mise en arrière-plan : on coupe tout, puis micro en pause
  useEffect(() => {
    try { const v = localStorage.getItem('dodo_handsfree'); if (v === '0') { handsFreeRef.current = false; setHandsFreeState(false) } } catch {}
    const onVis = () => {
      if (document.visibilityState === 'hidden') {
        micRef.current?.stop(true)
        autoPausedRef.current = true; setAutoPaused(true)
      }
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  useEffect(() => () => {
    silence()
    micRef.current?.stop(true)
    try { audioCtxRef.current?.close() } catch {}
    drillRecRef.current?.stop(true)
  }, [silence])

  useEffect(() => {
    const el = scrollRef.current
    if (el && atBottomRef.current) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [turns, help, interim, status])

  // Accueil : visite guidée la 1re fois ; en mode écoute, court rappel à chaque ouverture
  const homeGreetedRef = useRef(false)
  const [greetTick, setGreetTick] = useState(0)
  useEffect(() => {
    if (view !== 'home' || !reader || homeGreetedRef.current) return
    homeGreetedRef.current = true
    // iPhone : pas de son sans un premier toucher → on attend ce toucher
    if (!isSpeechUnlocked()) {
      const onFirst = () => { unlockSpeech(); homeGreetedRef.current = false; setGreetTick(x => x + 1) }
      document.addEventListener('pointerdown', onFirst, { once: true })
      return () => document.removeEventListener('pointerdown', onFirst)
    }
    let done = false
    try { done = localStorage.getItem(tk(HOME_TOUR_KEY)) === '1' } catch {}
    const t = window.setTimeout(() => {
      if (!done && reader === 'oral') runTour(HOME_TOUR, tk(HOME_TOUR_KEY))
      else if (reader === 'oral') say([{ text: 'Touche une image pour choisir. Touche son haut-parleur pour savoir ce qu\'elle fait.', lang: 'fr-FR' }])
      else if (!done) {
        try { localStorage.setItem(tk(HOME_TOUR_KEY), '1') } catch {}
        say([{ text: 'Touche une image pour choisir. Pour une visite guidée, touche le gros haut-parleur bleu.', lang: 'fr-FR' }])
      }
    }, 600)
    return () => window.clearTimeout(t)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, reader, greetTick])

  // ---------- API ----------

  async function callTutor(payload: Record<string, unknown>, sceneId = scene?.id) {
    const res = await fetch('/api/tutor', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sceneId, partnerId: activePartnerRef.current?.id, schoolLevel: schoolLevelRef.current, ...payload }),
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

  /** Quitte l'écran courant proprement : coupe voix, visites, minuteurs et conversation en cours. */
  function leaveScreen() {
    silence(); stopAllRecording(); setHeardCheck(null)
    activeVoiceRef.current = null
    setOfferBilan(false); setSceneDone(false)
    setCallFix(null); setLeaveAsk(null)
    if (callFixTimerRef.current) { window.clearTimeout(callFixTimerRef.current); callFixTimerRef.current = null }
    convIdRef.current++
    tourTokenRef.current++
    afterTourRef.current = null
    tourActiveRef.current = false
    setTourStep(null)
    if (navTimerRef.current) { window.clearTimeout(navTimerRef.current); navTimerRef.current = null }
  }

  function later(fn: () => void, ms: number) {
    if (navTimerRef.current) window.clearTimeout(navTimerRef.current)
    navTimerRef.current = window.setTimeout(() => { navTimerRef.current = null; if (mountedRef.current) fn() }, ms)
  }

  /** v10.30 — appel en cours avec au moins une phrase et sans bilan : on propose le bilan avant de partir */
  const needLeaveGuard = () => view === 'chat' && !!activePartnerRef.current && !offerBilan && !recap && turnsRef.current.some(t => t.role === 'user')
  function guardLeave(proceed: () => void) {
    if (!needLeaveGuard()) { proceed(); return }
    silence(); stopAllRecording(); setHeardCheck(null)
    convIdRef.current++; sendingRef.current = false; setStatus('idle')
    setLeaveAsk({ proceed })
    say([guide('Avant de partir, on fait le bilan ? Il sert à préparer tes révisions. Pouce en haut pour le bilan. La porte pour partir quand même.',
      'Before you go, shall we do a quick summary? It helps plan your revision. Thumbs up for the summary, the door to leave anyway.')], { force: true })
  }

  leaveGuardRef.current = { need: needLeaveGuard, guard: guardLeave }

  function goHome() {
    leaveScreen()
    setView('home'); setTheme(null); setScene(null); setTurns([]); setHelp(null); setError(null); setRecap(null)
  }

  function openTheme(t: TutorTheme) {
    leaveScreen(); unlockSpeech()
    setTheme(t); setView('theme')
    if (reader === 'oral') {
      // Non-lecteur : chaque choix est dit et montré du doigt, à chaque ouverture
      later(() => listenChoicesFor(t), 350)
      return
    }
    say([{ text: `${t.label}. Choisis une image.`, lang: 'fr-FR' }])
  }

  function listenChoicesFor(t: TutorTheme) {
    afterTourRef.current = null
    runTour([
      { target: 'theme-title', title: t.label, say: `${t.label}. Choisis une image.` },
      ...t.scenes.map(x => ({ target: `s-${x.id}`, title: x.label, say: x.say })),
    ], 'dodo_listen_choices')
  }

  function openScene(s: TutorScene) {
    leaveScreen(); unlockSpeech()
    if (s.id === 'devoirs') {
      activePartnerRef.current = null; setPartner(null)
      schoolLevelRef.current = readLevel()
      if (!schoolLevelRef.current) { openLevelPick(s); return }
      startChat(s, [], null)
      return
    }
    if (s.drill === false) { openPartnerPick(s); return }
    setScene(s); setView('scene'); setLearned([])
    const mission = s.mission || s.say
    let seen = false
    try { seen = localStorage.getItem(tk('dodo_scene_tour_v2')) === '1' } catch {}
    if (reader === 'oral' && !seen) {
      later(() => runTour([
        { target: 'mission', title: 'La mission', say: mission },
        { target: 'play', title: 'Commencer', say: 'Pour avoir une conversation avec Dodo, touche ici, le bouton bleu avec le micro.' },
        { target: 'learn', title: 'M\'aider d\'abord', say: 'Pour apprendre d\'abord les mots et les phrases utiles, avant de parler, touche ici, le bouton vert.' },
      ], tk('dodo_scene_tour_v2')), 350)
      return
    }
    say([{ text: mission, lang: 'fr-FR' },
      ...(reader === 'oral' ? [{ text: 'Pour avoir une conversation avec Dodo, touche le bouton bleu. Pour apprendre d\'abord les mots et les phrases utiles, touche le bouton vert.', lang: 'fr-FR' as const }] : [])])
  }

  // ---------- Choix du partenaire (Discuter / Surprends-moi) ----------

  async function loadVoiceMap() {
    await waitForVoices(2500)
    const m = assignPartnerVoices()
    setVoiceMap(m)
    setVoicesReady(true)
    return m
  }

  function openPartnerPick(s: TutorScene) {
    leaveScreen(); unlockSpeech()
    setScene(s); setView('partner'); setShowHistory(false)
    const intro = 'Choisis avec qui tu veux parler. Ce ne sont pas de vraies personnes : ce sont des amis inventés par l\'application, pour t\'entraîner. Touche un visage pour le choisir, ou le haut-parleur pour écouter sa voix.'
    const id = convIdRef.current
    loadVoiceMap().then(m => {
      if (id !== convIdRef.current || !mountedRef.current) return   // l'élève a déjà quitté l'écran
      later(() => {
        const avail = PARTNERS.filter(p => m[p.id])
        let seen = false
        try { seen = localStorage.getItem(tk('dodo_partner_pick')) === '1' } catch {}
        let lastId: string | null = null
        try { lastId = localStorage.getItem(partnerKey()) } catch {}
        const last = getPartner(lastId)
        const n = avail.length
        const found = n === 0
          ? 'Aucun ami ne peut parler sur ce téléphone. Tu peux parler avec Dodo, ou demander à un adulte d\'ajouter des voix : touche le bouton avec la flèche.'
          : `Sur ce téléphone, ${n === 1 ? 'un ami peut' : `${n} amis peuvent`} te parler.${n < PARTNERS.length ? ' Pour avoir plus d\'amis, un adulte peut ajouter des voix gratuites : touche le bouton avec la flèche.' : ''}`
        if (reader === 'oral' && !seen) runTour([
          { target: 'partner-title', title: 'Avec qui ?', say: `${intro} ${found}` },
          ...(last && m[last.id] ? [{ target: 'partner-last', title: 'Rappeler', say: `Le bouton vert avec le téléphone : pour rappeler ${last.name}.` }] : []),
          ...avail.map(p => ({ target: `partner-${p.id}`, title: p.name, say: `${p.name} parle ${ACCENT_FR[m[p.id]!.kind]}.` })),
          { target: 'partner-dodo', title: 'Dodo', say: 'Ou parle avec Dodo.' },
          ...(avail.length < PARTNERS.length ? [{ target: 'partner-addvoice', title: 'Ajouter des voix', say: 'Le bouton avec la flèche : pour ajouter des voix gratuites sur ce téléphone.' }] : []),
          ...(s.id === 'surprise' ? [{ target: 'partner-random', title: 'Au hasard', say: 'Le dé : l\'application choisit quelqu\'un pour toi.' }] : []),
        ], tk('dodo_partner_pick'))
        else {
          say([{ text: reader === 'oral' ? 'Avec qui veux-tu parler ? Touche un visage. Pour réécouter les explications, touche le point d\'interrogation.' : seen ? 'Avec qui veux-tu parler ?' : `${intro} ${found}`, lang: 'fr-FR' }])
          if (reader !== 'oral') try { localStorage.setItem(tk('dodo_partner_pick'), '1') } catch {}
        }
      }, 300)
    })
  }

  function previewPartner(p: Partner) {
    unlockSpeech(); silence()
    const pv = voiceMap[p.id]
    if (!pv) { say([{ text: `${p.name} n'a pas encore de voix sur ce téléphone. Choisis un visage en couleur, ou touche le bouton avec la flèche pour ajouter des voix gratuites.`, lang: 'fr-FR' }], { force: true }); return }
    if (p.expressive) ensureAudioCtx()   // geste : débloque le son pour la voix expressive
    say([{ text: `${p.sayFr} ${p.gender === 'm' ? 'Il' : 'Elle'} parle ${ACCENT_FR[pv.kind]}. Voici sa voix.`, lang: 'fr-FR' },
      { text: partnerSample(p), lang: 'en-GB', voice: pv, expr: p.expressive || null, mood: 'cheerful' }], { force: true })
  }

  /** p = null : parler avec Dodo (sans partenaire). */
  function choosePartner(p: Partner | null) {
    ensureAudioCtx()
    if (!scene) return
    if (p && !voicesReady) { loadVoiceMap().then(() => choosePartner(p)); return }
    if (p && !voiceMap[p.id]) { previewPartner(p); return }
    try { if (p) localStorage.setItem(partnerKey(), p.id) } catch {}
    setPartner(p)
    activePartnerRef.current = p
    if (p) { ensureAudioCtx(); autoPausedRef.current = false; setAutoPaused(false); preloadFace(p.id) }   // geste de démarrage de l'appel : débloque l'écoute mains libres
    if (!hasLangPref()) { openLangChoice(scene, p); return }
    startChat(scene, [], p)
  }

  function randomPartner() {
    ensureAudioCtx()
    if (!voicesReady) { loadVoiceMap().then(() => randomPartner()); return }
    let last: string | null = null
    try { last = localStorage.getItem(partnerKey()) } catch {}
    const pool = PARTNERS.filter(p => voiceMap[p.id] && p.id !== last)
    const list = pool.length ? pool : PARTNERS.filter(p => voiceMap[p.id])
    if (!list.length) { choosePartner(null); return }
    choosePartner(list[Math.floor(Math.random() * list.length)])
  }

  // ---------- Aide aux devoirs : niveau scolaire ----------

  function openLevelPick(s: TutorScene) {
    silence(); stopAllRecording(); unlockSpeech()
    if (!turnsRef.current.length) leaveScreen()
    setScene(s); setView('level')
    later(() => {
      if (reader === 'oral') runTour([
        { target: 'level-title', title: 'Ton niveau', say: 'Dans quelle classe es-tu ? Touche une image. Je m\'en souviendrai jusqu\'à la rentrée de septembre.' },
        ...LEVELS.map(l => ({ target: `level-${l.id}`, title: l.label, say: l.say })),
      ], tk('dodo_level_pick'))
      else say([{ text: 'Dans quelle classe es-tu ? Touche une image. Je m\'en souviendrai jusqu\'à la rentrée de septembre.', lang: 'fr-FR' }])
    }, 300)
  }

  function chooseLevel(l: SchoolLevel) {
    if (!scene) return
    schoolLevelRef.current = l
    try { localStorage.setItem(levelKey(), JSON.stringify({ level: l, at: Date.now() })) } catch {}
    // Changement de classe en pleine séance : on garde la conversation, le niveau part au prochain message
    if (turnsRef.current.length > 0) { setView('chat'); say([{ text: 'C\'est noté.', lang: 'fr-FR' }], { force: true }); return }
    startChat(scene, [], null)
  }

  // ---------- Choix de la langue (Discuter / Surprends-moi) ----------

  const LANG_SAY: Record<ConvLang, string> = {
    en: 'Tout en anglais : toute la conversation est en anglais. Il n\'y a aucune traduction en français.',
    fr: 'Anglais avec aide en français : chaque phrase en anglais est aussi dite en français, pour que tu comprennes mieux. C\'est mieux pour commencer.',
  }

  function openLangChoice(s: TutorScene, p: Partner | null = activePartnerRef.current) {
    leaveScreen(); unlockSpeech()
    setScene(s); setView('lang'); setPartner(p); activePartnerRef.current = p
    later(() => {
      if (reader === 'oral') runTour([
        { target: 'lang-title', title: 'Langue', say: `Comment veux-tu parler avec ${p?.name || 'Dodo'} ?` },
        { target: 'lang-en', title: 'Tout en anglais', say: LANG_SAY.en },
        { target: 'lang-fr', title: 'Aide en français', say: LANG_SAY.fr },
      ], tk('dodo_lang_choice'))
      else say([{ text: `Comment veux-tu parler avec ${p?.name || 'Dodo'} ? Choisis une carte.`, lang: 'fr-FR' }])
    }, 350)
  }

  function chooseLang(v: ConvLang, then?: () => void) {
    convLangRef.current = v
    setConvLang(v)
    try { localStorage.setItem(langKey(), v) } catch {}
    then?.()
  }

  function toggleConvLang() {
    unlockSpeech(); silence()
    const v: ConvLang = isFr() ? 'en' : 'fr'
    chooseLang(v)
    say(v === 'en'
      ? [{ text: 'All in English now.', lang: 'en-GB' }, ...(reader === 'oral' ? [{ text: 'Pour avoir l\'aide en français, touche le drapeau anglais, en haut.', lang: 'fr-FR' as const }] : [])]
      : [{ text: 'D\'accord : anglais, avec l\'aide en français.', lang: 'fr-FR' }], { force: true })
  }

  // ---------- Conversation ----------

  async function startChat(s: TutorScene, learnedList: string[], p: Partner | null = s.drill === false ? activePartnerRef.current : null) {
    unlockSpeech()
    leaveScreen()
    // Partenaire seulement pour Discuter / Surprends-moi ; sa voix lit tout l'anglais de l'appel
    const pp = s.drill === false && s.id !== 'devoirs' ? p : null
    // Aide aux devoirs : toujours avec l'aide en français (sans changer le réglage enregistré)
    let saved: ConvLang = 'fr'
    try { const v = localStorage.getItem(langKey()); if (v === 'en' || v === 'fr') saved = v } catch {}
    const cl: ConvLang = s.id === 'devoirs' ? 'fr' : saved
    convLangRef.current = cl; setConvLang(cl)
    activePartnerRef.current = pp
    setPartner(pp); setShowHistory(false)
    activeVoiceRef.current = pp ? (voiceMap[pp.id] || assignPartnerVoices()[pp.id] || null) : null
    setScene(s); setView('chat'); setTurns([]); setHelp(null); setStuck(false); setError(null); setRecap(null)
    // 1re fois : présentation des boutons AVANT que Dodo ne commence
    let tourDone = true
    try { tourDone = localStorage.getItem(tk(TOUR_KEY)) === '1' } catch {}
    if (!tourDone) {
      afterTourRef.current = () => beginConversation(s, learnedList)
      later(() => startTour(), 400)
      return
    }
    await beginConversation(s, learnedList)
  }

  async function beginConversation(s: TutorScene, learnedList: string[]) {
    const id = ++convIdRef.current
    const alive = () => id === convIdRef.current && mountedRef.current
    setStatus('thinking')
    // Réplique d'ouverture fixe du catalogue (immédiate) ; sinon l'IA ouvre (Surprends-moi)
    const pp = activePartnerRef.current
    if (pp && !activeVoiceRef.current) activeVoiceRef.current = voiceMap[pp.id] || assignPartnerVoices()[pp.id] || null
    const opener = pp && s.id === 'libre' ? { en: pp.openerEn, fr: pp.openerFr } : s.openerEn ? { en: s.openerEn, fr: s.openerFr || '' } : null
    const request = opener ? null : callTutor({ action: 'start', messages: [], learned: learnedList, previous: prevTopicRef.current }, s.id)
    const who = pp ? pp.name : 'Dodo'
    await say([handsFreeRef.current && pp
      ? guide(`Écoute ${who}, puis réponds : le micro s'ouvre tout seul.`, `Listen to ${who}, then answer: the microphone opens by itself.`)
      : guide(`Écoute ${who}, puis touche le micro pour répondre.`, `Listen to ${who}, then tap the microphone to answer.`)])
    if (!alive()) return
    setStatus(st => (st === 'listening' ? st : 'thinking'))
    try {
      const t: Turn = opener
        ? { id: newId(), role: 'model', en: opener.en, fr: opener.fr, showFr: isFr() && reader !== 'oral' }
        : await request!.then((data: any) => ({ id: newId(), role: 'model' as const, en: data.replyEn, fr: data.replyFr, showFr: isFr() && reader !== 'oral' }))
      if (!alive()) return
      setTurns([t])
      await say([{ text: t.en, lang: 'en-GB', mood: 'cheerful' }, ...(isFr() && (reader === 'oral' || activePartnerRef.current) && t.fr ? [{ text: t.fr, lang: 'fr-FR' as const }] : [])])
      if (alive()) setStatus(st => (st === 'thinking' || st === 'speaking' ? 'idle' : st))
    } catch (e: any) {
      if (alive()) { fail(e.message, true); setStatus('idle') }
    }
  }

  /** Lance une visite guidée ; elle avance seule après chaque explication. */
  function runTour(all: TourStep[], key: string) {
    const steps = all.filter(st => typeof document !== 'undefined' && document.querySelector(`[data-tour="${st.target}"]`))
    if (!steps.length) {
      const next = afterTourRef.current
      afterTourRef.current = null
      if (next) next()
      return
    }
    silence()
    setTourSteps(steps); setTourKey(key)
    tourGoWith(steps, key, 0)
  }

  function startTour(full = false) {
    // Lecteur : l'essentiel (3 étapes + ❓) ; non-lecteur : tous les boutons
    const pn = activePartnerRef.current?.name
    const essentials = pn ? ['mic', 'handsfree', 'help', 'fix', 'history', 'finish', 'question'] : ['mic', 'help', 'finish', 'question']
    const all = (reader === 'oral' ? TOUR.filter(t => t.target !== 'keyboard') : TOUR).filter(t => t.target !== 'fix' || pn)
    const steps = (full || reader === 'oral' ? all.filter(t => reader !== 'oral' || t.target !== 'history') : TOUR.filter(t => essentials.includes(t.target)))
      .map(t => {
        if (!pn) return t
        if (t.target === 'finish') return { ...t, say: `Quand tu as fini, touche le bouton rouge avec le téléphone, tout en haut à droite. ${pn} te demande si tu veux un petit bilan : pouce en haut pour oui, pouce en bas pour non.` }
        if (t.target === 'help') return { ...t, say: 'L\'ampoule : si tu ne sais pas quoi répondre, tu reçois une idée de réponse.' }
        return { ...t, say: t.say.replace(/Dodo/g, pn) }
      })
    runTour(steps, tk(TOUR_KEY))
  }

  function tourGoWith(steps: TourStep[], key: string, i: number | null) {
    const token = ++tourTokenRef.current
    silence()
    if (i === null || i >= steps.length) {
      tourActiveRef.current = false
      setTourStep(null)
      try { localStorage.setItem(key, '1') } catch {}
      const next = afterTourRef.current
      afterTourRef.current = null
      if (next) window.setTimeout(next, 300)
      return
    }
    tourActiveRef.current = true
    setTourStep(i)
    say([{ text: steps[i].say, lang: 'fr-FR' }], { force: true }).then(done => {
      // Passe tout seul à l'étape suivante (personne n'a besoin de lire « Suivant »)
      if (done && tourTokenRef.current === token) {
        window.setTimeout(() => { if (tourTokenRef.current === token) tourGoWith(steps, key, i + 1) }, 900)
      }
    })
  }

  function tourGo(i: number | null) { tourGoWith(tourSteps, tourKey, i) }

  function toggleReader() {
    const v: ReadingMode = reader === 'oral' ? 'lecteur' : 'oral'
    setReader(v)
    saveReadingMode(v)
    unlockSpeech()
    say([{ text: v === 'oral' ? 'Mode écoute : je te dis tout à voix haute.' : 'Mode lecture : tu peux lire, et toucher les haut-parleurs pour écouter.', lang: 'fr-FR' }], { force: true })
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
    const convId = convIdRef.current
    setHeardCheck(null); setOfferBilan(false)
    const userTurn: Turn = { id: newId(), role: 'user', en: clean }
    const next = [...turnsRef.current, userTurn]
    setTurns(next)
    setStatus('thinking')
    if (activePartnerRef.current && SAD.test(clean)) { setPose(null); setMood('empathy') }   // compatit à CETTE phrase
    checkSentence(userTurn, prevModel)          // vérification silencieuse, en parallèle
    try {
      const data = await callTutor({ action: 'reply', messages: historyFor(next), learned })
      if (convId !== convIdRef.current) return
      if (latRef.current && !latRef.current.reply) latRef.current.reply = Date.now()
      autoPausedRef.current = false; setAutoPaused(false); autoMissRef.current = 0
      // v10.36 — la correction vient de la même réponse de l'IA (« fix ») : plus d'attente d'une 2e vérification
      let fixSeg: Seg[] = []
      let fixCard: { wrong: string; right: string } | null = null
      let fixTxt = typeof data.fix === 'string' ? data.fix.trim() : ''
      if (fixTxt.toLowerCase() === 'null') fixTxt = ''
      // L'IA de la conversation laisse parfois passer une faute : on regarde aussi la vérification séparée
      // (lancée en même temps, presque toujours déjà prête) — attente courte, 1,2 s au plus
      if (activePartnerRef.current && !fixTxt) {
        for (let i = 0; i < 8 && turnsRef.current.find(x => x.id === userTurn.id)?.fb?.state === 'checking'; i++) await new Promise(r => setTimeout(r, 150))
        if (convId !== convIdRef.current) return
        const fb = turnsRef.current.find(x => x.id === userTurn.id)?.fb
        const d = fb?.state === 'ready' ? fb.data : undefined
        if (d && !d.ok && !d.tip && d.betterEn) fixTxt = d.betterEn.trim()
      }
      if (activePartnerRef.current && fixTxt) {
        const words = (x: string): string[] => x.toLowerCase().match(/[a-z']+/g) || []
        const a = words(clean), b = words(fixTxt)
        const common = a.filter(w => b.includes(w)).length
        const looksFrench = /[àâçéèêëîïôûùüœ]/i.test(clean) || /\b(je|tu|il|elle|nous|vous|est|suis|pas|et|le|la|les|des|une|oui|non)\b/i.test(clean)
        // Pas une vraie correction : mêmes mots déplacés, phrase en français, ou phrase presque entièrement différente
        if (!looksFrench && a.length && a.slice().sort().join(' ') !== b.slice().sort().join(' ') && common / a.length >= 0.5) {
          fixCard = { wrong: clean, right: fixTxt }
          fixSeg = [{ text: `Oh, you mean: ${fixTxt}`, lang: 'en-GB', mood: 'friendly' }]
        }
      }
      // La carte s'affiche seulement quand la correction est vraiment dite (règle des deux parcours)
      const showFix = () => {
        if (!fixCard) return
        if (callFixTimerRef.current) window.clearTimeout(callFixTimerRef.current)
        setCallFix(fixCard)
        callFixTimerRef.current = window.setTimeout(() => setCallFix(null), 4500)
      }
      const t: Turn = { id: newId(), role: 'model', en: data.replyEn, fr: data.replyFr, mood: data.mood, showFr: isFr() && reader !== 'oral' }
      setTurns(prev => [...prev, t])
      sendingRef.current = false
      setStatus(s => (s === 'thinking' ? 'idle' : s))
      if (data.intent === 'end') {
        // Objectif de la scène atteint (une seule fois par conversation)
        while (correctionBusyRef.current) await new Promise(r => setTimeout(r, 300))
        if (convId !== convIdRef.current || endedRef.current === convId) return
        endedRef.current = convId
        showFix()
        const fin = await say([...fixSeg, { text: t.en, lang: 'en-GB', mood: data.mood }, ...(isFr() && (reader === 'oral' || activePartnerRef.current) && t.fr ? [{ text: t.fr, lang: 'fr-FR' as const }] : [])])
        if (!fin || convId !== convIdRef.current) return
        if (activePartnerRef.current) { finishChat(); return }
        setSceneDone(true)
        await say([guide('Bravo, tu as réussi cette conversation ! Pour ton bilan, touche le drapeau, en haut à droite.', 'Well done, you did it! For your summary, tap the flag at the top.')], { force: true })
        if (reader === 'oral' && convId === convIdRef.current) runTour(TOUR.filter(x => x.target === 'finish'), 'dodo_finish_hint')
        return
      }
      // Une correction est en train d'être lue : on ne la coupe pas ; elle relira la question ensuite
      if (correctionBusyRef.current) return
      showFix()
      const done = await say([...fixSeg, { text: t.en, lang: 'en-GB', mood: data.mood }, ...(isFr() && (reader === 'oral' || activePartnerRef.current) && t.fr ? [{ text: t.fr, lang: 'fr-FR' as const }] : [])])
      if (done && reader === 'oral' && !activePartnerRef.current) {
        const mine = turnsRef.current.find(x => x.id === userTurn.id)
        const hasFix = mine?.fb?.state === 'ready' && mine.fb.data && !mine.fb.data.ok
        const isTip = !!mine?.fb?.data?.tip
        // Le conseil désigne clairement TA réponse (le crayon est juste dessous) ; après la correction, Dodo répète sa question.
        await say([guide(hasFix ? (isTip ? 'Ta réponse est juste ! Pour une astuce, touche le bouton orange, juste sous ta réponse. Sinon, à toi !' : 'Pour voir la correction de ta réponse, touche le crayon orange, juste sous ta réponse. Sinon, à toi !') : 'À toi !',
          hasFix ? 'To see a tip about your answer, tap the orange pencil under it. Or just answer. Your turn!' : 'Your turn!')])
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

  function replayLast(slowly: boolean) {
    const last = [...turnsRef.current].reverse().find(t => t.role === 'model')
    if (!last) return
    unlockSpeech(); silence()
    if (!slowly) { say([{ text: last.en, lang: 'en-GB' }, ...(isFr() && activePartnerRef.current && last.fr ? [{ text: last.fr, lang: 'fr-FR' as const }] : [])], { force: true }); return }
    say([{ text: last.en, lang: 'en-GB' }], { force: true, rate: 0.7 })
  }

  function openStuck() {
    unlockSpeech(); silence(); setHeardCheck(null)
    setHelp(null)
    setStuck(true)
    say(isFr()
      ? [{ text: 'Si tu es bloqué, tu peux dire :', lang: 'fr-FR' },
        ...STUCK_PHRASES.flatMap(p => [{ text: p.en, lang: 'en-GB' as const }, ...((reader === 'oral' || activePartnerRef.current) ? [{ text: p.fr, lang: 'fr-FR' as const }] : [])]),
        { text: 'Touche une phrase pour la réécouter, puis dis-la au micro.', lang: 'fr-FR' }]
      : [guide('Si tu es bloqué, tu peux dire :', 'If you are stuck, you can say:'), ...STUCK_PHRASES.map(p => ({ text: p.en, lang: 'en-GB' as const })),
        guide('Touche une phrase pour la réécouter, puis dis-la au micro.', 'Tap a sentence to hear it again, then say it.')], { force: true })
  }

  async function askHelp() {
    if (!scene || status === 'thinking') return
    silence(); setHeardCheck(null)
    setStuck(false)
    setHelp({ state: 'loading' })
    try {
      const data = await callTutor({ action: 'help', messages: historyFor(turnsRef.current) })
      setHelp({ state: 'ready', items: data.suggestions })
      await say(isFr()
        ? [{ text: 'Tu peux dire par exemple :', lang: 'fr-FR' },
          ...data.suggestions.flatMap((s: Phrase) => [{ text: s.en, lang: 'en-GB' as const }, ...((reader === 'oral' || activePartnerRef.current) && s.fr ? [{ text: s.fr, lang: 'fr-FR' as const }] : [])]),
          { text: 'Touche une phrase pour la réécouter, puis répète-la au micro.', lang: 'fr-FR' }]
        : [guide('Tu peux dire par exemple :', 'You could say:'), ...data.suggestions.map((s: Phrase) => ({ text: s.en, lang: 'en-GB' as const })),
          guide('Touche une phrase pour la réécouter, puis répète-la au micro.', 'Tap a sentence to hear it again, then say it.')])
    } catch (e: any) {
      setHelp({ state: 'error' }); fail(e.message)
    }
  }

  async function openCorrection(turn: Turn) {
    const d = turn.fb?.data
    if (!d) return
    if (turn.fb?.open) { patchTurn(turn.id, t => ({ fb: { ...t.fb!, open: false }, repeat: undefined })); return }
    silence(); unlockSpeech()
    correctionBusyRef.current = true
    patchTurn(turn.id, t => ({ fb: { ...t.fb!, open: true } }))
    try {
    // 1) la correction de CETTE réponse, chaque mot anglais avec la voix anglaise
    const done = await say(isFr()
      ? [{ text: 'Tu as dit :', lang: 'fr-FR' }, { text: d.original, lang: 'en-GB' },
        ...frMix(d.explanationFr || ''), { text: d.tip ? 'Tu peux dire :' : 'On dit :', lang: 'fr-FR' }, { text: d.betterEn, lang: 'en-GB' }]
      : [{ text: 'You said:', lang: 'en-GB' }, { text: d.original, lang: 'en-GB' },
        { text: d.tip ? 'You could say:' : 'Try:', lang: 'en-GB' }, { text: d.betterEn, lang: 'en-GB' }, ...(d.explanationEn ? [{ text: d.explanationEn, lang: 'en-GB' as const }] : [])],
      { force: true })
    // 2) on reprend la discussion : Dodo répète sa question en cours, une seule fois
    const list = turnsRef.current
    const idx = list.findIndex(x => x.id === turn.id)
    const current = [...list].reverse().find(x => x.role === 'model')
    const currentIdx = current ? list.findIndex(x => x.id === current.id) : -1
    if (done && current && currentIdx > idx && !replayedRef.current.has(current.id)) {
      replayedRef.current.add(current.id)
      await say([isFr() ? { text: 'Reprenons. Dodo te demandait :', lang: 'fr-FR' } : { text: 'Back to my question:', lang: 'en-GB' },
        { text: current.en, lang: 'en-GB' }, ...(isFr() && (reader === 'oral' || activePartnerRef.current) && current.fr ? [{ text: current.fr, lang: 'fr-FR' as const }] : [])], { force: true })
    }
    } finally { correctionBusyRef.current = false }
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
      const { text: heard } = await transcribe(res.blob, { expected })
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

  /** Échec d'écoute : en mains libres, on redemande une fois, puis le micro se met en pause (pas de boucle). */
  function micMiss(msg: string) {
    if (handsFreeRef.current && activePartnerRef.current) {
      if (++autoMissRef.current >= 2) { autoPausedRef.current = true; setAutoPaused(true); fail('Je n\'ai pas compris. Je coupe le micro : touche-le quand tu es prêt.'); return }
      fail('Je n\'ai pas compris. Redis ta phrase, un peu plus fort.'); return
    }
    fail(msg)
  }

  function ensureAudioCtx() {
    try {
      if (!audioCtxRef.current) {
        const AC = window.AudioContext || (window as any).webkitAudioContext
        audioCtxRef.current = new AC()
      }
      audioCtxRef.current!.resume().catch(() => {})
    } catch { audioCtxRef.current = null }
  }

  function setHandsFree(on: boolean) {
    handsFreeRef.current = on; setHandsFreeState(on)
    try { localStorage.setItem('dodo_handsfree', on ? '1' : '0') } catch {}
  }

  /** auto = ouvert tout seul après la réplique du partenaire (mains libres) */
  function startMic(auto = false) {
    if (status === 'thinking' || micRef.current || sendingRef.current || drillRecRef.current) return
    const hf = handsFreeRef.current && !!activePartnerRef.current
    if (!auto) { autoPausedRef.current = false; setAutoPaused(false); autoMissRef.current = 0; if (hf) ensureAudioCtx() }
    autoRecRef.current = auto
    unlockSpeech()
    silence()
    setError(null); setHelp(null); setHeardCheck(null)
    if (!recorderSupported()) {
      setKeyboard(true)
      fail('Le micro n\'est pas disponible ici. Tu peux écrire ta réponse.')
      return
    }
    try { (navigator as any).audioSession && ((navigator as any).audioSession.type = 'play-and-record') } catch {}
    const rec = new VoiceRecorder({ silenceMs: hf ? HF_SILENCE_MS : null, noSpeechMs: auto ? HF_NO_SPEECH_MS : 12000, maxMs: 60000, onLevel: setLevel,
      ctx: hf ? audioCtxRef.current : null, requireAnalyser: auto })
    micRef.current = rec
    setStatus('listening')
    rec.start().catch((err: any) => {
      if (micRef.current === rec) micRef.current = null
      setStatus('idle')
      if (auto) {
        // Micro automatique refusé (ex. : l'iPhone veut un toucher) : on passe au micro manuel, sans alarme
        autoPausedRef.current = true; setAutoPaused(true)
        say([guide('Touche le micro pour parler.', 'Tap the microphone to talk.')], { force: true })
        return
      }
      showMicHelp(err?.name === 'NotFoundError' || err?.name === 'OverconstrainedError' ? 'nomic' : 'denied')
    })
    rec.done.then(async res => {
      if (micRef.current === rec) micRef.current = null
      setLevel(0)
      if (res.cancelled) { setStatus(st => (st === 'listening' ? 'idle' : st)); return }
      if (auto && !res.hadSpeech) {
        // Silence prolongé : le micro se met en pause, sans message (l'élève touche 🎤 quand il est prêt)
        autoPausedRef.current = true; setAutoPaused(true); setStatus('idle')
        say([guide('Je coupe le micro. Touche-le quand tu es prêt.', 'Tap the microphone when you are ready.')], { force: true })
        return
      }
      if (res.hadSpeech) latRef.current = { end: rec.lastSpeechAt || Date.now(), stop: Date.now() }
      if (!res.blob || !res.hadSpeech) {
        setStatus('idle')
        micMiss('Je n\'ai rien entendu. Touche le micro, parle, puis touche encore pour envoyer.')
        return
      }
      setStatus('thinking'); setInterim('…')
      try {
        const lastDodo = [...turnsRef.current].reverse().find(t => t.role === 'model')?.en || ''
        const conv = convIdRef.current
        const { text, unsure } = await transcribe(res.blob, { context: lastDodo, anyLang: scene?.id === 'devoirs' })
        if (conv !== convIdRef.current || !mountedRef.current) return   // l'élève a quitté l'écran
        if (latRef.current) latRef.current.stt = Date.now()
        setInterim('')
        if (!text) { setStatus('idle'); micMiss('Je n\'ai pas compris. Parle un peu plus fort, et réessaie.'); return }
        setStatus('idle')
        if (unsure) {
          // Mal entendu : on ne change pas de question, on fait répéter (ou l'élève confirme)
          setHeardCheck(text)
          const g = guide('Si c\'est bien ça, touche le pouce vert. Sinon, touche la croix, et redis ta phrase au micro.',
            'Is that right? Tap the green thumb for yes. Tap the cross to say it again.')
          say([{ text: 'Sorry, I\'m not sure I heard you.', lang: 'en-GB' }, g.lang === 'fr-FR' ? { text: 'J\'ai entendu :', lang: 'fr-FR' } : { text: 'I heard:', lang: 'en-GB' },
            { text, lang: 'en-GB' }, g], { force: true }).then(done => {
            // Non-lecteur, 1re fois : on montre du doigt le pouce et la croix
            let seen = false
            try { seen = localStorage.getItem(tk('dodo_heard_tour')) === '1' } catch {}
            if (done && reader === 'oral' && !seen) runTour([
              { target: 'heard-yes', title: 'Oui', say: 'Le pouce vert : oui, c\'est bien ce que j\'ai dit.' },
              { target: 'heard-no', title: 'Non', say: 'La croix : non, je redis ma phrase.' },
            ], tk('dodo_heard_tour'))
          })
          return
        }
        sendUser(text)
      } catch (e: any) {
        setInterim(''); setStatus('idle'); micMiss(e.message)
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

  /** Appel : « Corrige-moi » — le partenaire redit la bonne phrase, dans sa voix, puis reprend sa question. */
  async function correctMeCall() {
    unlockSpeech(); silence(); setHeardCheck(null)
    const list = turnsRef.current
    const mine = [...list].reverse().find(t => t.role === 'user')
    const current = [...list].reverse().find(t => t.role === 'model')
    if (!mine) { say([guide('Dis d\'abord une phrase, puis touche le crayon.', 'Say something first, then tap the pencil.')], { force: true }); return }
    if (mine.fb?.state === 'checking') { say([guide('Une seconde, je vérifie ta phrase.', 'One second, I\'m checking.')], { force: true }); return }
    const d = mine.fb?.data
    const segs: Seg[] = mine.fb?.state !== 'ready' || !d
      ? [guide('Je n\'ai pas pu vérifier cette phrase.', 'Sorry, I couldn\'t check that one.')]
      : d.ok
        ? [{ text: 'That was perfect!', lang: 'en-GB' }]
        : [{ text: d.tip ? 'Good! You could also say:' : 'You could say:', lang: 'en-GB' }, { text: d.betterEn, lang: 'en-GB' },
          ...(isFr() && d.betterFr ? [{ text: d.betterFr, lang: 'fr-FR' as const }] : [])]
    const done = await say(segs, { force: true })
    if (done && current) await say([{ text: current.en, lang: 'en-GB' }, ...(isFr() && current.fr ? [{ text: current.fr, lang: 'fr-FR' as const }] : [])], { force: true })
  }

  async function finishChat(accepted = false) {
    silence(); stopAllRecording(); setHeardCheck(null)
    // Appel avec un partenaire : on propose d'abord un petit bilan (facultatif)
    if (activePartnerRef.current && !accepted && turnsRef.current.some(t => t.role === 'user')) {
      convIdRef.current++; sendingRef.current = false; setStatus('idle')   // l'appel s'arrête : plus de réponse en route
      setOfferBilan(true)
      say([{ text: 'Thanks for the chat! Would you like a quick summary?', lang: 'en-GB' },
        guide('Tu veux un petit bilan ? Pouce en haut pour oui, pouce en bas pour non.', 'Thumbs up for yes, thumbs down for no.')], { force: true })
        .then(done => { if (done) window.setTimeout(() => react({ pose: 'wave' }, 2000), 50) })   // au revoir de la main
      return
    }
    if (accepted) {
      if (bilanBusyRef.current) return
      bilanBusyRef.current = true
      try {
        // On attend la fin de la vérification des phrases (au plus 8 s)
        for (let i = 0; i < 16 && turnsRef.current.some(t => t.fb?.state === 'checking'); i++) await new Promise(r => setTimeout(r, 500))
      } finally { bilanBusyRef.current = false }
    }
    const userTurns = turnsRef.current.filter(t => t.role === 'user')
    const whoName = activePartnerRef.current?.name || 'Dodo'
    if (!userTurns.length) { say([{ text: `Dis d'abord une phrase à ${whoName}.`, lang: 'fr-FR' }], { force: true }); return }
    if (turnsRef.current.some(t => t.fb?.state === 'checking') || status === 'thinking') {
      say([{ text: 'Attends, je vérifie tes phrases.', lang: 'fr-FR' }], { force: true }); return
    }
    const items = buildReviewItems(scene?.id, userTurns)
    const good = userTurns.filter(t => t.fb?.state === 'ready' && (t.fb.data?.ok || t.fb.data?.tip)).length
    setOfferBilan(false)
    try { localStorage.removeItem(pendingKey()) } catch {}
    setRecap({ items, picked: items.map(i => i.key), state: items.length ? 'ask' : 'declined' })
    const nb = userTurns.length
    const suite = sceneThemeOf(scene)?.scenes[(sceneThemeOf(scene)?.scenes.findIndex(x => x.id === scene?.id) ?? -2) + 1]
    const goTo = `Pour rejouer, touche les flèches.${suite ? ` Pour la suite, ${suite.label}, touche le bouton vert.` : ''} Pour revenir au début, touche la maison.`
    setRecapNext(goTo)
    if (!isFr()) {
      await say([{ text: `Well done! You said ${nb} sentence${nb > 1 ? 's' : ''} in English.${good > 0 ? ` ${good > 1 ? `${good} of them were` : 'One was'} very good.` : ''}`, lang: 'en-GB' },
        ...(items.length ? [{ text: `The most useful tip: say "${items[0].point?.example || items[0].corrected}"`, lang: 'en-GB' as const }] : [])], { force: true })
      await say([items.length
        ? guide('Je te propose de réentraîner ces phrases plus tard. Pour les garder, touche le pouce en haut. Sinon, le pouce en bas.', 'Do you want to practise these sentences again later? Thumbs up for yes. Thumbs down for no.')
        : { text: goTo, lang: 'fr-FR' }], { force: true })
      return
    }
    await say([
      { text: `Bravo ! Tu as parlé anglais avec ${whoName} : ${nb} phrase${nb > 1 ? 's' : ''}.${good > 0 ? ` ${good > 1 ? `${good} phrases étaient` : 'Une phrase était'} très bien.` : ''}`, lang: 'fr-FR' },
      ...(items.length ? [{ text: 'Le conseil le plus utile : on dit', lang: 'fr-FR' as const }, { text: items[0].point?.example || items[0].corrected, lang: 'en-GB' as const }, { text: items[0].point
          ? `Je te propose de retravailler ${items.length > 1 ? `${items.length} points` : 'ce point'}, avec de nouvelles phrases. Pour ${items.length > 1 ? 'les' : 'le'} garder, touche le pouce en haut. Sinon, le pouce en bas.`
          : `Je te propose de réentraîner ${items.length > 1 ? `${items.length} phrases` : 'cette phrase'}. Pour ${items.length > 1 ? 'les' : 'la'} garder, touche le pouce en haut. Sinon, le pouce en bas.`, lang: 'fr-FR' as const }]
        : [{ text: goTo, lang: 'fr-FR' as const }]),
    ], { force: true })
  }

  async function saveRecap() {
    if (!recap) return
    const chosen = recap.items.filter(i => recap.picked.includes(i.key))
    if (!chosen.length) { setRecap({ ...recap, state: 'declined' }); return }
    setRecap({ ...recap, state: 'saving' })
    try {
      await callTutor({ action: 'review', items: chosen.map(i => ({ ...i, point: !!i.point, example: i.point?.example })) })
      setRecap(r => r && { ...r, state: 'saved' })
      say([{ text: 'C\'est noté ! Tu les retrouveras dans tes révisions.', lang: 'fr-FR' }, { text: view === 'drill' ? 'Pour avoir une conversation avec Dodo, touche le bouton bleu.' : recapNext, lang: 'fr-FR' }], { force: true })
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
          {i.point ? (
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold text-primary-700">📌 {i.rule}{i.point.times > 1 ? ` · ${i.point.times} fois` : ''}</div>
              <div className="font-semibold text-gray-900">{i.point.wrong && <><span className="line-through text-gray-400">{i.point.wrong}</span> → </>}{i.point.right}</div>
              {i.reason && <div className="text-xs text-muted">{i.reason}</div>}
            </div>
          ) : (
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-gray-900">{i.corrected}</div>
              {i.fr && <div className="text-xs text-muted italic">🇫🇷 {i.fr}</div>}
            </div>
          )}
          <button onClick={() => { silence(); say(i.point ? [{ text: i.point.example || i.point.right, lang: 'en-GB' }] : [{ text: i.corrected, lang: 'en-GB' }], { force: true }) }}
            className="w-10 h-10 shrink-0 rounded-full bg-primary-50 text-lg" aria-label="Écouter">🔊</button>
        </div>
      ))}
      {recap.state === 'ask' && (
        <div className="flex gap-2">
          <button onClick={() => { setRecap({ ...recap, state: 'declined' }); say([{ text: view === 'drill' ? 'D\'accord. Pour avoir une conversation avec Dodo, touche le bouton bleu.' : `D'accord. ${recapNext}`, lang: 'fr-FR' }], { force: true }) }}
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
        { text: 'Maintenant, pour utiliser ces phrases dans une conversation avec Dodo, touche le bouton bleu.', lang: 'fr-FR' }])
    }
  }

  // ======================= RENDU =======================

  const speakerBtn = (text: string, lang: 'en-GB' | 'fr-FR' = 'fr-FR', label = 'Écouter') => (
    <button onClick={() => { silence(); say([{ text, lang }], { force: true }) }}
      className="w-11 h-11 shrink-0 rounded-full bg-primary-700 text-white text-lg shadow-soft" aria-label={label}>🔊</button>
  )

  const tourOverlay = tourStep !== null && tourSteps[tourStep] ? (
    <TutorTour steps={tourSteps} index={tourStep} onGo={tourGo}
      onReplay={() => tourGo(tourStep)} />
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

  /** Bouton 📖 / 👂 : change le mode lecture / écoute (présent sur tous les écrans du Coach). */
  const readerToggle = (
    <button data-tour="reader" onClick={toggleReader}
      className="w-12 h-12 shrink-0 rounded-full bg-white border-2 border-rule text-2xl"
      aria-label={reader === 'oral' ? 'Mode écoute. Toucher pour passer en mode lecture' : 'Mode lecture. Toucher pour passer en mode écoute'}>
      {reader === 'oral' ? '👂' : '📖'}
    </button>
  )

  /** Petit haut-parleur séparé, posé sur une carte : dit ce qu'elle fait SANS l'ouvrir. */
  const cardSpeaker = (text: string, label: string, tour?: string) => (
    <button data-tour={tour} onClick={e => { e.stopPropagation(); unlockSpeech(); silence(); say([{ text, lang: 'fr-FR' }], { force: true }) }}
      className="absolute top-1.5 right-1.5 w-12 h-12 rounded-full bg-white/90 border border-rule text-lg shadow-soft"
      aria-label={`Écouter : ${label}`}>🔊</button>
  )

  // ----- Accueil -----
  autoArmRef.current = null   // réassigné seulement dans l'écran d'appel
  if (view === 'home') {
    return (
      <Container className="space-y-4 pb-6">
        <div className="flex items-center gap-3 pt-1">
          <Mascot pose="happy" size={64} animation="wave" />
          <div className="flex-1">
            <h1 className="text-xl font-display font-bold text-primary-900">Une conversation avec Dodo</h1>
            <p className="text-sm text-muted">Touche une image pour choisir.</p>
          </div>
          {readerToggle}
          <button data-tour="h-guide" onClick={() => { unlockSpeech(); runTour(HOME_TOUR, tk(HOME_TOUR_KEY)) }}
            className="w-12 h-12 shrink-0 rounded-full bg-primary-700 text-white text-xl shadow-soft animate-breath" aria-label="Écouter le guide">🔊</button>
        </div>

        {recap && recap.state !== 'declined' && (
          <div data-tour="h-pending" className="relative">
            {recapPanel('Ton dernier appel, à retravailler :')}
            <button onClick={() => { unlockSpeech(); say([{ text: 'Ton dernier appel s\'est arrêté sans bilan. Voici ce que je te propose de retravailler. Pour le garder, touche le pouce en haut. Sinon, le pouce en bas.', lang: 'fr-FR' }], { force: true }) }}
              className="absolute top-3 right-3 w-11 h-11 rounded-full bg-primary-700 text-white text-lg shadow" aria-label="Écouter le bilan proposé">🔊</button>
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {FREE_SCENES.map((s, i) => (
            <div key={s.id} className="relative">
              <button data-tour={`h-${s.id}`} onClick={() => openScene(s)}
                className={`w-full rounded-2xl p-4 min-h-[120px] flex flex-col items-center justify-center gap-1.5 border-2 shadow-soft active:scale-95 transition
                  ${s.id === 'surprise' ? 'border-accent-500 bg-accent-50' : 'border-primary-300 bg-primary-50'}`}>
                <Emo e={s.emoji} size={56} />
                <span className="text-sm font-bold text-primary-900 text-center">{s.label}</span>
              </button>
              {cardSpeaker(s.say, s.label, i === 0 ? 'h-card-speaker' : undefined)}
            </div>
          ))}
        </div>

        <div className="text-xs font-bold uppercase text-muted pt-1">Apprendre à parler dans une situation</div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {TUTOR_THEMES.map(t => (
            <div key={t.id} className="relative">
              <button data-tour={`h-${t.id}`} onClick={() => openTheme(t)}
                className={`w-full rounded-2xl p-4 min-h-[120px] flex flex-col items-center justify-center gap-1.5 border-2 shadow-soft active:scale-95 transition ${t.color.card} ${t.color.border}`}>
                <Emo e={t.emoji} size={56} />
                <span className={`text-sm font-bold text-center leading-tight ${t.color.text}`}>{t.label}</span>
              </button>
              {cardSpeaker(t.say, t.label)}
            </div>
          ))}
        </div>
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
          <Emo e={theme.emoji} size={40} />
          <h1 data-tour="theme-title" className={`flex-1 text-lg font-display font-bold ${theme.color.text}`}>{theme.label}</h1>
          {readerToggle}
        </div>
        <button onClick={() => { unlockSpeech(); listenChoicesFor(theme) }}
          className={`w-full flex items-center justify-center gap-3 rounded-2xl p-3 border-2 font-bold ${theme.color.card} ${theme.color.border} ${theme.color.text}`}
          aria-label="Écouter les choix">
          <span className="text-2xl" aria-hidden>🔊</span> Écouter les choix
        </button>
        <div className="space-y-3">
          {theme.scenes.map(s => (
            <div key={s.id} className="relative">
              <button data-tour={`s-${s.id}`} onClick={() => openScene(s)}
                className={`w-full flex items-center gap-4 rounded-2xl p-4 pr-16 min-h-[76px] border-2 bg-white shadow-soft active:scale-[0.98] transition text-left ${theme.color.border}`}>
                <Emo e={s.emoji} size={52} />
                <span className={`flex-1 font-semibold ${theme.color.text}`}>{s.label}</span>
              </button>
              <button onClick={() => { unlockSpeech(); silence(); say([{ text: s.say, lang: 'fr-FR' }], { force: true }) }}
                className="absolute top-1/2 -translate-y-1/2 right-3 w-12 h-12 rounded-full bg-white border border-rule text-lg shadow-soft"
                aria-label={`Écouter : ${s.label}`}>🔊</button>
            </div>
          ))}
        </div>
        {tourOverlay}
      </Container>
    )
  }

  // ----- Situation : comprendre la mission, puis commencer ou se préparer -----
  if (view === 'scene' && scene) {
    const hasPrep = !!SCENE_CONTENT[scene.id]
    return (
      <Container className="space-y-5 pb-6">
        <div className="flex items-center gap-3 pt-1">
          {backBtn(() => { leaveScreen(); setView(theme ? 'theme' : 'home') })}
          <h1 className="flex-1 text-lg font-display font-bold text-primary-900">{scene.label}</h1>
          {readerToggle}
        </div>
        <button data-tour="mission" onClick={() => { unlockSpeech(); silence(); say([{ text: scene.mission || scene.say, lang: 'fr-FR' }], { force: true }) }}
          className="w-full flex flex-col items-center gap-2 rounded-3xl bg-white border-2 border-rule p-4 shadow-soft" aria-label="Écouter la mission">
          <Emo e={scene.emoji} size={110} className="animate-breathe" />
          <div className="text-center text-primary-900 font-semibold">🔊 {scene.mission || scene.say}</div>
        </button>
        <div className="relative">
          <button data-tour="play" onClick={() => startChat(scene, learned)}
            className="w-full rounded-2xl p-5 pr-16 min-h-[88px] bg-primary-700 text-white shadow-soft active:scale-[0.98] transition flex items-center gap-4 text-left">
            <span className="text-4xl" aria-hidden>🎤▶️</span>
            <span><span className="block text-lg font-bold">Commencer</span><span className="text-sm opacity-90">Avoir une conversation avec Dodo</span></span>
          </button>
          <button onClick={() => { unlockSpeech(); silence(); say([{ text: 'Commencer : avoir une conversation avec Dodo.', lang: 'fr-FR' }], { force: true }) }}
            className="absolute top-1/2 -translate-y-1/2 right-3 w-12 h-12 rounded-full bg-white/90 text-lg" aria-label="Écouter : Commencer">🔊</button>
        </div>
        {hasPrep && (
          <div className="relative">
            <button data-tour="learn" onClick={startDrill}
              className={`w-full rounded-2xl p-5 pr-16 min-h-[88px] text-white shadow-soft active:scale-[0.98] transition flex items-center gap-4 text-left ${reader === 'oral' ? 'bg-emerald-600 ring-4 ring-emerald-300' : 'bg-emerald-500'}`}>
              <span className="text-4xl" aria-hidden>🦤💬</span>
              <span><span className="block text-lg font-bold">M&apos;aider d&apos;abord</span><span className="text-sm opacity-90">Apprendre les mots et les phrases utiles avant de parler</span></span>
            </button>
            <button onClick={() => { unlockSpeech(); silence(); say([{ text: 'M\'aider d\'abord : apprendre les mots et les phrases utiles, avant la conversation avec Dodo.', lang: 'fr-FR' }], { force: true }) }}
              className="absolute top-1/2 -translate-y-1/2 right-3 w-12 h-12 rounded-full bg-white/90 text-lg" aria-label="Écouter : M'aider d'abord">🔊</button>
          </div>
        )}
        {tourOverlay}
      </Container>
    )
  }

  // ----- Atelier phrases -----
  // ----- Choix du partenaire (Discuter / Surprends-moi) -----
  if (view === 'partner' && scene) {
    let lastId: string | null = null
    try { lastId = localStorage.getItem(partnerKey()) } catch {}
    const last = getPartner(lastId)
    const lastOk = !!(last && voiceMap[last.id])
    return (
      <Container className="space-y-4 pb-6">
        <div className="flex items-center gap-3 pt-1">
          {backBtn(() => { leaveScreen(); setView('home') })}
          <Emo e={scene.emoji} size={36} />
          <h1 data-tour="partner-title" className="flex-1 text-lg font-display font-bold text-primary-900">Avec qui veux-tu parler ?</h1>
          <button onClick={() => { try { localStorage.removeItem(tk('dodo_partner_pick')) } catch {}; openPartnerPick(scene) }}
            className="w-12 h-12 shrink-0 rounded-full bg-white border border-rule text-lg" aria-label="Réécouter les explications">❓</button>
          {readerToggle}
        </div>
        {last && lastOk && (
          <button data-tour="partner-last" onClick={() => choosePartner(last)}
            className="w-full flex items-center gap-4 rounded-3xl p-3 pr-5 bg-emerald-500 text-white shadow-soft active:scale-[0.98] transition text-left"
            aria-label={`Rappeler ${last.name}`}>
            <PartnerFace key={last.id} p={last} size={72} round />
            <span className="flex-1"><span className="block text-lg font-bold">📞 Rappeler {last.name}</span><span className="text-sm opacity-90">Continuer avec ton partenaire</span></span>
          </button>
        )}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {PARTNERS.filter(p => !voicesReady || voiceMap[p.id]).map(p => {
            const pv = voiceMap[p.id]
            const off = voicesReady && !pv
            const F = FLAG[pv?.kind || p.voice]
            return (
              <div key={p.id} className="relative">
                <button data-tour={`partner-${p.id}`} onClick={() => choosePartner(p)}
                  className={`w-full rounded-3xl overflow-hidden border-4 shadow-soft active:scale-95 transition text-left ${partner?.id === p.id ? 'border-primary-700' : 'border-white'} ${off ? 'opacity-50 grayscale' : ''}`}
                  aria-label={`${p.name}, ${pv ? ACCENT_FR[pv.kind] : 'voix indisponible sur cet appareil'}`}>
                  <PartnerFace p={p} />
                  <div className="bg-white px-3 py-2">
                    <div className="font-bold text-primary-900">{p.name}</div>
                    <div className="flex items-center gap-1.5 text-xs text-muted">{off ? <span aria-hidden className="text-base">🔇</span> : <F size={18} />}{pv ? ACCENT_FR[pv.kind] : off ? 'ne parle pas ici' : '…'}</div>
                    {p.expressive ? <div className="text-[11px] font-semibold text-accent-700">✨ voix expressive (essai)</div>
                      : pv && voiceLabel(pv) && <div className="text-[11px] text-muted">🗣️ voix « {voiceLabel(pv)} »</div>}
                  </div>
                </button>
                <button onClick={() => previewPartner(p)}
                  className="absolute top-2 right-2 w-12 h-12 rounded-full bg-white/95 shadow text-lg" aria-label={`Écouter ${p.name}`}>🔊</button>
              </div>
            )
          })}
          <div className="relative">
            <button data-tour="partner-dodo" onClick={() => choosePartner(null)}
              className="w-full h-full min-h-[200px] rounded-3xl border-4 border-white bg-gradient-to-br from-primary-300 to-primary-700 shadow-soft flex flex-col items-center justify-center gap-2 active:scale-95 transition"
              aria-label="Parler avec Dodo">
              <Mascot pose="happy" size={110} animation="breathe" />
              <span className="font-bold text-white">Dodo</span>
            </button>
          </div>
          {voicesReady && PARTNERS.some(p => !voiceMap[p.id]) && <button data-tour="partner-addvoice" onClick={() => {
              const open = !voiceHelp; setVoiceHelp(open); unlockSpeech(); silence()
              if (open) { say([{ text: addVoiceSay(), lang: 'fr-FR' }], { force: true }); window.setTimeout(() => document.getElementById('voice-help')?.scrollIntoView({ behavior: 'smooth' }), 60) }
            }}
            className="rounded-3xl border-4 border-dashed border-primary-300 bg-white min-h-[200px] flex flex-col items-center justify-center gap-2 shadow-soft active:scale-95 transition"
            aria-label="Ajouter des voix gratuites">
            <span className="text-5xl" aria-hidden>📥</span><span className="font-bold text-primary-900 text-center px-2">Ajouter des voix</span>
          </button>}
          {scene.id === 'surprise' && (
            <button data-tour="partner-random" onClick={randomPartner}
              className="rounded-3xl border-4 border-accent-500 bg-accent-50 min-h-[200px] flex flex-col items-center justify-center gap-2 shadow-soft active:scale-95 transition"
              aria-label="Choisis pour moi">
              <span className="text-5xl" aria-hidden>🎲</span><span className="font-bold text-accent-700 text-center px-2">Choisis pour moi</span>
            </button>
          )}
        </div>
        {voiceHelp && (
          <div id="voice-help" className="rounded-2xl border-2 border-primary-300 bg-primary-50 p-4 space-y-2 text-sm text-gray-900">
            <div className="flex items-center justify-between">
              <span className="font-bold text-primary-900">📥 Ajouter des voix gratuites — pour un adulte qui sait lire</span>
              <button onClick={() => { silence(); say([{ text: addVoiceSay(), lang: 'fr-FR' }], { force: true }) }} className="w-11 h-11 rounded-full bg-white text-lg" aria-label="Réécouter">🔊</button>
            </div>
            <div><b>iPhone / iPad :</b> Réglages → 🔍 « Contenu énoncé » → Voix → Anglais → choisis une voix du Royaume-Uni (Kate, Serena ou Martha) → touche le nuage ⬇️. Pour une voix américaine : choisis une voix des États-Unis.</div>
            <div><b>Android :</b> Paramètres → 🔍 « synthèse vocale » → Moteur Google → ⚙️ → Installer les données vocales → ajoute Anglais (Royaume-Uni), Anglais (États-Unis), Anglais (Nigeria).</div>
            <div className="text-muted">Ensuite, ferme complètement DodoLingua (balaye vers le haut) et rouvre-le : les nouveaux amis apparaissent.</div>
          </div>
        )}
        {tourOverlay}
      </Container>
    )
  }

  // ----- Aide aux devoirs : choix du niveau -----
  if (view === 'level' && scene) {
    return (
      <Container className="space-y-4 pb-6">
        <div className="flex items-center gap-3 pt-1">
          {backBtn(() => { if (turnsRef.current.length) { silence(); setView('chat') } else { leaveScreen(); setView('home') } })}
          <Emo e={scene.emoji} size={36} />
          <h1 data-tour="level-title" className="flex-1 text-lg font-display font-bold text-primary-900">Dans quelle classe es-tu ?</h1>
          {readerToggle}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {LEVELS.map(l => (
            <div key={l.id} className="relative">
              <button data-tour={`level-${l.id}`} onClick={() => chooseLevel(l.id)}
                className="w-full rounded-3xl p-4 min-h-[130px] flex flex-col items-center justify-center gap-2 border-4 border-primary-200 bg-primary-50 shadow-soft active:scale-95 transition"
                aria-label={l.label}>
                <span className="text-5xl" aria-hidden>{l.emoji}</span>
                <span className="font-bold text-primary-900 text-center">{l.label}</span>
              </button>
              <button onClick={() => { unlockSpeech(); silence(); say([{ text: l.say, lang: 'fr-FR' }], { force: true }) }}
                className="absolute top-2 right-2 w-12 h-12 rounded-full bg-white/95 shadow text-lg" aria-label={`Écouter : ${l.label}`}>🔊</button>
            </div>
          ))}
        </div>
        {tourOverlay}
      </Container>
    )
  }

  // ----- Choix de la langue avant « Discuter » / « Surprends-moi » -----
  if (view === 'lang' && scene) {
    const card = (v: ConvLang, flag: ReactNode, title: string, sub: string) => (
      <div className="relative">
        <button data-tour={`lang-${v}`} onClick={() => chooseLang(v, () => startChat(scene, []))}
          className={`w-full rounded-3xl p-5 pr-16 min-h-[120px] flex items-center gap-4 text-left border-4 shadow-soft active:scale-[0.98] transition
            ${convLang === v ? 'border-primary-700 bg-primary-50' : 'border-rule bg-white'}`}
          aria-label={title}>
          <span className="flex flex-col items-center gap-1 shrink-0" aria-hidden>{flag}</span>
          <span><span className="block text-lg font-bold text-primary-900">{title}{convLang === v ? ' ✓' : ''}</span><span className="text-sm text-muted">{sub}</span></span>
        </button>
        <button onClick={() => { unlockSpeech(); silence(); say([{ text: LANG_SAY[v], lang: 'fr-FR' }], { force: true }) }}
          className="absolute top-1/2 -translate-y-1/2 right-3 w-12 h-12 rounded-full bg-white border border-rule text-lg" aria-label={`Écouter : ${title}`}>🔊</button>
      </div>
    )
    return (
      <Container className="space-y-4 pb-6">
        <div className="flex items-center gap-3 pt-1">
          {backBtn(() => { leaveScreen(); if (scene.id === 'devoirs') setView('home'); else openPartnerPick(scene) })}
          <Emo e={scene.emoji} size={36} />
          <h1 data-tour="lang-title" className="flex-1 text-lg font-display font-bold text-primary-900">{scene.label}</h1>
          {readerToggle}
        </div>
        <div className="flex justify-center"><Mascot pose="happy" size={110} animation="breathe" /></div>
        {card('en', <FlagUK size={56} />, 'Tout en anglais', 'Aucune traduction en français')}
        {card('fr', <><FlagUK size={56} /><FlagFR size={42} /></>, 'Anglais + aide en français', 'Chaque phrase est aussi dite en français')}
        {tourOverlay}
      </Container>
    )
  }

  if (view === 'drill' && scene) {
    const done = !!phrases && drillIdx >= phrases.length
    const p = phrases && !done ? phrases[drillIdx] : null
    const okCount = drillScores.filter(s => (s || 0) >= PASS_SCORE).length
    return (
      <Container className="space-y-4 pb-6">
        <div className="flex items-center gap-3 pt-1">
          {backBtn(() => { leaveScreen(); setView('scene') })}
          <Emo e={scene.emoji} size={32} />
          <h1 className="flex-1 text-base font-display font-bold text-primary-900 truncate">{scene.label}</h1>
          <button onClick={() => startChat(scene, (phrases || []).slice(0, Math.max(drillIdx, 1)).filter(x => x.kind === 'phrase').map(x => x.en))}
            className="h-12 px-4 rounded-full bg-primary-700 text-white font-bold flex items-center gap-1 shrink-0" aria-label="Commencer la conversation avec Dodo">
            <span aria-hidden>🎤▶️</span><span className="text-sm">Commencer</span>
          </button>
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
            <button onClick={() => startChat(scene, phrases.filter(x => x.kind === 'phrase').map(x => x.en))}
              className="w-full rounded-2xl p-4 bg-primary-700 text-white font-bold text-lg shadow-soft" aria-label="Commencer la conversation avec Dodo">🎤▶️ Commencer</button>
            <button onClick={startDrill} className="w-full rounded-2xl p-3 bg-white border border-rule font-semibold">🔁 Recommencer</button>
          </div>
        )}
        {tourOverlay}
      </Container>
    )
  }

  // ----- Conversation -----
  if (!scene) return null
  // v10.16 — mains libres : après la réplique du partenaire, le micro s'ouvre tout seul
  autoArmRef.current = () => {
    if (!handsFreeRef.current || !activePartnerRef.current || view !== 'chat' || autoPausedRef.current) return
    if (micRef.current || sendingRef.current || drillRecRef.current || correctionBusyRef.current) return
    if (heardCheck || offerBilan || recap || leaveAsk || keyboard || micHelp || tourStep !== null || showHistory) return
    if (endedRef.current === convIdRef.current || document.visibilityState !== 'visible') return
    const last = turnsRef.current[turnsRef.current.length - 1]
    if (!last || last.role !== 'model') return
    startMic(true)
  }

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
  const who = partner ? partner.name : 'Dodo'
  // Appel « FaceTime » : on ne garde au premier plan que le dernier échange (historique sur 💬)
  const call = !!partner
  // Appel : AUCUN texte à l'écran (conversation de vive voix) ; l'écrit reste disponible sur 💬
  const shownTurns = call && !showHistory ? [] : turns
  const nextScene = sceneTheme ? sceneTheme.scenes[sceneTheme.scenes.findIndex(x => x.id === scene.id) + 1] || null : null

  return (
    <Container className="relative flex flex-col h-[calc(100dvh-146px-env(safe-area-inset-top)-env(safe-area-inset-bottom))] overflow-hidden">
      {/* Barre d'outils */}
      <div className="flex items-center gap-2 pt-1 pb-2">
        <div data-tour="back">{backBtn(() => guardLeave(() => { leaveScreen(); setTurns([]); if (scene.id === 'devoirs') setView('home'); else if (scene.drill === false) openPartnerPick(scene); else setView('scene') }))}</div>
        <div className="flex-1 min-w-0 text-sm font-bold text-primary-900 truncate flex items-center gap-1.5">{partner ? <PartnerFace key={partner.id} p={partner} size={30} round /> : <Emo e={scene.emoji} size={26} />}<span className="truncate">{partner ? partner.name : scene.label}</span></div>
        {scene.id === 'devoirs' && (
          <button data-tour="level" onClick={() => openLevelPick(scene)} className="w-11 h-11 rounded-full bg-white border border-rule text-lg"
            aria-label="Changer de classe">{LEVELS.find(l => l.id === schoolLevelRef.current)?.emoji || '🎒'}</button>
        )}
        <button onClick={() => startTour(true)} disabled={status === 'thinking'}
          data-tour="question" className="w-11 h-11 rounded-full bg-white border border-rule text-lg" aria-label="Comment utiliser cet écran">❓</button>
        <button data-tour="lang" onClick={toggleConvLang}
          className="h-12 min-w-12 px-2 rounded-full bg-white border border-rule flex items-center justify-center gap-0.5" aria-label={isFr() ? 'Anglais avec aide en français : toucher pour tout en anglais' : 'Tout en anglais : toucher pour avoir l\'aide en français'}><FlagUK size={22} />{isFr() && <FlagFR size={18} />}</button>
        <button data-tour="voice" onClick={() => { if (voiceOn) silence(); setVoiceOn(v => !v) }}
          className={`w-12 h-12 rounded-full text-lg ${voiceOn ? 'bg-primary-700 text-white' : 'bg-white border border-rule'}`}
          aria-label={voiceOn ? 'Couper la voix' : 'Activer la voix'}>{voiceOn ? '🔊' : '🔇'}</button>
        <button data-tour="finish" onClick={() => finishChat(sceneDone)}
          className={`h-12 px-3 rounded-full text-white text-lg font-bold disabled:opacity-40 ${call ? 'bg-red-500' : 'bg-accent-500'} ${sceneDone ? 'animate-pulse ring-4 ring-accent-300' : ''}`} aria-label={call ? 'Raccrocher et voir le bilan' : 'Terminer la conversation'}>{call ? '📞' : '🏁'}</button>
      </div>

      <div className={call ? 'relative flex-1 min-h-[180px]' : 'contents'}>
      {/* « Appel vidéo » avec Dodo */}
      {!call && <div className={`relative shrink-0 rounded-3xl overflow-hidden ${keyboard ? 'h-20' : 'h-40 sm:h-48 md:h-56 [@media(max-height:620px)]:h-20'} flex items-center justify-center bg-gradient-to-br ${sceneTheme ? callBg[sceneTheme.id] || 'from-primary-500 to-primary-900' : 'from-primary-500 to-primary-900'}`}>
        {/* Halos qui réagissent à la voix */}
        <div className={`absolute rounded-full bg-white/15 transition-transform duration-150 ${status === 'speaking' ? 'animate-ping' : ''}`}
          style={{ width: 150, height: 150, transform: `scale(${status === 'listening' ? 1 + level * 0.9 : 1})` }} />
        <div className="absolute rounded-full bg-white/20" style={{ width: 120, height: 120, transform: `scale(${status === 'listening' ? 1 + level * 0.5 : 1})`, transition: 'transform 120ms' }} />
        <div className="relative z-10"><Mascot pose={ui.pose} size={keyboard ? 64 : 130} animation={status === 'speaking' ? 'talk' : status === 'listening' ? 'listen' : 'breathe'} /></div>
        <div className="absolute top-2 left-3 text-white/90 text-xs font-bold drop-shadow">Dodo</div>
        <span className={`absolute bottom-2 left-1/2 -translate-x-1/2 text-[11px] px-2.5 py-1 rounded-full font-bold shadow ${ui.cls}`}>
          {status === 'thinking' ? 'Dodo réfléchit…' : ui.label}
        </span>
      </div>}

      {/* Appel plein écran avec le partenaire */}
      {call && partner && (
        <div className="absolute inset-0 rounded-3xl overflow-hidden" style={{ background: partner.bg }}>
          <TalkingFace key={partner.id} id={partner.id} name={partner.name} bg={partner.bg} talking={partnerTalking} onWordRef={onWordRef} mood={mood} pose={pose} nod={nod}
            warm={([...turns].reverse().find(t => t.role === 'model')?.mood ?? 'warm') !== 'casual'} />
          {leaveAsk && (
            <div className="absolute inset-0 z-20 bg-black/55 flex flex-col items-center justify-center gap-4 p-4 text-center">
              <div className="bg-white rounded-2xl px-4 py-3 shadow text-primary-900 font-bold text-base max-w-xs">📝 Avant de partir, on fait le bilan ? Il sert à préparer tes révisions.</div>
              <div className="flex gap-4">
                <button onClick={() => { setLeaveAsk(null); finishChat(true) }}
                  className="w-28 h-28 rounded-3xl bg-accent-500 text-white shadow-lg flex flex-col items-center justify-center gap-1" aria-label="Oui, faire le bilan"><span className="text-5xl">👍</span><span className="text-sm font-bold">Bilan</span></button>
                <button onClick={() => { const p = leaveAsk.proceed; setLeaveAsk(null); try { localStorage.removeItem(pendingKey()) } catch {} ; p() }}
                  className="w-28 h-28 rounded-3xl bg-white text-primary-900 shadow-lg flex flex-col items-center justify-center gap-1" aria-label="Non, partir quand même"><span className="text-5xl">🚪</span><span className="text-sm font-bold">Partir</span></button>
              </div>
            </div>
          )}
          {callFix && (
            // Correction : ta phrase (❌) puis la bonne (✅), dite à voix haute par le partenaire ; disparaît seule
            <div role="status" className="absolute left-3 right-3 bottom-14 z-10 space-y-1.5 pointer-events-none animate-[fadeIn_200ms_ease]">
              <div className="flex items-center gap-2 bg-white/95 rounded-2xl px-3 py-2 shadow text-base text-primary-900"><span className="text-xl shrink-0" aria-label="Ta phrase">❌</span><span className="line-through decoration-red-400/70">{callFix.wrong}</span></div>
              <div className="flex items-center gap-2 bg-white rounded-2xl px-3 py-2 shadow text-lg font-bold text-primary-900"><span className="text-xl shrink-0" aria-label="On dit">✅</span><span>{callFix.right}</span></div>
            </div>
          )}
          {status === 'speaking' && !offerBilan && (
            <button onClick={() => startMic()} className="absolute inset-0 w-full h-full cursor-pointer" aria-label={`Prendre la parole (couper ${partner.name})`} />
          )}
          {status === 'listening' && <div className="absolute inset-0 rounded-3xl pointer-events-none" style={{ boxShadow: `inset 0 0 0 ${4 + level * 14}px rgba(59,130,246,.75)` }} />}
          <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-black/45 text-white text-sm font-bold rounded-full px-3 py-1.5">
            {(() => { const F = FLAG[voiceMap[partner.id]?.kind || partner.voice]; return <F size={18} /> })()}{partner.name}
            {partnerTalking && <span className="flex items-end gap-0.5 h-4 ml-1" aria-hidden>{[0, 1, 2, 3].map(i => <span key={i} className="w-1 h-4 rounded-full bg-white animate-eq origin-bottom" style={{ animationDelay: `${i * 0.12}s` }} />)}</span>}
          </div>
          <button onClick={() => {
              const on = !handsFree
              setHandsFree(on)
              if (!on && micRef.current) stopMic(true)
              if (on) { ensureAudioCtx(); autoPausedRef.current = false; setAutoPaused(false) }
              say([{ text: on ? 'Mains libres : le micro s\'ouvre tout seul quand ' + partner.name + ' a fini de parler.' : 'Micro coupé. Touche le gros micro pour parler.', lang: 'fr-FR' }], { force: true })
            }} data-tour="handsfree"
            className={`absolute top-3 right-[4.25rem] w-12 h-12 rounded-full text-xl shadow ${handsFree ? 'bg-white/90' : 'bg-gray-700 text-white'}`}
            aria-label={handsFree ? 'Mains libres activé. Toucher pour couper le micro automatique' : 'Micro automatique coupé. Toucher pour le rétablir'}>
            {/* v10.36 — un micro (et non un haut-parleur barré) : le seul haut-parleur de l'écran est la voix, en haut */}
            <span className="relative inline-block">🎙️{!handsFree && <span aria-hidden className="absolute left-1/2 top-1/2 w-7 h-[3px] bg-red-500 rounded -translate-x-1/2 -translate-y-1/2 rotate-45" />}</span>
          </button>
          <button onClick={() => setShowHistory(h => !h)} data-tour="history"
            className={`absolute top-3 right-3 w-12 h-12 rounded-full text-xl shadow ${showHistory ? 'bg-primary-700 text-white' : 'bg-white/90'}`}
            aria-label={showHistory ? 'Masquer la conversation écrite' : 'Voir toute la conversation écrite'}>💬</button>
          <span className={`absolute bottom-3 left-1/2 -translate-x-1/2 text-[11px] px-2.5 py-1 rounded-full font-bold shadow ${ui.cls} ${status === 'speaking' || offerBilan ? 'hidden' : ''}`}>
            {status === 'thinking' ? `${who} réfléchit…` : status === 'speaking' ? `${who} parle` : status === 'listening' ? (handsFree ? '🎙️ Micro ouvert' : ui.label) : handsFree && !autoPaused ? ui.label : '🎤 Touche le micro quand tu es prêt'}
          </span>
          {offerBilan && (
            <div className="absolute inset-x-3 bottom-3 z-20 flex gap-3">
              <button onClick={() => { setOfferBilan(false); silence(); try { localStorage.removeItem(pendingKey()) } catch {} ; const id = convIdRef.current; say([{ text: 'See you soon!', lang: 'en-GB' }], { force: true }).then(() => { if (id === convIdRef.current && scene) openPartnerPick(scene) }) }}
                className="flex-1 py-4 rounded-2xl bg-white/95 shadow font-semibold flex flex-col items-center" aria-label="Non merci, au revoir"><span className="text-3xl">👎</span><span className="text-xs">{isFr() || reader === 'oral' ? 'Non merci' : 'No thanks'}</span></button>
              <button onClick={() => finishChat(true)}
                className="flex-[2] py-4 rounded-2xl bg-emerald-500 text-white shadow font-bold flex flex-col items-center" aria-label="Oui, mon bilan"><span className="text-3xl">👍</span><span className="text-xs">{isFr() || reader === 'oral' ? 'Oui, mon bilan' : 'Yes please'}</span></button>
            </div>
          )}
        </div>
      )}

      {/* Fil */}
      <div ref={scrollRef}
        onScroll={e => { const el = e.currentTarget; atBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80 }}
        className={call
          ? `absolute inset-x-2 bottom-2 z-10 overflow-y-auto space-y-2 p-2 rounded-2xl ${showHistory || keyboard ? 'top-2 bg-white/95' : 'max-h-[58%] [@media(max-height:620px)]:max-h-[85%] pointer-events-none [&>*]:pointer-events-auto'}`
          : 'flex-1 overflow-y-auto space-y-3 py-2 px-1'}>
        {shownTurns.map(t => t.role === 'model' ? (
          <div key={t.id} className="max-w-[88%] mr-auto">
            <div className="p-3 rounded-2xl rounded-bl-md bg-white border border-rule shadow-sm text-[15px] text-gray-900">
              {t.en}
              {t.showFr && isFr() && t.fr && <div className="mt-2 pt-2 border-t border-rule text-sm text-muted italic">🇫🇷 {t.fr}</div>}
            </div>
            <div className="flex gap-2 mt-1">
              <button data-tour={t.id === firstModelId ? 'replay' : undefined} onClick={() => { silence(); say([{ text: t.en, lang: 'en-GB' }], { force: true }) }}
                className="text-xs px-3 py-1.5 rounded-full bg-primary-50 text-primary-900 font-semibold">🔁 Réécouter</button>
              {t.fr && isFr() && (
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
                  className={`text-xs px-3 py-1.5 rounded-full font-bold border ${t.fb.open ? 'bg-white text-accent-700 border-accent-500/40' : 'bg-accent-500 text-white border-accent-500 shadow-soft animate-pulse'}`}
                  aria-label={t.fb.open ? 'Fermer la correction' : 'Écouter la correction de ma réponse'}>
                  {t.fb.open ? '✕ Fermer' : t.fb.data.tip ? '💬 Astuce' : '✏️ 1 correction'}
                </button>
              )}
            </div>

            {t.fb?.state === 'ready' && t.fb.open && t.fb.data && (
              <div className="mt-1 rounded-2xl border-2 border-accent-500/50 bg-accent-50 p-3 space-y-2 text-sm text-gray-900">
                <div className="line-through text-muted">{t.fb.data.original}</div>
                <div className="text-base font-bold text-emerald-800">✅ {t.fb.data.betterEn}</div>
                {isFr() && t.fb.data.betterFr && <div className="text-xs text-muted italic">🇫🇷 {t.fb.data.betterFr}</div>}
                {isFr() ? (t.fb.data.explanationFr && <div className="text-[13px]">💡 {t.fb.data.explanationFr}</div>)
                  : (t.fb.data.explanationEn && <div className="text-[13px]">💡 {t.fb.data.explanationEn}</div>)}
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

        {status === 'thinking' && !call && <div className="text-sm text-muted italic px-2">Dodo réfléchit…</div>}
        {sceneDone && !call && !recap && <div className="rounded-2xl bg-accent-50 border-2 border-accent-500/50 p-3 text-center font-bold text-accent-700">🏁 Bravo ! Touche le drapeau pour ton bilan.</div>}
        {interim && !(call && !showHistory && !keyboard) && <div className="max-w-[88%] ml-auto p-3 rounded-2xl bg-primary-100 text-primary-900 italic">{interim}</div>}

        {stuck && (
          <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-amber-900">✋ Pour demander de l&apos;aide, dis :</span>
              <button onClick={() => setStuck(false)} className="w-11 h-11 rounded-full bg-white text-lg" aria-label="Fermer">✕</button>
            </div>
            {STUCK_PHRASES.map((p, i) => (
              <button key={i} onClick={() => { silence(); say([{ text: p.en, lang: 'en-GB' }, ...(reader === 'oral' ? [{ text: p.fr, lang: 'fr-FR' as const }] : [])], { force: true }) }}
                className="w-full text-left p-3 rounded-xl bg-white border border-amber-200 active:scale-[0.98] transition">
                <div className="font-semibold text-gray-900">🔊 {p.en}</div>
                <div className="text-xs text-muted italic mt-0.5">🇫🇷 {p.fr}</div>
              </button>
            ))}
          </div>
        )}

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
          <div className={`text-sm text-warn bg-red-50 rounded-xl p-3 flex items-center gap-2 ${call && !showHistory && !keyboard ? 'justify-center' : 'justify-between'}`}>
            {call && !showHistory && !keyboard
              ? <button onClick={() => { silence(); say([{ text: error, lang: 'fr-FR' }, ...(canRetry ? [{ text: 'Touche la flèche ronde pour réessayer.', lang: 'fr-FR' as const }] : [])], { force: true }) }} className="w-12 h-12 rounded-full bg-white text-xl" aria-label={`Réécouter : ${error}`}>🔊</button>
              : <span>{error}</span>}
            {canRetry && <button onClick={retryLast} className="shrink-0 w-12 h-12 rounded-full bg-warn text-white text-xl" aria-label="Réessayer">🔁</button>}
          </div>
        )}
      </div>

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
        {heardCheck && !recap && (
          <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-2 flex items-center gap-2">
            <span className="flex-1 text-sm text-amber-900">👂 {isFr() || reader === 'oral' ? 'J\'ai entendu' : 'I heard'} : « {heardCheck} » ?</span>
            <button data-tour="heard-yes" onClick={() => { const t = heardCheck; setHeardCheck(null); sendUser(t) }}
              className="w-12 h-12 rounded-full bg-emerald-500 text-2xl shrink-0" aria-label="Oui, c'est bien ça : envoyer">👍</button>
            <button data-tour="heard-no" onClick={() => { setHeardCheck(null); silence(); say([guide('D\'accord. Touche le micro, et redis ta phrase.', 'OK. Tap the microphone and say it again.')], { force: true }) }}
              className="w-12 h-12 rounded-full bg-white border border-rule text-xl shrink-0" aria-label="Non : je répète au micro">✕</button>
          </div>
        )}
        {/* Aides rapides (icônes + voix) */}
        <div className="flex items-center justify-center gap-3">
          <button data-tour="replay" onClick={() => replayLast(false)} disabled={tourStep === null && !turns.some(t => t.role === 'model')}
            className="w-12 h-12 rounded-full bg-primary-50 text-xl disabled:opacity-40" aria-label={`Réécouter la dernière phrase de ${who}`}>🔁</button>
          <button data-tour="slow" onClick={() => replayLast(true)} disabled={tourStep === null && !turns.some(t => t.role === 'model')}
            className="w-12 h-12 rounded-full bg-primary-50 text-xl disabled:opacity-40" aria-label="Réécouter plus lentement">🐢</button>
          {call && (
            <button data-tour="fix" onClick={correctMeCall} disabled={offerBilan || status === 'thinking' || status === 'listening'}
              className="w-12 h-12 rounded-full bg-accent-50 text-xl disabled:opacity-40" aria-label="Corrige-moi : écouter la bonne façon de dire ma dernière phrase">✏️</button>
          )}
          <button data-tour="stuck" onClick={openStuck} disabled={offerBilan}
            className={`w-12 h-12 rounded-full text-xl ${stuck ? 'bg-amber-400' : 'bg-amber-100'}`} aria-label="Je suis bloqué : phrases pour demander de l'aide">✋</button>
          {scene.id === 'surprise' && (
            <button data-tour="other" onClick={() => {
              if (status === 'thinking') return
              prevTopicRef.current = turnsRef.current.find(t => t.role === 'model')?.en || ''
              leaveScreen(); setTurns([]); setRecap(null); setHelp(null); setStuck(false)
              const id = convIdRef.current
              say([{ text: 'Un autre sujet !', lang: 'fr-FR' }], { force: true }).then(done => { if (done && id === convIdRef.current) beginConversation(scene, []) })
            }}
              className="w-12 h-12 rounded-full bg-accent-50 text-xl" aria-label="Choisir un autre sujet">🔀</button>
          )}
        </div>
        <div className="flex items-center justify-between gap-2">
          <button data-tour="help" onClick={askHelp} disabled={tourStep === null && (offerBilan || status === 'thinking' || status === 'listening' || turns.length === 0)}
            className="h-12 px-4 rounded-full bg-emerald-100 text-emerald-800 font-semibold text-sm disabled:opacity-40" aria-label="Une idée de réponse">💡 Une idée</button>
          <button
            data-tour="mic"
            disabled={tourStep === null && (offerBilan || status === 'thinking' || turns.length === 0)}
            onContextMenu={e => e.preventDefault()}
            onPointerDown={e => {
              if (e.button !== 0) return
              e.preventDefault()
              try { e.currentTarget.setPointerCapture(e.pointerId) } catch {}
              if (drillRecRef.current) return
              if (micRef.current) {
                // Micro ouvert tout seul et rien dit encore : le toucher ne coupe pas (l'enfant obéit à « touche le micro »)
                if (autoRecRef.current && !micRef.current.lastSpeechAt) { pressRef.current = null; return }
                stopMic(false); pressRef.current = null; return   // 2e toucher = envoyer
              }
              pressRef.current = Date.now()
              startMic()
            }}
            onPointerUp={() => {
              const t0 = pressRef.current
              pressRef.current = null
              const rec = micRef.current
              if (t0 === null || !rec) return
              if (Date.now() - t0 >= HOLD_MS && rec.recording) rec.stop()   // maintenu puis lâché = envoyer
              else rec.setSilenceMs(handsFreeRef.current && activePartnerRef.current ? HF_SILENCE_MS : SILENCE_MS)   // simple toucher = arrêt au silence
            }}
            onPointerCancel={() => { pressRef.current = null; micRef.current?.setSilenceMs(handsFreeRef.current && activePartnerRef.current ? HF_SILENCE_MS : SILENCE_MS) }}
            style={{ touchAction: 'none', WebkitUserSelect: 'none', userSelect: 'none', WebkitTouchCallout: 'none' } as React.CSSProperties}
            className={`w-20 h-20 rounded-full text-white text-3xl shadow-lg disabled:opacity-40 select-none transition-transform ${status === 'listening' ? 'bg-warn' : 'bg-primary-700'} ${status === 'idle' ? 'animate-breath' : ''}`}
            aria-label={status === 'listening' ? 'J\'ai fini : envoyer ma réponse' : status === 'speaking' ? 'Prendre la parole' : 'Parler'}>
            <span style={{ display: 'inline-block', transform: `scale(${status === 'listening' ? 1 + level * 0.4 : 1})`, transition: 'transform 100ms' }}>{status === 'listening' ? '🎙️' : '🎤'}</span>
          </button>
          {status === 'listening' ? (
            <button onClick={() => stopMic(true)} className="h-12 w-12 rounded-full bg-white border border-rule text-xl" aria-label="Annuler, ne pas envoyer">🗑️</button>
          ) : (
            <button data-tour="keyboard" onClick={() => { setHeardCheck(null); setKeyboard(k => !k) }}
              className={`h-12 w-12 rounded-full text-lg ${keyboard ? 'bg-primary-700 text-white' : 'bg-white border border-rule'}`}
              aria-label={keyboard ? 'Masquer le clavier' : 'Écrire au clavier'}>⌨️</button>
          )}
        </div>
        <div className="text-center text-[11px] text-muted">
          {call && handsFree
            ? (status === 'listening' ? 'Parle tranquillement : j\'envoie quand tu as fini (ou touche le micro)' : status === 'speaking' ? 'Touche le visage ou le micro pour prendre la parole' : 'Mains libres : le micro s\'ouvre tout seul')
            : status === 'listening' ? 'Je t\'écoute… Touche encore le micro quand tu as fini' : 'Touche 🎤, parle, puis touche encore pour envoyer'}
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
              <button onClick={() => { setRecap(null); startChat(scene, learned) }} className="flex-1 py-3 rounded-xl bg-white border border-rule font-semibold flex flex-col items-center" aria-label="Rejouer la scène"><span className="text-2xl">🔁</span><span className="text-xs">Rejouer</span></button>
              {nextScene && (
                <button onClick={() => { setRecap(null); openScene(nextScene) }} className="flex-1 py-3 rounded-xl bg-emerald-500 text-white font-bold flex flex-col items-center" aria-label={`Suite : ${nextScene.label}`}><span className="flex items-center gap-1"><Emo e={nextScene.emoji} size={30} /><span className="text-xl">➡️</span></span><span className="text-xs">Suite</span></button>
              )}
              <button onClick={goHome} className="flex-1 py-3 rounded-xl bg-primary-700 text-white font-bold flex flex-col items-center" aria-label="Retour au Coach"><span className="text-2xl">🏠</span><span className="text-xs">Accueil</span></button>
            </div>
          </div>
        </div>
      )}

      {/* Visite guidée « projecteur » */}
      {tourOverlay}
    </Container>
  )
}

/** v10.8 — Portrait d'un partenaire (stockage Supabase public « partners/<id>.jpg » ; initiale si l'image manque). */
function PartnerFace({ p, size, round, fill }: { p: Partner; size?: number; round?: boolean; fill?: boolean }) {
  const [broken, setBroken] = useState(false)
  const box = fill ? 'w-full h-full' : size ? '' : 'w-full aspect-[3/4]'
  const style = size ? { width: size, height: size } : undefined
  if (broken) {
    return (
      <div className={`${box} ${round ? 'rounded-full' : ''} flex items-center justify-center font-display font-bold text-white shrink-0`}
        style={{ ...style, background: p.bg, fontSize: size ? size * 0.45 : 64 }} aria-hidden>{p.name[0]}</div>
    )
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/partners/${p.id}.jpg?v=v15`} alt="" aria-hidden draggable={false} onError={() => setBroken(true)}
      className={`${box} ${fill ? 'object-cover sm:object-contain' : 'object-cover'} object-top select-none shrink-0 ${round ? 'rounded-full' : ''}`} style={{ ...style, background: p.bg }} />
  )
}
