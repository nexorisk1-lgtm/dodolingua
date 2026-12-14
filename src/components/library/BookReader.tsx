/**
 * v3.30.0 — BookReader v5 :
 * + Toggle "🇫🇷 Tout traduire" (mode traduction progressive)
 * + Mini IA conversation post-lecture (page "💬 Discussion" avant la fin)
 * + Repeat after audio sur page Speaking (Web Speech Recognition + score)
 * Conserve : karaoké, STOP audio, traduction phrase par phrase, exercices
 */
'use client'

import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import Link from 'next/link'
import { speak, unlockSpeech } from '@/components/games/utils'
import { pickBookVoice, hasBookAccent, unlockBeep, beep, voiceLabel, stopAllSpeech, type BookAccent } from '@/lib/book-voice'
import { isPilot } from '@/lib/shadow'
import { fetchReadingMode } from '@/lib/reading-mode'
import { TutorTour, type TourStep } from '@/components/coach/TutorTour'

interface Book {
  id: string; level: string; number: number; title: string
  content: string[]; questions: string[]; answers_q: string[]
  cloze: string[]; answers_c: string[]; speaking: string[]; example: string[]
  vocab: string[]; grammar: string[]
  cover_url: string | null; word_count: number | null; estimated_minutes: number | null
}
interface Progress { status: string; progress_pct: number; last_page: number; saved_words: any[] }
interface Props { book: Book; initialProgress: Progress | null; startPage?: number }

function chunkPages(content: string[], perPage = 2): string[][] {
  const pages: string[][] = []
  for (let i = 0; i < content.length; i += perPage) pages.push(content.slice(i, i + perPage))
  return pages
}
function splitSentences(text: string): string[] {
  const parts = text.split(/(?<=[.!?])\s+|\n+/).map(s => s.trim()).filter(s => s)
  return parts.length > 0 ? parts : [text]
}
// Score de prononciation : % de mots de la phrase originale présents dans la transcription
function scoreTranscript(original: string, transcript: string): { score: number; matched: string[]; missed: string[] } {
  const normalize = (s: string) => s.toLowerCase().replace(/[^a-zà-ÿ\s]/g, '').split(/\s+/).filter(w => w.length > 0)
  const origWords = normalize(original)
  const transWords = new Set(normalize(transcript))
  const matched: string[] = []
  const missed: string[] = []
  for (const w of origWords) {
    if (transWords.has(w)) matched.push(w)
    else missed.push(w)
  }
  const score = origWords.length > 0 ? Math.round((matched.length / origWords.length) * 100) : 0
  return { score, matched, missed }
}

export function BookReader({ book, initialProgress, startPage }: Props) {
  const contentPages = chunkPages(book.content, 2)
  // Ajout d'une page "discussion" avant "end"
  const pages: string[] = ['cover', ...contentPages.map((_, i) => `content-${i}`), 'questions', 'cloze', 'discussion', 'end']  // v10.43 : page « À toi de parler » retirée (reco vocale du navigateur, interdite — remplacée par le Shadowing)
  const totalPages = pages.length

  const [page, setPage] = useState(() => {
    const lp = initialProgress?.last_page ?? 0
    // Rouvrir sur la couverture si on avait quitté sur une page d'exercice (écrite)
    const start = startPage ?? (lp > contentPages.length ? 0 : lp)
    return Math.max(0, Math.min(totalPages - 1, start))
  })
  const [savedWords, setSavedWords] = useState<any[]>(initialProgress?.saved_words || [])
  const [translation, setTranslation] = useState<{ word: string; fr: string | null; loading: boolean; context: string } | null>(null)
  const [showVocab, setShowVocab] = useState(false)
  const [sentenceTrans, setSentenceTrans] = useState<Record<string, string>>({})
  const [openSentences, setOpenSentences] = useState<Record<string, boolean>>({})
  // Mode traduction : 'manual' (par défaut) | 'all' (auto-traduire toutes les phrases)
  const [transMode, setTransMode] = useState<'manual' | 'all'>('manual')
  // Audio
  const [isPlaying, setIsPlaying] = useState(false)
  const [highlightPos, setHighlightPos] = useState<{ paraIdx: number; charStart: number; charEnd: number } | null>(null)
  const utterRef = useRef<SpeechSynthesisUtterance | null>(null)
  // Exercices
  const [revealedAnswers, setRevealedAnswers] = useState<Record<number, boolean>>({})
  const [clozeAnswers, setClozeAnswers] = useState<Record<number, string>>({})
  const [clozeChecked, setClozeChecked] = useState(false)
  // Repeat after audio
  const [recording, setRecording] = useState<{ idx: number } | null>(null)
  const [repeatScores, setRepeatScores] = useState<Record<number, { score: number; matched: string[]; missed: string[]; transcript: string }>>({})
  const recognitionRef = useRef<any>(null)
  // v3.31.0 — Traduction FR auto des phrases speaking
  const [speakingTrans, setSpeakingTrans] = useState<Record<number, string>>({})
  // Discussion IA
  const [discussionQuestions, setDiscussionQuestions] = useState<string[] | null>(null)
  const [discussionLoading, setDiscussionLoading] = useState(false)
  const [chatHistory, setChatHistory] = useState<{ role: 'user' | 'assistant'; text: string }[]>([])
  const [chatInput, setChatInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)

  const currentType = pages[page]
  const progressPct = Math.round((page / (totalPages - 1)) * 100)

  // ───────── v10.40 — Moteur de lecture des livres (une phrase à la fois) ─────────
  // Avant : toute la page partait en une seule fois → le surlignage ne suivait que le
  // 1er paragraphe (puis plus rien), et iPhone perdait parfois le fil. Maintenant :
  // une phrase = un son ; la phrase est surlignée quand sa lecture COMMENCE.
  type Seg = { key: string; page: number; text: string }
  const segs: Seg[] = useMemo(() => {
    const out: Seg[] = []
    contentPages.forEach((paras, idx) => paras.forEach((para, pi) =>
      splitSentences(para).forEach((s, si) => out.push({ key: `${idx}-${pi}-${si}`, page: idx + 1, text: s }))))
    return out
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book.id])
  const segByKey = useMemo(() => {
    const m: Record<string, number> = {}
    segs.forEach((s, i) => { m[s.key] = i })
    return m
  }, [segs])
  const posKey = `dodo_book_pos_${book.id}`

  const [kind, setKind] = useState<'listen' | 'shadow'>('listen')
  const [playing, setPlaying] = useState(false)
  const [active, setActive] = useState<number | null>(null)
  const [word, setWord] = useState<{ s: number; e: number } | null>(null)
  const [turn, setTurn] = useState<null | 'you' | 'with'>(null)
  const [storyEnd, setStoryEnd] = useState(false)
  const [rate, setRate] = useState(1)
  const [accent, setAccent] = useState<BookAccent>('gb')
  const [usOk, setUsOk] = useState(true)
  const [shadowSub, setShadowSub] = useState<'after' | 'with'>('after')
  const [autoPages, setAutoPages] = useState(true)
  const [hideText, setHideText] = useState(false)
  const [audioErr, setAudioErr] = useState(false)
  const [follow, setFollow] = useState(true)
  const [resumeIdx, setResumeIdx] = useState<number | null>(null)
  const [oral, setOral] = useState(false)
  const oralRef = useRef(false); oralRef.current = oral
  const [tour, setTour] = useState<{ steps: TourStep[]; i: number } | null>(null)

  const sessRef = useRef(0)
  const curRef = useRef(0)
  const pageRef = useRef(page)
  const autoPageRef = useRef(false)
  const timerRef = useRef<number | undefined>(undefined)
  const watchRef = useRef<number | undefined>(undefined)
  const rateRef = useRef(1); rateRef.current = rate
  const accentRef = useRef<BookAccent>('gb'); accentRef.current = accent
  const subRef = useRef<'after' | 'with'>('after'); subRef.current = shadowSub
  const autoRef = useRef(true); autoRef.current = autoPages
  const followRef = useRef(true); followRef.current = follow
  const tourTok = useRef(0)
  const [sentMenu, setSentMenu] = useState<null | { key: string; si: number | undefined; text: string }>(null)
  const [showOptions, setShowOptions] = useState(false)
  const oralTransRef = useRef<string | null>(null)
  const pageEndRef = useRef<number | null>(null)
  const [nextHint, setNextHint] = useState(false)
  const hintSaid = useRef(false)
  const introDone = useRef<Record<string, boolean>>({})
  const segUtter = useRef<SpeechSynthesisUtterance | null>(null)
  pageRef.current = page

  const beginner = /^A[12]/.test(book.level)

  // Préférences (par appareil) + position sauvegardée + mode « ne sait pas lire »
  useEffect(() => {
    try {
      const r = localStorage.getItem('dodo_book_rate')
      if (r) setRate(parseFloat(r) || 1)
      const a = localStorage.getItem('dodo_book_accent')
      if (a === 'us' || a === 'gb') setAccent(a)
      const sub = localStorage.getItem('dodo_book_shadow')
      setShadowSub(sub === 'with' || sub === 'after' ? sub : (beginner ? 'after' : 'with'))
      if (localStorage.getItem('dodo_book_autopages') === '0') setAutoPages(false)
      const p = parseInt(localStorage.getItem(posKey) || '', 10)
      if (p > 0 && p < segs.length) { setResumeIdx(p); curRef.current = p }
    } catch {}
    const checkVoices = () => {
      setUsOk(hasBookAccent('us'))
      // L'accent annoncé = la voix entendue : sans voix américaine, retour au britannique
      if ((window.speechSynthesis?.getVoices() || []).length && !hasBookAccent(accentRef.current)) { setAccent('gb'); accentRef.current = 'gb' }
    }
    checkVoices()
    window.speechSynthesis?.addEventListener?.('voiceschanged', checkVoices)
    fetchReadingMode().then(m => { if (m === 'oral') setOral(true) })
    return () => { window.speechSynthesis?.removeEventListener?.('voiceschanged', checkVoices) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book.id])

  const savePos = (i: number) => { setResumeIdx(i > 0 ? i : null); try { localStorage.setItem(posKey, String(i)) } catch {} }
  const clearTimers = () => { window.clearTimeout(timerRef.current); window.clearTimeout(watchRef.current) }

  /** Consigne en français (dite), puis suite éventuelle */
  const sayFr = (text: string, then?: () => void) => {
    let done = false
    const fin = () => { if (done) return; done = true; then?.() }
    const synth = typeof window !== 'undefined' ? window.speechSynthesis : null
    const go = () => speak(text, null, { lang: 'fr-FR', rate: 1, onend: fin })
    // iPhone : couper puis parler aussitôt peut avaler la phrase
    if (synth && (synth.speaking || synth.pending)) { synth.cancel(); window.setTimeout(go, 120) } else go()
    if (then) timerRef.current = window.setTimeout(fin, text.length * 85 + 2500)
  }

  const ensurePage = (i: number) => {
    const p = segs[i]?.page
    if (p !== undefined && p !== pageRef.current) {
      autoPageRef.current = true
      pageRef.current = p
      setPage(p)
    }
  }

  /** Lit UNE phrase. done(ms) = fin confirmée (ms = durée réelle de la phrase). */
  const speakSeg = (i: number, sess: number, done: (ms: number) => void) => {
    const seg = segs[i]
    if (!seg || typeof window === 'undefined' || !window.speechSynthesis) { setAudioErr(true); setPlaying(false); return }
    const synth = window.speechSynthesis
    const u = new SpeechSynthesisUtterance(seg.text)
    const v = pickBookVoice(accentRef.current)
    if (v) { u.voice = v; u.lang = v.lang } else u.lang = accentRef.current === 'gb' ? 'en-GB' : 'en-US'
    u.rate = rateRef.current
    let t0 = 0, finished = false
    const finish = () => {
      if (finished) return
      finished = true
      window.clearTimeout(watchRef.current)
      if (sess !== sessRef.current) return
      setWord(null)
      done(t0 ? Date.now() - t0 : 0)
    }
    u.onstart = () => {
      if (sess !== sessRef.current) return
      t0 = Date.now(); setActive(i); setWord(null); setAudioErr(false)
    }
    u.onboundary = (e: any) => {
      if (sess !== sessRef.current || (e.name && e.name !== 'word')) return
      const st = e.charIndex ?? 0
      const m = seg.text.slice(st).match(/^\S+/)
      setWord({ s: st, e: st + (m ? m[0].length : 1) })
    }
    u.onend = finish
    u.onerror = (e: any) => {
      if (sess !== sessRef.current || e?.error === 'interrupted' || e?.error === 'canceled') return
      finished = true; clearTimers(); setPlaying(false); setTurn(null); setAudioErr(true)
    }
    segUtter.current = u   // garde une référence (sinon Chrome peut perdre la fin)
    curRef.current = i
    // Filet de sécurité : si l'appareil « oublie » de signaler la fin
    const words = seg.text.split(/\s+/).length
    window.clearTimeout(watchRef.current)
    watchRef.current = window.setTimeout(() => {
      if (sess !== sessRef.current || finished) return
      if (!t0) { finished = true; setPlaying(false); setTurn(null); setAudioErr(true); return }
      finish()
    }, (words * 700) / rateRef.current + 6000)
    const go = () => { if (sess === sessRef.current) synth.speak(u) }
    if (synth.speaking || synth.pending) { synth.cancel(); window.setTimeout(go, 80) } else go()
  }

  const startListen = (i: number) => {
    unlockSpeech(); unlockBeep()
    pageEndRef.current = null; setNextHint(false); setUsOk(hasBookAccent('us'))
    const sess = ++sessRef.current
    clearTimers(); setTour(null)
    setKind('listen'); setStoryEnd(false); setPlaying(true); setTurn(null); setAudioErr(false)
    setFollow(true)
    stepListen(Math.max(0, Math.min(i, segs.length - 1)), sess)
  }
  const stepListen = (i: number, sess: number) => {
    if (sess !== sessRef.current) return
    if (i >= segs.length) {
      setPlaying(false); setStoryEnd(true); savePos(0); setResumeIdx(null)
      sayFr(oralRef.current
        ? (isPilot(book.id) ? "Bravo, tu as fini l'histoire ! Le bouton vert : le shadowing. Le bouton jaune : réécouter. Le bouton bleu : choisir un autre livre." : "Bravo, tu as fini l'histoire ! Le bouton jaune : réécouter. Le bouton bleu : choisir un autre livre.")
        : "Fin de l'histoire. Le bouton jaune : réécouter. Le bouton bleu : continuer.")
      return
    }
    curRef.current = i; ensurePage(i); savePos(i)
    speakSeg(i, sess, () => {
      const n = i + 1
      if (n < segs.length && segs[n].page !== segs[i].page && !autoRef.current) {
        curRef.current = n; pageEndRef.current = n; setPlaying(false)   // fin de page : attend un geste
        sayFr('Touche le gros bouton bleu, au milieu, pour la suite.'); return
      }
      timerRef.current = window.setTimeout(() => stepListen(n, sess),
        n < segs.length && segs[n].page !== segs[i].page ? 450 : 150)
    })
  }

  const startShadow = (i: number, intro = false) => {
    unlockSpeech(); unlockBeep()
    pageEndRef.current = null; setNextHint(false); setUsOk(hasBookAccent('us'))
    const sess = ++sessRef.current
    clearTimers(); setTour(null)
    i = Math.max(0, Math.min(i, segs.length - 1))
    setKind('shadow'); setStoryEnd(false); setPlaying(true); setTurn(null); setAudioErr(false)
    setFollow(true)
    curRef.current = i; ensurePage(i); setActive(i); savePos(i)
    const run = () => { if (sess === sessRef.current) shadowOnce(i, sess) }
    const k = 'sh-' + subRef.current
    if (intro || !introDone.current[k]) {
      introDone.current[k] = true
      sayFr(subRef.current === 'after'
        ? 'Écoute la phrase. Après le bip, répète-la.'
        : "Après le bip, parle en même temps que la voix, juste un peu après elle.", run)
    } else run()
  }
  const shadowOnce = (i: number, sess: number) => {
    if (subRef.current === 'with') {
      beep(880, 120)
      timerRef.current = window.setTimeout(() => {
        if (sess !== sessRef.current) return
        setTurn('with')
        speakSeg(i, sess, () => { setTurn(null); setPlaying(false) })
      }, 450)
      return
    }
    setTurn(null)
    speakSeg(i, sess, (ms) => {
      beep(880, 150); setTurn('you')
      const gap = Math.min(12000, Math.max(2000, (ms || 1800) * 1.4 + 800))
      timerRef.current = window.setTimeout(() => {
        if (sess !== sessRef.current) return
        setTurn(null); setPlaying(false); beep(523, 110); setNextHint(true)
        if (!hintSaid.current) { hintSaid.current = true; sayFr('Touche la flèche pour la phrase suivante.') }
      }, gap)
    })
  }

  const pauseVoice = () => {
    sessRef.current++
    clearTimers()
    stopAllSpeech()
    setPlaying(false); setTurn(null); setWord(null)
  }
  /** Position de départ : la phrase en cours si elle est sur cette page, sinon le début de la page */
  const startIdx = (): number => {
    if (pageEndRef.current !== null) return pageEndRef.current
    const c = curRef.current
    if (segs[c]?.page === page) return c
    const f = segs.findIndex(s => s.page === page)
    return f >= 0 ? f : 0
  }
  const playPause = () => {
    if (playing) { pauseVoice(); return }
    if (kind === 'shadow') startShadow(startIdx()); else startListen(startIdx())
  }
  const jump = (d: number) => {
    const pe = pageEndRef.current
    const i = pe !== null ? Math.max(0, Math.min(segs.length - 1, d > 0 ? pe : pe - 1 + d))
      : Math.max(0, Math.min(segs.length - 1, (playing || segs[curRef.current]?.page === page ? curRef.current : startIdx()) + d))
    if (kind === 'shadow') startShadow(i); else startListen(i)
  }
  /** Rejoue la phrase en cours avec le nouveau réglage (vitesse / accent) */
  const restartIfPlaying = () => {
    if (!playing) return
    window.setTimeout(() => { if (kind === 'shadow') startShadow(curRef.current); else startListen(curRef.current) }, 30)
  }
  const toggleRate = () => {
    const r = rate === 1 ? 0.75 : 1
    setRate(r); rateRef.current = r
    try { localStorage.setItem('dodo_book_rate', String(r)) } catch {}
    if (playing) restartIfPlaying(); else sayFr(r === 1 ? 'Vitesse normale.' : 'Plus lentement.')
  }
  const toggleAccent = () => {
    const a: BookAccent = accent === 'gb' && usOk ? 'us' : 'gb'
    setAccent(a); accentRef.current = a
    try { localStorage.setItem('dodo_book_accent', a) } catch {}
    if (!playing) {
      // Fait entendre la nouvelle voix tout de suite
      const v = pickBookVoice(a)
      sayFr(a === 'gb' ? 'Voix anglaise.' : 'Voix américaine.', () => speak('Hello! How are you?', null, { voice: v, lang: a === 'gb' ? 'en-GB' : 'en-US' }))
    } else restartIfPlaying()
  }
  const toggleSub = () => {
    const s = shadowSub === 'after' ? 'with' : 'after'
    setShadowSub(s); subRef.current = s
    try { localStorage.setItem('dodo_book_shadow', s) } catch {}
    pauseVoice()
    sayFr(s === 'after' ? 'Après la voix : écoute, puis répète.' : 'Avec la voix : parle en même temps.')
  }
  const toggleAutoPages = () => {
    const v = !autoPages
    setAutoPages(v); autoRef.current = v
    try { localStorage.setItem('dodo_book_autopages', v ? '1' : '0') } catch {}
    sayFr(v ? 'Les pages avancent toutes seules.' : "L'histoire s'arrête à chaque fin de page.")
  }
  const switchKind = (k: 'listen' | 'shadow') => {
    if (k === kind) return
    pauseVoice(); setKind(k)
    sayFr(k === 'listen' ? "Écouter : l'histoire se lit toute seule." : 'Répéter : écoute une phrase, puis dis-la.')
  }
  /** Lire seul : une seule phrase, à la demande */
  const playOne = (i: number) => {
    unlockSpeech()
    const sess = ++sessRef.current
    clearTimers(); setPlaying(true); setTurn(null); setAudioErr(false)
    speakSeg(i, sess, () => setPlaying(false))
  }

  // Suit la phrase lue à l'écran
  useEffect(() => {
    if (active === null || !followRef.current) return
    const el = document.querySelector(`[data-seg="${active}"]`) as HTMLElement | null
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [active, page])
  const onUserScroll = () => { if (playing && follow) setFollow(false) }

  // Visites « projecteur » (dites à voix haute, avancent toutes seules)
  const pilot = isPilot(book.id)
  // Mode oral : la traduction demandée est dite dès qu'elle arrive
  useEffect(() => {
    const k = oralTransRef.current
    if (!k) return
    const t = sentenceTrans[k]
    if (t && t !== '⏳') { oralTransRef.current = null; pauseVoice(); sayFr(t) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sentenceTrans])
  const COVER_TOUR: TourStep[] = [
    { target: 'bk-listen', title: 'Écouter', say: "Le grand bouton bleu : l'histoire se lit toute seule, et les pages tournent toutes seules." },
    ...(pilot ? [{ target: 'bk-train', title: 'Shadowing', say: "Le bouton vert : le shadowing. Tu écoutes une phrase, tu la répètes avec la voix, et tu t'enregistres." }] : []),
    oral ? { target: 'bk-cover', title: 'Écouter', say: "L'image du livre : touche-la aussi pour écouter l'histoire." }
      : { target: 'bk-cover', title: 'Lire seul', say: "L'image du livre : touche-la pour lire seul, à ton rythme." },
  ]
  const BAR_TOUR: TourStep[] = [
    { target: 'bk-play', title: 'Lecture', say: "Le gros bouton : écouter l'histoire, ou faire pause." },
    { target: 'bk-pages', title: 'Pages', say: "La flèche jaune à gauche : la page d'avant. La flèche jaune à droite : la page d'après." },
    { target: 'bk-sentence', title: 'Phrase', say: 'Touche une phrase pour l\'écouter, ou pour la traduire.' },
    { target: 'bk-options', title: 'Options', say: pilot ? "La roue : la vitesse, l'accent, la traduction, cacher le texte, et le shadowing." : "La roue : la vitesse, l'accent, la traduction, et cacher le texte." },
    { target: 'bk-exit', title: 'Quitter', say: 'La croix, en haut : quitter le livre.' },
  ]
  const tourGo = (steps: TourStep[], i: number | null) => {
    const tok = ++tourTok.current
    if (i === null || i >= steps.length) { setTour(null); try { window.speechSynthesis?.cancel() } catch {}; return }
    pauseVoice(); unlockSpeech(); unlockBeep()
    setTour({ steps, i })
    sayFr(steps[i].say, () => {
      if (tourTok.current === tok) timerRef.current = window.setTimeout(() => { if (tourTok.current === tok) tourGo(steps, i + 1) }, 800)
    })
  }

  const firstContentPage = 1
  const questionsPage = pages.indexOf('questions')

  const saveProgress = useCallback(async (pageNum: number, status: 'reading' | 'completed' = 'reading') => {
    const pct = Math.round((pageNum / (totalPages - 1)) * 100)
    try {
      await fetch('/api/library/progress', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ book_id: book.id, status, progress_pct: pct, last_page: pageNum, saved_words: savedWords }),
      })
    } catch {}
  }, [book.id, savedWords, totalPages])

  useEffect(() => {
    if (page > 0) saveProgress(page, page === totalPages - 1 ? 'completed' : 'reading')
  }, [page, saveProgress, totalPages])

  useEffect(() => {
    // v10.40 — changement de page fait par la lecture continue : on ne coupe pas le son
    if (autoPageRef.current) autoPageRef.current = false
    else stopAudio()
    stopRecording()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page])

  useEffect(() => { return () => { stopAudio(); stopRecording() } }, [])

  // v3.31.0 — Prefetch traduction FR de toutes les phrases speaking
  useEffect(() => {
    if (currentType === 'speaking' && book.speaking.length > 0) {
      book.speaking.forEach((s, i) => {
        if (speakingTrans[i]) return
        const clean = s.replace(/[\"\u201C\u201D]/g, '').slice(0, 280)
        setSpeakingTrans(prev => ({ ...prev, [i]: '\u23F3' }))
        fetch('/api/translate-sentence', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sentence: clean }),
        })
          .then(r => r.json())
          .then(d => setSpeakingTrans(prev => ({ ...prev, [i]: d.fr || 'N/A' })))
          .catch(() => setSpeakingTrans(prev => ({ ...prev, [i]: 'Erreur' })))
      })
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentType, book.id])

  // Charger les questions IA quand on arrive sur la page discussion
  useEffect(() => {
    if (currentType === 'discussion' && !discussionQuestions && !discussionLoading) {
      setDiscussionLoading(true)
      fetch('/api/book-chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'questions', book_id: book.id }),
      }).then(r => r.json()).then(data => {
        setDiscussionQuestions(data.questions || [])
        setDiscussionLoading(false)
      }).catch(() => {
        setDiscussionQuestions([])
        setDiscussionLoading(false)
      })
    }
  }, [currentType, book.id, discussionQuestions, discussionLoading])

  const stopAudio = () => {
    sessRef.current++
    tourTok.current++
    clearTimers()
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel()
    utterRef.current = null
    setPlaying(false); setTurn(null); setWord(null)
    setIsPlaying(false)
    setHighlightPos(null)
  }

  const stopRecording = () => {
    if (recognitionRef.current) {
      try { recognitionRef.current.stop() } catch {}
      recognitionRef.current = null
    }
    setRecording(null)
  }

  /** v10.40 — Changer de page pendant l'écoute : l'histoire reprend au début de la nouvelle page */
  const goTo = (p: number) => {
    p = Math.max(0, Math.min(totalPages - 1, p))
    if (p === page) return
    const listening = playing && kind === 'listen'
    const first = segs.findIndex(s => s.page === p)
    setStoryEnd(false)
    if (listening && first >= 0) { autoPageRef.current = true; pageRef.current = p; setPage(p); startListen(first); return }
    setPage(p)
  }
  const goPrev = () => goTo(page - 1)
  const goNext = () => {
    // Non-lecteur : après la dernière page du récit, écran de fin oral (pas les exercices écrits)
    if (oral && currentType?.startsWith('content-') && page === contentPages.length) { pauseVoice(); setStoryEnd(true); saveProgress(totalPages - 1, 'completed'); sayFr(isPilot(book.id) ? "Bravo, tu as fini l'histoire ! Le bouton vert : le shadowing. Le bouton jaune : réécouter. Le bouton bleu : choisir un autre livre." : "Bravo, tu as fini l'histoire ! Le bouton jaune : réécouter. Le bouton bleu : choisir un autre livre."); return }
    goTo(page + 1)
  }

  const touchStart = useRef<number | null>(null)
  const onTouchStart = (e: React.TouchEvent) => { touchStart.current = e.touches[0].clientX }
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStart.current === null) return
    const diff = touchStart.current - e.changedTouches[0].clientX
    if (Math.abs(diff) > 60) (diff > 0 ? goNext() : goPrev())
    touchStart.current = null
  }

  const handleWordClick = async (word: string, context: string) => {
    const clean = word.replace(/[^a-zA-ZÀ-ÿ'-]/g, '').trim()
    if (!clean) return
    setTranslation({ word: clean, fr: null, loading: true, context })
    try {
      const res = await fetch('/api/translate-word', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ word: clean, context, level: book.level }),
      })
      const data = await res.json()
      setTranslation({ word: clean, fr: data.fr || '?', loading: false, context })
      // Non-lecteur : le mot puis sa traduction sont dits
      if (oralRef.current && data.fr) { pauseVoice(); speakText(clean, -1, 0.9); timerRef.current = window.setTimeout(() => sayFr('En français : ' + data.fr), 1300) }
    } catch { setTranslation({ word: clean, fr: 'Erreur', loading: false, context }) }
  }

  const saveWord = () => {
    if (!translation) return
    const entry = { word: translation.word, fr: translation.fr, context: translation.context, saved_at: new Date().toISOString() }
    setSavedWords(prev => prev.find(w => w.word === translation.word) ? prev : [...prev, entry])
    setTranslation(null)
  }

  const fetchSentence = async (key: string, text: string) => {
    if (sentenceTrans[key] && sentenceTrans[key] !== '⏳') return
    setSentenceTrans(prev => ({ ...prev, [key]: '⏳' }))
    try {
      const res = await fetch('/api/translate-sentence', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sentence: text.slice(0, 280) }),
      })
      const data = await res.json()
      setSentenceTrans(prev => ({ ...prev, [key]: data.fr || 'N/A' }))
    } catch {
      setSentenceTrans(prev => ({ ...prev, [key]: 'Erreur' }))
    }
  }

  const toggleSentence = async (key: string, text: string) => {
    const isOpen = openSentences[key]
    setOpenSentences(prev => ({ ...prev, [key]: !isOpen }))
    if (!isOpen) fetchSentence(key, text)
  }

  // Toggle mode "Tout traduire" : ouvre/ferme toutes les phrases de la page courante
  const toggleAllTranslation = () => {
    const newMode = transMode === 'all' ? 'manual' : 'all'
    setTransMode(newMode)
    if (newMode === 'all') {
      // Ouvrir et traduire toutes les phrases de la page courante
      if (currentType?.startsWith('content-')) {
        const idx = parseInt(currentType.split('-')[1])
        const paras = contentPages[idx] || []
        paras.forEach((para, paraI) => {
          const sentences = splitSentences(para)
          sentences.forEach((sent, sentI) => {
            const key = `${idx}-${paraI}-${sentI}`
            setOpenSentences(prev => ({ ...prev, [key]: true }))
            fetchSentence(key, sent)
          })
        })
      }
    } else {
      // Mode manual : fermer toutes
      setOpenSentences({})
    }
  }

  const speakText = (text: string, paraIdx: number, speed = 1) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    stopAudio()
    setIsPlaying(true)
    const utter = new SpeechSynthesisUtterance(text)
    const bv = pickBookVoice(accentRef.current)
    if (bv) { utter.voice = bv; utter.lang = bv.lang } else utter.lang = accentRef.current === 'gb' ? 'en-GB' : 'en-US'
    utter.rate = speed
    utter.onboundary = (event: any) => {
      if (event.name === 'word' || event.charIndex !== undefined) {
        const start = event.charIndex
        const remaining = text.slice(start)
        const match = remaining.match(/^\S+/)
        const end = start + (match ? match[0].length : 1)
        setHighlightPos({ paraIdx, charStart: start, charEnd: end })
      }
    }
    utter.onend = () => { setIsPlaying(false); setHighlightPos(null); utterRef.current = null }
    utter.onerror = () => { setIsPlaying(false); setHighlightPos(null); utterRef.current = null }
    utterRef.current = utter
    window.speechSynthesis.speak(utter)
  }

  // Repeat after audio : démarrer l'enregistrement vocal
  const startRecording = (idx: number, originalSentence: string) => {
    if (typeof window === 'undefined') return
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) {
      alert('Reconnaissance vocale non supportée sur ce navigateur. Utilise Chrome/Safari.')
      return
    }
    stopRecording()
    stopAudio()
    const recognition = new SR()
    recognition.lang = 'en-US'
    recognition.continuous = false
    recognition.interimResults = false
    recognition.maxAlternatives = 1
    recognition.onstart = () => setRecording({ idx })
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript
      const result = scoreTranscript(originalSentence, transcript)
      setRepeatScores(prev => ({ ...prev, [idx]: { ...result, transcript } }))
      setRecording(null)
    }
    recognition.onerror = (event: any) => {
      console.error('SpeechRecognition error:', event.error)
      setRecording(null)
      if (event.error === 'not-allowed') {
        alert('Autorise l\'accès au micro pour utiliser cette fonctionnalité.')
      }
    }
    recognition.onend = () => setRecording(null)
    recognitionRef.current = recognition
    try { recognition.start() } catch { setRecording(null) }
  }

  // Conversation IA
  const sendChatMessage = async (msg: string) => {
    if (!msg.trim() || chatLoading) return
    const newHistory = [...chatHistory, { role: 'user' as const, text: msg.trim() }]
    setChatHistory(newHistory)
    setChatInput('')
    setChatLoading(true)
    try {
      const res = await fetch('/api/book-chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'chat', book_id: book.id, message: msg.trim(), history: chatHistory }),
      })
      const data = await res.json()
      setChatHistory([...newHistory, { role: 'assistant' as const, text: data.reply || 'Désolé, je n\'ai pas compris.' }])
    } catch {
      setChatHistory([...newHistory, { role: 'assistant' as const, text: 'Désolé, je ne peux pas répondre pour l\'instant.' }])
    } finally {
      setChatLoading(false)
    }
  }

  const renderPlain = (text: string, isActive: boolean) => {
    if (isActive && word && word.s >= 0 && word.s < text.length) {
      return (<>{text.slice(0, word.s)}<span className="bg-amber-400 rounded px-0.5">{text.slice(word.s, Math.min(word.e, text.length))}</span>{text.slice(Math.min(word.e, text.length))}</>)
    }
    return text
  }
  const renderSeg = (text: string, si: number | undefined, isActive: boolean) => {
    if (isActive && word && word.s >= 0 && word.s < text.length) {
      return (<>{renderClickable(text.slice(0, word.s), text)}<span className="bg-amber-400 rounded px-0.5">{text.slice(word.s, Math.min(word.e, text.length))}</span>{renderClickable(text.slice(Math.min(word.e, text.length)), text)}</>)
    }
    return renderClickable(text, text)
  }

  const renderClickable = (text: string, context: string) => {
    const parts = text.split(/(\s+)/)
    return parts.map((part, i) => {
      if (/^\s+$/.test(part)) return <span key={i}>{part}</span>
      return (
        <span key={i} onClick={() => handleWordClick(part, context)}
          className="cursor-pointer hover:bg-yellow-100 active:bg-yellow-200 transition-colors rounded">
          {part}
        </span>
      )
    })
  }

  return (
    <div className="fixed inset-0 bg-gradient-to-b from-amber-50 to-orange-50 flex flex-col z-50"
         onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <header className="bg-white/90 backdrop-blur border-b border-amber-200 px-4 py-3 flex items-center gap-3">
        <Link data-tour="bk-exit" href="/bibliotheque" onClick={() => { stopAudio(); stopRecording() }} aria-label="Quitter le livre"
          className="w-11 h-11 rounded-full bg-gray-100 flex items-center justify-center text-xl text-primary-700">✕</Link>
        <div className="flex-1 min-w-0">
          <div className="text-[10px] text-gray-500 uppercase font-bold">{book.level} · {book.number}</div>
          <div className="text-sm font-bold text-primary-900 truncate">{book.title}</div>
        </div>
        {!currentType?.startsWith('content-') && <div className="text-xs text-gray-500">{page + 1}/{totalPages}</div>}
        {(currentType === 'cover' || currentType?.startsWith('content-')) && (
          <button onClick={() => tourGo(currentType === 'cover' ? COVER_TOUR : BAR_TOUR, 0)} aria-label="Écouter l'aide"
            className={`w-11 h-11 rounded-full bg-blue-100 text-xl ${oral ? 'animate-pulse' : ''}`}>❓</button>
        )}
      </header>
      <div className="h-1 bg-amber-100">
        <div className="h-full bg-amber-500 transition-all" style={{ width: `${progressPct}%` }} />
      </div>

      <main className="flex-1 overflow-y-auto px-6 py-8" onTouchMove={onUserScroll} onWheel={onUserScroll}>
        <div className="max-w-2xl mx-auto">
          {/* COVER — v10.41 : deux grandes actions ; l'image = lire seul */}
          {currentType === 'cover' && (
            <div className="flex flex-col items-center text-center">
              {book.cover_url && (
                <button data-tour="bk-cover" onClick={() => { if (oral) { startListen(resumeIdx ?? 0); return } stopAudio(); goTo(firstContentPage) }} aria-label={oral ? "Écouter l'histoire" : 'Lire seul'}
                  className="mb-4 rounded-2xl active:scale-[0.98]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={book.cover_url} alt="" className="w-44 rounded-2xl shadow-2xl" />
                  {!oral && <span className="block mt-1 text-xs font-bold text-primary-700">📖 Lire seul</span>}
                </button>
              )}
              <div className="flex items-center gap-2 mb-1">
                <h1 className="text-3xl font-extrabold text-primary-900">{book.title}</h1>
                <button onClick={() => (isPlaying ? stopAudio() : speakText(book.title, -1, 0.9))}
                  aria-label="Écouter le titre" className="shrink-0 w-11 h-11 rounded-full bg-blue-100 text-xl">
                  {isPlaying ? '⏹️' : '🔊'}
                </button>
              </div>
              <div className="text-sm text-gray-600 mb-5">{book.level} · {book.estimated_minutes} min · {book.word_count} mots</div>

              <div className="w-full max-w-sm space-y-3">
                <button data-tour="bk-listen" onClick={() => startListen(resumeIdx ?? 0)} aria-label={resumeIdx ? "Reprendre l'histoire" : "Écouter l'histoire"}
                  className="w-full flex items-center gap-4 px-5 py-4 rounded-2xl bg-primary-700 text-white shadow-lg active:scale-[0.98]">
                  <span className="text-4xl">▶️</span>
                  <span className="text-left"><span className="block font-extrabold text-lg">{resumeIdx ? 'Reprendre' : "Écouter l'histoire"}</span>
                    <span className="block text-xs opacity-80">Les pages avancent toutes seules</span></span>
                </button>
                {resumeIdx ? (
                  <button onClick={() => startListen(0)} aria-label="Écouter depuis le début"
                    className="w-full py-2 min-h-[44px] rounded-xl bg-white text-primary-800 text-sm font-bold border border-primary-200">
                    ⏮️ Depuis le début
                  </button>
                ) : null}
                {pilot && (
                  <Link data-tour="bk-train" href={`/bibliotheque/entrainement/${book.id}?from=${page}`} onClick={() => { stopAudio(); unlockSpeech(); unlockBeep() }} aria-label="Shadowing avec ce livre"
                    className="w-full flex items-center gap-4 px-5 py-4 rounded-2xl bg-emerald-600 text-white shadow-lg active:scale-[0.98]">
                    <span className="text-4xl">🗣️</span>
                    <span className="text-left"><span className="block font-extrabold text-lg">Shadowing</span>
                      <span className="block text-xs opacity-80">Écoute, répète, enregistre-toi</span></span>
                  </Link>
                )}
              </div>

              {book.vocab.length > 0 && !oral && (
                <button onClick={() => setShowVocab(true)}
                  className="mt-5 px-4 py-2 min-h-[44px] bg-amber-100 text-amber-900 rounded-lg text-sm font-bold">
                  📚 Vocabulaire ({book.vocab.length})
                </button>
              )}
            </div>
          )}

          {/* CONTENT — v10.41 : texte seul ; toucher une phrase = l'écouter ou la traduire */}
          {currentType?.startsWith('content-') && (() => {
            const idx = parseInt(currentType.split('-')[1])
            const paras = contentPages[idx] || []
            let firstOnPage = true
            return (
              <div className="pb-32">
                <div className="space-y-6">
                  {paras.map((para, paraI) => {
                    const sentences = splitSentences(para)
                    return (
                      <div key={paraI} className="space-y-1">
                        {sentences.map((sent, sentI) => {
                          const key = `${idx}-${paraI}-${sentI}`
                          const si = segByKey[key]
                          const isActive = si !== undefined && si === active && playing
                          const isOpen = openSentences[key]
                          const tourAttr = firstOnPage ? { 'data-tour': 'bk-sentence' } : {}
                          firstOnPage = false
                          return (
                            <div key={sentI} data-seg={si}>
                              <button {...tourAttr} onClick={() => { setSentMenu({ key, si, text: sent }); if (oral && si !== undefined) playOne(si) }}
                                aria-label={`Phrase : ${sent}. Toucher pour l'écouter ou la traduire`}
                                className={`w-full text-left rounded-xl px-2 py-1 transition-colors ${isActive ? 'bg-yellow-200 border-l-4 border-amber-500' : 'active:bg-amber-100'} ${sentMenu?.key === key ? 'ring-2 ring-blue-400' : ''}`}>
                                <span className={`text-lg leading-relaxed text-primary-900 whitespace-pre-line ${hideText && !isOpen ? 'blur-[7px] select-none' : ''}`}>
                                  {isActive && <span aria-hidden className="mr-1">🔊</span>}
                                  {renderPlain(sent, isActive)}
                                </span>
                              </button>
                              {isOpen && (
                                <div className="mt-1 ml-3 pl-3 border-l-2 border-amber-300 text-sm text-amber-800 italic">
                                  {sentenceTrans[key] || '⏳'}
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })()}

          {/* QUESTIONS */}
          {currentType === 'questions' && (
            <div>
              <h2 className="text-xl font-bold text-primary-900 mb-3">🤔 Questions de compréhension</h2>
              <p className="text-sm text-gray-600 mb-4">Réponds à chaque question, puis clique pour vérifier.</p>
              <ol className="space-y-4 list-decimal pl-6">
                {book.questions.map((q, i) => (
                  <li key={i} className="text-primary-900">
                    <div className="font-medium mb-2">{q}</div>
                    {!revealedAnswers[i] ? (
                      <button onClick={() => setRevealedAnswers(prev => ({ ...prev, [i]: true }))}
                        className="text-xs px-3 py-1.5 bg-amber-500 text-white rounded-lg font-bold hover:bg-amber-600">
                        Voir la réponse
                      </button>
                    ) : (
                      <div className="mt-1 text-sm text-emerald-800 bg-emerald-50 p-2 rounded border border-emerald-200">
                        ✓ {book.answers_q[i]}
                      </div>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* CLOZE */}
          {currentType === 'cloze' && (
            <div>
              <h2 className="text-xl font-bold text-primary-900 mb-3">📝 Complète les phrases</h2>
              <p className="text-sm text-gray-600 mb-4">Tape le mot manquant pour chaque phrase, puis vérifie.</p>
              <div className="space-y-4">
                {book.cloze.map((sentence, i) => {
                  const correct = book.answers_c[i] || ''
                  const userAnswer = (clozeAnswers[i] || '').trim().toLowerCase()
                  const isCorrect = clozeChecked && userAnswer === correct.toLowerCase()
                  const isWrong = clozeChecked && userAnswer !== correct.toLowerCase()
                  return (
                    <div key={i} className="bg-white rounded-xl p-3 shadow-sm">
                      <div className="text-base text-primary-900 mb-2">{sentence}</div>
                      <input type="text" value={clozeAnswers[i] || ''}
                        onChange={e => setClozeAnswers(prev => ({ ...prev, [i]: e.target.value }))}
                        placeholder="ta réponse..." disabled={clozeChecked}
                        className={`w-full px-3 py-2 rounded-lg border-2 text-sm ${
                          isCorrect ? 'border-emerald-500 bg-emerald-50' :
                          isWrong ? 'border-red-500 bg-red-50' :
                          'border-gray-300 focus:border-amber-500'
                        }`}
                      />
                      {clozeChecked && isWrong && (
                        <div className="mt-1 text-xs text-red-700">Bonne réponse : <b>{correct}</b></div>
                      )}
                    </div>
                  )
                })}
              </div>
              {!clozeChecked && (
                <button onClick={() => setClozeChecked(true)}
                  className="mt-4 w-full py-2.5 bg-amber-500 text-white rounded-xl font-bold hover:bg-amber-600">
                  Vérifier mes réponses
                </button>
              )}
              {clozeChecked && (
                <div className="mt-4 text-center text-sm">
                  Score : <b>{book.cloze.filter((_, i) => (clozeAnswers[i] || '').trim().toLowerCase() === (book.answers_c[i] || '').toLowerCase()).length}/{book.cloze.length}</b>
                </div>
              )}
            </div>
          )}

          {/* SPEAKING + Repeat after audio */}
          {currentType === 'speaking' && (
            <div>
              <h2 className="text-xl font-bold text-primary-900 mb-3">🎤 À toi de parler</h2>
              <p className="text-sm text-gray-600 mb-4">Lis ces phrases à voix haute. Clique sur 🎤 pour t'auto-évaluer.</p>
              <div className="space-y-3">
                {book.speaking.map((s, i) => {
                  const sentence = s.replace(/["“”]/g, '')
                  const score = repeatScores[i]
                  const isRecording = recording?.idx === i
                  return (
                    <div key={i} className="bg-white rounded-xl p-4 shadow border-l-4 border-blue-500">
                      <div className="text-lg text-primary-900 mb-1">{s}</div>
                      {/* v3.31.0 — Traduction FR automatique */}
                      <div className="text-sm text-blue-700 italic mb-2 min-h-[1.25rem]">
                        {speakingTrans[i] === '⏳' ? <span className="text-gray-400">Traduction…</span> :
                         speakingTrans[i] ? <>🇫🇷 {speakingTrans[i]}</> : null}
                      </div>
                      <div className="flex gap-2 flex-wrap">
                        {!isPlaying && !isRecording ? (
                          <button onClick={() => speakText(sentence, -1, 0.9)}
                            className="px-3 py-1.5 bg-blue-500 text-white rounded-lg text-xs font-bold hover:bg-blue-600">
                            🔊 Écouter
                          </button>
                        ) : isPlaying ? (
                          <button onClick={stopAudio}
                            className="px-3 py-1.5 bg-red-500 text-white rounded-lg text-xs font-bold hover:bg-red-600 animate-pulse">
                            ⏹️ Stop
                          </button>
                        ) : null}

                        {!isRecording ? (
                          <button onClick={() => startRecording(i, sentence)}
                            disabled={isPlaying}
                            className="px-3 py-1.5 bg-emerald-500 text-white rounded-lg text-xs font-bold hover:bg-emerald-600 disabled:opacity-50">
                            🎤 Je répète
                          </button>
                        ) : (
                          <button onClick={stopRecording}
                            className="px-3 py-1.5 bg-red-500 text-white rounded-lg text-xs font-bold hover:bg-red-600 animate-pulse">
                            🔴 J'écoute… (stop)
                          </button>
                        )}
                      </div>

                      {/* Résultat repeat */}
                      {score && (
                        <div className={`mt-3 p-3 rounded-lg ${
                          score.score >= 80 ? 'bg-emerald-50 border border-emerald-300' :
                          score.score >= 50 ? 'bg-amber-50 border border-amber-300' :
                          'bg-red-50 border border-red-300'
                        }`}>
                          <div className="flex items-center justify-between mb-1">
                            <span className={`text-xl font-extrabold ${
                              score.score >= 80 ? 'text-emerald-700' :
                              score.score >= 50 ? 'text-amber-700' :
                              'text-red-700'
                            }`}>
                              {score.score >= 80 ? '🎉' : score.score >= 50 ? '👍' : '💪'} {score.score}%
                            </span>
                            <span className="text-xs text-gray-600">{score.matched.length} mots sur {score.matched.length + score.missed.length}</span>
                          </div>
                          <div className="text-xs text-gray-700 mt-1">
                            <span className="text-gray-500">Tu as dit : </span>
                            <span className="italic">"{score.transcript}"</span>
                          </div>
                          {score.missed.length > 0 && (
                            <div className="text-xs text-red-700 mt-1">
                              Mots manqués : <b>{score.missed.join(', ')}</b>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
              {book.example.length > 0 && (
                <div className="mt-4 bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                  <div className="text-xs text-emerald-700 uppercase font-bold mb-1">💡 Exemple complet</div>
                  {book.example.map((e, i) => <div key={i} className="text-sm text-emerald-900 italic">{e}</div>)}
                </div>
              )}
              <p className="text-center text-[11px] text-gray-500 mt-4">
                💡 La reconnaissance vocale fonctionne mieux sur Chrome et Safari
              </p>
            </div>
          )}

          {/* DISCUSSION IA */}
          {currentType === 'discussion' && (
            <div>
              <h2 className="text-xl font-bold text-primary-900 mb-3">💬 Discute avec Dodo</h2>
              <p className="text-sm text-gray-600 mb-4">Dodo a quelques questions sur l'histoire que tu viens de lire.</p>

              {discussionLoading && (
                <div className="text-center py-8 text-amber-700">⏳ Dodo prépare ses questions...</div>
              )}

              {!discussionLoading && discussionQuestions && discussionQuestions.length > 0 && chatHistory.length === 0 && (
                <div className="space-y-2 mb-4">
                  <div className="text-xs text-gray-500 uppercase font-bold mb-2">Choisis une question pour commencer :</div>
                  {discussionQuestions.map((q, i) => (
                    <button key={i} onClick={() => sendChatMessage(q)}
                      className="w-full text-left p-3 bg-white border border-amber-200 rounded-xl text-sm text-primary-900 hover:bg-amber-50 hover:border-amber-400 transition">
                      <span className="text-amber-600 mr-2">▸</span>{q}
                    </button>
                  ))}
                </div>
              )}

              {chatHistory.length > 0 && (
                <div className="space-y-3 mb-4">
                  {chatHistory.map((m, i) => (
                    <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[80%] px-4 py-2 rounded-2xl ${
                        m.role === 'user'
                          ? 'bg-blue-500 text-white rounded-br-sm'
                          : 'bg-white border border-amber-200 text-primary-900 rounded-bl-sm'
                      }`}>
                        {m.role === 'assistant' && <div className="text-xs text-amber-600 font-bold mb-0.5">🦤 Dodo</div>}
                        <div className="text-sm">{m.text}</div>
                      </div>
                    </div>
                  ))}
                  {chatLoading && (
                    <div className="flex justify-start">
                      <div className="bg-white border border-amber-200 rounded-2xl rounded-bl-sm px-4 py-2">
                        <div className="text-xs text-amber-600 font-bold mb-0.5">🦤 Dodo</div>
                        <div className="text-sm">⏳ ...</div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {chatHistory.length > 0 && (
                <div className="flex gap-2 sticky bottom-2 bg-white/90 backdrop-blur p-2 rounded-xl shadow-sm border border-amber-200">
                  <input type="text" value={chatInput} onChange={e => setChatInput(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') sendChatMessage(chatInput) }}
                    placeholder="Ta réponse..."
                    disabled={chatLoading}
                    className="flex-1 px-3 py-2 rounded-lg border border-gray-300 text-sm focus:border-amber-500 focus:outline-none"
                  />
                  <button onClick={() => sendChatMessage(chatInput)} disabled={chatLoading || !chatInput.trim()}
                    className="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm font-bold hover:bg-blue-600 disabled:opacity-50">
                    Envoyer
                  </button>
                </div>
              )}

              {chatHistory.length > 0 && (
                <p className="text-center text-[11px] text-gray-500 mt-3">
                  💡 Réponds en français ou en anglais — Dodo te comprendra
                </p>
              )}
            </div>
          )}

          {/* END */}
          {currentType === 'end' && (
            <div className="text-center py-8">
              <div className="text-6xl mb-4">🎉</div>
              <h2 className="text-2xl font-extrabold text-primary-900 mb-2">Bravo !</h2>
              <p className="text-gray-700 mb-6">Tu as terminé "{book.title}".</p>
              {savedWords.length > 0 && (
                <div className="bg-white rounded-xl p-4 shadow mb-4 text-left max-w-md mx-auto">
                  <h3 className="text-sm font-bold text-primary-900 mb-2">⭐ Mots sauvegardés ({savedWords.length})</h3>
                  <ul className="space-y-1">
                    {savedWords.map((w, i) => <li key={i} className="text-sm"><b>{w.word}</b> → {w.fr}</li>)}
                  </ul>
                </div>
              )}
              <Link href="/bibliotheque" onClick={() => { stopAudio(); stopRecording() }}
                className="inline-block mt-2 px-6 py-3 bg-primary-700 text-white rounded-xl font-bold hover:bg-primary-800">
                Retour à la bibliothèque
              </Link>
            </div>
          )}
        </div>
      </main>

      {/* v10.41 — Barre de lecture simplifiée : page ◀ · ▶/⏸ · page ▶ · options */}
      {currentType?.startsWith('content-') && (
        <div className="absolute left-0 right-0 bottom-0 px-3 pb-3 z-10 pointer-events-none">
          <div className="max-w-2xl mx-auto pointer-events-auto">
            {audioErr && (
              <button onClick={() => { setAudioErr(false); startListen(curRef.current) }}
                aria-label="Le son ne marche pas : réessayer"
                className="mb-2 w-full min-h-[44px] rounded-xl bg-red-100 text-red-800 font-bold text-sm shadow">
                ⚠️🔇 Pas de son — 🔁 Réessayer
              </button>
            )}
            {showOptions && (
              <div className="mb-2 p-3 bg-white rounded-2xl shadow-xl border border-amber-200 flex flex-wrap gap-2 justify-center">
                <button onClick={toggleRate} aria-label={rate === 1 ? 'Vitesse normale. Toucher pour ralentir' : 'Vitesse lente. Toucher pour vitesse normale'}
                  className={`min-h-[44px] px-3 rounded-full text-sm font-bold ${rate === 1 ? 'bg-gray-100' : 'bg-amber-200'}`}>{rate === 1 ? '🐇 Normal' : '🐢 Lent'}</button>
                <button onClick={toggleAccent} aria-label={`Accent : ${voiceLabel(accent)}. Toucher pour changer`}
                  className="min-h-[44px] px-3 rounded-full bg-gray-100 text-sm font-bold">{accent === 'gb' ? '🇬🇧' : '🇺🇸'} {voiceLabel(accent)}</button>
                <button onClick={toggleAllTranslation} aria-pressed={transMode === 'all'} aria-label={transMode === 'all' ? 'Cacher les traductions' : 'Tout traduire en français'}
                  className={`min-h-[44px] px-3 rounded-full text-sm font-bold ${transMode === 'all' ? 'bg-amber-500 text-white' : 'bg-gray-100'}`}>🇫🇷 {transMode === 'all' ? 'Traductions affichées' : 'Tout traduire'}</button>
                <button onClick={() => { const v = !hideText; setHideText(v); if (!playing) sayFr(v ? 'Le texte est caché.' : 'Le texte est affiché.') }} aria-pressed={hideText} aria-label={hideText ? 'Montrer le texte' : 'Cacher le texte'}
                  className={`min-h-[44px] px-3 rounded-full text-sm font-bold ${hideText ? 'bg-amber-200' : 'bg-gray-100'}`}>{hideText ? '🙈 Texte caché' : '👁️ Texte affiché'}</button>
                <button onClick={toggleAutoPages} aria-label={autoPages ? 'Les pages avancent seules. Toucher pour arrêter à chaque page' : 'Arrêt à chaque page. Toucher pour enchaîner les pages'}
                  className={`min-h-[44px] px-3 rounded-full text-sm font-bold ${autoPages ? 'bg-primary-100 text-primary-800' : 'bg-gray-100 text-gray-500'}`}>{autoPages ? '📄➡️📄 Pages seules' : '📄⏸️ Arrêt à chaque page'}</button>
                {pilot && (
                  <Link href={`/bibliotheque/entrainement/${book.id}?from=${page}`} onClick={() => { stopAudio(); unlockSpeech(); unlockBeep() }} aria-label="Shadowing avec ce livre"
                    className="min-h-[44px] px-3 rounded-full bg-emerald-600 text-white text-sm font-bold flex items-center">🗣️ Shadowing</Link>
                )}
              </div>
            )}
            <div className="bg-white/95 backdrop-blur rounded-2xl shadow-xl border border-amber-200 p-2 flex items-center justify-between">
              <div className="flex items-center gap-1">
              <button data-tour="bk-pages" onClick={goPrev} aria-label="Page précédente" className="w-14 h-14 rounded-full bg-amber-100 text-2xl">⬅️</button>
              <div className="flex flex-col items-center">
                <button data-tour="bk-play" onClick={playPause} aria-label={playing ? 'Pause' : 'Écouter'}
                  className="w-16 h-16 rounded-full text-3xl text-white shadow-lg bg-primary-700">{playing ? '⏸️' : '▶️'}</button>
                <span className="text-[11px] text-gray-500 mt-0.5" aria-label={`Page ${page} sur ${contentPages.length}`}>{page}/{contentPages.length}</span>
              </div>
              <button onClick={goNext} aria-label="Page suivante" className="w-14 h-14 rounded-full bg-amber-100 text-2xl">➡️</button>
              </div>
              <button data-tour="bk-options" onClick={() => setShowOptions(o => !o)} aria-label="Options : vitesse, accent, traduction, texte" aria-expanded={showOptions}
                className={`w-14 h-14 rounded-full text-2xl ${showOptions ? 'bg-primary-100' : 'bg-gray-100'}`}>⚙️</button>
            </div>
          </div>
        </div>
      )}

      {/* v10.41 — Toucher une phrase : l'écouter, la traduire, ou un mot */}
      {sentMenu && (
        <div className="fixed inset-0 z-[58] flex items-end justify-center bg-black/20" onClick={() => setSentMenu(null)}>
          <div className="w-full max-w-2xl bg-white rounded-t-3xl p-4 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-start gap-2 mb-3">
              <div className="flex-1 text-lg font-bold text-primary-900">{sentMenu.text}</div>
              <button onClick={() => setSentMenu(null)} aria-label="Fermer" className="w-11 h-11 rounded-full bg-gray-100 text-xl">✕</button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => { if (sentMenu.si !== undefined) playOne(sentMenu.si) }} aria-label="Écouter cette phrase"
                className="min-h-[56px] rounded-2xl bg-blue-500 text-white font-bold"><span className="text-xl">🔊</span> Écouter</button>
              <button onClick={() => { oralTransRef.current = oral ? sentMenu.key : null; fetchSentence(sentMenu.key, sentMenu.text); if (oral && sentenceTrans[sentMenu.key] && sentenceTrans[sentMenu.key] !== '⏳') { pauseVoice(); sayFr(sentenceTrans[sentMenu.key]) } }} aria-label="Traduire cette phrase"
                className="min-h-[56px] rounded-2xl bg-amber-500 text-white font-bold"><span className="text-xl">🇫🇷</span> Traduire</button>
            </div>
            {sentenceTrans[sentMenu.key] && (
              <div className="mt-3 p-3 rounded-xl bg-amber-50 text-amber-900 italic flex items-start gap-2">
                <span className="flex-1">{sentenceTrans[sentMenu.key]}</span>
                {sentenceTrans[sentMenu.key] !== '⏳' && (
                  <button onClick={() => { pauseVoice(); sayFr(sentenceTrans[sentMenu.key]) }} aria-label="Écouter la traduction" className="w-11 h-11 rounded-full bg-amber-100 not-italic">🔊</button>
                )}
              </div>
            )}
            {!oral && <div className="mt-3 text-xs text-gray-500 mb-1">📖 Un mot :</div>}
            {!oral && <div className="flex flex-wrap gap-1.5">
              {sentMenu.text.split(/\s+/).map(w => w.replace(/[^a-zA-ZÀ-ÿ'’-]/g, '')).filter(Boolean).map((w, i) => (
                <button key={i} onClick={() => { const ctx = sentMenu.text; setSentMenu(null); handleWordClick(w, ctx) }}
                  className="min-h-[44px] px-3 rounded-full bg-gray-100 text-primary-900 text-sm font-bold">{w}</button>
              ))}
            </div>}
          </div>
        </div>
      )}

      {!follow && playing && (
        <button onClick={() => { setFollow(true); followRef.current = true; document.querySelector(`[data-seg="${active}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }) }}
          aria-label="Revenir à la phrase lue"
          className="absolute right-4 top-24 z-20 px-4 min-h-[44px] rounded-full bg-primary-700 text-white font-bold shadow-lg">
          🎯 Revenir à l'écoute
        </button>
      )}

      {storyEnd && (
        <div className="fixed inset-0 bg-black/40 z-[55] flex items-center justify-center p-6">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full text-center shadow-2xl">
            <div className="text-5xl mb-2">🎉</div>
            <div className="text-xl font-extrabold text-primary-900 mb-4">Fin de l&apos;histoire</div>
            <div className="space-y-3">
              {pilot && (
                <Link href={`/bibliotheque/entrainement/${book.id}?from=${page}`} onClick={() => { stopAudio(); unlockSpeech(); unlockBeep() }} aria-label="Shadowing avec ce livre"
                  className="flex items-center justify-center gap-2 w-full min-h-[72px] rounded-2xl bg-emerald-600 text-white font-extrabold text-lg"><span className="text-3xl">🗣️</span>Shadowing</Link>
              )}
              <button onClick={() => startListen(0)} aria-label="Réécouter l'histoire"
                className="flex items-center justify-center gap-2 w-full min-h-[72px] rounded-2xl bg-amber-300 text-amber-900 font-extrabold text-lg"><span className="text-3xl">🔁</span>Réécouter</button>
              {oral ? (
                <Link href="/bibliotheque" onClick={() => stopAudio()} aria-label="Choisir un autre livre"
                  className="flex items-center justify-center gap-2 w-full min-h-[72px] rounded-2xl bg-primary-700 text-white font-extrabold text-lg"><span className="text-3xl">📚</span>Autres livres</Link>
              ) : (
                <button onClick={() => { setStoryEnd(false); goTo(questionsPage) }} aria-label="Continuer vers les exercices"
                  className="flex items-center justify-center gap-2 w-full min-h-[72px] rounded-2xl bg-primary-700 text-white font-extrabold text-lg"><span className="text-3xl">✅</span>Continuer</button>
              )}
            </div>
          </div>
        </div>
      )}

      {tour && tour.steps[tour.i] && (
        <TutorTour steps={tour.steps} index={tour.i} onGo={(i) => tourGo(tour.steps, i)} onReplay={() => tourGo(tour.steps, tour.i)} />
      )}

      <footer className={`bg-white/90 backdrop-blur border-t border-amber-200 px-4 py-3 flex items-center justify-between ${currentType?.startsWith('content-') ? 'hidden' : ''}`}>
        <button onClick={goPrev} disabled={page === 0} aria-label="Page précédente"
          className="min-h-[48px] min-w-[56px] px-4 py-2 rounded-lg bg-amber-100 text-amber-900 font-bold disabled:opacity-30 hover:bg-amber-200">
          <span className="text-xl">⬅️</span><span className="sr-only sm:not-sr-only"> Précédent</span>
        </button>
        <div className="text-xs text-gray-500">{savedWords.length > 0 && `⭐ ${savedWords.length} mots`}</div>
        <button onClick={goNext} disabled={page === totalPages - 1} aria-label="Page suivante"
          className="min-h-[48px] min-w-[56px] px-4 py-2 rounded-lg bg-amber-500 text-white font-bold disabled:opacity-30 hover:bg-amber-600">
          <span className="sr-only sm:not-sr-only">Suivant </span><span className="text-xl">➡️</span>
        </button>
      </footer>

      {showVocab && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4" onClick={() => setShowVocab(false)}>
          <div className="bg-white rounded-2xl p-6 max-w-md w-full max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-primary-900 mb-3">📚 Vocabulaire clé</h3>
            <ul className="space-y-2">
              {book.vocab.map((v, i) => <li key={i} className="text-sm bg-amber-50 p-2 rounded">{v}</li>)}
            </ul>
            <button onClick={() => setShowVocab(false)} className="mt-4 w-full py-2 bg-primary-700 text-white rounded-lg font-bold">
              Fermer
            </button>
          </div>
        </div>
      )}

      {translation && (
        <div className="fixed inset-0 bg-black/30 z-[60] flex items-end sm:items-center justify-center p-4" onClick={() => setTranslation(null)}>
          <div className="bg-white rounded-2xl p-5 max-w-sm w-full shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between mb-3">
              <div>
                <div className="text-xs text-gray-500 uppercase">Anglais</div>
                <div className="text-2xl font-extrabold text-primary-900">{translation.word}</div>
              </div>
              <button onClick={() => setTranslation(null)} aria-label="Fermer" className="w-11 h-11 rounded-full bg-gray-100 text-xl">✕</button>
            </div>
            <div className="border-t border-gray-200 pt-3">
              <div className="text-xs text-gray-500 uppercase">Français</div>
              <div className="text-xl font-bold text-amber-700">
                {translation.loading ? '⏳ Traduction…' : translation.fr}
              </div>
            </div>
            {!translation.loading && translation.fr && (
              <div className="mt-3 flex gap-2">
                <button onClick={() => speakText(translation.word, -1, 0.9)}
                  className="flex-1 py-2 bg-blue-100 text-blue-800 rounded-lg font-bold text-sm hover:bg-blue-200">
                  🔊 Écouter
                </button>
                <button onClick={saveWord} disabled={!!savedWords.find(w => w.word === translation.word)}
                  className="flex-1 py-2 bg-amber-500 text-white rounded-lg font-bold text-sm hover:bg-amber-600 disabled:bg-emerald-500">
                  {savedWords.find(w => w.word === translation.word) ? '✓ Sauvegardé' : '⭐ Sauvegarder'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
