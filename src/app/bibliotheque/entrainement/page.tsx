/** v10.41 — Entrée « S'entraîner » depuis Lecture : choix d'une séance (pilote A1 / A2) */
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { PILOT_IDS } from '@/lib/shadow'
import { ShadowPicker } from '@/components/library/ShadowPicker'

export const dynamic = 'force-dynamic'

export default async function ShadowHome() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth')
  const { data } = await supabase.from('books').select('id,title,level,cover_url').in('id', PILOT_IDS)
  const books = [...(data || [])].sort((a: any, b: any) => String(a.level).localeCompare(String(b.level)) || String(a.title).localeCompare(String(b.title)))
  return <ShadowPicker books={books as any} />
}
