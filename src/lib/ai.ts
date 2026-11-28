import type { AIConfig } from '@/types'

export type TextPart = { type: 'text'; text: string }
export type ImagePart = { type: 'image_url'; image_url: { url: string; detail?: string } }
export type ContentPart = string | Array<TextPart | ImagePart>

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: ContentPart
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
 * 调用任意 OpenAI 兼容的 chat/completions 接口（浏览器直连）。
 * 失败时抛出带可读信息的 Error。
 */
export async function callAI(
  config: AIConfig,
  messages: ChatMessage[],
  model: string,
  temperature = 0.7
): Promise<string> {
  if (!config.baseURL) throw new Error('请先填写接口地址 Base URL')
  if (!model) throw new Error('请先填写模型名称')

  const url = config.baseURL.replace(/\/+$/, '') + '/chat/completions'

  let res: Response
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + config.apiKey,
      },
      body: JSON.stringify({ model, messages, temperature, stream: false }),
    })
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    throw new Error(
      `网络请求失败：${msg}。若浏览器直连被拦截（CORS），请换用支持跨域的接口或使用本地代理。`,
      { cause: err }
    )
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
  if (!content) throw new Error('接口返回内容为空，请检查模型名称与权限。')
  return content
}
