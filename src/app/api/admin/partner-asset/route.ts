/**
 * v10.12 — Envoi d'une image de partenaire (portrait ou forme de bouche / clignement)
 * dans le stockage public « partners ». RÉSERVÉ à un compte administrateur connecté.
 * Pas d'accès anonyme : la clé de service reste côté serveur.
 *
 * POST { name: 'emma-open.jpg', dataUrl: 'data:image/jpeg;base64,…' }
 */
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdmin } from '@supabase/supabase-js'

const NAME_RE = /^[a-z]{2,12}(-(open|oh|blink|closed))?\.jpg$/
const MAX_BYTES = 1_000_000

export async function POST(req: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'auth required' }, { status: 401 })
  const { data: profile } = await supabase.from('profiles').select('is_admin').eq('id', user.id).single()
  if (!profile?.is_admin) return NextResponse.json({ error: 'admin required' }, { status: 403 })

  const body = await req.json().catch(() => ({}))
  const name = String(body.name || '')
  const m = String(body.dataUrl || '').match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/)
  if (!NAME_RE.test(name) || !m) return NextResponse.json({ error: 'nom ou image invalide' }, { status: 400 })
  const bytes = Buffer.from(m[1], 'base64')
  if (bytes.length > MAX_BYTES || bytes[0] !== 0xff || bytes[1] !== 0xd8) return NextResponse.json({ error: 'JPEG invalide ou trop gros' }, { status: 400 })

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return NextResponse.json({ error: 'stockage indisponible' }, { status: 500 })
  const admin = createAdmin(url, key, { auth: { persistSession: false } })
  const { error } = await admin.storage.from('partners').upload(name, bytes, { contentType: 'image/jpeg', upsert: true, cacheControl: '31536000' })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true, name, bytes: bytes.length })
}
