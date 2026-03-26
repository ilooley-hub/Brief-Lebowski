import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// GET /api/health — JSON health check for Vercel probes or uptime monitors.
// Bypasses auth middleware (see matcher config in src/middleware.ts).
export async function GET() {
  const envVars = [
    'NEXT_PUBLIC_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    'SUPABASE_SERVICE_ROLE_KEY',
    'ANTHROPIC_API_KEY',
    'NOTION_TOKEN',
    'NOTION_DATABASE_ID',
    'RESEND_API_KEY',
    'RESEND_FROM_ADDRESS',
    'NEXT_PUBLIC_APP_URL',
  ]

  const envStatus = Object.fromEntries(
    envVars.map((key) => [key, Boolean(process.env[key])])
  )

  let dbStatus: 'ok' | 'error' = 'error'
  let dbError: string | undefined

  try {
    const supabase = createClient()
    const { error } = await supabase.from('requests').select('id').limit(1)
    if (error) {
      dbError = error.message
    } else {
      dbStatus = 'ok'
    }
  } catch (e) {
    dbError = String(e)
  }

  const allEnvOk = Object.values(envStatus).every(Boolean)
  const allOk    = allEnvOk && dbStatus === 'ok'

  return NextResponse.json(
    {
      status: allOk ? 'ok' : 'degraded',
      env: envStatus,
      db: { status: dbStatus, ...(dbError ? { error: dbError } : {}) },
      timestamp: new Date().toISOString(),
    },
    { status: allOk ? 200 : 503 }
  )
}
