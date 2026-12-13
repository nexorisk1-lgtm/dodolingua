/** v10.6 — Drapeaux dessinés (les émojis drapeaux s'affichent en lettres « GB » sous Windows). */
export function FlagUK({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox="0 0 60 30" width={size} height={size / 2} aria-hidden className="rounded-sm shadow-sm inline-block">
      <clipPath id="fuk"><path d="M0,0 v30 h60 v-30 z" /></clipPath>
      <clipPath id="fuk2"><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" /></clipPath>
      <g clipPath="url(#fuk)">
        <path d="M0,0 v30 h60 v-30 z" fill="#012169" />
        <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
        <path d="M0,0 L60,30 M60,0 L0,30" clipPath="url(#fuk2)" stroke="#C8102E" strokeWidth="4" />
        <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10" />
        <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6" />
      </g>
    </svg>
  )
}
export function FlagFR({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox="0 0 3 2" width={size} height={(size * 2) / 3} aria-hidden className="rounded-sm shadow-sm inline-block">
      <rect width="1" height="2" x="0" fill="#002654" /><rect width="1" height="2" x="1" fill="#fff" /><rect width="1" height="2" x="2" fill="#CE1126" />
    </svg>
  )
}
export function FlagUS({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox="0 0 19 10" width={size} height={(size * 10) / 19} aria-hidden className="rounded-sm shadow-sm inline-block">
      <rect width="19" height="10" fill="#fff" />
      {[0, 2, 4, 6, 8].map(y => <rect key={y} y={y * (10 / 13) * 1.3} width="19" height={10 / 13} fill="#B22234" />)}
      <rect width="7.6" height="5.4" fill="#3C3B6E" />
      {[1.2, 3.2, 5.2].map(x => [1.2, 2.7, 4.2].map(y => <circle key={`${x}-${y}`} cx={x + (y === 2.7 ? 1 : 0)} cy={y} r="0.45" fill="#fff" />))}
    </svg>
  )
}
export function FlagScot({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox="0 0 5 3" width={size} height={(size * 3) / 5} aria-hidden className="rounded-sm shadow-sm inline-block">
      <rect width="5" height="3" fill="#005EB8" />
      <path d="M0,0 L5,3 M5,0 L0,3" stroke="#fff" strokeWidth="0.6" />
    </svg>
  )
}
export function FlagNG({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox="0 0 3 2" width={size} height={(size * 2) / 3} aria-hidden className="rounded-sm shadow-sm inline-block">
      <rect width="1" height="2" fill="#008751" /><rect x="1" width="1" height="2" fill="#fff" /><rect x="2" width="1" height="2" fill="#008751" />
    </svg>
  )
}
