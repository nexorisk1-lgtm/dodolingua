/**
 * v10.39 — Vérification du relais Cloudflare (administrateur seulement) : un mini-appel texte + une transcription
 * d'une seconde de silence. Ne renvoie aucune clé, seulement « ok » ou l'erreur.
 */
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { cfChat, cfTranscribe, cloudflareReady } from '@/lib/cloudflare-ai'

export async function GET() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'auth required' }, { status: 401 })
  const { data: profile } = await supabase.from('profiles').select('is_admin').eq('id', user.id).single()
  if (!profile?.is_admin) return NextResponse.json({ error: 'admin required' }, { status: 403 })
  if (!cloudflareReady()) return NextResponse.json({ ready: false })
  const out: Record<string, string> = {}
  const t0 = Date.now()
  try { out.chat = (await cfChat([{ role: 'user', content: 'Reply with exactly: Hello from Cloudflare' }], { fast: true, maxTokens: 60 })).slice(0, 80) + ` (${Date.now() - t0} ms)` }
  catch (e: any) { out.chat = 'ERREUR ' + String(e?.message || e).slice(0, 200) }
  // 1 s de silence en WAV 16 kHz mono
  const n = 16000, buf = Buffer.alloc(44 + n * 2)
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8); buf.write('fmt ', 12)
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(16000, 24)
  buf.writeUInt32LE(32000, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40)
  const t1 = Date.now()
  try { out.stt = `ok « ${await cfTranscribe(new Blob([buf], { type: 'audio/wav' }), { language: 'en' })} » (${Date.now() - t1} ms)` }
  catch (e: any) { out.stt = 'ERREUR ' + String(e?.message || e).slice(0, 200) }
  return NextResponse.json({ ready: true, ...out })
}
