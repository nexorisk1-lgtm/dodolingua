'use client'
/**
 * v10.5 — Mode de lecture de l'élève, partagé par toute l'application.
 *  - 'lecteur' : sait lire
 *  - 'oral'    : ne sait pas lire → tout est dit à voix haute
 * Stocké dans user_preferences.reading_mode. Copie locale PAR UTILISATEUR
 * (un iPad peut être partagé par plusieurs membres de la famille).
 */
import { createClient } from '@/lib/supabase/client'

export type ReadingMode = 'lecteur' | 'oral'
export const READER_EVENT = 'dodo-reading-mode'
const keyFor = (uid: string) => `dodo_reading_mode_${uid}`

let cachedUid: string | null = null
export function currentUserId(): string | null { return cachedUid }

/** Lit le mode. undefined = pas connecté ; null = pas encore choisi. */
export async function fetchReadingMode(): Promise<ReadingMode | null | undefined> {
  try {
    const supabase = createClient()
    const { data: { session } } = await supabase.auth.getSession()
    const user = session?.user
    if (!user) { cachedUid = null; return undefined }
    cachedUid = user.id
    try {
      const v = localStorage.getItem(keyFor(user.id))
      if (v === 'lecteur' || v === 'oral') return v
    } catch {}
    const { data, error } = await supabase.from('user_preferences').select('reading_mode').eq('user_id', user.id).limit(1)
    if (error) return undefined          // en cas de doute, on ne pose pas la question
    const v = (data as any)?.[0]?.reading_mode
    if (v === 'lecteur' || v === 'oral') { try { localStorage.setItem(keyFor(user.id), v) } catch {} ; return v }
    return null
  } catch { return undefined }
}

/** Enregistre le mode. notify=false : prévenir l'app plus tard (après la phrase de confirmation). */
export async function saveReadingMode(v: ReadingMode, notify = true): Promise<void> {
  try {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      cachedUid = user.id
      try { localStorage.setItem(keyFor(user.id), v) } catch {}
      const { data } = await supabase.from('user_preferences').update({ reading_mode: v } as any).eq('user_id', user.id).select('user_id')
      if (!data || !data.length) {
        await supabase.from('user_preferences').insert({ user_id: user.id, lang_code: 'en-GB', reading_mode: v } as any)
      }
    }
  } catch {}
  if (notify) notifyReadingMode(v)
}

export function notifyReadingMode(v: ReadingMode) {
  try { window.dispatchEvent(new CustomEvent(READER_EVENT, { detail: v })) } catch {}
}
