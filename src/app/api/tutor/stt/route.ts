/**
 * v10.3 — Transcription de la voix de l'élève (Groq Whisper).
 *
 * Pourquoi : la reconnaissance vocale intégrée au navigateur est peu fiable
 * sur iPhone/iPad (rien entendu) et duplique des mots sur Android. On enregistre
 * l'audio dans le navigateur (MediaRecorder) puis on le transcrit côté serveur.
 *
 * POST multipart/form-data { audio: Blob, lang?: 'en' } → { text }
 */
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'
const MAX_BYTES = 4 * 1000 * 1000
const DAILY_LIMIT = 600

export async function POST(req: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Connexion requise' }, { status: 401 })

  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) return NextResponse.json({ error: 'Transcription indisponible' }, { status: 503 })

  if (Number(req.headers.get('content-length') || 0) > MAX_BYTES) {
    return NextResponse.json({ error: 'Message trop long. Parle en plusieurs fois.' }, { status: 413 })
  }
  const form = await req.formData().catch(() => null)
  const audio = form?.get('audio')
  if (!audio || typeof audio === 'string') return NextResponse.json({ error: 'audio manquant' }, { status: 400 })
  if (audio.size < 800) return NextResponse.json({ text: '' })            // enregistrement vide
  if (audio.size > MAX_BYTES) return NextResponse.json({ error: 'audio trop long' }, { status: 413 })

  const { data: allowed, error: quotaErr } = await supabase.rpc('consume_quota', { p_action: 'tutor_stt', p_limit: DAILY_LIMIT })
  if (quotaErr) return NextResponse.json({ error: 'Service momentanément indisponible.' }, { status: 503 })
  if (allowed !== true) return NextResponse.json({ error: 'Tu as beaucoup parlé aujourd\'hui ! Reviens demain.' }, { status: 429 })

  const type = audio.type || 'audio/webm'
  const ext = type.includes('mp4') || type.includes('m4a') || type.includes('aac') ? 'm4a'
    : type.includes('ogg') ? 'ogg' : type.includes('wav') ? 'wav' : 'webm'

  const out = new FormData()
  out.append('file', audio, `speech.${ext}`)
  out.append('model', 'whisper-large-v3-turbo')
  out.append('language', 'en')
  out.append('response_format', 'json')
  out.append('temperature', '0')

  try {
    const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: out,
    })
    if (!res.ok) {
      console.error('[stt] groq', res.status, (await res.text()).slice(0, 300))
      return NextResponse.json({ error: 'Je n\'ai pas pu comprendre. Réessaie.' }, { status: 502 })
    }
    const data = await res.json()
    let text: string = (data?.text || '').trim()
    // Whisper « invente » parfois ces formules sur un silence
    if (/^(thank you( for watching)?\.?|thanks for watching!?|you\.?|bye\.?)$/i.test(text)) text = ''
    return NextResponse.json({ text })
  } catch (e: any) {
    console.error('[stt] error', e?.message)
    return NextResponse.json({ error: 'Je n\'ai pas pu comprendre. Réessaie.' }, { status: 502 })
  }
}
