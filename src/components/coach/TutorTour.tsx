'use client'

/**
 * v10.4 — Visite guidée « projecteur », pensée pour les personnes qui ne lisent pas.
 *
 *  - L'écran s'assombrit, seul le bouton présenté reste éclairé (et pulse),
 *    un doigt le montre, Dodo explique à voix haute.
 *  - AUCUN texte à lire, AUCUN bouton « Suivant » : la visite avance toute seule
 *    après chaque explication. Toucher l'écran = passer tout de suite à la suite.
 *  - Deux icônes seulement : 🔊 réécouter, ✕ arrêter la visite.
 *  - Les éléments ciblés portent l'attribut data-tour="<id>".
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
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => { closeRef.current?.focus() }, [index])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onGo(null)
      if (e.key === 'ArrowRight') onGo(index + 1)
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onGo, index])

  useEffect(() => {
    const measure = () => {
      const el = document.querySelector(`[data-tour="${step.target}"]`) as HTMLElement | null
      if (!el) { setBox(null); return }
      const r = el.getBoundingClientRect()
      if (!r.width && !r.height) { setBox(null); return }
      setBox({ top: r.top - 8, left: r.left - 8, width: r.width + 16, height: r.height + 16 })
    }
    const el = document.querySelector(`[data-tour="${step.target}"]`) as HTMLElement | null
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    measure()
    const t1 = window.setTimeout(measure, 300)
    const t2 = window.setTimeout(measure, 700)
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)
    window.visualViewport?.addEventListener('resize', measure)
    return () => {
      window.clearTimeout(t1); window.clearTimeout(t2)
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure, true)
      window.visualViewport?.removeEventListener('resize', measure)
    }
  }, [step.target])

  const vh = typeof window !== 'undefined' ? window.innerHeight : 800
  const targetLow = box ? box.top + box.height / 2 > vh / 2 : true

  if (typeof document === 'undefined') return null
  return createPortal(
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label={step.title}
      onClick={e => {
        // Toucher le bouton éclairé = l'utiliser tout de suite (la visite s'arrête)
        if (box && e.clientX >= box.left && e.clientX <= box.left + box.width && e.clientY >= box.top && e.clientY <= box.top + box.height) {
          const el = document.querySelector(`[data-tour="${step.target}"]`) as HTMLElement | null
          onGo(null)
          if (el && !(el as HTMLButtonElement).disabled) window.setTimeout(() => el.click(), 50)
          return
        }
        onGo(index + 1)
      }}>
      {/* Fond sombre avec « trou » éclairé qui pulse autour du bouton */}
      {box ? (
        <div className="absolute rounded-3xl ring-4 ring-accent-500 animate-pulse transition-all duration-300 pointer-events-none"
          style={{ top: box.top, left: box.left, width: box.width, height: box.height, boxShadow: '0 0 0 9999px rgba(0,0,0,0.72)' }} />
      ) : (
        <div className="absolute inset-0 bg-black/70" />
      )}

      {/* Doigt qui montre le bouton */}
      {box && (
        <div className="absolute text-6xl animate-bounce pointer-events-none select-none" aria-hidden
          style={targetLow
            ? { top: box.top - 72, left: box.left + box.width / 2 - 30 }
            : { top: box.top + box.height + 4, left: box.left + box.width / 2 - 30 }}>
          {targetLow ? '👇' : '👆'}
        </div>
      )}

      {/* Pour les lecteurs d'écran */}
      <div className="sr-only" aria-live="polite">{step.title}</div>

      {/* Commandes en icônes uniquement */}
      <div className={`absolute left-0 right-0 flex items-center justify-center gap-3 ${targetLow ? 'top-4' : 'bottom-6'}`}
        onClick={e => e.stopPropagation()}>
        <button onClick={onReplay} className="w-14 h-14 rounded-full bg-white text-2xl shadow-xl" aria-label="Réécouter">🔊</button>
        <div className="flex gap-1.5 px-3 py-2 rounded-full bg-white/90" aria-hidden>
          {steps.map((_, i) => (
            <span key={i} className={`w-2.5 h-2.5 rounded-full ${i === index ? 'bg-primary-700' : i < index ? 'bg-primary-300' : 'bg-gray-300'}`} />
          ))}
        </div>
        <button ref={closeRef} onClick={() => onGo(null)} className="w-14 h-14 rounded-full bg-white text-2xl shadow-xl" aria-label="Arrêter la visite">✕</button>
      </div>
    </div>,
    document.body,
  )
}
