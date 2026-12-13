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
