import { NextRequest, NextResponse } from 'next/server'
import { verifySlackRequest } from '@/lib/slack/verify-request'
import { slack } from '@/lib/slack'
import { addCommentToNotionPage } from '@/lib/notion/add-comment'

interface SlackEvent {
  type: string
  subtype?: string
  text?: string
  user?: string
  bot_id?: string
  thread_ts?: string
  ts?: string
  channel?: string
}

interface SlackEventPayload {
  type: string
  challenge?: string
  event?: SlackEvent
}

export async function POST(request: NextRequest) {
  const signingSecret = process.env.SLACK_SIGNING_SECRET
  if (!signingSecret) {
    return NextResponse.json({ error: 'Not configured' }, { status: 503 })
  }

  // Read raw body for signature verification
  const rawBody = await request.text()

  const verified = verifySlackRequest(
    signingSecret,
    {
      'x-slack-request-timestamp': request.headers.get('x-slack-request-timestamp') ?? '',
      'x-slack-signature': request.headers.get('x-slack-signature') ?? '',
    },
    rawBody,
  )

  if (!verified) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
  }

  let body: SlackEventPayload
  try {
    body = JSON.parse(rawBody)
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  // Handle Slack URL verification challenge
  if (body.type === 'url_verification') {
    return NextResponse.json({ challenge: body.challenge })
  }

  // Handle event callbacks
  if (body.type === 'event_callback' && body.event) {
    const event = body.event

    // Only handle thread replies (not parent messages, not bot messages)
    if (
      event.type === 'message' &&
      !event.subtype &&
      !event.bot_id &&
      event.thread_ts &&
      event.thread_ts !== event.ts &&
      event.text &&
      event.channel
    ) {
      // Process asynchronously — respond 200 immediately
      handleThreadReply(event).catch((err) =>
        console.error('Slack→Notion comment sync failed:', err),
      )
    }
  }

  // Always respond 200 quickly to avoid Slack retries
  return NextResponse.json({ ok: true })
}

async function handleThreadReply(event: SlackEvent) {
  const { thread_ts, text, user, channel } = event
  if (!thread_ts || !text || !channel) return

  // Fetch the parent message to get the Notion page ID from metadata
  const history = await slack.conversations.history({
    channel,
    latest: thread_ts,
    oldest: thread_ts,
    inclusive: true,
    include_all_metadata: true,
    limit: 1,
  })

  const parentMessage = history.messages?.[0]
  if (!parentMessage) return

  // Extract Notion page ID from message metadata
  const metadata = parentMessage.metadata as
    | { event_type: string; event_payload: { notion_page_id?: string } }
    | undefined

  if (metadata?.event_type !== 'brief_published') return

  const notionPageId = metadata.event_payload?.notion_page_id
  if (!notionPageId) return

  // Resolve user display name
  let authorName = 'Someone'
  if (user) {
    try {
      const userInfo = await slack.users.info({ user })
      authorName =
        userInfo.user?.real_name ||
        userInfo.user?.profile?.display_name ||
        userInfo.user?.name ||
        'Someone'
    } catch {
      // Fall back to generic name
    }
  }

  // Add comment to Notion page
  await addCommentToNotionPage(notionPageId, authorName, text)

  // Add a checkmark reaction to confirm sync
  try {
    await slack.reactions.add({
      channel,
      timestamp: event.ts!,
      name: 'white_check_mark',
    })
  } catch {
    // Reaction is nice-to-have, don't fail on it
  }
}
