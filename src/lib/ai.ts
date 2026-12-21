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

export interface LabJudgement {
  reaction: boolean
  name?: string
  phenomenon?: string
  equation?: string | null
  gas?: string | null
  solutionColor?: string | null
  precipitate?: { color: string; name: string } | null
}

const LAB_JUDGE_SYSTEM = `你是高中化学虚拟实验台的判定引擎。给出混合的试剂列表和反应条件（未注明则为常温：25℃、不加热、不光照、不通电），判断它们在高中化学知识范围内是否真实发生化学反应。
严格只输出一个 JSON 对象，不要任何解释文字、不要 markdown 代码块，格式：
{"reaction": true, "name": "反应名（如：复分解反应、置换反应、中和反应）", "phenomenon": "不超过60字的现象描述，必须写清固体溶解、气体放出、沉淀生成和颜色变化（如：铜片溶解，溶液由棕黄色变为蓝绿色）", "equation": "按高考评分标准书写的配平化学方程式：气体标↑、沉淀标↓、注明 Δ/点燃/催化剂等条件；离子反应可用离子方程式（无反应则为 null）", "gas": "h2|o2|co2|cl2|nh3|so2|no2 之一（无气体则为 null）", "solutionColor": "#RRGGBB（反应后溶液颜色，无则 null）", "precipitate": {"color": "#RRGGBB", "name": "如：白色沉淀 CaCO₃"}（无沉淀则为 null）}
不发生反应时输出：{"reaction": false, "phenomenon": "简短说明为什么不反应（如：二者不反应/需加热/均未溶解）"}
判定依据：优先复分解（生成沉淀/气体/弱电解质）、置换（金属活动性顺序）、氧化还原等高中常见规律；颜色必须准确（Cu²⁺ 蓝色/蓝绿色、Fe²⁺ 浅绿色、Fe³⁺ 棕黄色、I₂ 水溶液棕黄色、Br₂ 水溶液橙色等）；不确定的组合按不反应处理。`

/**
 * 预设反应库查不到时，问后台模型判定两种/多种试剂是否反应。
 * rdfz.ai 上走平台代管模型（需学生登录）；自部署站点走 config.json / 环境变量配置的 Key。
 * 后台未配置模型或请求失败时返回 null（前端静默回退到"未见明显现象"）。
 */
export async function judgeReactionLab(reagentNames: string[], condition?: string): Promise<LabJudgement | null> {
  if (!reagentNames.length) return null
  const user = '试剂：' + reagentNames.join('、') + (condition ? '；条件：' + condition : '')
  try {
    const usePlatform = Boolean(currentLessonStudent())
    let content: string | null = null
    if (usePlatform) {
      const raw = await callAI(
        [
          { role: 'system', content: LAB_JUDGE_SYSTEM },
          { role: 'user', content: user },
        ],
        'text',
        0.2
      )
      content = raw
    } else {
      const res = await fetch(chatApiUrl(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            { role: 'system', content: LAB_JUDGE_SYSTEM },
            { role: 'user', content: user },
          ],
          temperature: 0.2,
        }),
      })
      if (!res.ok) return null
      const data = JSON.parse(await res.text()) as {
        choices?: Array<{ message?: { content?: unknown } }>
      }
      content = normalizeContent(data.choices?.[0]?.message?.content) || null
    }
    if (!content) return null
    const parsed = extractJSON(content) as LabJudgement | null
    if (!parsed || typeof parsed.reaction !== 'boolean') return null
    return parsed
  } catch {
    return null
  }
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
