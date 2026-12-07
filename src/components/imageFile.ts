import { isImageFile } from '../domain/profile'

/**
 * Reads an image file, scales it so its longest side is at most maxSide, and returns it as a JPEG data URL.
 * Scaling keeps the saved catalog small enough for the browser's local storage.
 */
export function readImageAsDataUrl(file: File, maxSide: number, quality = 0.85): Promise<string> {
  if (!isImageFile(file)) return Promise.reject(new Error('Escolha um arquivo de imagem (PNG, JPG, WebP ou GIF).'))
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo.'))
    reader.onload = () => {
      const image = new Image()
      image.onerror = () => reject(new Error('Não foi possível abrir esta imagem.'))
      image.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(image.width, image.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(image.width * scale))
        canvas.height = Math.max(1, Math.round(image.height * scale))
        const context = canvas.getContext('2d')
        if (!context) {
          reject(new Error('Este navegador não consegue processar a imagem.'))
          return
        }
        context.fillStyle = '#000'
        context.fillRect(0, 0, canvas.width, canvas.height)
        context.drawImage(image, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', quality))
      }
      image.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}
