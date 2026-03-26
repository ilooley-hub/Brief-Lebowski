import { createClient } from '@/lib/supabase/server'

const REQUIRED_ENV_VARS = [
  { key: 'NEXT_PUBLIC_SUPABASE_URL',      public: true  },
  { key: 'NEXT_PUBLIC_SUPABASE_ANON_KEY', public: true  },
  { key: 'SUPABASE_SERVICE_ROLE_KEY',     public: false },
  { key: 'ANTHROPIC_API_KEY',             public: false },
  { key: 'NOTION_TOKEN',                  public: false },
  { key: 'NOTION_DATABASE_ID',            public: false },
  { key: 'RESEND_API_KEY',                public: false },
  { key: 'RESEND_FROM_ADDRESS',           public: false },
  { key: 'NEXT_PUBLIC_APP_URL',           public: true  },
]

async function checkDb(): Promise<{ ok: boolean; message: string }> {
  try {
    const supabase = createClient()
    const { error } = await supabase.from('requests').select('id').limit(1)
    if (error) return { ok: false, message: error.message }
    return { ok: true, message: 'Connected' }
  } catch (e) {
    return { ok: false, message: String(e) }
  }
}

function Dot({ ok }: { ok: boolean }) {
  return (
    <span
      className={`w-2 h-2 rounded-full flex-shrink-0 inline-block ${ok ? 'bg-green-500' : 'bg-red-500'}`}
    />
  )
}

export default async function HealthPage() {
  const envChecks = REQUIRED_ENV_VARS.map((v) => ({
    ...v,
    present: Boolean(process.env[v.key]),
  }))

  const db = await checkDb()
  const allEnvOk = envChecks.every((v) => v.present)
  const allOk    = allEnvOk && db.ok

  return (
    <main className="min-h-screen bg-gray-950 text-gray-100 p-10 font-mono">
      <div className="max-w-lg mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-bold">The Brief Lebowski</h1>
          <p className="text-gray-400 text-sm mt-1">Sprint 0 — Health Check</p>
        </div>

        <div className={`inline-flex items-center gap-2 px-4 py-3 rounded-md text-base font-medium border
          ${allOk
            ? 'bg-green-900/40 text-green-400 border-green-800'
            : 'bg-red-900/40 text-red-400 border-red-800'
          }`}>
          <Dot ok={allOk} />
          {allOk ? 'All systems go' : 'Configuration issues found'}
        </div>

        <section>
          <h2 className="text-sm uppercase tracking-widest text-gray-500 mb-3">
            Environment Variables
          </h2>
          <ul className="space-y-2">
            {envChecks.map((v) => (
              <li key={v.key} className="flex items-center gap-3 text-sm">
                <Dot ok={v.present} />
                <span className={v.present ? 'text-gray-200' : 'text-red-400'}>
                  {v.key}
                </span>
                {!v.present && (
                  <span className="text-red-500 text-xs">MISSING</span>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="text-sm uppercase tracking-widest text-gray-500 mb-3">
            Database
          </h2>
          <div className="flex items-center gap-3 text-sm">
            <Dot ok={db.ok} />
            <span className={db.ok ? 'text-gray-200' : 'text-red-400'}>
              Supabase PostgreSQL — {db.message}
            </span>
          </div>
        </section>

        <p className="text-gray-600 text-xs">
          This page is replaced by the app dashboard in Sprint 1.
        </p>
      </div>
    </main>
  )
}
