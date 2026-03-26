import { slack, SLACK_CHANNEL_ID } from '@/lib/slack'
import type { RequestType } from '@/types'
import type { KnownBlock } from '@slack/web-api'

const TYPE_LABELS: Record<RequestType, string> = {
  launchpad:    'Launchpad',
  webinar:      'Webinar',
  event:        'Event',
  website_edit: 'Website Edit',
  case_study:   'Case Study',
  other:        'Other',
}

function extractSummary(briefContent: string): string {
  // Grab the text under "## Summary" if present, otherwise first ~300 chars
  const summaryMatch = briefContent.match(/## Summary\n([\s\S]*?)(?=\n##|$)/)
  if (summaryMatch) return summaryMatch[1].trim().slice(0, 300)
  // Strip markdown headings, take first 300 chars
  const plain = briefContent.replace(/^#+\s.+$/gm, '').trim()
  return plain.slice(0, 300) + (plain.length > 300 ? '...' : '')
}

function extractTitle(briefContent: string): string {
  const match = briefContent.match(/^#\s+(.+)$/m)
  return match?.[1]?.trim() ?? 'Untitled Brief'
}

function buildBlocks(
  title: string,
  requestType: RequestType,
  summary: string,
  notionUrl: string,
): KnownBlock[] {
  return [
    {
      type: 'header',
      text: { type: 'plain_text', text: `📋 ${title}`, emoji: true },
    },
    {
      type: 'section',
      fields: [
        { type: 'mrkdwn', text: `*Type:* ${TYPE_LABELS[requestType]}` },
        { type: 'mrkdwn', text: `*Status:* Published` },
      ],
    },
    {
      type: 'section',
      text: { type: 'mrkdwn', text: summary },
    },
    { type: 'divider' },
    {
      type: 'actions',
      elements: [
        {
          type: 'button',
          text: { type: 'plain_text', text: 'View in Notion', emoji: true },
          url: notionUrl,
          style: 'primary',
          action_id: 'view_notion',
        },
      ],
    },
    {
      type: 'context',
      elements: [
        { type: 'mrkdwn', text: '💬 Reply to this thread to add comments to the brief' },
      ],
    },
  ]
}

export async function postBriefToSlack(
  briefContent: string,
  requestType: RequestType,
  notionUrl: string,
  notionPageId: string,
): Promise<{ ts: string; channel: string } | null> {
  if (!process.env.SLACK_BOT_TOKEN || !SLACK_CHANNEL_ID) {
    console.warn('Slack not configured — skipping brief post')
    return null
  }

  const title   = extractTitle(briefContent)
  const summary = extractSummary(briefContent)
  const blocks  = buildBlocks(title, requestType, summary, notionUrl)

  const result = await slack.chat.postMessage({
    channel: SLACK_CHANNEL_ID,
    text: `New brief: ${title} (${TYPE_LABELS[requestType]})`,
    blocks,
    metadata: {
      event_type: 'brief_published',
      event_payload: { notion_page_id: notionPageId },
    },
  })

  if (!result.ok || !result.ts) {
    console.error('Slack postMessage failed:', result.error)
    return null
  }

  return { ts: result.ts, channel: result.channel ?? SLACK_CHANNEL_ID }
}
