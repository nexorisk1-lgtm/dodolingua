/**
 * v10.17 — Voix expressive (essai) : Orpheus (Canopy Labs) chez Groq.
 *
 * Pourquoi : les voix gratuites du téléphone sont « plates ». Orpheus peut sourire,
 * s'enthousiasmer, rire légèrement ([cheerful], [warm], [giggling]…), ce qui donne
 * l'impression de parler à un ami (décision de Raïssa du 13/12 : essai avec Maya et Alex).
 *
 * POST { text, voice, mood? } → audio/wav
 *  - text  : 200 caractères max (limite du modèle) ; le client découpe par phrases.
 *  - voice : une des 6 voix anglaises d'Orpheus (accent américain).
 *  - mood  : ton facultatif, ajouté devant le texte entre crochets.
 * En cas d'erreur (quota gratuit épuisé…), le client reprend la voix du téléphone.
 */
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'
const DAILY_LIMIT = 300   // la vraie limite de l'essai gratuit est celle de Groq : 10 phrases/minute, 100/jour pour toute la clé
const VOICES = new Set(['autumn', 'diana', 'hannah', 'austin', 'daniel', 'troy'])
const MOODS = ['cheerful', 'warm', 'friendly', 'excited', 'casual', 'giggling'] as const
const MOOD_SET = new Set<string>(MOODS)

export async function POST(req: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Connexion requise' }, { status: 401 })
  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) return NextResponse.json({ error: 'Voix indisponible' }, { status: 503 })

  const body = await req.json().catch(() => ({}))
  const voice = String(body.voice || '')
  // Texte : une seule ligne, sans crochets venus d'ailleurs (le ton est ajouté ici seulement)
  const text = String(body.text || '').replace(/[\[\]<>]/g, '').replace(/\s+/g, ' ').trim()
  const mood = String(body.mood || '')
  if (!VOICES.has(voice) || !text) return NextResponse.json({ error: 'voix ou texte invalide' }, { status: 400 })
  const prefix = MOOD_SET.has(mood) ? `[${mood}] ` : ''
  const input = prefix + text.slice(0, 200 - prefix.length)

  const { data: allowed, error: quotaErr } = await supabase.rpc('consume_quota', { p_action: 'tutor_tts', p_limit: DAILY_LIMIT })
  if (quotaErr) return NextResponse.json({ error: 'Service momentanément indisponible.' }, { status: 503 })
  if (allowed !== true) return NextResponse.json({ error: 'quota' }, { status: 429 })

  const res = await fetch('https://api.groq.com/openai/v1/audio/speech', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'canopylabs/orpheus-v1-english', voice, input, response_format: 'wav' }),
  }).catch(() => null)
  if (!res || !res.ok) {
    const txt = res ? await res.text().catch(() => '') : 'réseau'
    console.log('[tts] échec', res?.status, txt.slice(0, 200))
    return NextResponse.json({ error: 'voix expressive indisponible' }, { status: res?.status === 429 ? 503 : 502 })   // 429 réservé à notre quota
  }
  const buf = Buffer.from(await res.arrayBuffer())
  return new NextResponse(buf, { headers: { 'Content-Type': 'audio/wav', 'Cache-Control': 'private, max-age=3600' } })
}
