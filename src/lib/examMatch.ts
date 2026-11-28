import { z } from 'zod'
import { callAI } from '@/lib/ai'
import { parseAIJSON } from '@/lib/schemas'
import type { ExamQuestion } from '@/data/examQuestions'
import type { AIConfig } from '@/types'

const matchSchema = z.object({ ids: z.array(z.string()) })

/* ---------- 本地关键词匹配（即时、零 token） ---------- */

/** 允许作为短关键词的常用单字（元素名 + 水） */
const SINGLE_CHARS = '氢氦锂铍硼碳氮氧氟钠镁铝硅磷硫氯钾钙铁铜锌银碘汞铅金锰钡水'

/** 通用后缀词，生成关键词时剔除 */
const GENERIC_SUFFIX =
  /(的性质|的检验|的制取|的制备|的用途|的鉴别|的收集|的区别|的转化|的应用|的组成|的结构|的探究|的探索|的复习|定律|定理|元素|单质|化合物|初步|简介|概述|复习|专题|知识|探究)/g

/** 不能单独作为关键词的通用词（避免「性质」「组成」这类词污染匹配） */
const GENERIC_WORDS = new Set([
  '性质', '组成', '检验', '制取', '制备', '用途', '鉴别', '收集', '区别', '转化',
  '应用', '复习', '专题', '知识', '探究', '方法', '现象', '计算', '方程式', '实验',
  '简介', '概述', '原理', '条件', '定义', '概念',
])

export interface LocalMatchResult {
  /** 实际用于匹配的关键词 */
  keyword: string
  questions: ExamQuestion[]
}

function haystack(q: ExamQuestion): string {
  return (q.stem + q.options.join('')).toLowerCase()
}

/** 按阈值收集命中关键词的并集；返回 null 表示没有一个关键词达标 */
function collectByThreshold(
  pool: ExamQuestion[],
  keywords: string[],
  minHits: number
): { keyword: string; ids: Set<string> } | null {
  let primary: string | null = null
  const ids = new Set<string>()
  // 命中超过题库 35% 的关键词视为泛词（如「水」「反应」），跳过
  const cap = Math.floor(pool.length * 0.35)
  for (const k of keywords) {
    const hits = pool.filter((q) => haystack(q).includes(k))
    if (hits.length >= minHits && hits.length <= cap) {
      if (!primary) primary = k
      for (const h of hits) ids.add(h.id)
    }
  }
  return primary ? { keyword: primary, ids } : null
}

/**
 * 本地关键词匹配：从专题中提取关键词，在题干与选项里直接检索。
 * 立即返回结果（无需调用大模型）；没匹配到返回 null。
 */
export function localMatchQuestions(topic: string, pool: ExamQuestion[]): LocalMatchResult | null {
  const t = topic.trim()
  if (!t || pool.length === 0) return null

  // 生成候选关键词：完整专题 → 分段（剔除通用词与通用后缀）
  const candidates = new Set<string>()
  const add = (k: string) => {
    const k2 = k.trim().toLowerCase()
    if (!k2 || GENERIC_WORDS.has(k2)) return
    if (k2.length >= 2 || SINGLE_CHARS.includes(k2)) candidates.add(k2)
  }
  add(t)
  for (const seg of t.split(/[的与和及、，,。；;\s]+/)) {
    if (!seg) continue
    add(seg)
    add(seg.replace(GENERIC_SUFFIX, ''))
  }

  // 越具体的关键词越优先
  const ordered = [...candidates].sort((a, b) => b.length - a.length)
  const longWords = ordered.filter((k) => k.length >= 2)
  const singleChars = ordered.filter((k) => k.length === 1 && SINGLE_CHARS.includes(k))

  // 第一轮：关键词至少命中 3 道（并集，长词优先）
  let hit = collectByThreshold(pool, ordered, 3)
  // 第二轮：双字以上词命中 1 道即可
  if (!hit) hit = collectByThreshold(pool, longWords, 1)
  // 第三轮：单字（元素名/水）兜底
  if (!hit) hit = collectByThreshold(pool, singleChars, 1)
  if (!hit) return null

  return {
    keyword: hit.keyword,
    questions: pool.filter((q) => hit.ids.has(q.id)),
  }
}

/* ---------- 大模型匹配（本地没匹配到时的兜底） ---------- */

/** 专题 → 匹配题 id 的缓存（本次页面会话内有效） */
const cache = new Map<string, string[]>()

function filterByIds(pool: ExamQuestion[], ids: string[]): ExamQuestion[] {
  const set = new Set(ids)
  return pool.filter((q) => set.has(q.id))
}

/**
 * 用大模型从题库中挑出与学习专题直接相关的真题。
 * 返回匹配到的题目；若专题为空或调用失败返回 null（调用方回退全库随机）。
 */
export async function matchExamQuestions(
  config: AIConfig,
  topic: string,
  pool: ExamQuestion[]
): Promise<ExamQuestion[] | null> {
  const key = topic.trim()
  if (!key || pool.length === 0) return null

  const cached = cache.get(key)
  if (cached) return filterByIds(pool, cached)

  // 题干截取 42 字参与匹配，控制 token 用量
  const list = pool
    .map((q) => `${q.id}|${q.stem.replace(/\s+/g, ' ').slice(0, 42)}`)
    .join('\n')
  const messages = [
    {
      role: 'system' as const,
      content:
        '你是一名化学老师。用户给出一个化学学习专题，题库列表每行格式为「id|题干截取」。' +
        '请挑选出所有考查内容与该专题直接相关的题目 id（题干中被截断的部分按其可见内容判断，宁可少选不要错选）。' +
        '若没有任何相关题目，返回空数组。只输出 JSON，格式：{"ids": ["...", "..."]}',
    },
    { role: 'user' as const, content: `专题：${key}\n\n题库列表：\n${list}` },
  ]

  const raw = await callAI(config, messages, config.textModel, 0.2)
  const parsed = parseAIJSON(raw, matchSchema)
  if (!parsed.ok) return null

  const ids = parsed.data.ids.filter((id) => typeof id === 'string')
  cache.set(key, ids)
  return filterByIds(pool, ids)
}
