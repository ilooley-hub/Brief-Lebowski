import { Client } from '@notionhq/client'

// Server-only. Never import this in Client Components.
export const notion = new Client({
  auth: process.env.NOTION_TOKEN,
})

export const NOTION_DATABASE_ID = process.env.NOTION_DATABASE_ID!
