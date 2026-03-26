import { WebClient } from '@slack/web-api'

// Server-only. Never import this in Client Components.
export const slack = new WebClient(process.env.SLACK_BOT_TOKEN)

export const SLACK_CHANNEL_ID = process.env.SLACK_CHANNEL_ID!
