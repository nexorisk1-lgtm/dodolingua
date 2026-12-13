'use client'
/**
 * v10.6 — Image 3D (Microsoft Fluent Emoji 3D, licence MIT) à la place de l'émoji texte.
 * Les fichiers sont dans public/e3d/<codes>.png. Si l'image manque, on affiche l'émoji.
 */
import { useState } from 'react'

const AVAILABLE = new Set([
  '23f0', '260e', '2615', '26bd', '2708', '1f326', '1f34e', '1f372', '1f37d', '1f3b2', '1f3e0', '1f3e8', '1f44b',
  '1f457', '1f48a', '1f4ac', '1f4bc', '1f4c1', '1f4ca', '1f4de', '1f4f1', '1f50e', '1f5fa', '1f64b', '1f686',
  '1f68c', '1f695', '1f6bf', '1f6cd', '1f6e1', '1f6eb', '1f915', '1f91d', '1f942', '1f9d1-200d-1f4bc', '1f9fe',
  '1fa7a', '1fa91', '1fac2', '1f4da',
])

export function emoKey(e: string): string {
  return Array.from(e.replace(/️/g, '')).map(c => c.codePointAt(0)!.toString(16)).join('-')
}

export function Emo({ e, size = 48, className = '' }: { e: string; size?: number; className?: string }) {
  const [broken, setBroken] = useState(false)
  const key = emoKey(e)
  if (broken || !AVAILABLE.has(key)) {
    return <span aria-hidden className={className} style={{ fontSize: size * 0.85, lineHeight: 1 }}>{e}</span>
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/e3d/${key}.png`} alt="" aria-hidden width={size} height={size} draggable={false}
      className={`inline-block object-contain select-none ${className}`} style={{ width: size, height: size }}
      onError={() => setBroken(true)} />
  )
}
