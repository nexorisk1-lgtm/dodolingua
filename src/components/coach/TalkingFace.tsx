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
/** smile / think : expressions facultatives (sourire d'écoute, regard pensif) */
interface FaceAnim { mouth: Rect; eyes: Rect; smile?: Rect; think?: Rect }
export type Mood = 'smile' | 'think' | null

/** Zones animées par partenaire (Emma, Daniel). */
export const FACE_ANIM: Record<string, FaceAnim> = {
  emma: { mouth: { x: 25, y: 40, w: 48.889, h: 19.375 }, eyes: { x: 21.806, y: 27.188, w: 59.722, h: 11.25 } },
  daniel: { mouth: { x: 30.833, y: 39.844, w: 38.889, h: 14.844 }, eyes: { x: 26.389, y: 28.516, w: 47.222, h: 8.594 },
    smile: { x: 29.444, y: 39.063, w: 41.667, h: 15.625 }, think: { x: 25, y: 25.391, w: 50, h: 12.5 } },
}

const BASE = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/partners`
/** Version du jeu d'images (à incrémenter à chaque nouvel envoi : portrait + calques ensemble) */
const V = 'v1'
const url = (id: string, k?: string) => `${BASE}/${id}${k ? `-${k}` : ''}.jpg?v=${V}`

export function TalkingFace({ id, name, bg, talking, onWordRef, mood = null }: {
  /** expression du moment, déclenchée par l'état réel de l'appel */
  mood?: Mood
  id: string; name: string; bg: string
  /** le partenaire parle en ce moment (voix réellement en cours) */
  talking: boolean
  /** la page appelle onWordRef.current() à chaque mot prononcé (si le navigateur le signale) */
  onWordRef: React.MutableRefObject<(() => void) | null>
}) {
  const anim = FACE_ANIM[id]
  const boxRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<{ w: number; h: number; left: number; top: number } | null>(null)
  const [mouth, setMouth] = useState<'rest' | 'open' | 'oh'>('rest')
  const [blink, setBlink] = useState(false)
  const [ok, setOk] = useState({ open: false, oh: false, blink: false, smile: false, think: false })
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const lastWord = useRef(0)
  const wordsThisTurn = useRef(false)
  const [broken, setBroken] = useState(false)
  useEffect(() => { if (talking) wordsThisTurn.current = false }, [talking])
  useEffect(() => {
    onWordRef.current = () => { lastWord.current = Date.now(); wordsThisTurn.current = true }
    return () => { onWordRef.current = null }
  }, [onWordRef])

  // Cadrage : plein cadre centré sur le visage (zoom limité sur écran très large)
  useEffect(() => {
    const el = boxRef.current?.parentElement
    if (!el) return
    const fit = () => {
      const W = el.clientWidth, H = el.clientHeight
      // v10.15 — toujours plein cadre (plus de bandes sur les côtés) ; le visage reste centré
      // zoom limité sur écran très large (fines bandes unies de la couleur du partenaire au-delà)
      const w = Math.max(Math.min(W, H * 1.4), H * 9 / 16)
      const h = w * 16 / 9
      const top = Math.min(0, Math.max(H - h, H * 0.42 - h * 0.40))   // visage (~40 % du portrait) à 42 % de l'écran
      setSize({ w, h, left: (W - w) / 2, top })
    }
    fit()
    const ro = new ResizeObserver(fit); ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Préchargement des formes (si l'une manque : portrait fixe pour cette forme)
  useEffect(() => {
    if (!anim) return
    for (const k of ['open', 'oh', 'blink', ...(anim.smile ? ['smile'] as const : []), ...(anim.think ? ['think'] as const : [])] as const) {
      const im = new Image()
      im.onload = () => setOk(o => ({ ...o, [k]: true }))
      im.src = url(id, k)
    }
  }, [id, anim])

  // Bouche : rythme de syllabes pendant la parole ; fermée sinon
  useEffect(() => {
    if (!anim || !talking || reduce) { setMouth('rest'); return }
    let alive = true
    let t: number
    const step = () => {
      if (!alive) return
      // Repères de mots disponibles : on ne bouge que juste après un mot (sinon pause → bouche fermée)
      const sinceWord = Date.now() - lastWord.current
      const words = wordsThisTurn.current
      const r = Math.random()
      if (words && sinceWord > 700) setMouth('rest')
      else setMouth(m => (m === 'rest' ? (r < 0.65 ? 'open' : 'oh') : r < 0.45 ? 'rest' : r < 0.8 ? 'open' : 'oh'))
      t = window.setTimeout(step, 95 + Math.random() * 70)
    }
    step()
    return () => { alive = false; window.clearTimeout(t); setMouth('rest') }
  }, [anim, talking, reduce])

  // Clignement discret toutes les 3 à 6 s
  useEffect(() => {
    if (!anim || reduce) return
    let t: number
    const loop = () => { t = window.setTimeout(() => { setBlink(true); window.setTimeout(() => setBlink(false), 140); loop() }, 3000 + Math.random() * 3000) }
    loop()
    return () => window.clearTimeout(t)
  }, [anim, reduce])

  const layer = (r: Rect, src: string, show: boolean, fade = 0) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" aria-hidden draggable={false} className="absolute select-none pointer-events-none"
      style={{ left: `${r.x}%`, top: `${r.y}%`, width: `${r.w}%`, height: `${r.h}%`, opacity: show ? 1 : 0, transition: fade && !reduce ? `opacity ${fade}ms ease` : undefined,
        WebkitMaskImage: 'radial-gradient(ellipse 50% 50% at 50% 50%, #000 70%, transparent 100%)',
        maskImage: 'radial-gradient(ellipse 50% 50% at 50% 50%, #000 70%, transparent 100%)' }} />
  )

  return (
    <div ref={boxRef} className="absolute inset-0 overflow-hidden" style={{ background: bg }}>
      {size && (
        // Image fixe : seuls la bouche et les yeux bougent (plus d'effet « panneau » qui penche)
        <div className="absolute" style={{ width: size.w, height: size.h, left: size.left, top: size.top }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url(id)} alt="" aria-hidden draggable={false} onError={() => setBroken(true)} className="absolute inset-0 w-full h-full select-none" />
          {!broken && anim && layer(anim.mouth, url(id, 'open'), ok.open && mouth === 'open')}
          {!broken && anim && layer(anim.mouth, url(id, 'oh'), ok.oh && mouth === 'oh')}
          {!broken && anim?.smile && layer(anim.smile, url(id, 'smile'), ok.smile && mood === 'smile' && !talking, 220)}
          {!broken && anim?.think && layer(anim.think, url(id, 'think'), ok.think && mood === 'think' && !talking, 260)}
          {!broken && anim && layer(anim.eyes, url(id, 'blink'), ok.blink && blink && !talking && !(mood === 'think' && ok.think))}
        </div>
      )}
      {broken && <div aria-hidden className="absolute inset-0 flex items-center justify-center text-white font-display font-bold text-8xl">{name[0]}</div>}
    </div>
  )
}
