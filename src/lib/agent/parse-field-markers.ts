// Narrow charset prevents false positives from markdown/code in Claude responses
const FIELD_MARKER_RE = /\[\[FIELD:([a-z_]+)\]\]/g

/**
 * Extract all confirmed field keys from a raw assistant message.
 * Safe to call repeatedly — returns a new Set each time (idempotent on same input).
 */
export function extractFieldMarkers(text: string): Set<string> {
  const found = new Set<string>()
  for (const match of text.matchAll(FIELD_MARKER_RE)) {
    found.add(match[1])
  }
  return found
}

/**
 * Strip field markers before rendering in the UI.
 * Users never see [[FIELD:...]] text; markers stay in raw history sent to Claude.
 */
export function stripFieldMarkers(text: string): string {
  return text.replace(FIELD_MARKER_RE, '')
}
