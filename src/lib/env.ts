import { z } from 'zod'

// Required now — app won't start without these
const requiredSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL:      z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY:     z.string().min(1),
  NEXT_PUBLIC_APP_URL:           z.string().url(),
})

// Optional for now — validated when the feature is first used
const optionalSchema = z.object({
  ANTHROPIC_API_KEY:   z.string().min(1).optional(),
  NOTION_TOKEN:        z.string().min(1).optional(),
  NOTION_DATABASE_ID:  z.string().min(1).optional(),
  RESEND_API_KEY:      z.string().min(1).optional(),
  RESEND_FROM_ADDRESS: z.string().min(1).optional(),
  SLACK_BOT_TOKEN:     z.string().min(1).optional(),
  SLACK_SIGNING_SECRET: z.string().min(1).optional(),
  SLACK_CHANNEL_ID:    z.string().min(1).optional(),
  BLOB_READ_WRITE_TOKEN: z.string().min(1).optional(),
})

function validateEnv() {
  const result = requiredSchema.safeParse(process.env)
  if (!result.success) {
    const missing = result.error.issues.map((i) => i.path.join('.')).join(', ')
    throw new Error(`Missing required environment variables: ${missing}`)
  }
  return {
    ...result.data,
    ...optionalSchema.parse(process.env),
  }
}

export const env = validateEnv()
