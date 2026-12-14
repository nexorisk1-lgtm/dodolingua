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
interface FaceAnim { mouth: Rect; eyes: Rect; expr?: Record<string, Rect>; poses?: string[]; /** salut en vidéo (public/partners/<id>-wave.mp4) */ waveVideo?: boolean }
export type Mood = string | null

const FACE_D: Rect = { x: 20.139, y: 19.531, w: 59.722, h: 39.063 }   // visage entier de Daniel
const EYES_D: Rect = { x: 23.611, y: 24.219, w: 52.778, h: 14.844 }   // yeux + sourcils de Daniel
/** Zones animées par partenaire (Emma, Daniel). */
export const FACE_ANIM: Record<string, FaceAnim> = {
  // v10.21 — Emma refaite (ChatGPT, 7 images) : parole, clignement, sourire léger, regard pensif, salut
  emma: { mouth: { x: 33, y: 44, w: 38, h: 14 }, eyes: { x: 13, y: 30, w: 78, h: 13.5 },
    expr: { smile: { x: 16, y: 17, w: 70, h: 51 }, think: { x: 16, y: 17, w: 70, h: 51 }, welcome: { x: 16, y: 17, w: 70, h: 51 }, talksmile: { x: 16, y: 17, w: 70, h: 51 } }, poses: ['wave'], waveVideo: true },
  // v10.28 — Daniel 11 images : repos chaleureux (portrait), sourire de bienvenue, sourire en parlant, écoute inclinée
  daniel: { mouth: { x: 34.9, y: 38.2, w: 33, h: 11.9 }, eyes: { x: 17.1, y: 25.7, w: 68.6, h: 13.4 },
    expr: { smile: { x: 18.4, y: 12.9, w: 66, h: 44.5 }, think: { x: 18.4, y: 12.9, w: 66, h: 44.5 },
      welcome: { x: 18.4, y: 12.9, w: 66, h: 44.5 }, talksmile: { x: 18.4, y: 12.9, w: 66, h: 44.5 } }, poses: ['wave'], waveVideo: true },
  maya: { mouth: { x: 34.6, y: 46.8, w: 33, h: 11.9 }, eyes: { x: 16.8, y: 33.9, w: 68.6, h: 13.4 },
    expr: { smile: { x: 18.1, y: 21.5, w: 66, h: 44.5 }, think: { x: 18.1, y: 21.5, w: 66, h: 44.5 }, welcome: { x: 18.1, y: 21.5, w: 66, h: 44.5 }, talksmile: { x: 18.1, y: 21.5, w: 66, h: 44.5 } }, poses: ['wave'], waveVideo: true },
  alex: { mouth: { x: 33.8, y: 40.2, w: 33, h: 11.8 }, eyes: { x: 16, y: 26.5, w: 68.6, h: 13.4 },
    expr: { smile: { x: 17.3, y: 14.5, w: 66, h: 44.5 }, think: { x: 17.3, y: 14.5, w: 66, h: 44.5 }, welcome: { x: 17.3, y: 14.5, w: 66, h: 44.5 }, talksmile: { x: 17.3, y: 14.5, w: 66, h: 44.5 } }, poses: ['wave'], waveVideo: true },
  aisha: { mouth: { x: 34.3, y: 36.2, w: 33, h: 11.9 }, eyes: { x: 16.5, y: 23.8, w: 68.6, h: 13.3 },
    expr: { smile: { x: 19.8, y: 12.8, w: 62, h: 41.6 }, think: { x: 19.8, y: 12.8, w: 62, h: 41.6 }, welcome: { x: 19.8, y: 12.8, w: 62, h: 41.6 }, talksmile: { x: 19.8, y: 12.8, w: 62, h: 41.6 } }, poses: ['wave'], waveVideo: true },
  fiona: { mouth: { x: 33.9, y: 40, w: 35.6, h: 11.9 }, eyes: { x: 14.7, y: 27.3, w: 73.9, h: 14.9 },
    expr: { smile: { x: 18.7, y: 14.5, w: 66, h: 44.5 }, think: { x: 18.7, y: 14.5, w: 66, h: 44.5 }, welcome: { x: 18.7, y: 14.5, w: 66, h: 44.5 }, talksmile: { x: 18.7, y: 14.5, w: 66, h: 44.5 } }, poses: ['wave'], waveVideo: true },
  tunde: { mouth: { x: 32.9, y: 33.9, w: 37, h: 12.6 }, eyes: { x: 17.1, y: 21.4, w: 68.6, h: 13.4 },
    expr: { smile: { x: 18.4, y: 10.5, w: 66, h: 44.6 }, think: { x: 18.4, y: 10.5, w: 66, h: 44.6 }, welcome: { x: 18.4, y: 10.5, w: 66, h: 44.6 }, talksmile: { x: 18.4, y: 10.5, w: 66, h: 44.6 } }, poses: ['wave'], waveVideo: true },
}

const BASE = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/partners`
/** Version du jeu d'images (à incrémenter à chaque nouvel envoi : portrait + calques ensemble) */
/** cet appareil fournit-il les repères de mots de la voix ? (appris au premier mot reçu) */
let boundarySeen = false
const V = 'v15'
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
  if (anim.waveVideo && !reduce) fetch(`/partners/${id}-wave.mp4`).catch(() => {})
  for (const k of ['open', 'oh', 'blink', ...(!reduce && anim.poses?.includes('wave') ? ['wave'] : [])]) load(url(id, k))
  window.setTimeout(() => {
    for (const k of [...Object.keys(anim.expr || {}), ...(reduce ? [] : anim.poses || [])]) load(url(id, k))
  }, 1500)
}

export function TalkingFace({ id, name, bg, talking, onWordRef, mood = null, pose = null, warm = false, nod = 0 }: {
  /** réplique chaleureuse : le sourire reste pendant l'articulation (si les images existent) */
  warm?: boolean
  /** compteur : chaque incrément = un petit hochement de tête */
  nod?: number
  /** geste du moment (image entière), seulement quand le partenaire ne parle pas */
  pose?: string | null
  /** expression du moment, déclenchée par l'état réel de l'appel */
  mood?: Mood
  id: string; name: string; bg: string
  /** le partenaire parle en ce moment (voix réellement en cours) */
  talking: boolean
  /** la page appelle onWordRef.current() à chaque mot prononcé (si le navigateur le signale) */
  onWordRef: React.MutableRefObject<((word?: string, rate?: number) => void) | null>
}) {
  const anim = FACE_ANIM[id]
  const boxRef = useRef<HTMLDivElement>(null)
  const nodRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<{ w: number; h: number; left: number; top: number; sides: boolean } | null>(null)
  const [mouth, setMouth] = useState<'rest' | 'open' | 'oh'>('rest')
  const [blink, setBlink] = useState(false)
  const [ok, setOk] = useState<Record<string, boolean>>({})
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const lastWord = useRef(0)
  const wordsThisTurn = useRef(false)
  const [broken, setBroken] = useState(false)
  const [vid, setVid] = useState({ key: 0, active: false, shown: false })
  const [vidFail, setVidFail] = useState(false)
  useEffect(() => {
    if (pose === 'wave' && anim?.waveVideo && !reduce && !vidFail) setVid(v => ({ key: v.key + 1, active: true, shown: false }))
  }, [pose, anim, reduce, vidFail])
  // Si la vidéo ne démarre pas vite (lecture bloquée, réseau lent) : on repasse à l'image du salut
  useEffect(() => {
    if (!vid.active || vid.shown) return
    const t = window.setTimeout(() => setVid(v => ({ ...v, active: false })), 900)   // réessayé au prochain salut
    return () => window.clearTimeout(t)
  }, [vid.active, vid.shown, vid.key])
  // Vidéo bloquée en cours de route : retirée au plus tard 3,5 s après son démarrage
  useEffect(() => {
    if (!vid.active || !vid.shown) return
    const t = window.setTimeout(() => setVid(v => ({ ...v, active: false, shown: false })), 3500)
    return () => window.clearTimeout(t)
  }, [vid.active, vid.shown, vid.key])
  // v10.29 — bouche calée sur le mot prononcé (repères de la voix) : voyelles ouvertes, o/u arrondis, M/B/P fermés
  const visemeUntil = useRef(0)
  const visemeTimers = useRef<number[]>([])
  const playWord = (word: string, rate = 1) => {
    if (reduce) return
    visemeTimers.current.forEach(t => window.clearTimeout(t)); visemeTimers.current = []
    const w = word.toLowerCase().replace(/[^a-z']/g, '')
    if (!w) return
    const per = 62 / Math.max(0.5, Math.min(1.5, rate || 1))   // ms par lettre, selon la vitesse de la voix
    const seq: { at: number; m: 'rest' | 'open' | 'oh' }[] = []
    let i = 0
    while (i < w.length) {
      const c = w[i]
      if ('mbp'.includes(c)) { seq.push({ at: i * per, m: 'rest' }); i++; continue }
      if ('aeiouy'.includes(c)) {
        let j = i; while (j < w.length && 'aeiouy'.includes(w[j])) j++
        const g = w.slice(i, j)
        seq.push({ at: i * per, m: /^(o|oo|ou|u|ow|oa)/.test(g) || (g === 'o') ? 'oh' : 'open' })
        i = j; continue
      }
      if (c === 'w' || c === 'q') seq.push({ at: i * per, m: 'oh' })
      i++
    }
    if (!seq.length) seq.push({ at: 0, m: 'open' })
    const end = Math.max(w.length * per, 160)
    seq.push({ at: end, m: 'rest' })
    visemeUntil.current = Date.now() + end + 250
    for (const s of seq) visemeTimers.current.push(window.setTimeout(() => setMouth(s.m), s.at))
  }
  useEffect(() => { if (talking) wordsThisTurn.current = false }, [talking])
  useEffect(() => {
    onWordRef.current = (word?: string, rate?: number) => {
      lastWord.current = Date.now(); wordsThisTurn.current = true
      if (word) boundarySeen = true
      if (word) playWord(word, rate)
    }
    return () => { onWordRef.current = null }
  }, [onWordRef])

  // Cadrage : tête entière + épaules, sans zoom sur le visage
  useEffect(() => {
    const el = boxRef.current?.parentElement
    if (!el) return
    const fit = () => {
      const W = el.clientWidth, H = el.clientHeight
      // v10.21 — on montre le haut du portrait (0 → 82 % de sa hauteur : air au-dessus des cheveux,
      // cou, épaules). Écran plus large : côtés de la couleur du fond. Téléphone (plus étroit) :
      // on rogne un peu les côtés (au plus 20 % de chaque côté, le visage et les cheveux restent entiers).
      const SHOW = 0.82, MAXCROP = 0.6
      let h = H / SHOW
      let w = h * 9 / 16
      if (W < w * MAXCROP) { w = W / MAXCROP; h = w * 16 / 9 }
      setSize({ w, h, left: (W - w) / 2, top: 0, sides: w < W - 2 })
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
    const startedAt = Date.now()
    const step = () => {
      if (!alive) return
      // v10.36 — la voix du téléphone met ~0,7 s à sortir : bouche fermée jusqu'au premier mot réellement prononcé
      // (repères de mots) ; sans repères sur cet appareil, petite attente fixe avant de bouger
      if (!wordsThisTurn.current && Date.now() - startedAt < (boundarySeen ? 2500 : 650)) {
        setMouth('rest'); t = window.setTimeout(step, 60); return
      }
      // Repères de mots disponibles : on ne bouge que juste après un mot (sinon pause → bouche fermée)
      const sinceWord = Date.now() - lastWord.current
      const words = wordsThisTurn.current
      const r = Math.random()
      if (Date.now() < visemeUntil.current) { /* le mot en cours pilote la bouche */ }
      else if (visemeUntil.current && words) setMouth('rest')   // repères de mots disponibles : silence = bouche fermée
      else if (words && sinceWord > 700) setMouth('rest')
      else setMouth(m => (m === 'rest' ? (r < 0.65 ? 'open' : 'oh') : r < 0.45 ? 'rest' : r < 0.8 ? 'open' : 'oh'))
      t = window.setTimeout(step, 95 + Math.random() * 70)
    }
    step()
    return () => {
      // Réplique entière sans repère de mot (autre voix, voix réseau…) : on ne compte plus sur les repères
      if (talking && !wordsThisTurn.current) boundarySeen = false
      alive = false; window.clearTimeout(t); visemeTimers.current.forEach(x => window.clearTimeout(x)); visemeTimers.current = []; visemeUntil.current = 0; setMouth('rest')
    }
  }, [anim, talking, reduce])

  // Petit hochement de tête (sans recréer les images)
  useEffect(() => {
    if (!nod || reduce || !nodRef.current?.animate) return
    nodRef.current.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(0.9%)', offset: 0.3 }, { transform: 'translateY(0.1%)', offset: 0.6 }, { transform: 'translateY(0.4%)', offset: 0.8 }, { transform: 'translateY(0)' }], { duration: 700, easing: 'ease-in-out' })
  }, [nod, reduce])

  // Clignement discret toutes les 3 à 6 s
  useEffect(() => {
    if (!anim || reduce) return
    let t: number
    const loop = () => { t = window.setTimeout(() => { setBlink(true); window.setTimeout(() => setBlink(false), 140); loop() }, 3000 + Math.random() * 3000) }
    loop()
    return () => window.clearTimeout(t)
  }, [anim, reduce])

  const showPose = !reduce && !!(pose && anim?.poses?.includes(pose) && ok[pose] && !talking)
  // Salut en vidéo (si disponible) : lancé quand la pose « wave » est demandée, joué une fois jusqu'au bout
  const useWaveVideo = !!anim?.waveVideo && !reduce && !vidFail
  // Sourire en parlant : visage souriant bouche fermée / bouche ouverte, à la place des bouches neutres
  const warmTalk = !!(talking && warm && anim?.expr?.talksmile && ok.talksmile && ok.smile)
  const maskAt = (r: Rect) => {
    const m = 'radial-gradient(ellipse 50% 50% at 50% 50%, #000 70%, transparent 100%)'
    const pos = `${r.w >= 100 ? 0 : (r.x / (100 - r.w)) * 100}% ${r.h >= 100 ? 0 : (r.y / (100 - r.h)) * 100}%`
    const size = `${r.w}% ${r.h}%`
    return { WebkitMaskImage: m, maskImage: m, WebkitMaskSize: size, maskSize: size, WebkitMaskPosition: pos, maskPosition: pos, WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat' } as React.CSSProperties
  }
  const layer = (r: Rect, src: string, show: boolean, fade = 0) => (
    // eslint-disable-next-line @next/next/no-img-element
    // v10.21 — calques = images ENTIÈRES (même cadrage que le portrait), montrées seulement dans la zone r (masque ovale fondu)
    <img src={src} alt="" aria-hidden draggable={false} className="absolute inset-0 w-full h-full select-none pointer-events-none"
      style={{ opacity: show ? 1 : 0, transition: fade && !reduce ? `opacity ${fade}ms ease` : undefined, ...maskAt(r) }} />
  )

  return (
    <div ref={boxRef} className="absolute inset-0 overflow-hidden" style={{ background: bg }}>
      {/* Côtés : couleur unie du partenaire (proche du fond du portrait), bords du portrait fondus */}
      {size && (
        // Image fixe : seuls la bouche et les yeux bougent (plus d'effet « panneau » qui penche)
        <div className="absolute" style={{ width: size.w, height: size.h, left: size.left, top: size.top,
          ...(size.sides ? { WebkitMaskImage: 'linear-gradient(90deg, transparent 0, #000 12%, #000 88%, transparent 100%)', maskImage: 'linear-gradient(90deg, transparent 0, #000 12%, #000 88%, transparent 100%)' } : {}) }}>
          <style>{`@keyframes dodoBreath{0%,100%{transform:scale(1)}50%{transform:scale(1.006)}}
`}</style>
          {/* Respiration très légère (buste) et petit hochement : tout le portrait bouge ensemble, rien ne se dédouble */}
          <div className="absolute inset-0" style={reduce ? undefined : { animation: 'dodoBreath 4.6s ease-in-out infinite', animationPlayState: talking ? 'paused' : 'running', transformOrigin: '50% 100%', willChange: 'transform' }}>
          <div ref={nodRef} className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url(id)} alt="" aria-hidden draggable={false} onError={() => setBroken(true)} className="absolute inset-0 w-full h-full select-none" />
          {!broken && anim && layer(anim.mouth, url(id, 'open'), !!ok.open && mouth === 'open' && !warmTalk)}
          {!broken && anim && layer(anim.mouth, url(id, 'oh'), !!ok.oh && mouth === 'oh' && !warmTalk)}
          {!broken && anim?.expr?.smile && anim.expr.talksmile && ok.smile && layer(anim.expr.smile, url(id, 'smile'), warmTalk && mouth === 'rest', talking ? 0 : 220)}
          {!broken && anim?.expr?.talksmile && ok.talksmile && layer(anim.expr.talksmile, url(id, 'talksmile'), warmTalk && mouth !== 'rest')}
          {!broken && anim?.expr && Object.entries(anim.expr).filter(([k]) => k !== 'talksmile').map(([k, r]) => (
            <Fragment key={k}>{ok[k] && layer(r, url(id, k), mood === k && !talking && !showPose, 220)}</Fragment>
          ))}
          {!broken && anim && layer(anim.eyes, url(id, 'blink'), !!ok.blink && blink && !talking && !showPose && !(mood && anim.expr?.[mood] && ok[mood]))}
          {/* Gestes : image entière (même cadrage), fondu court ; jamais pendant la parole */}
          {!broken && !reduce && anim?.poses?.filter(k => ok[k] && !(k === 'wave' && useWaveVideo && vid.active)).map(k => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={k} src={url(id, k)} alt="" aria-hidden draggable={false} className="absolute inset-0 w-full h-full select-none pointer-events-none"
              style={{ opacity: ok[k] && pose === k && !talking ? 1 : 0, transition: reduce ? undefined : `opacity ${k === 'tilt' ? 260 : 180}ms ease` }} />
          ))}
          {!broken && useWaveVideo && vid.active && (
            <video key={vid.key} src={`/partners/${id}-wave.mp4`} muted playsInline autoPlay preload="auto" aria-hidden
              className="absolute inset-0 w-full h-full select-none pointer-events-none"
              style={{ opacity: vid.shown && !talking ? 1 : 0 }}
              onPlaying={() => setVid(v => ({ ...v, shown: true }))}
              onEnded={() => setVid(v => ({ ...v, active: false, shown: false }))}
              onError={() => { setVidFail(true); setVid(v => ({ ...v, active: false })) }} />
          )}
          </div>
          </div>
        </div>
      )}
      {broken && <div aria-hidden className="absolute inset-0 flex items-center justify-center text-white font-display font-bold text-8xl">{name[0]}</div>}
    </div>
  )
}
