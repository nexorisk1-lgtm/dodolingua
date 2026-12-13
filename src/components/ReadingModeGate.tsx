'use client'

/**
 * v10.5 — Question « Est-ce que tu sais lire ? », posée UNE fois, à la première
 * connexion, sur n'importe quelle page de l'application.
 *
 * Elle explique (à l'oral) que si la personne ne sait pas lire, toute l'application
 * lui parlera et qu'elle n'aura rien à lire. Le choix est modifiable ensuite (📖 / 👂).
 */

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { usePathname } from 'next/navigation'
import { Mascot } from '@/components/Mascot'
import { speak, unlockSpeech } from '@/components/games/utils'
import { fetchReadingMode, saveReadingMode, notifyReadingMode, type ReadingMode } from '@/lib/reading-mode'

const HIDDEN_ON = ['/login', '/signup', '/register', '/auth', '/forgot', '/reset']

const QUESTION = 'Bonjour, je suis Dodo ! Avant de commencer, dis-moi : est-ce que tu sais lire ? '
  + 'Si tu ne sais pas lire, ce n\'est pas grave : toute l\'application te parlera, tu n\'auras rien à lire. Dans ce cas, touche l\'oreille. '
  + 'Si tu sais lire, touche le livre.'

function sayFr(text: string, onend?: () => void) {
  speak(text, null, { lang: 'fr-FR', onend })
}

export function ReadingModeGate() {
  const pathname = usePathname() || ''
  const [mode, setMode] = useState<ReadingMode | null | undefined>(undefined)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (HIDDEN_ON.some(p => pathname.startsWith(p))) return
    let alive = true
    fetchReadingMode().then(v => { if (alive) setMode(v) })
    return () => { alive = false }
  }, [pathname])

  // Tentative de lecture automatique (souvent bloquée tant que la personne n'a pas touché l'écran)
  useEffect(() => {
    if (mode === null) { try { sayFr(QUESTION) } catch {} }
  }, [mode])

  if (mode !== null || HIDDEN_ON.some(p => pathname.startsWith(p)) || typeof document === 'undefined') return null

  async function choose(v: ReadingMode) {
    if (busy) return
    setBusy(true)
    unlockSpeech()
    await saveReadingMode(v, false)
    // On prévient le reste de l'app APRÈS la phrase de confirmation (sinon elle serait coupée)
    let released = false
    const release = () => { if (released) return; released = true; setMode(v); notifyReadingMode(v) }
    window.setTimeout(release, 9000)
    sayFr(v === 'oral'
      ? 'D\'accord ! Je vais tout te dire à voix haute. Quand tu vois un haut-parleur, touche-le pour écouter.'
      : 'Très bien ! Tu peux aussi toucher les haut-parleurs pour écouter.', release)
  }

  return createPortal(
    <div className="fixed inset-0 z-[70] bg-white flex flex-col items-center justify-center gap-6 p-6" role="dialog" aria-modal="true" aria-label="Est-ce que tu sais lire ?">
      <button onClick={() => { unlockSpeech(); sayFr(QUESTION) }}
        className="flex flex-col items-center gap-2 animate-breath" aria-label="Écouter la question">
        <Mascot pose="happy" size={140} animation="wave" />
        <span className="flex items-center gap-2 px-5 py-3 rounded-full bg-primary-700 text-white text-2xl shadow-lg" aria-hidden>👆 🔊</span>
      </button>
      <p className="text-center text-base text-primary-900 max-w-sm">
        Est-ce que tu sais lire ? Si tu ne sais pas lire, toute l&apos;application te parlera : tu n&apos;auras rien à lire.
      </p>
      <div className="grid grid-cols-2 gap-4 w-full max-w-sm">
        <button onClick={() => choose('lecteur')} disabled={busy}
          className="rounded-3xl border-4 border-primary-300 bg-primary-50 p-5 flex flex-col items-center gap-2 active:scale-95 transition" aria-label="Je sais lire">
          <span className="text-6xl" aria-hidden>📖</span>
          <span className="text-sm font-bold text-primary-900">Je sais lire</span>
        </button>
        <button onClick={() => choose('oral')} disabled={busy}
          className="rounded-3xl border-4 border-emerald-300 bg-emerald-50 p-5 flex flex-col items-center gap-2 active:scale-95 transition" aria-label="Je ne sais pas lire, je veux tout écouter">
          <span className="text-6xl" aria-hidden>👂</span>
          <span className="text-sm font-bold text-emerald-900">Tout écouter</span>
        </button>
      </div>
    </div>,
    document.body,
  )
}
