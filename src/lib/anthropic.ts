import Anthropic from '@anthropic-ai/sdk'

// Server-only. Never import this in Client Components.
export const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
})

export const MODEL = 'claude-sonnet-4-6'
