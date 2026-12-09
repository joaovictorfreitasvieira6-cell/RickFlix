/** Uploaded images are stored as base64 data URLs of these raster types only (no SVG, no HTML). */
const UPLOADED_IMAGE = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/

/** Largest uploaded image, counted as the whole data URL text (512 KB). Keeps the local catalog within browser storage. */
export const MAX_UPLOADED_IMAGE_LENGTH = 512 * 1024

/** Longest cover address typed as a link. Long addresses are rarely real image links. */
export const MAX_COVER_URL_LENGTH = 2048

/**
 * Returns the reason a cover cannot be used, in Portuguese, or null when it is safe to show.
 * Uploaded raster images and https addresses are accepted. Plain http is accepted only when allowLocalHttp is true
 * (development, on localhost). Everything else is refused.
 */
export function coverProblem(value: string, allowLocalHttp: boolean): string | null {
  if (value.startsWith('data:')) {
    if (!UPLOADED_IMAGE.test(value)) return 'A imagem enviada precisa ser PNG, JPG, WebP ou GIF.'
    if (value.length > MAX_UPLOADED_IMAGE_LENGTH)
      return 'A imagem enviada é grande demais (máximo 512 KB). Use uma imagem menor.'
    return null
  }
  if (value.length > MAX_COVER_URL_LENGTH)
    return `O endereço da capa é longo demais (máximo ${MAX_COVER_URL_LENGTH} caracteres).`
  let url: URL
  try {
    url = new URL(value)
  } catch {
    return 'A capa deve ser uma imagem enviada ou um endereço https://.'
  }
  if (url.protocol === 'https:') return null
  if (allowLocalHttp && url.protocol === 'http:' && (url.hostname === 'localhost' || url.hostname === '127.0.0.1'))
    return null
  return 'A capa deve ser uma imagem enviada ou um endereço https://.'
}

/** True when an image address is safe to render. See coverProblem for the rules. */
export function isSafeImageUrl(value: string, allowLocalHttp = false): boolean {
  return coverProblem(value, allowLocalHttp) === null
}
