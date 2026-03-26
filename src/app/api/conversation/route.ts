import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { LAUNCHPAD_SYSTEM_PROMPT } from '@/lib/agent/prompts/launchpad'
import { WEBINAR_SYSTEM_PROMPT } from '@/lib/agent/prompts/webinar'
import { EVENT_SYSTEM_PROMPT } from '@/lib/agent/prompts/event'
import { WEBSITE_EDIT_SYSTEM_PROMPT } from '@/lib/agent/prompts/website-edit'
import { CASE_STUDY_SYSTEM_PROMPT } from '@/lib/agent/prompts/case-study'
import { OTHER_SYSTEM_PROMPT } from '@/lib/agent/prompts/other'
import { SEARCH_BRAND_COLORS_TOOL, searchBrandColors } from '@/lib/agent/tools/brand-colors'
import type { RequestType } from '@/types'
import type { ImageAttachment } from '@/lib/utils/image'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
const MODEL     = 'claude-sonnet-4-6'

type IncomingMessage = {
  role: 'user' | 'assistant'
  content: string
  images?: ImageAttachment[]
}

function getSystemPrompt(type: RequestType): string {
  switch (type) {
    case 'launchpad':    return LAUNCHPAD_SYSTEM_PROMPT
    case 'webinar':      return WEBINAR_SYSTEM_PROMPT
    case 'event':        return EVENT_SYSTEM_PROMPT
    case 'website_edit': return WEBSITE_EDIT_SYSTEM_PROMPT
    case 'case_study':   return CASE_STUDY_SYSTEM_PROMPT
    case 'other':        return OTHER_SYSTEM_PROMPT
  }
}

// Convert our message format to Anthropic's content block format.
// Text-only messages stay as plain strings.
// Messages with images become arrays of image + text blocks.
function toAnthropicMessages(messages: IncomingMessage[]): Anthropic.MessageParam[] {
  return messages.map((m) => {
    if (!m.images || m.images.length === 0) {
      return { role: m.role, content: m.content }
    }

    const imageBlocks: Anthropic.ImageBlockParam[] = m.images.map((img) => ({
      type: 'image',
      source: {
        type: 'base64',
        media_type: img.mediaType,
        data: img.data,
      },
    }))

    const textBlock: Anthropic.TextBlockParam = {
      type: 'text',
      text: m.content || 'Here are my brand assets — please analyse them.',
    }

    return {
      role: m.role as 'user' | 'assistant',
      content: [...imageBlocks, textBlock],
    }
  })
}

// Execute a tool call and return the result string.
async function executeTool(name: string, input: Record<string, string>): Promise<string> {
  if (name === 'search_brand_colors') {
    return searchBrandColors(input.company_name ?? '')
  }
  return `Unknown tool: ${name}`
}

export async function POST(request: NextRequest) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: 'Anthropic API key not configured' }, { status: 503 })
  }

  let body: { type: RequestType; messages: IncomingMessage[] }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  const { type, messages } = body
  if (!type || !Array.isArray(messages)) {
    return NextResponse.json({ error: 'Missing required fields: type, messages' }, { status: 400 })
  }

  const encoder = new TextEncoder()

  // Tool-use loop wrapped in a single ReadableStream so the client sees one seamless text stream.
  // When Claude calls a tool, we pause streaming, execute the tool server-side, feed the result
  // back, and continue. Text chunks are forwarded to the client in real time throughout.
  const readable = new ReadableStream({
    async start(controller) {
      try {
        let currentMessages = toAnthropicMessages(messages)

        while (true) {
          const stream = anthropic.messages.stream({
            model: MODEL,
            max_tokens: 2048,
            system: getSystemPrompt(type),
            tools: [SEARCH_BRAND_COLORS_TOOL],
            messages: currentMessages,
          })

          // Forward text deltas to the client as they arrive.
          for await (const chunk of stream) {
            if (
              chunk.type === 'content_block_delta' &&
              chunk.delta.type === 'text_delta'
            ) {
              controller.enqueue(encoder.encode(chunk.delta.text))
            }
          }

          // Once the stream ends, check whether Claude wants to call a tool.
          const finalMessage = await stream.finalMessage()

          if (finalMessage.stop_reason !== 'tool_use') {
            break // Normal end — we're done.
          }

          // Execute every tool call Claude requested, then loop back.
          const toolResults: Anthropic.ToolResultBlockParam[] = []
          for (const block of finalMessage.content) {
            if (block.type === 'tool_use') {
              const result = await executeTool(
                block.name,
                block.input as Record<string, string>
              )
              toolResults.push({
                type: 'tool_result',
                tool_use_id: block.id,
                content: result,
              })
            }
          }

          // Append assistant turn + tool results so the next request has full context.
          currentMessages = [
            ...currentMessages,
            { role: 'assistant' as const, content: finalMessage.content },
            { role: 'user' as const, content: toolResults },
          ]
        }

        controller.close()
      } catch (err) {
        controller.error(err)
      }
    },
  })

  return new Response(readable, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Transfer-Encoding': 'chunked',
      'Cache-Control': 'no-cache',
    },
  })
}
