import Anthropic from '@anthropic-ai/sdk'

export const SEARCH_BRAND_COLORS_TOOL: Anthropic.Tool = {
  name: 'search_brand_colors',
  description:
    'Search for a company\'s official brand colors. Call this immediately when the user provides a company or customer name. Returns hex color codes and context if found.',
  input_schema: {
    type: 'object',
    properties: {
      company_name: {
        type: 'string',
        description: 'The exact company or brand name to search, e.g. "Coca-Cola", "Apple", "Nike"',
      },
    },
    required: ['company_name'],
  },
}

/**
 * Look up brand colors for a given company name.
 * Tries DuckDuckGo Instant Answers first; falls back to a knowledge-only message
 * so Claude can use its training data and ask the user to confirm.
 */
export async function searchBrandColors(companyName: string): Promise<string> {
  // 1. Try DuckDuckGo Instant Answers (free, no API key)
  const ddg = await tryDuckDuckGo(companyName)
  if (ddg) return ddg

  // 2. Fallback — let Claude use its own knowledge
  return (
    `No color data found via web search for "${companyName}". ` +
    `Use your training knowledge to suggest likely brand hex colors for this company, ` +
    `and clearly tell the user they are suggested from memory so they can confirm or correct them.`
  )
}

async function tryDuckDuckGo(companyName: string): Promise<string | null> {
  try {
    const q = encodeURIComponent(`${companyName} brand colors official hex`)
    const res = await fetch(
      `https://api.duckduckgo.com/?q=${q}&format=json&no_html=1&skip_disambig=1`,
      { headers: { Accept: 'application/json' } }
    )
    if (!res.ok) return null

    const data = await res.json()

    // Collect text from abstract + related topics
    const chunks: string[] = [data.AbstractText ?? '']
    for (const topic of data.RelatedTopics ?? []) {
      if (topic.Text) chunks.push(topic.Text)
      // Nested topics (e.g. disambiguation groups)
      for (const sub of topic.Topics ?? []) {
        if (sub.Text) chunks.push(sub.Text)
      }
    }
    const combined = chunks.join(' ')

    // Extract hex codes
    const hexCodes = [...new Set((combined.match(/#[0-9A-Fa-f]{6}/g) ?? []))]

    if (hexCodes.length > 0) {
      return (
        `DuckDuckGo found these hex colors associated with ${companyName}: ${hexCodes.join(', ')}.\n` +
        `Context snippet: ${combined.slice(0, 400)}`
      )
    }

    // No hex codes found but we have some abstract text — still useful context for Claude
    if (combined.trim().length > 20) {
      return (
        `No hex codes found directly for ${companyName} in search results. ` +
        `Context: ${combined.slice(0, 300)}. ` +
        `Use your training knowledge to suggest the brand's likely hex colors, ` +
        `and ask the user to confirm.`
      )
    }

    return null
  } catch {
    return null
  }
}
