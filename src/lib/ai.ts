export type TextPart = { type: 'text'; text: string }
export type ImagePart = { type: 'image_url'; image_url: { url: string; detail?: string } }
export type ContentPart = string | Array<TextPart | ImagePart>

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: ContentPart
}

export type ModelKind = 'text' | 'vision'

/** 部署基址（与 Vite `base` 一致），用于拼 API 路径 */
export function appBase(): string {
  const raw = import.meta.env.BASE_URL || '/'
  return raw.endsWith('/') ? raw.slice(0, -1) : raw
}

/** 后台 chat 接口绝对路径（含可配置基址） */
export function chatApiUrl(): string {
  return `${appBase()}/api/chat`
}

export function healthApiUrl(): string {
  return `${appBase()}/api/health`
}

/** 从模型输出中抠出 JSON（容忍 ```json 代码块和前后多余文字） */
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
    return content
      .map((p) => (typeof p === 'string' ? p : ((p as { text?: string })?.text ?? '')))
      .join('')
  }
  return ''
}

/**
 * 经本站 Node 后台调用模型（文本 / 图片）。
 * 模型端点与 Key 由部署者在后台配置，浏览器不再持有凭据。
 */
export async function callAI(
  messages: ChatMessage[],
  model: ModelKind = 'text',
  temperature = 0.7
): Promise<string> {
  const url = chatApiUrl()

  let res: Response
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages, temperature, vision: model === 'vision' }),
    })
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    throw new Error(`网络请求失败：${msg}。请确认后台已启动且地址可达。`, { cause: err })
  }

  const rawText = await res.text()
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
    const msg = data.error?.message || data.message || rawText.slice(0, 200)
    throw new Error(`接口报错（HTTP ${res.status}）：${msg}`)
  }

  const content = normalizeContent(data.choices?.[0]?.message?.content)
  if (!content) throw new Error('接口返回内容为空，请检查后台模型配置与权限。')
  return content
}
