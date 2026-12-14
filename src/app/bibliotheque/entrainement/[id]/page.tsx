/** v10.41 — Séance « S'entraîner » sur un livre (même écran depuis Lecture et depuis le livre) */
import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { ShadowSession } from '@/components/library/ShadowSession'
import { getShadowItems, isPilot } from '@/lib/shadow'

export const dynamic = 'force-dynamic'

export default async function ShadowPage({ params, searchParams }: { params: { id: string }; searchParams: { from?: string } }) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth')
  // Pilote : seuls les livres relus sont ouverts pour l'instant
  if (!isPilot(params.id)) redirect(`/bibliotheque/${params.id}`)
  const { data: book } = await supabase.from('books').select('id,title,level,cover_url,content').eq('id', params.id).maybeSingle()
  if (!book) notFound()
  const items = getShadowItems(book.id, (book as any).content || [], book.level)
  if (!items.length) redirect(`/bibliotheque/${book.id}`)
  const from = parseInt(searchParams.from || '', 10)
  const fromBook = Number.isFinite(from)
  return (
    <ShadowSession
      book={{ id: book.id, title: book.title, level: book.level, cover_url: book.cover_url }}
      items={items}
      returnHref={fromBook ? `/bibliotheque/${book.id}?page=${from}` : '/bibliotheque/entrainement'}
      returnLabel={fromBook ? 'livre' : 'bibliotheque'}
    />
  )
}
