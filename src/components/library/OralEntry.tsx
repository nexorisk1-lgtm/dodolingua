'use client'
/**
 * v10.43 — Point d'entrée sonore d'un écran (non-lecteurs).
 * Gros bouton 🔊 qui clignote en mode oral. Au toucher : nom de l'écran + action
 * principale, puis visite « projecteur » sur les cibles data-tour présentes.
 * (Sur iPhone, aucun son n'est possible avant un premier toucher : d'où ce bouton.)
 */
import { useEffect, useRef, useState } from 'react'
import { TutorTour, type TourStep } from '@/components/coach/TutorTour'
import { unlockSpeech } from '@/components/games/utils'
import { speakFrThen, stopAllSpeech } from '@/lib/book-voice'
import { fetchReadingMode } from '@/lib/reading-mode'

export function OralEntry({ intro, steps, label = 'Écouter' }: { intro: string; steps: TourStep[]; label?: string }) {
  const [oral, setOral] = useState(false)
  const [used, setUsed] = useState(false)
  const [tour, setTour] = useState<{ steps: TourStep[]; i: number } | null>(null)
  const tok = useRef(0)
  const cancel = useRef<() => void>(() => {})
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    fetchReadingMode().then(m => setOral(m === 'oral'))
    return () => { tok.current++; cancel.current(); window.clearTimeout(timer.current); stopAllSpeech() }
  }, [])

  const go = (list: TourStep[], i: number | null) => {
    const t = ++tok.current
    cancel.current(); window.clearTimeout(timer.current)
    if (i === null || i >= list.length) { setTour(null); stopAllSpeech(); return }
    setTour({ steps: list, i })
    cancel.current = speakFrThen(list[i].say, () => {
      if (tok.current === t) timer.current = window.setTimeout(() => { if (tok.current === t) go(list, i + 1) }, 800)
    })
  }
  const start = () => {
    unlockSpeech(); setUsed(true)
    const t = ++tok.current
    cancel.current(); stopAllSpeech()
    const list = steps.filter(s => document.querySelector(`[data-tour="${s.target}"]`))
    cancel.current = speakFrThen(intro, () => { if (tok.current === t && list.length) go(list, 0) })
  }

  return (
    <>
      <button onClick={start} aria-label={`${label} : explication à voix haute`}
        className={`w-full flex items-center justify-center gap-3 min-h-[64px] rounded-2xl font-extrabold text-lg shadow ${oral && !used ? 'bg-blue-600 text-white animate-pulse' : 'bg-blue-50 text-blue-800 border border-blue-200'}`}>
        <span className="text-3xl">🔊</span>{label}
      </button>
      {tour && tour.steps[tour.i] && (
        <TutorTour steps={tour.steps} index={tour.i} onGo={(i) => go(tour.steps, i)} onReplay={() => go(tour.steps, tour.i)} />
      )}
    </>
  )
}
