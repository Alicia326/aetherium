import { appBase } from './base'
import { currentLessonStudent, onLessonStudentChange, refreshLessonStudent, requestLessonLogin } from './identity'
import { REAGENTS } from '../data/labReactions'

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
 * 走后台模型拿一个 JSON 回答（双通道）：
 * rdfz.ai 上走平台代管模型（需学生登录）；自部署站点走 config.json / 环境变量配置的 Key。
 * 后台未配置模型或请求失败时返回 null（调用方自行静默回退）。
 */
async function askModelJSON(system: string, user: string, temperature: number): Promise<unknown | null> {
  try {
    let content: string | null = null
    if (currentLessonStudent()) {
      content = await callAI(
        [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
        'text',
        temperature
      )
    } else {
      const res = await fetch(chatApiUrl(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: user },
          ],
          temperature,
        }),
      })
      if (!res.ok) return null
      const data = JSON.parse(await res.text()) as {
        choices?: Array<{ message?: { content?: unknown } }>
      }
      content = normalizeContent(data.choices?.[0]?.message?.content) || null
    }
    if (!content) return null
    return extractJSON(content)
  } catch {
    return null
  }
}

/**
 * 预设反应库查不到时，问后台模型判定两种/多种试剂是否反应。
 * rdfz.ai 上走平台代管模型（需学生登录）；自部署站点走 config.json / 环境变量配置的 Key。
 * 后台未配置模型或请求失败时返回 null（前端静默回退到"未见明显现象"）。
 */
export async function judgeReactionLab(reagentNames: string[], condition?: string): Promise<LabJudgement | null> {
  if (!reagentNames.length) return null
  const user = '试剂：' + reagentNames.join('、') + (condition ? '；条件：' + condition : '')
  const parsed = (await askModelJSON(LAB_JUDGE_SYSTEM, user, 0.2)) as LabJudgement | null
  if (!parsed || typeof parsed.reaction !== 'boolean') return null
  return parsed
}

/** 自定义输入的试剂识别：把用户输入（俗名/别名/简称/化学式/商品名，如「小苏打」）匹配到试剂库试剂，返回试剂名。失败返回 null。 */
export async function matchReagentByAI(input: string): Promise<string | null> {
  const list = REAGENTS.map((r) => `${r.name}（${r.formula}）`).join('、')
  const parsed = (await askModelJSON(
    '你是化学试剂识别助手。用户会给出一个试剂名称（可能是俗名、别名、简称、化学式、商品名或错别字），请从候选试剂列表中找出它最可能指代的一种试剂。严格只输出一个 JSON 对象，不要解释：{"match":"候选列表中的试剂名"} 或 {"match":null}。没有合适的就输出 {"match":null}，不要猜。',
    `候选试剂列表：${list}\n用户输入：${input}`,
    0.1
  )) as { match?: string | null } | null
  if (!parsed || typeof parsed.match !== 'string' || !parsed.match) return null
  return parsed.match
}

/* ───────── 较难板块：AI 按北京高考要求出题 ───────── */

export interface HardExamBlank {
  /** 小问序号，如 "(1)"、"①" */
  label: string
  /** 标准答案（含必要的化学用语与方程式） */
  answer: string
}

export interface HardExamQuestion {
  type: 'choice' | 'blank'
  /** 题型名，如「无机框图推断」「工业流程」「物质推测」「实验综合」 */
  typeName: string
  stem: string
  /** choice 题选项 */
  options?: string[]
  /** choice 题正确选项下标 0~3 */
  answerIndex?: number
  /** blank 题小问 */
  blanks?: HardExamBlank[]
  /** 解析 / 参考答案与思路 */
  explanation: string
  knowledge_points: string[]
}

const HARD_EXAM_SYSTEM = `你是北京高考化学命题专家，按北京高考最新要求（课程标准学业质量水平、真实情境、证据推理与模型认知、科学探究与创新意识等核心素养）命制一道有思维深度的化学题。
题型从以下几类中轮换命制：无机框图推断（用 A、B、C…与「A —X→ B」文字箭头给出转化关系）、物质推测题（结合性质与实验现象推断未知物）、结合工业实际生产的题（硫酸工业、合成氨、氯碱工业、侯氏制碱、冶金、海水提溴镁等真实流程）、实验综合填空题。
要求：① 题干自洽、条件充分、答案标准明确；② 有一定思维深度（多步转化、条件限定推断、定性+定量结合均可）；③ 纯文本呈现，不使用图片；④ 小问用 (1)(2)(3) 或 ①②③。
严格只输出一个 JSON 对象，不要任何解释文字、不要 markdown 代码块，两种格式：
选择题：{"type":"choice","typeName":"题型名","stem":"题干","options":["选项A内容","选项B内容","选项C内容","选项D内容"],"answerIndex":0,"explanation":"逐项解析与解题思路","knowledge_points":["知识点1","知识点2"]}
填空/推断题：{"type":"blank","typeName":"题型名","stem":"题干（含分小问）","blanks":[{"label":"(1)","answer":"该空标准答案，含化学用语与方程式"}],"explanation":"完整参考答案与解题思路","knowledge_points":["知识点1","知识点2"]}
填空题 blanks 数量 2～4 个；answerIndex 为正确选项下标 0~3；不虚构具体年份的试卷来源。`

/** AI 按北京高考要求生成一道较难题（choice=选择题可自动判分，blank=填空/推断题点按显示答案）。失败返回 null。 */
export async function generateHardExamQuestion(topic?: string): Promise<HardExamQuestion | null> {
  const t = topic?.trim()
  const user = t
    ? `请围绕学习主题「${t}」命制一道题，难度对标北京高考中档偏难题。`
    : '请命制一道题，难度对标北京高考中档偏难题。'
  const parsed = (await askModelJSON(HARD_EXAM_SYSTEM, user, 0.7)) as HardExamQuestion | null
  if (!parsed || !parsed.stem || (parsed.type !== 'choice' && parsed.type !== 'blank')) return null
  if (parsed.type === 'choice') {
    if (!Array.isArray(parsed.options) || parsed.options.length < 2) return null
    if (typeof parsed.answerIndex !== 'number' || parsed.answerIndex < 0 || parsed.answerIndex >= parsed.options.length) {
      return null
    }
  } else {
    if (!Array.isArray(parsed.blanks) || parsed.blanks.length === 0) return null
    parsed.blanks = parsed.blanks.filter((b) => b && b.label && b.answer)
    if (parsed.blanks.length === 0) return null
  }
  return {
    ...parsed,
    typeName: parsed.typeName || (parsed.type === 'choice' ? '高考选择题' : '填空推断题'),
    explanation: parsed.explanation || '暂无解析。',
    knowledge_points: Array.isArray(parsed.knowledge_points) ? parsed.knowledge_points : [],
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
