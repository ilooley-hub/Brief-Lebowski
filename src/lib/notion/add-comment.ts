import { notion } from '@/lib/notion'

/**
 * Add a comment to a Notion page.
 * Requires the Notion integration to have "Insert comments" capability enabled.
 */
export async function addCommentToNotionPage(
  pageId: string,
  authorName: string,
  commentText: string,
) {
  await notion.comments.create({
    parent: { page_id: pageId },
    rich_text: [
      {
        type: 'text',
        text: { content: `${authorName}: ` },
        annotations: { bold: true },
      },
      {
        type: 'text',
        text: { content: commentText },
      },
    ],
  })
}
