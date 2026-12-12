'use client'

/**
 * v10.0 — Tuteur vocal Dodo (refonte complète du coach, inspiration Praktika).
 *
 * Boucle : choisir une scène → Dodo parle → l'élève parle (micro) → Dodo relance
 * sur ce qui a été dit. À tout moment :
 *  - 🇫🇷 sur une bulle de Dodo : traduction affichée ET lue en français,
 *  - 💡 « Aide-moi » : 2 phrases possibles, chacune lisible à voix haute,
 *  - ✏️ « Corrige-moi » sur sa propre bulle : 1 réussite, 1 correction, explication
 *    FR lue à voix haute, puis « Écouter » et « Répéter » (score de répétition).
 *
 * Accessibilité orale (public qui ne lit pas) : chaque carte, consigne et
 * correction est lisible à voix haute ; le texte reste un complément.
 * Le clavier n'est qu'une solution de secours.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { Container } from '@/components/ui/Container'
import { Mascot } from '@/components/Mascot'
import { speak, stopSpeaking, recognizeSpeech } from '@/components/games/utils'
import { TUTOR_SCENES, type TutorScene } from '@/lib/tutor'

type Status = 'idle' | 'listening' | 'thinking' | 'speaking'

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
  fb?: { state: 'loading' | 'ready' | 'error'; data?: Feedback; error?: string }
  repeat?: { state: 'listening' | 'done'; score?: number; heard?: string }
}

declare global {
  interface Window { webkitSpeechRecognition?: any; SpeechRecognition?: any }
}

const STATUS_UI: Record<Status, { label: string; cls: string; pose: 'idle' | 'happy' | 'study' | 'listen' }> = {
  idle:      { label: 'À toi de parler', cls: 'bg-emerald-100 text-emerald-800', pose: 'idle' },
  listening: { label: 'Je t\'écoute…',     cls: 'bg-blue-100 text-blue-800 animate-pulse', pose: 'listen' },
  thinking:  { label: 'Dodo réfléchit…',  cls: 'bg-amber-100 text-amber-800', pose: 'study' },
  speaking:  { label: 'Dodo parle',        cls: 'bg-primary-100 text-primary-900', pose: 'happy' },
}

let turnSeq = 0
const newId = () => `t${Date.now()}_${turnSeq++}`

function punctuate(raw: string): string {
  const t = raw.trim()
  if (!t) return ''
  let out = t.charAt(0).toUpperCase() + t.slice(1)
  if (!/[.!?]$/.test(out)) {
    out += /^(who|what|when|where|why|how|do|does|did|can|could|is|are|am|will|would|should)\b/i.test(t) ? '?' : '.'
  }
  return out
}

export default function TutorPage() {
  const [scene, setScene] = useState<TutorScene | null>(null)
  const [turns, setTurns] = useState<Turn[]>([])
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState<string | null>(null)
  const [interim, setInterim] = useState('')
  const [voiceOn, setVoiceOn] = useState(true)
  const [keyboard, setKeyboard] = useState(false)
  const [draft, setDraft] = useState('')
  const [help, setHelp] = useState<{ state: 'loading' | 'ready' | 'error'; items?: { en: string; fr: string }[] } | null>(null)

  const turnsRef = useRef<Turn[]>([])
  turnsRef.current = turns
  const recRef = useRef<any>(null)
  const cancelRecRef = useRef(false)
  const speakTokenRef = useRef(0)
  const scrollRef = useRef<HTMLDivElement>(null)
  const atBottomRef = useRef(true)

  // ---------- Voix ----------

  /** Lit une suite de segments (EN/FR) ; s'interrompt si une autre lecture démarre. */
  const say = useCallback((segments: { text: string; lang: 'en-GB' | 'fr-FR' }[], opts: { force?: boolean } = {}) => {
    const list = segments.filter(s => s.text && s.text.trim())
    return new Promise<void>(resolve => {
      if ((!voiceOn && !opts.force) || !list.length || typeof window === 'undefined' || !window.speechSynthesis) return resolve()
      const token = ++speakTokenRef.current
      setStatus('speaking')
      let i = 0
      const next = () => {
        if (token !== speakTokenRef.current) return resolve()
        if (i >= list.length) { setStatus('idle'); return resolve() }
        const seg = list[i++]
        let ended = false
        // Filet de sécurité : certains navigateurs (iOS) n'envoient pas toujours onend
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

  useEffect(() => () => { silence(); try { recRef.current?.abort?.() } catch {} }, [silence])

  // Défilement : on suit le dernier tour seulement si l'utilisateur est déjà en bas
  useEffect(() => {
    const el = scrollRef.current
    if (el && atBottomRef.current) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [turns, help, interim, status])

  // ---------- Appels API ----------

  async function callTutor(payload: Record<string, unknown>) {
    const res = await fetch('/api/tutor', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sceneId: scene?.id, ...payload }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(data.error || 'Dodo n\'arrive pas à répondre.')
    return data
  }

  const historyFor = (list: Turn[]) => list.map(t => ({ role: t.role, text: t.en }))

  async function startScene(s: TutorScene) {
    silence()
    setScene(s)
    setTurns([])
    setHelp(null)
    setError(null)
    setStatus('thinking')
    // La consigne FR est lue pendant que Dodo prépare sa première phrase
    const request = fetch('/api/tutor', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'start', sceneId: s.id, messages: [] }),
    })
    await say([{ text: s.say, lang: 'fr-FR' }])
    setStatus('thinking')
    try {
      const res = await request
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Dodo n\'arrive pas à répondre.')
      const t: Turn = { id: newId(), role: 'model', en: data.replyEn, fr: data.replyFr }
      setTurns([t])
      await say([{ text: t.en, lang: 'en-GB' }])
      setStatus('idle')
    } catch (e: any) {
      setError(e.message)
      setStatus('idle')
    }
  }

  async function sendUser(text: string) {
    const clean = punctuate(text)
    if (!clean || !scene) return
    setHelp(null)
    setError(null)
    const userTurn: Turn = { id: newId(), role: 'user', en: clean }
    const next = [...turnsRef.current, userTurn]
    setTurns(next)
    setStatus('thinking')
    try {
      const data = await callTutor({ action: 'reply', messages: historyFor(next) })
      const t: Turn = { id: newId(), role: 'model', en: data.replyEn, fr: data.replyFr }
      setTurns(prev => [...prev, t])
      await say([{ text: t.en, lang: 'en-GB' }])
      setStatus('idle')
    } catch (e: any) {
      // Le message de l'élève est conservé : il peut renvoyer
      setError(e.message)
      setStatus('idle')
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
      await say([{ text: 'Tu peux dire par exemple :', lang: 'fr-FR' }, ...data.suggestions.map((s: any) => ({ text: s.en, lang: 'en-GB' as const }))])
    } catch (e: any) {
      setHelp({ state: 'error' })
      setError(e.message)
    }
  }

  function patchTurn(id: string, patch: Partial<Turn>) {
    setTurns(prev => prev.map(t => (t.id === id ? { ...t, ...patch } : t)))
  }

  async function askFeedback(turn: Turn) {
    if (turn.fb?.state === 'loading') return
    if (turn.fb?.state === 'ready') { patchTurn(turn.id, { fb: undefined, repeat: undefined }); return }
    silence()
    const idx = turnsRef.current.findIndex(t => t.id === turn.id)
    const context = [...turnsRef.current.slice(0, idx)].reverse().find(t => t.role === 'model')?.en || ''
    patchTurn(turn.id, { fb: { state: 'loading' } })
    try {
      const data: Feedback = await callTutor({ action: 'feedback', target: turn.en, context })
      patchTurn(turn.id, { fb: { state: 'ready', data } })
      if (data.ok) {
        await say([{ text: 'Bravo, ta phrase est correcte !', lang: 'fr-FR' }, { text: data.explanationFr, lang: 'fr-FR' }])
      } else {
        await say([
          { text: data.successFr, lang: 'fr-FR' },
          { text: data.explanationFr, lang: 'fr-FR' },
          { text: 'On dit :', lang: 'fr-FR' },
          { text: data.betterEn, lang: 'en-GB' },
        ])
      }
    } catch (e: any) {
      patchTurn(turn.id, { fb: { state: 'error', error: e.message } })
    }
  }

  async function repeatPhrase(turn: Turn) {
    const target = turn.fb?.data?.betterEn
    if (!target) return
    silence()
    patchTurn(turn.id, { repeat: { state: 'listening' } })
    const r = await recognizeSpeech(target, 'en-GB')
    if (r.unsupported) {
      patchTurn(turn.id, { repeat: undefined })
      setError('Le micro n\'est pas disponible sur ce navigateur. Essaie avec Chrome ou Safari à jour.')
      return
    }
    const score = Math.round((r.similarity || 0) * 100)
    patchTurn(turn.id, { repeat: { state: 'done', score, heard: r.transcript } })
    await say([{ text: score >= 75 ? 'Bravo, c\'est très bien !' : r.transcript ? 'Presque ! Écoute et réessaie.' : 'Je n\'ai rien entendu. Réessaie.', lang: 'fr-FR' }])
  }

  async function toggleFr(turn: Turn) {
    const show = !turn.showFr
    patchTurn(turn.id, { showFr: show })
    if (show && turn.fr) { silence(); await say([{ text: turn.fr, lang: 'fr-FR' }], { force: true }) }
  }

  // ---------- Micro ----------

  function startMic() {
    if (status === 'thinking') return
    silence()
    setError(null)
    const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)
    if (!SR) {
      setKeyboard(true)
      setError('Le micro n\'est pas disponible ici. Tu peux écrire ta réponse.')
      return
    }
    const rec = new SR()
    rec.lang = 'en-GB'
    rec.continuous = false
    rec.interimResults = true
    rec.maxAlternatives = 1
    cancelRecRef.current = false
    let finalText = ''
    rec.onstart = () => { setStatus('listening'); setInterim('') }
    rec.onresult = (e: any) => {
      let txt = ''
      for (let i = 0; i < e.results.length; i++) txt += e.results[i][0].transcript
      setInterim(txt)
      if (e.results[e.results.length - 1].isFinal) finalText = txt
    }
    rec.onerror = (e: any) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        setKeyboard(true)
        setError('Le micro est bloqué. Autorise-le dans les réglages, ou écris ta réponse.')
      } else if (e.error === 'no-speech') {
        setError('Je n\'ai rien entendu. Touche le micro et parle.')
      }
    }
    rec.onend = () => {
      recRef.current = null
      const text = (finalText || '').trim()
      setInterim('')
      setStatus('idle')
      if (!cancelRecRef.current && text) sendUser(text)
    }
    try { rec.start(); recRef.current = rec } catch (err: any) { setError(err.message) }
  }

  function stopMic(cancel = false) {
    cancelRecRef.current = cancel
    try { recRef.current?.stop() } catch {}
    if (cancel) { setInterim(''); setStatus('idle') }
  }

  function submitDraft() {
    const t = draft.trim()
    if (!t || status === 'thinking') return
    setDraft('')
    sendUser(t)
  }

  // ---------- Rendu : choix de la scène ----------

  if (!scene) {
    return (
      <Container className="space-y-4 pb-28">
        <div className="flex items-center gap-3 pt-2">
          <Mascot pose="happy" size={72} animation="wave" />
          <div className="flex-1">
            <h1 className="text-xl font-display font-bold text-primary-900">Parler avec Dodo</h1>
            <p className="text-sm text-muted">Touche une image pour commencer.</p>
          </div>
          <button
            onClick={() => say([{ text: 'Bonjour ! Choisis une situation. Touche une image, et parle avec moi en anglais.', lang: 'fr-FR' }], { force: true })}
            className="w-12 h-12 rounded-full bg-primary-700 text-white text-xl shadow-soft"
            aria-label="Écouter la consigne">🔊</button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {TUTOR_SCENES.map(s => (
            <button key={s.id} onClick={() => startScene(s)}
              className={`rounded-2xl p-4 min-h-[112px] flex flex-col items-center justify-center gap-2 border-2 bg-white shadow-soft active:scale-95 transition
                ${s.id === 'surprise' ? 'border-accent-500 bg-accent-50' : s.pro ? 'border-primary-100' : 'border-rule'}`}>
              <span className="text-4xl" aria-hidden>{s.emoji}</span>
              <span className="text-sm font-semibold text-primary-900 text-center leading-tight">{s.label}</span>
            </button>
          ))}
        </div>
      </Container>
    )
  }

  // ---------- Rendu : conversation ----------

  const ui = STATUS_UI[status]
  const lastTurn = turns[turns.length - 1]
  const canRetry = !!error && lastTurn?.role === 'user' && status === 'idle'

  return (
    <Container className="flex flex-col h-[calc(100dvh-146px-env(safe-area-inset-top)-env(safe-area-inset-bottom))] overflow-hidden">
      {/* Bandeau tuteur */}
      <div className="flex items-center gap-3 py-2">
        <button onClick={() => { silence(); stopMic(true); setScene(null) }}
          className="w-10 h-10 rounded-full bg-white border border-rule text-lg" aria-label="Changer de situation">←</button>
        <Mascot pose={ui.pose} size={56} animation={status === 'speaking' ? 'bounce' : 'breathe'} />
        <div className="flex-1 min-w-0">
          <div className="text-sm font-bold text-primary-900 truncate">Dodo · {scene.emoji} {scene.label}</div>
          <span className={`inline-block mt-0.5 text-[11px] px-2 py-0.5 rounded-full font-semibold ${ui.cls}`}>{ui.label}</span>
        </div>
        <button onClick={() => { if (voiceOn) silence(); setVoiceOn(v => !v) }}
          className={`w-10 h-10 rounded-full text-lg ${voiceOn ? 'bg-primary-700 text-white' : 'bg-white border border-rule'}`}
          aria-label={voiceOn ? 'Couper la voix' : 'Activer la voix'}>{voiceOn ? '🔊' : '🔇'}</button>
      </div>

      {/* Fil de la conversation */}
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
            <div className="flex justify-end gap-2 mt-1">
              <button onClick={() => { silence(); say([{ text: t.en, lang: 'en-GB' }], { force: true }) }}
                className="text-xs px-3 py-1.5 rounded-full bg-primary-50 text-primary-900 font-semibold">🔊</button>
              <button onClick={() => askFeedback(t)} disabled={t.fb?.state === 'loading'}
                className="text-xs px-3 py-1.5 rounded-full bg-accent-50 text-accent-700 font-semibold border border-accent-500/40">
                {t.fb?.state === 'loading' ? '⏳ …' : t.fb?.state === 'ready' ? '✕ Fermer' : '✏️ Corrige-moi'}
              </button>
            </div>

            {t.fb?.state === 'error' && <div className="mt-1 text-xs text-warn text-right">{t.fb.error}</div>}
            {t.fb?.state === 'ready' && t.fb.data && (
              <div className="mt-2 rounded-2xl border-2 border-accent-500/50 bg-accent-50 p-3 space-y-2 text-sm text-gray-900">
                {t.fb.data.ok ? (
                  <div className="font-semibold text-ok">✅ Phrase correcte !</div>
                ) : (
                  <>
                    {t.fb.data.successFr && <div>👍 {t.fb.data.successFr}</div>}
                    <div className="line-through text-muted">{t.fb.data.original}</div>
                    <div className="text-base font-bold text-emerald-800">✅ {t.fb.data.betterEn}</div>
                    {t.fb.data.betterFr && <div className="text-xs text-muted italic">🇫🇷 {t.fb.data.betterFr}</div>}
                  </>
                )}
                {t.fb.data.explanationFr && <div className="text-[13px]">💡 {t.fb.data.explanationFr}</div>}
                {t.fb.data.ruleFr && !t.fb.data.ok && <div className="text-[11px] uppercase font-bold text-accent-700">{t.fb.data.ruleFr}</div>}
                <div className="flex gap-2 pt-1">
                  <button onClick={() => { silence(); say([{ text: t.fb!.data!.betterEn, lang: 'en-GB' }], { force: true }) }}
                    className="flex-1 py-2.5 rounded-xl bg-white border border-rule font-semibold">🔊 Écouter</button>
                  <button onClick={() => repeatPhrase(t)} disabled={t.repeat?.state === 'listening'}
                    className={`flex-1 py-2.5 rounded-xl font-semibold text-white ${t.repeat?.state === 'listening' ? 'bg-warn animate-pulse' : 'bg-primary-700'}`}>
                    {t.repeat?.state === 'listening' ? '🎤 Parle…' : '🎤 Répéter'}
                  </button>
                </div>
                {t.repeat?.state === 'done' && (
                  <div className={`text-center font-bold ${(t.repeat.score || 0) >= 75 ? 'text-ok' : 'text-accent-700'}`}>
                    {(t.repeat.score || 0) >= 75 ? `🎉 Bravo ! ${t.repeat.score} %` : t.repeat.heard ? `💪 ${t.repeat.score} % — réessaie` : '🎤 Rien entendu — réessaie'}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}

        {status === 'thinking' && <div className="text-sm text-muted italic px-2">Dodo réfléchit…</div>}
        {interim && <div className="max-w-[88%] ml-auto p-3 rounded-2xl bg-primary-100 text-primary-900 italic">{interim}</div>}

        {/* Aide à la réponse */}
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
            {help.state === 'ready' && <div className="text-xs text-emerald-800">Touche une phrase pour l'écouter, puis dis-la au micro 🎤</div>}
          </div>
        )}

        {error && (
          <div className="text-sm text-warn bg-red-50 rounded-xl p-3 flex items-center justify-between gap-2">
            <span>{error}</span>
            {canRetry && <button onClick={retryLast} className="shrink-0 px-3 py-1.5 rounded-full bg-warn text-white text-xs font-semibold">Renvoyer</button>}
          </div>
        )}
      </div>

      {/* Zone d'action */}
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

          {status === 'listening' ? (
            <button onClick={() => stopMic(false)}
              className="w-20 h-20 rounded-full bg-warn text-white text-3xl shadow-lg animate-pulse" aria-label="J'ai fini de parler">■</button>
          ) : (
            <button onClick={startMic} disabled={status === 'thinking'}
              className={`w-20 h-20 rounded-full bg-primary-700 text-white text-3xl shadow-lg disabled:opacity-40 ${status === 'idle' ? 'animate-breath' : ''}`}
              aria-label="Parler à Dodo">🎤</button>
          )}

          {status === 'listening' ? (
            <button onClick={() => stopMic(true)} className="h-12 px-4 rounded-full bg-white border border-rule text-sm font-semibold">Annuler</button>
          ) : (
            <button onClick={() => setKeyboard(k => !k)}
              className={`h-12 w-12 rounded-full text-lg ${keyboard ? 'bg-primary-700 text-white' : 'bg-white border border-rule'}`}
              aria-label={keyboard ? 'Masquer le clavier' : 'Écrire au clavier'}>⌨️</button>
          )}
        </div>
        <div className="text-center text-[11px] text-muted">
          {status === 'listening' ? 'Parle, puis touche ■ quand tu as fini' : 'Touche 🎤 et parle en anglais'}
        </div>
      </div>
    </Container>
  )
}
