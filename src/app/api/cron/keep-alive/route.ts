/**
 * v10.0.1 — Garde la base Supabase éveillée.
 * Le plan gratuit Supabase met le projet en pause après 7 jours sans activité
 * (→ app en erreur 504). Vercel appelle cette route chaque jour (vercel.json).
 */
import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export const dynamic = 'force-dynamic'

export async function GET() {
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
  const { error } = await supabase.from('concepts').select('id', { head: true, count: 'exact' }).limit(1)
  return NextResponse.json({ ok: !error, at: new Date().toISOString(), error: error?.message || null })
}
