import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request: { headers: request.headers } })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value
        },
        set(name: string, value: string, options: CookieOptions) {
          request.cookies.set({ name, value, ...options })
          response = NextResponse.next({ request: { headers: request.headers } })
          response.cookies.set({ name, value, ...options })
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({ name, value: '', ...options })
          response = NextResponse.next({ request: { headers: request.headers } })
          response.cookies.set({ name, value: '', ...options })
        },
      },
    }
  )

  // v10.0.1 — Si Supabase ne répond pas (base en pause, panne), on ne bloque
  // pas toute l'app : au bout de 4 s on continue comme « non connecté ».
  let user: { id: string } | null = null
  try {
    const res = await Promise.race([
      supabase.auth.getUser(),
      new Promise<null>(resolve => setTimeout(() => resolve(null), 4000)),
    ])
    user = res ? res.data.user : null
  } catch {
    user = null
  }

  // Routes privées
  const path = request.nextUrl.pathname
  const isPrivate =
    path.startsWith('/dashboard') ||
    path.startsWith('/onboarding') ||
    path.startsWith('/profile') ||
    path.startsWith('/admin')

  if (isPrivate && !user) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.searchParams.set('next', path)
    return NextResponse.redirect(url)
  }

  // Si déjà connecté, éviter d'aller sur login/register
  const isAuthPage = path === '/login' || path === '/register'
  if (isAuthPage && user) {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    return NextResponse.redirect(url)
  }

  return response
}
