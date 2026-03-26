export type ImageAttachment = {
  name: string
  mediaType: 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp'
  data: string   // base64, no data URL prefix
  preview: string // data URL for <img> display
}

const MAX_DIMENSION = 1568 // Anthropic recommended max
const MAX_BYTES     = 4_500_000 // ~4.5MB base64 safety limit

export async function encodeImage(file: File): Promise<ImageAttachment> {
  const mediaType = toSupportedMediaType(file.type)

  const base64 = await resizeAndEncode(file, mediaType)

  return {
    name: file.name,
    mediaType,
    data: base64,
    preview: `data:${mediaType};base64,${base64}`,
  }
}

function toSupportedMediaType(type: string): ImageAttachment['mediaType'] {
  if (type === 'image/png')  return 'image/png'
  if (type === 'image/gif')  return 'image/gif'
  if (type === 'image/webp') return 'image/webp'
  return 'image/jpeg' // default — also covers SVG which we rasterise
}

async function resizeAndEncode(file: File, mediaType: ImageAttachment['mediaType']): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)

    img.onload = () => {
      URL.revokeObjectURL(url)

      let { width, height } = img

      // Downscale if needed
      if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
        const ratio = Math.min(MAX_DIMENSION / width, MAX_DIMENSION / height)
        width  = Math.round(width  * ratio)
        height = Math.round(height * ratio)
      }

      const canvas = document.createElement('canvas')
      canvas.width  = width
      canvas.height = height
      const ctx = canvas.getContext('2d')!

      // White background for transparent PNGs (helps color extraction)
      if (mediaType === 'image/jpeg') {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, width, height)
      }

      ctx.drawImage(img, 0, 0, width, height)

      // Use PNG for logos to preserve detail; JPEG for photos
      const outputType = mediaType === 'image/jpeg' ? 'image/jpeg' : 'image/png'
      const quality    = 0.92

      canvas.toBlob(
        (blob) => {
          if (!blob) { reject(new Error('Canvas encode failed')); return }
          if (blob.size > MAX_BYTES) {
            // If still too large, re-encode as JPEG with lower quality
            canvas.toBlob(
              (b2) => {
                if (!b2) { reject(new Error('Canvas encode failed')); return }
                b2.arrayBuffer().then((buf) => resolve(arrayBufferToBase64(buf)))
              },
              'image/jpeg',
              0.75
            )
          } else {
            blob.arrayBuffer().then((buf) => resolve(arrayBufferToBase64(buf)))
          }
        },
        outputType,
        quality
      )
    }

    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Image load failed')) }
    img.src = url
  })
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  let binary  = ''
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}
