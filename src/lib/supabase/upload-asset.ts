import { put } from '@vercel/blob'

/**
 * Upload a base64-encoded image to Vercel Blob.
 * Returns the public URL.
 *
 * Requires BLOB_READ_WRITE_TOKEN env var (set automatically on Vercel,
 * or manually for local dev).
 */
export async function uploadAsset(
  base64Data: string,
  fileName: string,
  mediaType: string,
  folder: string,
): Promise<string> {
  const buffer = Buffer.from(base64Data, 'base64')

  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_')
  const pathname = `${folder}/${Date.now()}_${safeName}`

  const blob = await put(pathname, buffer, {
    access: 'public',
    contentType: mediaType,
  })

  return blob.url
}
