import { NextRequest, NextResponse } from 'next/server'
import { publishBriefToNotion } from '@/lib/notion/publish-brief'
import { postBriefToSlack } from '@/lib/slack/post-brief'
import { uploadAsset } from '@/lib/supabase/upload-asset'
import type { RequestType } from '@/types'

const VALID_TYPES: RequestType[] = [
  'launchpad', 'webinar', 'event', 'website_edit', 'case_study', 'other',
]

type ImagePayload = {
  name: string
  mediaType: string
  data: string // base64
}

export async function POST(request: NextRequest) {
  if (!process.env.NOTION_TOKEN || !process.env.NOTION_DATABASE_ID) {
    return NextResponse.json(
      { error: 'Notion credentials not configured' },
      { status: 503 },
    )
  }

  let body: { briefContent: string; requestType: RequestType; images?: ImagePayload[] }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  const { briefContent, requestType, images } = body

  if (!briefContent || typeof briefContent !== 'string') {
    return NextResponse.json({ error: 'Missing briefContent' }, { status: 400 })
  }

  if (!VALID_TYPES.includes(requestType)) {
    return NextResponse.json({ error: 'Invalid requestType' }, { status: 400 })
  }

  try {
    // Upload images to Supabase Storage and collect public URLs
    const imageUrls: { name: string; url: string }[] = []
    if (images && images.length > 0) {
      const folder = `briefs/${requestType}/${Date.now()}`
      for (const img of images) {
        try {
          const url = await uploadAsset(img.data, img.name, img.mediaType, folder)
          imageUrls.push({ name: img.name, url })
        } catch (err) {
          console.error(`Failed to upload ${img.name}:`, err)
          // Continue with other images — don't fail the whole publish
        }
      }
    }

    const result = await publishBriefToNotion(briefContent, requestType, imageUrls)

    // Post to Slack (best-effort — don't fail the request if Slack is down)
    try {
      await postBriefToSlack(briefContent, requestType, result.url, result.pageId)
    } catch (slackErr) {
      console.error('Slack post failed (non-blocking):', slackErr)
    }

    return NextResponse.json({ url: result.url, pageId: result.pageId })
  } catch (err) {
    console.error('Notion publish error:', err)
    return NextResponse.json(
      { error: 'Failed to publish to Notion' },
      { status: 500 },
    )
  }
}
