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
import { Fragment, useEffect, useRef, useState } from 'react'

interface Rect { x: number; y: number; w: number; h: number }   // en % de l'image 720 x 1280
/**
 * expr  : expressions du visage (calques fondus sur le portrait), ex. sourire, regard pensif, rire…
 * poses : gestes avec les mains (images entières recalées), ex. salut, main sur la joue…
 */
interface FaceAnim { mouth: Rect; eyes: Rect; expr?: Record<string, Rect>; poses?: string[] }
export type Mood = string | null

const FACE_D: Rect = { x: 20.139, y: 19.531, w: 59.722, h: 39.063 }   // visage entier de Daniel
const EYES_D: Rect = { x: 23.611, y: 24.219, w: 52.778, h: 14.844 }   // yeux + sourcils de Daniel
/** Zones animées par partenaire (Emma, Daniel). */
export const FACE_ANIM: Record<string, FaceAnim> = {
  emma: { mouth: { x: 25, y: 40, w: 48.889, h: 19.375 }, eyes: { x: 21.806, y: 27.188, w: 59.722, h: 11.25 },
    expr: { smile: { x: 15, y: 15, w: 70, h: 48 }, think: { x: 15, y: 15, w: 70, h: 48 } }, poses: ['wave'] },
  daniel: { mouth: { x: 30.833, y: 39.844, w: 38.889, h: 14.844 }, eyes: { x: 26.389, y: 28.516, w: 47.222, h: 8.594 },
    expr: {
      smile: { x: 29.444, y: 39.063, w: 41.667, h: 15.625 }, think: { x: 25, y: 25.391, w: 50, h: 12.5 },
      bigsmile: FACE_D, laugh: FACE_D, surprise: FACE_D, empathy: FACE_D, brow: EYES_D, wink: EYES_D,
    },
    poses: ['wave', 'cheek', 'chin', 'palm', 'chest'] },
}

const BASE = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/partners`
/** Version du jeu d'images (à incrémenter à chaque nouvel envoi : portrait + calques ensemble) */
const V = 'v1'
const url = (id: string, k?: string) => `${BASE}/${id}${k ? `-${k}` : ''}.jpg?v=${V}`

const loaded = new Map<string, Promise<boolean>>()
function load(src: string): Promise<boolean> {
  let p = loaded.get(src)
  if (!p) { p = new Promise(res => { const im = new Image(); im.onload = () => res(true); im.onerror = () => res(false); im.src = src }); loaded.set(src, p) }
  return p
}
/** Précharge un partenaire dès qu'on le choisit : bouche, clignement et salut d'abord, le reste ensuite. */
export function preloadFace(id: string) {
  const anim = FACE_ANIM[id]
  if (!anim || typeof window === 'undefined') return
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  load(url(id))
  for (const k of ['open', 'oh', 'blink', ...(!reduce && anim.poses?.includes('wave') ? ['wave'] : [])]) load(url(id, k))
  window.setTimeout(() => {
    for (const k of [...Object.keys(anim.expr || {}), ...(reduce ? [] : anim.poses || [])]) load(url(id, k))
  }, 1500)
}

export function TalkingFace({ id, name, bg, talking, onWordRef, mood = null, pose = null }: {
  /** geste du moment (image entière), seulement quand le partenaire ne parle pas */
  pose?: string | null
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
  const [ok, setOk] = useState<Record<string, boolean>>({})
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
      // v10.19 — la tête entière, de l'air au-dessus des cheveux, le cou et les épaules :
      // on montre le haut du portrait (0 → 82 % de sa hauteur), sans zoomer sur le visage.
      // Si l'écran est plus large que le portrait, le décor (portrait flouté) remplit les côtés.
      const SHOW = 0.82
      let h = H / SHOW
      let w = h * 9 / 16
      if (w > W) { w = W; h = w * 16 / 9 }                 // écran très étroit : on garde toute la largeur
      setSize({ w, h, left: (W - w) / 2, top: 0 })
    }
    fit()
    const ro = new ResizeObserver(fit); ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Préchargement des formes (si l'une manque : portrait fixe pour cette forme)
  useEffect(() => {
    if (!anim) return
    preloadFace(id)
    const mark = (k: string) => load(url(id, k)).then(okk => { if (okk) setOk(o => ({ ...o, [k]: true })) })
    // D'abord la bouche, le clignement et le salut ; le reste un peu après (réseau mobile)
    for (const k of ['open', 'oh', 'blink', ...(!reduce && anim.poses?.includes('wave') ? ['wave'] : [])]) mark(k)
    const t = window.setTimeout(() => { for (const k of [...Object.keys(anim.expr || {}), ...(reduce ? [] : anim.poses || [])]) mark(k) }, 1500)
    return () => window.clearTimeout(t)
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

  const showPose = !reduce && !!(pose && anim?.poses?.includes(pose) && ok[pose] && !talking)
  const layer = (r: Rect, src: string, show: boolean, fade = 0) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" aria-hidden draggable={false} className="absolute select-none pointer-events-none"
      style={{ left: `${r.x}%`, top: `${r.y}%`, width: `${r.w}%`, height: `${r.h}%`, opacity: show ? 1 : 0, transition: fade && !reduce ? `opacity ${fade}ms ease` : undefined,
        WebkitMaskImage: 'radial-gradient(ellipse 50% 50% at 50% 50%, #000 70%, transparent 100%)',
        maskImage: 'radial-gradient(ellipse 50% 50% at 50% 50%, #000 70%, transparent 100%)' }} />
  )

  return (
    <div ref={boxRef} className="absolute inset-0 overflow-hidden" style={{ background: bg }}>
      {/* Décor continu : le même portrait, très flouté, derrière (seulement s'il reste de la place sur les côtés) */}
      {size && boxRef.current && size.w < boxRef.current.clientWidth * 0.94 && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url(id)} alt="" aria-hidden decoding="async" className="absolute inset-0 w-full h-full object-cover scale-125 blur-2xl opacity-80 transform-gpu select-none pointer-events-none" />
      )}
      {size && (
        // Image fixe : seuls la bouche et les yeux bougent (plus d'effet « panneau » qui penche)
        <div className="absolute" style={{ width: size.w, height: size.h, left: size.left, top: size.top,
          ...(boxRef.current && size.w < boxRef.current.clientWidth - 2 ? { WebkitMaskImage: 'linear-gradient(90deg, transparent 0, #000 7%, #000 93%, transparent 100%)', maskImage: 'linear-gradient(90deg, transparent 0, #000 7%, #000 93%, transparent 100%)' } : {}) }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url(id)} alt="" aria-hidden draggable={false} onError={() => setBroken(true)} className="absolute inset-0 w-full h-full select-none" />
          {!broken && anim && layer(anim.mouth, url(id, 'open'), !!ok.open && mouth === 'open')}
          {!broken && anim && layer(anim.mouth, url(id, 'oh'), !!ok.oh && mouth === 'oh')}
          {!broken && anim?.expr && Object.entries(anim.expr).map(([k, r]) => (
            <Fragment key={k}>{ok[k] && layer(r, url(id, k), mood === k && !talking && !showPose, 220)}</Fragment>
          ))}
          {!broken && anim && layer(anim.eyes, url(id, 'blink'), !!ok.blink && blink && !talking && !showPose && !(mood && anim.expr?.[mood] && ok[mood]))}
          {/* Gestes : image entière (même cadrage), fondu court ; jamais pendant la parole */}
          {!broken && !reduce && anim?.poses?.filter(k => ok[k]).map(k => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={k} src={url(id, k)} alt="" aria-hidden draggable={false} className="absolute inset-0 w-full h-full select-none pointer-events-none"
              style={{ opacity: ok[k] && pose === k && !talking ? 1 : 0, transition: reduce ? undefined : 'opacity 180ms ease' }} />
          ))}
        </div>
      )}
      {broken && <div aria-hidden className="absolute inset-0 flex items-center justify-center text-white font-display font-bold text-8xl">{name[0]}</div>}
    </div>
  )
}
