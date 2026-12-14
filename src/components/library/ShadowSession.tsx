'use client'
/**
 * v10.41 — Écran « S'entraîner » (shadowing) — même écran depuis Lecture et depuis un livre.
 * Pour chaque extrait, UNE consigne à la fois, UN gros bouton :
 *   1. Écoute, puis répète (bip → « À toi »)
 *   2. Parle avec la voix
 * Bonus facultatif après la séance : « Redire de mémoire » (indice en français, sans note).
 * Aucun micro. Voix = accent choisi (britannique par défaut).
 */
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { TutorTour, type TourStep } from '@/components/coach/TutorTour'
import { unlockSpeech } from '@/components/games/utils'
import {
  speakEn, speakFrThen, stopAllSpeech, beep, unlockBeep, hasBookAccent,
  loadVoicePrefs, saveVoicePrefs, voiceLabel, type BookAccent,
} from '@/lib/book-voice'
import type { ShadowItem } from '@/lib/shadow'
import { fetchReadingMode } from '@/lib/reading-mode'

interface Props {
  book: { id: string; title: string; level: string; cover_url: string | null }
  items: ShadowItem[]
  returnHref: string
  returnLabel: string
}

type Step = 'repeat' | 'with' | 'next'
type Phase = 'idle' | 'intro' | 'model' | 'you' | 'with' | 'hint'

export function ShadowSession({ book, items, returnHref, returnLabel }: Props) {
  const router = useRouter()
  const beginner = /^A1/.test(book.level)
  const saveKey = `dodo_shadow_${book.id}`

  const [idx, setIdx] = useState(0)
  const [step, setStep] = useState<Step>('repeat')
  const [phase, setPhase] = useState<Phase>('idle')
  const [finished, setFinished] = useState(false)
  const [recall, setRecall] = useState<null | { i: number; revealed: boolean }>(null)
  const [accent, setAccent] = useState<BookAccent>('gb')
  const [rate, setRate] = useState(beginner ? 0.75 : 1)
  const [hideText, setHideText] = useState(false)
  const [showFr, setShowFr] = useState(false)
  const [options, setOptions] = useState(false)
  const [err, setErr] = useState(false)
  const [usOk, setUsOk] = useState(true)
  const [tour, setTour] = useState<{ steps: TourStep[]; i: number } | null>(null)
  const [oral, setOral] = useState(false)
  const [talk, setTalk] = useState(true)          // consignes parlées à chaque tour
  const talkRef = useRef(true); talkRef.current = talk
  const youEnd = useRef<null | (() => void)>(null) // « J'ai fini » pendant « À toi »

  const run = useRef(0)              // invalide les rappels d'une action précédente
  const cancel = useRef<() => void>(() => {})
  const timer = useRef<number | undefined>(undefined)
  const introSaid = useRef<Record<string, boolean>>({})
  const accentRef = useRef<BookAccent>('gb'); accentRef.current = accent
  const rateRef = useRef(rate); rateRef.current = rate

  const item = items[idx]

  // Préférences + reprise de la séance
  useEffect(() => {
    const p = loadVoicePrefs()
    const okUs = hasBookAccent('us')
    setUsOk(okUs)
    setAccent(p.accent === 'us' && !okUs && (window.speechSynthesis?.getVoices().length || 0) > 0 ? 'gb' : p.accent)
    if (p.rate) setRate(p.rate)
    try { if (localStorage.getItem('dodo_shadow_talk') === '0') setTalk(false) } catch {}
    try {
      const s = JSON.parse(localStorage.getItem(saveKey) || 'null')
      if (s && s.idx >= 0 && s.idx < items.length) { setIdx(s.idx); setStep(s.step === 'with' || s.step === 'next' ? s.step : 'repeat') }
    } catch {}
    fetchReadingMode().then(m => {
      if (m !== 'oral') return
      setOral(true)
      // Non-lecteur : consigne d'accueil (si l'appareil autorise le son sans toucher)
      try { if (!localStorage.getItem('dodo_shadow_hello')) { localStorage.setItem('dodo_shadow_hello', '1'); speakFrThen('Touche le gros bouton vert pour commencer. Le point d\'interrogation explique les boutons.') } } catch {}
    })
    const onV = () => {
      setUsOk(hasBookAccent('us'))
      // Accent annoncé = voix entendue : sans voix de cet accent, retour au britannique
      if ((window.speechSynthesis?.getVoices().length || 0) > 0 && !hasBookAccent(accentRef.current)) { setAccent('gb'); accentRef.current = 'gb' }
    }
    onV()
    window.speechSynthesis?.addEventListener?.('voiceschanged', onV)
    return () => { window.speechSynthesis?.removeEventListener?.('voiceschanged', onV); stopNow() }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book.id])

  useEffect(() => {
    if (finished) { try { localStorage.removeItem(saveKey) } catch {} ; return }
    try {
      if (idx === 0 && step === 'repeat') localStorage.removeItem(saveKey)
      else localStorage.setItem(saveKey, JSON.stringify({ idx, step }))
    } catch {}
  }, [idx, step, finished, saveKey])

  function stopNow() {
    run.current++
    cancel.current(); cancel.current = () => {}
    window.clearTimeout(timer.current)
    stopAllSpeech()
    setPhase('idle')
  }
  function gesture() { unlockSpeech(); unlockBeep() }

  /** Dit une consigne la 1re fois seulement, puis continue */
  function introOnce(key: string, text: string, r: number, then: () => void) {
    if (introSaid.current[key]) { then(); return }
    setPhase('intro')
    cancel.current = speakFrThen(text, () => { if (run.current === r) { introSaid.current[key] = true; then() } })
  }
  function sayFr(text: string, then?: () => void) {
    const r = run.current
    cancel.current = speakFrThen(text, () => { if (run.current === r) then?.() })
  }

  /** Petite consigne de tour (« Écoute. », « À toi ! »…) si les consignes parlées sont activées */
  function cue(text: string, r: number, then: () => void) {
    if (!talkRef.current) { then(); return }
    setPhase('intro')
    cancel.current = speakFrThen(text, () => { if (run.current === r) then() })
  }

  function playModel(text: string, r: number, ph: Phase, done: (ms: number) => void) {
    setPhase(ph); setErr(false)
    cancel.current = speakEn(text, {
      accent: accentRef.current, rate: rateRef.current,
      onend: (ms) => { if (run.current === r) done(ms) },
      onerror: () => { if (run.current === r) { setPhase('idle'); setErr(true); sayFr('Le son ne marche pas. Touche le bouton rouge pour réessayer.') } },
    })
  }

  // Étape 1 : écoute, puis répète
  function doRepeat() {
    if (!item) return
    gesture(); stopNow()
    const r = run.current
    const intro = !introSaid.current.repeat
    introOnce('repeat', 'Écoute la phrase. Après le bip, répète-la. Quand tu as fini, touche le bouton vert.', r, () => {
      const play = () => playModel(item.text, r, 'model', (ms) => {
        beep(880, 150)
        const endYou = () => {
          if (run.current !== r) return
          cancel.current(); cancel.current = () => {}
          youEnd.current = null
          window.clearTimeout(timer.current)
          beep(523, 110); setPhase('idle'); setStep('with')
          if (talkRef.current) sayFr('Bien. Maintenant, avec la voix.')
        }
        // « À toi » commence dès le bip : le bouton devient tout de suite « J'ai répété »
        setPhase('you'); youEnd.current = endYou
        const startYou = () => {
          if (run.current !== r || youEnd.current !== endYou) return
          // Temps pour répéter (plus large en A1) — « J'ai fini » l'arrête plus tôt
          const gap = Math.min(14000, Math.max(2500, (ms || 1800) * (beginner ? 2 : 1.4) + 1000))
          timer.current = window.setTimeout(endYou, gap)
        }
        if (talkRef.current) cancel.current = speakFrThen('À toi !', () => { if (run.current === r) startYou() })
        else startYou()
      })
      if (intro) play(); else cue('Écoute.', r, play)
    })
  }
  // Étape 2 : parle avec la voix
  function doWith() {
    if (!item) return
    gesture(); stopNow()
    const r = run.current
    const intro = !introSaid.current.with
    introOnce('with', 'Après le bip, parle en même temps que la voix, comme son écho.', r, () => intro ? go() : cue('Avec la voix !', r, go))
    function go() {
      beep(880, 120)
      timer.current = window.setTimeout(() => {
        if (run.current !== r) return
        playModel(item.text, r, 'with', () => {
          setPhase('idle'); setStep('next')
          sayFr(idx < items.length - 1 ? 'Bravo ! Touche le bouton bleu pour la phrase suivante.' : 'Bravo ! Touche le bouton bleu pour terminer.')
        })
      }, 450)
    }
  }
  function goNextItem() {
    stopNow(); setShowFr(false)
    if (idx < items.length - 1) { setIdx(idx + 1); setStep('repeat'); sayFr('Phrase suivante.') }
    else finishSession()
  }
  function finishSession() {
    stopNow(); setFinished(true); setRecall(null)
    sayFr(returnLabel === 'livre' ? 'Bravo, la séance est finie ! En bonus, le bouton violet : redire les phrases de mémoire. Le bouton bleu : revenir au livre.' : 'Bravo, la séance est finie ! En bonus, le bouton violet : redire les phrases de mémoire. Le bouton bleu : revenir aux entraînements.')
  }
  function mainAction() {
    if (phase === 'you' && youEnd.current && !recall) { youEnd.current(); return }
    if (phase !== 'idle') { stopNow(); return }
    if (step === 'repeat') doRepeat()
    else if (step === 'with') doWith()
    else goNextItem()
  }
  // « Encore » = refaire la même étape : la dernière faite (ou celle en cours)
  function again() {
    if (step === 'next') { setStep('with'); doWith() } else { setStep('repeat'); doRepeat() }
  }
  function skip() {
    stopNow()
    if (step === 'repeat') { setStep('with'); sayFr('On passe à : avec la voix.') }
    else goNextItem()
  }

  // Bonus : redire de mémoire (indice en français → à toi → réponse)
  function recallPlay(i: number) {
    const it = items[i]; if (!it) return
    gesture(); stopNow()
    const r = run.current
    setRecall({ i, revealed: false })
    const hint = it.fr || 'Redis la phrase.'
    introOnce('recall', "Écoute l'indice en français. Après le bip, dis la phrase en anglais. Puis écoute la réponse.", r, () => {
      setPhase('hint')
      cancel.current = speakFrThen(hint, () => {
        if (run.current !== r) return
        beep(880, 150); setPhase('you')
        const gap = Math.max(2500, it.text.split(/\s+/).length * 650 / rateRef.current + 1500)
        timer.current = window.setTimeout(() => {
          if (run.current !== r) return
          setRecall({ i, revealed: true })
          playModel(it.text, r, 'model', () => setPhase('idle'))
        }, gap)
      })
    })
  }

  // Options (chaque changement est dit à voix haute)
  function toggleRate() {
    const v = rate === 1 ? 0.75 : 1
    setRate(v); rateRef.current = v; saveVoicePrefs({ rate: v })
    stopNow(); sayFr(v === 1 ? 'Vitesse normale.' : 'Plus lentement.')
  }
  function toggleAccent() {
    const a: BookAccent = accent === 'gb' && usOk ? 'us' : 'gb'
    setAccent(a); accentRef.current = a; saveVoicePrefs({ accent: a })
    stopNow()
    const r = run.current
    cancel.current = speakEn(a === 'gb' ? 'British English.' : 'American English.', { accent: a, rate: 1 })
    void r
  }
  function toggleHide() {
    const v = !hideText; setHideText(v)
    stopNow(); sayFr(v ? 'Le texte est caché. Entraîne-toi avec les oreilles.' : 'Le texte est affiché.')
  }

  function exit() { stopNow(); setTour(null); router.push(returnHref) }

  // Aide vocale « projecteur »
  const TOUR: TourStep[] = finished && recall ? [
    { target: 'sh-main', title: 'Bouton violet', say: "Le bouton violet : écouter l'indice en français. Quand tu as dit la phrase, touche-le pour entendre la réponse. Puis la phrase suivante." },
    { target: 'sh-again', title: 'Encore', say: 'Les flèches qui tournent : réécouter.' },
    { target: 'sh-skip', title: 'Suivante', say: 'Ici : la phrase suivante.' },
    { target: 'sh-exit', title: 'Quitter', say: 'La croix : revenir.' },
  ] : [
    { target: 'sh-main', title: 'Gros bouton', say: "Le gros bouton : il fait l'étape suivante. Écouter puis répéter, puis parler avec la voix, puis la phrase suivante. Quand il clignote en vert, touche-le quand tu as fini de répéter." },
    { target: 'sh-again', title: 'Encore', say: 'Les flèches qui tournent : réécouter la phrase, et refaire.' },
    { target: 'sh-skip', title: 'Passer', say: step === 'repeat' ? "Ici : passer directement à l'étape avec la voix." : 'Ici : passer à la phrase suivante.' },
    { target: 'sh-options', title: 'Options', say: "La roue : la vitesse, l'accent, cacher le texte, et les consignes parlées." },
    { target: 'sh-exit', title: 'Quitter', say: `La croix : revenir. ${returnLabel === 'livre' ? 'Tu retrouves ta page du livre.' : ''}` },
  ]
  const tourTok = useRef(0)
  function tourGo(i: number | null) {
    const tok = ++tourTok.current
    const steps = TOUR.filter(t => document.querySelector(`[data-tour="${t.target}"]`))
    if (i === null || i >= steps.length) { setTour(null); stopNow(); return }
    gesture(); stopNow(); setOptions(false)
    setTour({ steps, i })
    cancel.current = speakFrThen(steps[i].say, () => {
      if (tourTok.current === tok) timer.current = window.setTimeout(() => { if (tourTok.current === tok) tourGo(i + 1) }, 800)
    })
  }

  // ───────── Affichage ─────────
  const busy = phase !== 'idle'
  const mainLabel = phase === 'you' && !recall ? { icon: '✅', text: "J'ai répété" }
    : busy ? { icon: '⏹️', text: 'Arrêter' }
    : step === 'repeat' ? { icon: '🔊', text: 'Écoute, puis répète' }
    : step === 'with' ? { icon: '👥', text: 'Parle avec la voix' }
    : idx < items.length - 1 ? { icon: '➡️', text: 'Phrase suivante' } : { icon: '🏁', text: 'Terminer' }

  const banner = phase === 'model' ? { t: '🔊 Écoute…', c: 'bg-blue-100 text-blue-900' }
    : phase === 'you' ? { t: '🗣️ À toi ! Dis-le', c: 'bg-emerald-500 text-white animate-pulse' }
    : phase === 'with' ? { t: '👥 Parle avec la voix !', c: 'bg-emerald-500 text-white animate-pulse' }
    : phase === 'hint' ? { t: '🇫🇷 Indice…', c: 'bg-amber-100 text-amber-900' }
    : phase === 'intro' ? { t: '👂 Consigne…', c: 'bg-gray-100 text-gray-700' }
    : null

  const textBox = (text: string, masked: boolean) => (
    <div className={`rounded-3xl p-6 min-h-[110px] flex items-center justify-center text-center shadow-inner border-4 transition-colors ${
      phase === 'model' || phase === 'with' ? 'bg-yellow-100 border-amber-400' : phase === 'you' ? 'bg-emerald-50 border-emerald-400' : 'bg-white border-transparent'}`}>
      {masked
        ? <span className="text-5xl" aria-label={phase === 'model' ? 'Écoute' : phase === 'you' ? 'À toi' : phase === 'with' ? 'Avec la voix' : 'Texte caché'}>
            {phase === 'model' || phase === 'hint' ? '👂' : phase === 'you' ? '🗣️' : phase === 'with' ? '👥' : '🙈'}<span className="text-gray-300 text-3xl tracking-widest"> • • •</span></span>
        : <span className="text-2xl sm:text-3xl font-bold text-primary-900 leading-snug">{text}</span>}
    </div>
  )

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-gradient-to-b from-emerald-50 to-amber-50">
      <header className="flex items-center gap-2 px-3 py-2 bg-white/90 border-b border-emerald-200">
        <button data-tour="sh-exit" onClick={exit} aria-label={returnLabel === 'livre' ? 'Quitter et revenir au livre' : 'Quitter et revenir aux séances'}
          className="w-11 h-11 rounded-full bg-gray-100 text-xl">✕</button>
        <div className="flex-1 min-w-0">
          <div className="text-[10px] uppercase font-bold text-emerald-700">🗣️ S&apos;entraîner · {book.level}</div>
          <div className="text-sm font-bold text-primary-900 truncate">{book.title}</div>
        </div>
        {(!finished || recall) && <button onClick={() => tourGo(0)} aria-label="Écouter l'aide" className={`w-11 h-11 rounded-full bg-blue-100 text-xl ${oral ? 'animate-pulse' : ''}`}>❓</button>}
        <button data-tour="sh-options" onClick={() => { setOptions(o => !o); }} aria-label="Options : vitesse, accent, texte" aria-expanded={options}
          className="w-11 h-11 rounded-full bg-gray-100 text-xl">⚙️</button>
      </header>

      {options && (
        <div className="mx-3 mt-2 p-3 bg-white rounded-2xl shadow-lg border border-gray-200 flex flex-wrap gap-2 justify-center">
          <button onClick={toggleRate} aria-label={rate === 1 ? 'Vitesse normale. Toucher pour ralentir' : 'Vitesse lente. Toucher pour vitesse normale'}
            className={`min-h-[44px] px-3 rounded-full font-bold text-sm ${rate === 1 ? 'bg-gray-100' : 'bg-amber-200'}`}>{rate === 1 ? '🐇 Normal' : '🐢 Lent'}</button>
          <button onClick={toggleAccent} aria-label={`Accent : ${voiceLabel(accent)}. Toucher pour changer`}
            className="min-h-[44px] px-3 rounded-full bg-gray-100 font-bold text-sm">{accent === 'gb' ? '🇬🇧' : '🇺🇸'} {voiceLabel(accent)}</button>
          <button onClick={() => { const v = !talk; setTalk(v); try { localStorage.setItem('dodo_shadow_talk', v ? '1' : '0') } catch {}; stopNow(); sayFr(v ? 'Je te dis quand écouter et quand parler.' : 'Seulement le bip.') }}
            aria-pressed={talk} aria-label={talk ? 'Consignes parlées : oui. Toucher pour seulement le bip' : 'Seulement le bip. Toucher pour les consignes parlées'}
            className={`min-h-[44px] px-3 rounded-full font-bold text-sm ${talk ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100'}`}>{talk ? '🗣️ Consignes parlées' : '🔔 Bip seulement'}</button>
          <button onClick={toggleHide} aria-pressed={hideText} aria-label={hideText ? 'Montrer le texte' : 'Cacher le texte'}
            className={`min-h-[44px] px-3 rounded-full font-bold text-sm ${hideText ? 'bg-amber-200' : 'bg-gray-100'}`}>{hideText ? '🙈 Texte caché' : '👁️ Texte affiché'}</button>
        </div>
      )}

      <main className="flex-1 overflow-y-auto px-4 py-4">
        <div className="max-w-md mx-auto space-y-4">
          {/* Progression : un rond par extrait */}
          <div className="flex items-center justify-center gap-2" aria-label={`Phrase ${Math.min(idx + 1, items.length)} sur ${items.length}`}>
            {items.map((_, i) => (
              <span key={i} className={`w-3.5 h-3.5 rounded-full ${finished || i < idx ? 'bg-emerald-500' : i === idx ? 'bg-amber-500 ring-4 ring-amber-200' : 'bg-gray-300'}`} />
            ))}
          </div>

          {book.cover_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={book.cover_url} alt="" className="mx-auto h-28 rounded-xl shadow" />
          )}

          {!finished && item && (
            <>
              {textBox(item.text, hideText)}
              {item.fr && (
                <div className="text-center">
                  <button onClick={() => { gesture(); stopNow(); setShowFr(true); sayFr(item.fr!) }} aria-label="Écouter le sens en français"
                    className="min-h-[44px] px-4 rounded-full bg-amber-100 text-amber-900 text-sm font-bold">🇫🇷 Écouter en français</button>
                  {showFr && <div className="mt-1 text-sm italic text-amber-800">{item.fr}</div>}
                </div>
              )}

              {/* Étapes de l'extrait */}
              <div className="flex justify-center gap-2 text-xs font-bold">
                <span className={`px-3 py-1.5 rounded-full ${step === 'repeat' ? 'bg-primary-700 text-white' : 'bg-emerald-100 text-emerald-800'}`}>{step === 'repeat' ? '1' : '✓'} 🔊➡️🗣️ Écoute et répète</span>
                <span className={`px-3 py-1.5 rounded-full ${step === 'with' ? 'bg-primary-700 text-white' : step === 'next' ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-500'}`}>{step === 'next' ? '✓' : '2'} 👥 Avec la voix</span>
              </div>

              <div className="min-h-[48px]" aria-live="polite">
                {banner && <div className={`text-center text-lg font-extrabold rounded-2xl py-2.5 ${banner.c}`}>{banner.t}</div>}
                {err && !banner && (
                  <button onClick={again} className="w-full min-h-[48px] rounded-2xl bg-red-100 text-red-800 font-bold" aria-label="Pas de son : réessayer">⚠️🔇 Pas de son — 🔁 Réessayer</button>
                )}
              </div>
            </>
          )}

          {finished && !recall && (
            <div className="text-center space-y-3">
              <div className="text-6xl">🎉</div>
              <div className="text-2xl font-extrabold text-primary-900">Bravo !</div>
              <button onClick={() => recallPlay(0)} aria-label="Bonus : redire les phrases de mémoire"
                className="w-full min-h-[64px] rounded-2xl bg-purple-600 text-white font-extrabold text-lg shadow-lg">🧠 Redire de mémoire <span className="block text-xs font-normal opacity-80">Bonus · facultatif</span></button>
              <button onClick={() => { stopNow(); setFinished(false); setIdx(0); setStep('repeat') }} aria-label="Recommencer la séance"
                className="w-full min-h-[52px] rounded-2xl bg-amber-100 text-amber-900 font-bold">🔁 Recommencer</button>
              <button onClick={exit} aria-label={returnLabel === 'livre' ? 'Revenir au livre' : 'Revenir aux entraînements'}
                className="w-full min-h-[52px] rounded-2xl bg-primary-700 text-white font-bold">{returnLabel === 'livre' ? '📖 Revenir au livre' : '📚 Revenir aux entraînements'}</button>
            </div>
          )}

          {finished && recall && items[recall.i] && (
            <>
              <div className="text-center text-sm font-bold text-purple-700">🧠 De mémoire · {recall.i + 1}/{items.length}</div>
              {textBox(items[recall.i].text, !recall.revealed)}
              <div className="min-h-[48px]" aria-live="polite">
                {banner && <div className={`text-center text-lg font-extrabold rounded-2xl py-2.5 ${banner.c}`}>{banner.t}</div>}
                {err && !banner && (
                  <button onClick={() => recallPlay(recall.i)} className="w-full min-h-[48px] rounded-2xl bg-red-100 text-red-800 font-bold" aria-label="Pas de son : réessayer">⚠️🔇 Pas de son — 🔁 Réessayer</button>
                )}
              </div>
            </>
          )}
        </div>
      </main>

      {/* Commandes : toujours au même endroit */}
      {(!finished || recall) && (
        <div className="px-4 pb-5 pt-2 bg-white/90 border-t border-emerald-200">
          <div className="max-w-md mx-auto space-y-2">
            {!finished ? (
              <button data-tour="sh-main" onClick={mainAction} aria-label={mainLabel.text}
                className={`w-full min-h-[72px] rounded-3xl text-white text-xl font-extrabold shadow-lg active:scale-[0.98] ${phase === 'you' ? 'bg-emerald-600 animate-pulse' : busy ? 'bg-gray-500' : step === 'next' ? 'bg-primary-700' : 'bg-emerald-600'}`}>
                <span className="text-3xl mr-2">{mainLabel.icon}</span>{mainLabel.text}
              </button>
            ) : (
              <button data-tour="sh-main" onClick={() => {
                if (phase === 'you') {   // « J'ai dit » : on donne la réponse tout de suite
                  window.clearTimeout(timer.current)
                  const r = run.current, i = recall!.i
                  setRecall({ i, revealed: true })
                  playModel(items[i].text, r, 'model', () => setPhase('idle'))
                  return
                }
                if (busy) { stopNow(); return }
                if (!recall!.revealed) recallPlay(recall!.i)
                else if (recall!.i < items.length - 1) recallPlay(recall!.i + 1)
                else { stopNow(); setRecall(null); sayFr('Bonus terminé. Bravo !') }
              }} aria-label={phase === 'you' ? "J'ai dit la phrase : écouter la réponse" : busy ? 'Arrêter' : !recall!.revealed ? "Écouter l'indice" : recall!.i < items.length - 1 ? 'Phrase suivante' : 'Terminer'}
                className={`w-full min-h-[72px] rounded-3xl text-white text-xl font-extrabold shadow-lg ${busy ? 'bg-gray-500' : 'bg-purple-600'}`}>
                <span className="text-3xl mr-2">{phase === 'you' ? '✅' : busy ? '⏹️' : !recall!.revealed ? '🇫🇷' : recall!.i < items.length - 1 ? '➡️' : '🏁'}</span>
                {phase === 'you' ? "J'ai dit" : busy ? 'Arrêter' : !recall!.revealed ? "Écouter l'indice" : recall!.i < items.length - 1 ? 'Phrase suivante' : 'Terminer'}
              </button>
            )}
            <div className="flex gap-2">
              <button data-tour="sh-again" onClick={() => {
                if (finished && recall) {
                  if (recall.revealed) { gesture(); stopNow(); const r = run.current; playModel(items[recall.i].text, r, 'model', () => setPhase('idle')) }
                  else recallPlay(recall.i)
                } else again()
              }} aria-label={finished && recall?.revealed ? 'Réécouter la phrase en anglais' : 'Réécouter la phrase'}
                className="flex-1 min-h-[52px] rounded-2xl bg-amber-100 text-amber-900 font-bold"><span className="text-xl">🔁</span> Encore</button>
              {(finished || step !== 'next') && <button data-tour="sh-skip" onClick={() => (finished && recall ? (recall.i < items.length - 1 ? recallPlay(recall.i + 1) : (stopNow(), setRecall(null), sayFr('Bonus terminé. Bravo !'))) : skip())} aria-label={finished ? 'Phrase suivante' : step === 'repeat' ? 'Passer à : avec la voix' : 'Passer à la phrase suivante'}
                className="flex-1 min-h-[52px] rounded-2xl bg-gray-100 text-gray-700 font-bold"><span className="text-xl">⏭️</span> {finished ? 'Suivante' : step === 'repeat' ? 'Étape 2' : 'Phrase suivante'}</button>}
            </div>
          </div>
        </div>
      )}

      {tour && tour.steps[tour.i] && (
        <TutorTour steps={tour.steps} index={tour.i} onGo={tourGo} onReplay={() => tourGo(tour.i)} />
      )}
    </div>
  )
}
