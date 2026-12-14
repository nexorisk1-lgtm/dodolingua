/**
 * v10.3 — Transcription de la voix de l'élève (Groq Whisper).
 *
 * Pourquoi : la reconnaissance vocale intégrée au navigateur est peu fiable
 * sur iPhone/iPad (rien entendu) et duplique des mots sur Android. On enregistre
 * l'audio dans le navigateur (MediaRecorder) puis on le transcrit côté serveur.
 *
 * POST multipart/form-data { audio: Blob, expected?: string, context?: string } → { text, unsure }
 *  - expected : phrase que l'élève doit répéter (atelier) → jamais filtrée, aide Whisper.
 *  - context  : dernière réplique de Dodo (conversation) → aide Whisper à comprendre.
 *  - unsure   : Whisper n'est pas sûr (son faible, mots incertains) → Dodo fait répéter.
 */
import { cfTranscribe, cloudflareReady } from '@/lib/cloudflare-ai'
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

  const expected = String(form?.get('expected') || '').slice(0, 200).trim()
  const context = String(form?.get('context') || '').slice(0, 200).trim()
  // Indice pour Whisper : la question de Dodo (conversation). Jamais la phrase attendue dans l'atelier,
  // sinon Whisper « entend » la bonne phrase même mal prononcée et le score ne veut plus rien dire.
  const prompt = expected ? '' : context

  const out = new FormData()
  out.append('file', audio, `speech.${ext}`)
  out.append('model', 'whisper-large-v3-turbo')
  if (form?.get('anyLang') !== '1') out.append('language', 'en')
  out.append('response_format', 'verbose_json')
  out.append('temperature', '0')
  if (prompt) out.append('prompt', prompt)

  try {
    const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: out,
    })
    if (!res.ok) {
      console.error('[stt] groq', res.status, (await res.text()).slice(0, 300))
      // v10.39 — Groq saturé : relais Cloudflare (même modèle Whisper), sans les indices de confiance
      if (cloudflareReady()) {
        try {
          const text = await cfTranscribe(audio, { language: form?.get('anyLang') !== '1' ? 'en' : undefined, prompt: prompt || undefined })
          return NextResponse.json({ text, unsure: false })
        } catch (e: any) { console.error('[stt] cloudflare', e?.message?.slice(0, 200)) }
      }
      return NextResponse.json({ error: 'Je n\'ai pas pu comprendre. Réessaie.' }, { status: 502 })
    }
    const data = await res.json()
    let text: string = (data?.text || '').trim()
    const norm = (x: string) => x.toLowerCase().replace(/[^a-z' ]/g, '').trim()
    // Confiance : logprob moyen et « pas de parole » moyen pondéré par la durée des segments
    const segs: any[] = Array.isArray(data?.segments) ? data.segments : []
    const dur = (x: any) => Math.max(0.01, (Number(x.end) || 0) - (Number(x.start) || 0))
    const total = segs.reduce((a, x) => a + dur(x), 0) || 1
    const avgLog = segs.length ? segs.reduce((a, x) => a + (Number(x.avg_logprob) || 0) * dur(x), 0) / total : 0
    const noSpeech = segs.length ? segs.reduce((a, x) => a + (Number(x.no_speech_prob) || 0) * dur(x), 0) / total : 0
    // Whisper « invente » parfois ces formules sur un silence : on ne les efface que si l'audio
    // ressemble à du silence, et jamais si c'est la phrase attendue (« Thank you » de l'atelier).
    if (!(expected && norm(text) === norm(expected)) && (noSpeech > 0.5 || avgLog < -0.8)
      && /^(thank you( for watching)?\.?|thanks for watching!?|you\.?|bye\.?)$/i.test(text)) text = ''
    // Whisper recopie parfois l'indice (la question de Dodo) au lieu de la réponse
    const echo = !!context && !!text && norm(context).includes(norm(text)) && norm(text).split(' ').length > 3
    const unsure = !!text && (echo || (noSpeech > 0.6 && avgLog < -1.0) || avgLog < -1.3)
    console.log('[stt]', { avgLog: +avgLog.toFixed(2), noSpeech: +noSpeech.toFixed(2), unsure, len: text.length })
    return NextResponse.json({ text, unsure })
  } catch (e: any) {
    console.error('[stt] error', e?.message)
    return NextResponse.json({ error: 'Je n\'ai pas pu comprendre. Réessaie.' }, { status: 502 })
  }
}
