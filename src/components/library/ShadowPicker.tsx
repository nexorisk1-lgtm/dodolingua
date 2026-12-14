'use client'
/** v10.41 — Choix de la séance « S'entraîner » (couvertures + aide dite à voix haute) */
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { speakFrThen, stopAllSpeech, levelWord, unlockBeep } from '@/lib/book-voice'
import { unlockSpeech } from '@/components/games/utils'
import { fetchReadingMode } from '@/lib/reading-mode'

interface B { id: string; title: string; level: string; cover_url: string | null }

export function ShadowPicker({ books }: { books: B[] }) {
  const [resume, setResume] = useState<Record<string, boolean>>({})
  useEffect(() => {
    const r: Record<string, boolean> = {}
    books.forEach(b => { try { if (localStorage.getItem(`dodo_shadow_${b.id}`)) r[b.id] = true } catch {} })
    setResume(r)
    fetchReadingMode().then(m => { if (m === 'oral') speakFrThen("Shadowing. Touche une histoire pour commencer.") })
    return () => stopAllSpeech()
  }, [books])
  const help = () => { unlockSpeech(); speakFrThen(`Le shadowing, c'est l'écho : tu écoutes une phrase, tu la répètes, puis tu t'enregistres. Choisis un livre. Le haut-parleur dit son nom. Pour débuter, prends le premier, en haut${books[0] ? ` : ${books[0].title}, ${levelWord(books[0].level)}` : ''}.`) }
  const sayBook = (b: B) => { unlockSpeech(); speakFrThen(`${b.title}. ${levelWord(b.level)}. Touche l'image pour commencer.`) }
  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50 to-amber-50 px-4 py-4 pb-28">
      <div className="max-w-md mx-auto">
        <div className="flex items-center gap-2 mb-4">
          <Link href="/bibliotheque" aria-label="Quitter et revenir à la lecture" className="w-11 h-11 rounded-full bg-white shadow flex items-center justify-center text-xl">✕</Link>
          <h1 className="flex-1 text-xl font-extrabold text-primary-900">🗣️ Shadowing</h1>
          <button onClick={help} aria-label="Écouter l'aide" className="w-11 h-11 rounded-full bg-blue-100 text-xl animate-pulse">❓</button>
        </div>
        <p className="text-sm text-gray-600 mb-4">Écoute une phrase, répète-la, parle avec la voix (comme un karaoké), puis enregistre-toi.</p>
        <div className="space-y-3">
          {books.map(b => (
            <div key={b.id} className="flex items-center gap-2">
            <Link href={`/bibliotheque/entrainement/${b.id}`} onClick={() => { stopAllSpeech(); unlockSpeech(); unlockBeep() }} aria-label={`${b.title}, niveau ${b.level}${resume[b.id] ? ', reprendre' : ''}`}
              className="flex-1 flex items-center gap-4 p-3 bg-white rounded-2xl shadow active:scale-[0.98]">
              {b.cover_url
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={b.cover_url} alt="" className="w-20 h-28 object-cover rounded-xl" />
                : <div className="w-20 h-28 rounded-xl bg-amber-100 flex items-center justify-center text-3xl">📖</div>}
              <div className="flex-1">
                <span className="inline-block px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">{b.level} · {levelWord(b.level)}</span>
                <div className="font-extrabold text-primary-900 text-lg">{b.title}</div>
                <div className="text-sm text-emerald-700 font-bold">{resume[b.id] ? '▶️ Reprendre' : '▶️ Commencer'}</div>
              </div>
            </Link>
            <button onClick={() => sayBook(b)} aria-label={`Écouter le nom : ${b.title}`} className="w-12 h-12 shrink-0 rounded-full bg-blue-100 text-xl">🔊</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
