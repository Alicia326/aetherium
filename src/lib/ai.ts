import { appBase } from './base'
import { currentLessonStudent, onLessonStudentChange, refreshLessonStudent, requestLessonLogin } from './identity'

export { appBase } from './base'
export type TextPart = { type: 'text'; text: string }
export type ImagePart = { type: 'image_url'; image_url: { url: string; detail?: string } }
export type ContentPart = string | Array<TextPart | ImagePart>

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: ContentPart
}

export type ModelKind = 'text' | 'vision'

export function chatApiUrl(): string {
  return `${appBase()}/api/chat`
}

export function healthApiUrl(): string {
  return `${appBase()}/api/health`
}

export function extractJSON(raw: string | null | undefined): unknown | null {
  if (!raw) return null
  let s = String(raw).trim()
  const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fence) s = fence[1].trim()
  const start = s.indexOf('{')
  const end = s.lastIndexOf('}')
  if (start >= 0 && end > start) s = s.slice(start, end + 1)
  try {
    return JSON.parse(s) as unknown
  } catch {
    return null
  }
}

function normalizeContent(content: unknown): string {
  if (typeof content === 'string') return content
  if (Array.isArray(content)) {
    return content.map((part) => {
      if (typeof part === 'string') return part
      if (part && typeof part === 'object' && 'text' in part && typeof part.text === 'string') return part.text
      return ''
    }).join('')
  }
  return ''
}

/** 保留原调用签名；模型及采样参数由平台选择。 */
export async function callAI(
  messages: ChatMessage[],
  model: ModelKind = 'text',
  temperature = 0.7
): Promise<string> {
  void model
  void temperature
  if (!currentLessonStudent()) {
    await refreshLessonStudent()
    if (!currentLessonStudent()) {
      requestLessonLogin()
      throw new Error('请先完成学生登录，再次点击原操作继续；本机草稿不会自动认领。')
    }
  }

  const controller = new AbortController()
  const unsubscribe = onLessonStudentChange(() => controller.abort())
  try {
    const res = await fetch(chatApiUrl(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages }),
      signal: controller.signal,
    })
    const rawText = await res.text()
    controller.signal.throwIfAborted()
    let data: {
      error?: { message?: string }
      message?: string
      choices?: Array<{ message?: { content?: unknown } }>
    }
    try {
      data = JSON.parse(rawText)
    } catch {
      throw new Error(`接口返回不是 JSON（HTTP ${res.status}）：${rawText.slice(0, 200)}`)
    }
    if (!res.ok) {
      if (res.status === 401) {
        await refreshLessonStudent()
        controller.signal.throwIfAborted()
      }
      throw new Error(`接口报错（HTTP ${res.status}）：${data.error?.message || data.message || rawText.slice(0, 200)}`)
    }
    const content = normalizeContent(data.choices?.[0]?.message?.content)
    if (!content) throw new Error('平台模型返回内容为空，请稍后重试。')
    return content
  } catch (error) {
    if (controller.signal.aborted)
      throw new Error('身份已变化，已取消原模型请求，请重新操作。', { cause: error })
    throw error
  } finally {
    unsubscribe()
  }
}
