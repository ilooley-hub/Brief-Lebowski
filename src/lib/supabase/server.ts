import { createServerClient, type CookieMethodsServer } from '@supabase/ssr'
import { cookies } from 'next/headers'
import type { Database } from '@/types/database'

type CookieStore = ReturnType<typeof cookies>

function buildCookieMethods(cookieStore: CookieStore): CookieMethodsServer {
  return {
    getAll() {
      return cookieStore.getAll()
    },
    setAll(cookiesToSet) {
      try {
        cookiesToSet.forEach(({ name, value, options }) =>
          cookieStore.set(name, value, options)
        )
      } catch {
        // setAll called from a Server Component — middleware handles session refresh.
      }
    },
  }
}

// Server-side Supabase client for Server Components and Route Handlers.
// IMPORTANT: Must be called inside a function — never at module level.
// Uses cookies() from next/headers for session persistence.
//
// NOTE for Next.js 15 upgrade: cookies() becomes async and will need `await`.
export function createClient() {
  const cookieStore = cookies()
  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: buildCookieMethods(cookieStore) }
  )
}

// Admin client that bypasses Row Level Security.
// ONLY use server-side for operations that need to act across user boundaries
// (e.g. creating notifications for another user, stale-request checks).
export function createAdminClient() {
  const cookieStore = cookies()
  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { cookies: buildCookieMethods(cookieStore) }
  )
}
