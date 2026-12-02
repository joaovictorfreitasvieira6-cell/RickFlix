/** Uploaded images are stored as base64 data URLs of these raster types only (no SVG, no HTML). */
const UPLOADED_IMAGE = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/

/**
 * True when an image address is safe to render: an uploaded raster image, an https address, or plain http
 * only for localhost during development. Anything else (javascript:, other data: types, malformed URLs) is refused.
 */
export function isSafeImageUrl(value: string): boolean {
  if (UPLOADED_IMAGE.test(value)) return true
  let url: URL
  try {
    url = new URL(value)
  } catch {
    return false
  }
  if (url.protocol === 'https:') return true
  return url.protocol === 'http:' && (url.hostname === 'localhost' || url.hostname === '127.0.0.1')
}
