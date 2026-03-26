import { notion, NOTION_DATABASE_ID } from '@/lib/notion'
import type { RequestType } from '@/types'
import type { BlockObjectRequest, CreatePageParameters } from '@notionhq/client/build/src/api-endpoints'

// ── Label map for the type tag property ──
const TYPE_LABELS: Record<RequestType, string> = {
  launchpad:    'Launchpad',
  webinar:      'Webinar',
  event:        'Event',
  website_edit: 'Website Edit',
  case_study:   'Case Study',
  other:        'Other',
}

// ── Public entry point ──

export async function publishBriefToNotion(
  briefContent: string,
  requestType: RequestType,
  imageUrls?: { name: string; url: string }[],
): Promise<{ url: string; pageId: string }> {
  const title  = parseBriefTitle(briefContent)
  const blocks = briefMarkdownToNotionBlocks(briefContent)

  // Append uploaded assets as image blocks
  if (imageUrls && imageUrls.length > 0) {
    blocks.push({
      object: 'block',
      type: 'heading_2',
      heading_2: { rich_text: [richText('Uploaded Assets')] },
    })
    for (const img of imageUrls) {
      blocks.push({
        object: 'block',
        type: 'image',
        image: {
          type: 'external',
          external: { url: img.url },
        },
      })
      blocks.push({
        object: 'block',
        type: 'paragraph',
        paragraph: { rich_text: [richText(img.name, false)] },
      })
    }
  }

  // Discover database schema so we can set the right properties
  const dbProps = await discoverDatabaseProperties()

  // Build page properties
  const properties: CreatePageParameters['properties'] = {
    // Title property — Notion requires exactly one title property
    [dbProps.titleProp]: {
      title: [{ type: 'text', text: { content: title } }],
    },
  }

  // Set type tag if we found a matching select/multi-select property
  if (dbProps.typeProp) {
    const label = TYPE_LABELS[requestType]
    const propType = dbProps.typePropType
    if (propType === 'select') {
      properties[dbProps.typeProp] = { select: { name: label } }
    } else if (propType === 'multi_select') {
      properties[dbProps.typeProp] = { multi_select: [{ name: label }] }
    }
  }

  // Set Backlog column if found
  if (dbProps.backlogProp) {
    const bt = dbProps.backlogPropType
    if (bt === 'status') {
      // For status properties, "Backlog" should be a valid status option
      properties[dbProps.backlogProp] = { status: { name: 'Backlog' } }
    } else if (bt === 'select') {
      properties[dbProps.backlogProp] = { select: { name: 'Backlog' } }
    } else if (bt === 'checkbox') {
      properties[dbProps.backlogProp] = { checkbox: true }
    }
  }

  const page = await notion.pages.create({
    parent: { database_id: NOTION_DATABASE_ID },
    properties,
    children: blocks,
  })

  return {
    url: (page as { url: string }).url,
    pageId: page.id,
  }
}

// ── Database schema discovery ──

interface DbProperties {
  titleProp: string
  typeProp: string | null
  typePropType: 'select' | 'multi_select' | null
  backlogProp: string | null
  backlogPropType: 'status' | 'select' | 'checkbox' | null
}

async function discoverDatabaseProperties(): Promise<DbProperties> {
  const db = await notion.databases.retrieve({ database_id: NOTION_DATABASE_ID })
  const props = (db as { properties: Record<string, { type: string; name: string }> }).properties

  let titleProp = 'Name' // sensible default
  let typeProp: string | null = null
  let typePropType: 'select' | 'multi_select' | null = null
  let backlogProp: string | null = null
  let backlogPropType: 'status' | 'select' | 'checkbox' | null = null

  for (const [name, prop] of Object.entries(props)) {
    // Find the title property
    if (prop.type === 'title') {
      titleProp = name
    }

    // Find a type/tag property (select or multi_select named "Type", "Tag", "Category", etc.)
    if (!typeProp) {
      const lower = name.toLowerCase()
      if (
        (lower === 'type' || lower === 'tag' || lower === 'tags' || lower === 'category') &&
        (prop.type === 'select' || prop.type === 'multi_select')
      ) {
        typeProp = name
        typePropType = prop.type as 'select' | 'multi_select'
      }
    }

    // Find the Backlog property
    if (name.toLowerCase() === 'backlog') {
      backlogProp = name
      if (prop.type === 'status' || prop.type === 'select' || prop.type === 'checkbox') {
        backlogPropType = prop.type as 'status' | 'select' | 'checkbox'
      }
    }
  }

  return { titleProp, typeProp, typePropType, backlogProp, backlogPropType }
}

// ── Brief title extraction ──

function parseBriefTitle(briefContent: string): string {
  const match = briefContent.match(/^#\s+(.+)$/m)
  return match?.[1]?.trim() ?? 'Untitled Brief'
}

// ── Markdown → Notion blocks ──

type RichText = { type: 'text'; text: { content: string }; annotations?: { bold?: boolean } }

function richText(content: string, bold = false): RichText {
  const rt: RichText = { type: 'text', text: { content } }
  if (bold) rt.annotations = { bold: true }
  return rt
}

function parseInlineFormatting(text: string): RichText[] {
  // Split on **bold** segments
  const parts: RichText[] = []
  const re = /\*\*(.+?)\*\*/g
  let last = 0
  let m: RegExpExecArray | null

  while ((m = re.exec(text)) !== null) {
    if (m.index > last) {
      parts.push(richText(text.slice(last, m.index)))
    }
    parts.push(richText(m[1], true))
    last = m.index + m[0].length
  }

  if (last < text.length) {
    parts.push(richText(text.slice(last)))
  }

  return parts.length > 0 ? parts : [richText(text)]
}

function briefMarkdownToNotionBlocks(markdown: string): BlockObjectRequest[] {
  const lines = markdown.split('\n')
  const blocks: BlockObjectRequest[] = []

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]

    // Skip empty lines
    if (!line.trim()) continue

    // ## Heading 2
    if (line.startsWith('## ')) {
      blocks.push({
        object: 'block',
        type: 'heading_2',
        heading_2: { rich_text: [richText(line.slice(3).trim())] },
      })
      continue
    }

    // # Heading 1
    if (line.startsWith('# ')) {
      blocks.push({
        object: 'block',
        type: 'heading_1',
        heading_1: { rich_text: [richText(line.slice(2).trim())] },
      })
      continue
    }

    // Numbered list: 1. Item
    if (/^\d+\.\s/.test(line)) {
      const content = line.replace(/^\d+\.\s/, '')
      blocks.push({
        object: 'block',
        type: 'numbered_list_item',
        numbered_list_item: { rich_text: parseInlineFormatting(content) },
      })
      continue
    }

    // Bullet list: - Item
    if (line.startsWith('- ')) {
      const content = line.slice(2)
      blocks.push({
        object: 'block',
        type: 'bulleted_list_item',
        bulleted_list_item: { rich_text: parseInlineFormatting(content) },
      })
      continue
    }

    // Warning callout
    if (line.includes('⚠️')) {
      blocks.push({
        object: 'block',
        type: 'callout',
        callout: {
          rich_text: parseInlineFormatting(line.replace('⚠️', '').trim()),
          icon: { type: 'emoji', emoji: '⚠️' },
        },
      })
      continue
    }

    // Plain paragraph
    blocks.push({
      object: 'block',
      type: 'paragraph',
      paragraph: { rich_text: parseInlineFormatting(line) },
    })
  }

  return blocks
}
