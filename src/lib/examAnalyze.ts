import { z } from 'zod'
import { callAI } from '@/lib/ai'
import { parseAIJSON } from '@/lib/schemas'
import type { ExamQuestion } from '@/data/examQuestions'

export interface ExamAnalysis {
  explain: string
  knowledge_points: string[]
}

const EXAM_ANALYZE_SYSTEM = `你是资深化学老师。学生刚做完一道选择题，请给出详细解析，并标出本题考查的知识点。

必须遵守：
1. explain：详细解析（可用换行分段）。先点明正确选项及理由，再逐条说明其他选项为何对/错（若题干含①②③…类判断项，按序号分析）；指出关键易错点。
2. knowledge_points：3~6 个具体知识点短语，要具体到物质、反应或规律（如「氯气的物理性质」「氯气与碱反应解毒」「有毒气体泄漏疏散原则」），不要写「认真审题」这类空话。
3. 只输出 JSON，不要任何多余文字：
{"explain":"","knowledge_points":["",""]}`

const examAnalyzeSchema = z.object({
  explain: z.string().catch(''),
  knowledge_points: z.array(z.string()).catch([]),
})

const cache = new Map<string, ExamAnalysis>()

const LETTERS = ['A', 'B', 'C', 'D'] as const

/** 答题后调用：详细解析 + 知识点列表（按题 id 缓存） */
export async function analyzeExamQuestion(q: ExamQuestion): Promise<ExamAnalysis | null> {
  const cached = cache.get(q.id)
  if (cached) return cached

  const optionsText = q.options.map((o, i) => `${LETTERS[i]}. ${o}`).join('\n')
  const hint = q.explain?.trim() ? `\n（题库原有简短解析可供参考：${q.explain.trim()}）` : ''
  const user = [
    `题目：${q.stem}`,
    `选项：\n${optionsText}`,
    `正确答案：${LETTERS[q.answer]}`,
    hint,
  ]
    .filter(Boolean)
    .join('\n')

  const raw = await callAI(
    [
      { role: 'system', content: EXAM_ANALYZE_SYSTEM },
      { role: 'user', content: user },
    ],
    'text',
    0.3
  )
  const parsed = parseAIJSON(raw, examAnalyzeSchema)
  if (!parsed.ok || !parsed.data.explain.trim()) return null

  const result: ExamAnalysis = {
    explain: parsed.data.explain.trim(),
    knowledge_points: parsed.data.knowledge_points
      .map((k) => k.trim())
      .filter(Boolean)
      .slice(0, 8),
  }
  cache.set(q.id, result)
  return result
}
