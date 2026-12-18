/** 圈号序号（①–⑳ 与实心①–⑩） */
const CIRCLED_RE = /[①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳❶❷❸❹❺❻❼❽❾❿]/
const CIRCLED_SPLIT = /(?=[①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳❶❷❸❹❺❻❼❽❾❿])/
const STARTS_CIRCLED = /^[①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳❶❷❸❹❺❻❼❽❾❿]/

/**
 * 把题干拆成「引导语 + 各条圈号项 + 尾句」。
 * 例如「已知反应：①… ②… ③…，下列……」→
 * lead=已知反应： / items=三条反应各占一行 / tail=下列……
 */
export function splitExamStem(stem: string): { lead: string; items: string[]; tail: string } {
  const raw = String(stem || '').replace(/\s+/g, ' ').trim()
  if (!raw || !CIRCLED_RE.test(raw)) return { lead: raw, items: [], tail: '' }

  // 在每个圈号前切开 → ①②③ 各自成段
  let parts = raw
    .split(CIRCLED_SPLIT)
    .map((p) => p.trim())
    .filter(Boolean)

  if (parts.length <= 1) {
    parts = raw
      .replace(CIRCLED_RE, (ch) => `\n${ch}`)
      .split('\n')
      .map((p) => p.trim())
      .filter(Boolean)
  }
  if (parts.length <= 1) return { lead: raw, items: [], tail: '' }

  let lead = ''
  let items: string[]
  if (STARTS_CIRCLED.test(parts[0])) {
    items = parts
  } else {
    lead = parts[0]
    items = parts.slice(1).filter((p) => STARTS_CIRCLED.test(p))
    // 若中间夹了非圈号碎片，并回 lead/忽略
    if (items.length === 0) {
      items = parts.slice(1)
    }
  }

  let tail = ''
  if (items.length > 0) {
    const last = items[items.length - 1]
    const peeled = last.match(
      /^([①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳❶❷❸❹❺❻❼❽❾❿].*?)[，,]?\s*((?:下列|关于|则|由此|据此|可判断|正确的是|不正确的是).+)$/
    )
    if (peeled) {
      items = [...items.slice(0, -1), peeled[1].trim()]
      tail = peeled[2].trim()
    }
  }

  items = items.filter(Boolean)
  if (items.length === 0) {
    return { lead: [lead, tail].filter(Boolean).join(' '), items: [], tail: '' }
  }
  return { lead, items, tail }
}
