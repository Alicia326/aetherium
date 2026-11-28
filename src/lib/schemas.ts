import { z } from 'zod'
import { extractJSON } from '@/lib/ai'

/** 任何解析失败都回退为空字符串（模型偶尔缺字段不该让整个报告崩掉） */
const str = z.string().catch('')
const strArr = z.array(z.string()).catch([])

export const errorCauseSchema = z
  .object({
    point: str,
    learn_topic: str,
    cause_type: str,
    stage: str,
    why_wrong: str,
    correct: str,
    analogy: str,
  })
  .catch({ point: '', learn_topic: '', cause_type: '', stage: '', why_wrong: '', correct: '', analogy: '' })

export const easyMistakeSchema = z
  .object({ point: str, why_wrong: str, correct: str })
  .catch({ point: '', why_wrong: '', correct: '' })

export const diagnosisSchema = z.object({
  summary: str,
  question_type: str,
  type_structure: str,
  knowledge_points: strArr,
  error_causes: z.array(errorCauseSchema).catch([]),
  advice: str,
})

export const guide1Schema = z.object({
  intro: str,
  anchor: str,
  questions: strArr,
  hint: str,
})

export const guide2Schema = z.object({
  evaluation: str,
  analysis: str,
  easy_mistakes: z.array(easyMistakeSchema).catch([]),
  analogy_summary: str,
  follow_up: str,
})

export const summarySchema = z.object({
  overview: str,
  key_points: strArr,
  easy_mistakes: strArr,
  next_steps: str,
})

export type ParseResult<T> = { ok: true; data: T } | { ok: false }

/** 抠 JSON → zod 校验，一步到位 */
export function parseAIJSON<T>(raw: string, schema: z.ZodType<T>): ParseResult<T> {
  const json = extractJSON(raw)
  if (json === null || typeof json !== 'object') return { ok: false }
  const result = schema.safeParse(json)
  return result.success ? { ok: true, data: result.data } : { ok: false }
}
