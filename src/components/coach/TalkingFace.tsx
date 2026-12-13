'use client'
/**
 * v10.12 — Visage de partenaire animé (2D, 0 €) pour l'appel « FaceTime ».
 * Le portrait reste l'image de base ; seules de petites zones (bouche, yeux) sont
 * remplacées par des images préparées à partir du même portrait (bouche ouverte,
 * bouche « oh », yeux fermés). Aucune vidéo, aucun service payant.
 *
 * Synchronisation : la voix du téléphone ne donne pas le son à analyser. On anime la
 * bouche seulement pendant que le partenaire parle (début / fin réels de la phrase),
 * avec un rythme de syllabes, relancé à chaque mot si le navigateur envoie ces repères.
 * La bouche se ferme dès la fin, une coupure ou quand l'élève parle.
 */
import { useEffect, useRef, useState } from 'react'

interface Rect { x: number; y: number; w: number; h: number }   // en % de l'image 720 x 1280
interface FaceAnim { mouth: Rect; eyes: Rect }

/** Zones animées par partenaire (seule Emma pour la 1re version). */
export const FACE_ANIM: Record<string, FaceAnim> = {
  emma: { mouth: { x: 25, y: 40, w: 48.889, h: 19.375 }, eyes: { x: 21.806, y: 27.188, w: 59.722, h: 11.25 } },
}

const BASE = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/partners`

export function TalkingFace({ id, bg, talking, listening, wordTick }: {
  id: string; bg: string
  /** le partenaire parle en ce moment (voix réellement en cours) */
  talking: boolean
  listening: boolean
  /** change à chaque mot prononcé (si le navigateur le signale) */
  wordTick: number
}) {
  const anim = FACE_ANIM[id]
  const boxRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<{ w: number; h: number; left: number; top: number } | null>(null)
  const [mouth, setMouth] = useState<'rest' | 'open' | 'oh'>('rest')
  const [blink, setBlink] = useState(false)
  const [ok, setOk] = useState({ open: false, oh: false, blink: false })
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const lastWord = useRef(0)

  // Cadrage : comme « object-cover » ancré en haut (téléphone), « contain » sur écran large
  useEffect(() => {
    const el = boxRef.current?.parentElement
    if (!el) return
    const fit = () => {
      const W = el.clientWidth, H = el.clientHeight
      const contain = W / H > 0.8
      let w = contain ? H * 9 / 16 : Math.max(W, H * 9 / 16)
      let h = w * 16 / 9
      if (contain && w > W) { w = W; h = w * 16 / 9 }
      setSize({ w, h, left: (W - w) / 2, top: contain ? (H - h) / 2 : 0 })
    }
    fit()
    const ro = new ResizeObserver(fit); ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Préchargement des formes (si l'une manque : portrait fixe pour cette forme)
  useEffect(() => {
    if (!anim) return
    for (const k of ['open', 'oh', 'blink'] as const) {
      const im = new Image()
      im.onload = () => setOk(o => ({ ...o, [k]: true }))
      im.src = `${BASE}/${id}-${k}.jpg`
    }
  }, [id, anim])

  useEffect(() => { lastWord.current = Date.now() }, [wordTick])

  // Bouche : rythme de syllabes pendant la parole ; fermée sinon
  useEffect(() => {
    if (!anim || !talking || reduce) { setMouth('rest'); return }
    let alive = true
    let t: number
    const step = () => {
      if (!alive) return
      // Repères de mots disponibles : on ne bouge que juste après un mot (sinon pause → bouche fermée)
      const sinceWord = Date.now() - lastWord.current
      const words = wordTick > 0
      const r = Math.random()
      if (words && sinceWord > 450) setMouth('rest')
      else setMouth(m => (m === 'rest' ? (r < 0.65 ? 'open' : 'oh') : r < 0.45 ? 'rest' : r < 0.8 ? 'open' : 'oh'))
      t = window.setTimeout(step, 95 + Math.random() * 70)
    }
    step()
    return () => { alive = false; window.clearTimeout(t); setMouth('rest') }
  }, [anim, talking, reduce, wordTick > 0])

  // Clignement discret toutes les 3 à 6 s
  useEffect(() => {
    if (!anim || reduce) return
    let t: number
    const loop = () => { t = window.setTimeout(() => { setBlink(true); window.setTimeout(() => setBlink(false), 140); loop() }, 3000 + Math.random() * 3000) }
    loop()
    return () => window.clearTimeout(t)
  }, [anim, reduce])

  const layer = (r: Rect, src: string, show: boolean) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" aria-hidden draggable={false} className="absolute select-none pointer-events-none"
      style={{ left: `${r.x}%`, top: `${r.y}%`, width: `${r.w}%`, height: `${r.h}%`, opacity: show ? 1 : 0 }} />
  )

  return (
    <div ref={boxRef} className="absolute inset-0 overflow-hidden" style={{ background: bg }}>
      {size && (
        <div className={`absolute ${listening ? 'animate-listen-tilt' : talking ? '' : 'animate-call-breathe'}`}
          style={{ width: size.w, height: size.h, left: size.left, top: size.top, transformOrigin: '50% 60%' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${BASE}/${id}.jpg`} alt="" aria-hidden draggable={false} className="absolute inset-0 w-full h-full select-none" />
          {anim && layer(anim.mouth, `${BASE}/${id}-open.jpg`, ok.open && mouth === 'open')}
          {anim && layer(anim.mouth, `${BASE}/${id}-oh.jpg`, ok.oh && mouth === 'oh')}
          {anim && layer(anim.eyes, `${BASE}/${id}-blink.jpg`, ok.blink && blink && !talking)}
        </div>
      )}
    </div>
  )
}
