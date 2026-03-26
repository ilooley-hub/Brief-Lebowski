import { Resend } from 'resend'

// Server-only. Never import this in Client Components.
export const resend = new Resend(process.env.RESEND_API_KEY)

export const FROM_ADDRESS = process.env.RESEND_FROM_ADDRESS!
