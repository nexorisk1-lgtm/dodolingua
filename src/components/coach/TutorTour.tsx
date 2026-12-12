'use client'

/**
 * v10.3 — Visite guidée « projecteur » : l'écran s'assombrit, le bouton concerné
 * reste éclairé, un doigt 👆 le montre, et Dodo explique à voix haute.
 * Les boutons ciblés portent l'attribut data-tour="<id>".
 */

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

export interface TourStep { target: string; title: string; say: string }

interface Props {
  steps: TourStep[]
  index: number
  onGo: (i: number | null) => void
  onReplay: () => void
}

interface Box { top: number; left: number; width: number; height: number }

export function TutorTour({ steps, index, onGo, onReplay }: Props) {
  const step = steps[index]
  const [box, setBox] = useState<Box | null>(null)
  const nextRef = useRef<HTMLButtonElement>(null)

  useEffect(() => { nextRef.current?.focus() }, [index])
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onGo(null) }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onGo])

  useEffect(() => {
    const measure = () => {
      const el = document.querySelector(`[data-tour="${step.target}"]`) as HTMLElement | null
      if (!el) { setBox(null); return }
      el.scrollIntoView({ block: 'nearest' })
      const r = el.getBoundingClientRect()
      if (!r.width && !r.height) { setBox(null); return }
      setBox({ top: r.top - 8, left: r.left - 8, width: r.width + 16, height: r.height + 16 })
    }
    measure()
    const t = window.setTimeout(measure, 250)
    const t2 = window.setTimeout(measure, 700)
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)
    window.visualViewport?.addEventListener('resize', measure)
    return () => {
      window.clearTimeout(t); window.clearTimeout(t2)
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure, true)
      window.visualViewport?.removeEventListener('resize', measure)
    }
  }, [step.target])

  const vh = typeof window !== 'undefined' ? window.innerHeight : 800
  const targetLow = box ? box.top + box.height / 2 > vh / 2 : true
  const last = index + 1 >= steps.length

  if (typeof document === 'undefined') return null
  return createPortal(
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label={step.title}>
      {/* Fond sombre avec « trou » éclairé autour du bouton */}
      {box ? (
        <div className="absolute rounded-3xl ring-4 ring-accent-500 transition-all duration-300 pointer-events-none"
          style={{ top: box.top, left: box.left, width: box.width, height: box.height, boxShadow: '0 0 0 9999px rgba(0,0,0,0.68)' }} />
      ) : (
        <div className="absolute inset-0 bg-black/70" />
      )}

      {/* Doigt qui montre le bouton */}
      {box && (
        <div className="absolute text-5xl animate-bounce pointer-events-none select-none" aria-hidden
          style={targetLow
            ? { top: box.top - 62, left: box.left + box.width / 2 - 24 }
            : { top: box.top + box.height + 4, left: box.left + box.width / 2 - 24 }}>
          {targetLow ? '👇' : '👆'}
        </div>
      )}

      {/* Bulle d'explication, du côté opposé au bouton */}
      <div className={`absolute left-3 right-3 mx-auto max-w-md ${targetLow ? 'top-6' : 'bottom-6'}`}>
        <div className="bg-white rounded-3xl p-5 space-y-4 shadow-2xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-muted">{index + 1} / {steps.length}</span>
            <button onClick={() => onGo(null)} className="text-xs text-muted underline">Passer</button>
          </div>
          <div aria-live="polite" className="text-lg font-bold text-primary-900 text-center leading-snug">{step.title}</div>
          <div className="flex gap-2">
            <button onClick={onReplay} className="w-14 h-14 rounded-2xl bg-primary-50 text-2xl" aria-label="Réécouter l'explication">🔊</button>
            <button ref={nextRef} onClick={() => onGo(index + 1)} className="flex-1 h-14 rounded-2xl bg-primary-700 text-white font-bold text-lg">
              {last ? 'C\'est parti !' : 'Suivant ›'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
