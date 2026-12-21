const DEFAULT_MAX_EDGE = 1600
const DEFAULT_QUALITY = 0.85
const TARGET_MAX_DATA_URL_LENGTH = Math.floor(2.4 * 1024 * 1024)
const UNSUPPORTED_IMAGE_ERROR = '图片无法解码或格式不受支持，请尝试截图或转换为 JPG/PNG 后再上传'

interface CompressionAttempt {
  maxEdge: number
  quality: number
}

const COMPRESSION_ATTEMPTS: CompressionAttempt[] = [
  { maxEdge: DEFAULT_MAX_EDGE, quality: DEFAULT_QUALITY },
  { maxEdge: DEFAULT_MAX_EDGE, quality: 0.72 },
  { maxEdge: 1280, quality: 0.72 },
  { maxEdge: 1280, quality: 0.6 },
]

interface DecodedImage {
  width: number
  height: number
  draw: (ctx: CanvasRenderingContext2D, width: number, height: number) => void
  dispose: () => void
}

function loadImageElement(file: File): Promise<DecodedImage> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      resolve({
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
        dispose: () => URL.revokeObjectURL(objectUrl),
      })
    }
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error(UNSUPPORTED_IMAGE_ERROR))
    }
    img.src = objectUrl
  })
}

async function decodeImage(file: File): Promise<DecodedImage> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file)
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
        dispose: () => bitmap.close(),
      }
    } catch {
      // Fall back to <img> decoding for browsers with partial createImageBitmap support
    }
  }
  return loadImageElement(file)
}

function renderToJpegDataUrl(source: DecodedImage, maxEdge: number, quality: number): string {
  const longest = Math.max(source.width, source.height)
  const scale = longest > maxEdge ? maxEdge / longest : 1
  const targetWidth = Math.max(1, Math.round(source.width * scale))
  const targetHeight = Math.max(1, Math.round(source.height * scale))

  const canvas = document.createElement('canvas')
  canvas.width = targetWidth
  canvas.height = targetHeight
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error(UNSUPPORTED_IMAGE_ERROR)
  }

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, targetWidth, targetHeight)
  source.draw(ctx, targetWidth, targetHeight)
  return canvas.toDataURL('image/jpeg', quality)
}

/**
 * 在浏览器端将上传图片等比缩放并转码为 JPEG data URL，
 * 既减小手机上传流量与本地历史记录占用，也避免超过后台 4 MB 请求体上限。
 */
export async function compressImageFile(file: File): Promise<string> {
  let decoded: DecodedImage
  try {
    decoded = await decodeImage(file)
  } catch {
    throw new Error(UNSUPPORTED_IMAGE_ERROR)
  }

  try {
    if (!decoded.width || !decoded.height) {
      throw new Error(UNSUPPORTED_IMAGE_ERROR)
    }

    let lastDataUrl = ''
    for (const attempt of COMPRESSION_ATTEMPTS) {
      lastDataUrl = renderToJpegDataUrl(decoded, attempt.maxEdge, attempt.quality)
      if (lastDataUrl.length <= TARGET_MAX_DATA_URL_LENGTH) {
        return lastDataUrl
      }
    }
    return lastDataUrl
  } catch (err) {
    if (err instanceof Error && err.message === UNSUPPORTED_IMAGE_ERROR) {
      throw err
    }
    throw new Error(UNSUPPORTED_IMAGE_ERROR, { cause: err })
  } finally {
    decoded.dispose()
  }
}
