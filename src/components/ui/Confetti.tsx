'use client'
import { useMemo } from 'react'

/** v10.54 — Confettis qui tombent (fête de fin de leçon). Purement décoratif, ne bloque aucun toucher. */
export function Confetti({ count = 60, durationMs = 3500 }: { count?: number; durationMs?: number }) {
  const pieces = useMemo(() => Array.from({ length: count }, (_, i) => ({
    left: Math.random() * 100,
    delay: Math.random() * 0.8,
    dur: durationMs / 1000 * (0.7 + Math.random() * 0.6),
    rot: Math.random() * 360,
    color: ['#f59e0b', '#ef4444', '#3b82f6', '#22c55e', '#a855f7', '#ec4899'][i % 6],
    w: 6 + Math.random() * 6, h: 8 + Math.random() * 8, drift: (Math.random() - 0.5) * 120,
  })), [count, durationMs])
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-50 overflow-hidden dodo-confetti">
      <style>{`
        @keyframes dodoFall { 0% { transform: translate3d(0,-10vh,0) rotate(0deg); opacity: 1 }
          100% { transform: translate3d(var(--dx),110vh,0) rotate(720deg); opacity: .9 } }
        @media (prefers-reduced-motion: reduce) { .dodo-confetti { display: none } }
      `}</style>
      {pieces.map((p, i) => (
        <span key={i} style={{
          position: 'absolute', top: 0, left: `${p.left}%`, width: p.w, height: p.h, background: p.color,
          borderRadius: 2, transform: `rotate(${p.rot}deg)`, ['--dx' as string]: `${p.drift}px`,
          animation: `dodoFall ${p.dur}s ${p.delay}s ease-in forwards`,
        }} />
      ))}
    </div>
  )
}
