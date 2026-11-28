/* 人教版教材章节（严格按课本顺序） */

export type BookId = 'junior' | 'b1' | 'b2' | 'x1' | 'x2' | 'x3'

export interface Chapter {
  title: string
  hint: string
  keywords: string[]
}

export const TEXTBOOKS: Record<BookId, { label: string; chapters: Chapter[] }> = {
  junior: {
    label: '初中·人教版',
    chapters: [
      { title: '九上 第一单元 走进化学世界', hint: '物质的变化与性质、化学实验', keywords: ['走进化学世界', '物质的变化', '物理变化', '化学性质', '化学实验', '实验室'] },
      { title: '九上 第二单元 我们周围的空气', hint: '空气、氧气、制取氧气', keywords: ['空气', '氧气', '氮氧化物', '制取氧气'] },
      { title: '九上 第三单元 物质构成的奥秘', hint: '分子和原子、原子结构、元素', keywords: ['分子', '原子', '元素', '离子', '构成物质'] },
      { title: '九上 第四单元 自然界的水', hint: '水的净化、水的组成、化学式与化合价', keywords: ['水', '化学式', '化合价', '硬水'] },
      { title: '九上 第五单元 化学方程式', hint: '质量守恒定律、方程式的书写与计算', keywords: ['化学方程式', '质量守恒', '配平'] },
      { title: '九上 第六单元 碳和碳的氧化物', hint: '金刚石石墨、二氧化碳与一氧化碳', keywords: ['碳', '二氧化碳', '一氧化碳', '金刚石', '石墨', '碳酸'] },
      { title: '九上 第七单元 燃料及其利用', hint: '燃烧与灭火、燃料利用', keywords: ['燃烧', '灭火', '燃料', '化石燃料'] },
      { title: '九下 第八单元 金属和金属材料', hint: '金属材料、金属的化学性质', keywords: ['金属', '合金', '金属材料', '置换反应'] },
      { title: '九下 第九单元 溶液', hint: '溶液的形成、溶解度、溶质质量分数', keywords: ['溶液', '溶解度', '溶质', '溶剂'] },
      { title: '九下 第十单元 酸和碱', hint: '常见的酸碱、中和反应、pH', keywords: ['酸', '碱', '中和', 'pH', '指示剂'] },
      { title: '九下 第十一单元 盐 化肥', hint: '常见的盐、复分解反应、化肥', keywords: ['盐', '化肥', '复分解', '碳酸盐'] },
      { title: '九下 第十二单元 化学与生活', hint: '营养物质、元素与健康、有机合成材料', keywords: ['营养物质', '维生素', '合成材料', '塑料', '蛋白质'] },
    ],
  },
  b1: {
    label: '高中·必修第一册',
    chapters: [
      { title: '第一章 物质及其变化', hint: '物质的分类及转化、离子反应、氧化还原反应', keywords: ['物质分类', '分类', '转化', '离子反应', '氧化还原', '胶体', '分散系'] },
      { title: '第二章 海水中的重要元素——钠和氯', hint: '钠及其化合物、氯及其化合物、物质的量', keywords: ['钠', '氯', '物质的量', '摩尔', '焰色', '过氧化钠', '氯气', 'NaCl'] },
      { title: '第三章 铁 金属材料', hint: '铁及其化合物、金属材料', keywords: ['铁', '亚铁', '合金', '金属材料', '铝'] },
      { title: '第四章 物质结构 元素周期律', hint: '原子结构、元素周期律、化学键', keywords: ['元素周期', '周期律', '原子结构', '化学键', '离子键', '共价键'] },
    ],
  },
  b2: {
    label: '高中·必修第二册',
    chapters: [
      { title: '第五章 化工生产中的重要非金属元素', hint: '硫、氮的化合物、无机非金属材料', keywords: ['硫', '氮', '非金属', '硫酸', '硝酸', '氨', '硅', '无机非金属材料'] },
      { title: '第六章 化学反应与能量', hint: '能量变化、反应速率与限度', keywords: ['化学反应与能量', '能量变化', '反应速率', '反应限度', '吸热', '放热'] },
      { title: '第七章 有机化合物', hint: '乙烯、苯、乙醇、乙酸、基本营养物质', keywords: ['有机', '乙烯', '苯', '乙醇', '乙酸', '甲烷', '糖类', '油脂', '蛋白质'] },
      { title: '第八章 化学与可持续发展', hint: '自然资源利用、化学药品与健康', keywords: ['可持续发展', '自然资源', '化学药品', '环境保护', '药物'] },
    ],
  },
  x1: {
    label: '选择性必修1 化学反应原理',
    chapters: [
      { title: '第一章 化学反应的热效应', hint: '焓变、热化学方程式、盖斯定律', keywords: ['热效应', '焓', '反应热', '盖斯', '热化学方程式'] },
      { title: '第二章 化学反应速率与化学平衡', hint: '速率影响因素、平衡移动', keywords: ['速率', '化学平衡', '平衡移动', '催化剂'] },
      { title: '第三章 水溶液中的离子反应与平衡', hint: '电离、水解、沉淀溶解平衡、pH', keywords: ['水溶液', '电离', '水解', '沉淀溶解', 'pH', '弱电解质', '缓冲'] },
      { title: '第四章 化学反应与电能', hint: '原电池、电解池、腐蚀与防护', keywords: ['原电池', '电解', '电能', '腐蚀', '电化学'] },
    ],
  },
  x2: {
    label: '选择性必修2 物质结构与性质',
    chapters: [
      { title: '第一章 原子结构与性质', hint: '电子排布、周期表分区、电离能', keywords: ['原子结构', '电子排布', '电离能', '电负性', '能层'] },
      { title: '第二章 分子结构与性质', hint: '共价键、分子构型、杂化、极性', keywords: ['分子结构', '共价键', '杂化', '价层电子', 'VSEPR', '极性'] },
      { title: '第三章 晶体结构与性质', hint: '晶体类型、晶胞、金属键', keywords: ['晶体', '晶胞', '金属键', '离子晶体', '分子晶体'] },
    ],
  },
  x3: {
    label: '选择性必修3 有机化学基础',
    chapters: [
      { title: '第一章 有机化合物的结构特点与研究方法', hint: '官能团、同分异构、命名', keywords: ['官能团', '同分异构', '命名', '有机化合物结构'] },
      { title: '第二章 烃', hint: '烷烃、烯烃、炔烃、芳香烃', keywords: ['烃', '烷烃', '烯烃', '炔烃', '芳香烃'] },
      { title: '第三章 烃的衍生物', hint: '卤代烃、醇酚、醛酮、羧酸及其衍生物', keywords: ['卤代烃', '醇', '酚', '醛', '酮', '羧酸', '酯'] },
      { title: '第四章 生物大分子', hint: '糖类、蛋白质、核酸', keywords: ['生物大分子', '多糖', '核酸', '蛋白质', '氨基酸'] },
      { title: '第五章 合成高分子', hint: '加聚、缩聚、功能高分子', keywords: ['高分子', '加聚', '缩聚', '聚合物'] },
    ],
  },
}

export const BOOK_ORDER: BookId[] = ['junior', 'b1', 'b2', 'x1', 'x2', 'x3']

export function chapterKey(book: BookId, index: number): string {
  return `${book}::${index}`
}

/** 根据学段决定教材检索顺序（越靠前越优先匹配） */
function bookOrderForGrade(grade: string): BookId[] {
  if (grade === '初中') return ['junior', 'b1', 'b2', 'x1', 'x2', 'x3']
  if (grade === '大学') return ['x1', 'x2', 'x3', 'b1', 'b2', 'junior']
  return ['b1', 'b2', 'x1', 'x2', 'x3', 'junior']
}

/**
 * 按主题关键词匹配教材章节。
 * 找到后返回该章位置，供「自动带入前置章节」使用。
 */
export function findChapterByTopic(topic: string, grade: string): { book: BookId; index: number } | null {
  for (const book of bookOrderForGrade(grade)) {
    const chapters = TEXTBOOKS[book].chapters
    for (let i = 0; i < chapters.length; i++) {
      const c = chapters[i]
      const bare = c.title.replace(/^.*?章\s*/, '')
      const kws = [bare, ...c.keywords]
      if (kws.some((k) => k && topic.includes(k))) {
        return { book, index: i }
      }
    }
  }
  return null
}

/** 组装「已学过的教材内容」文本，供 prompt 使用 */
export function getLearnedText(selected: Set<string>, extra: string): string {
  const parts: string[] = []
  for (const book of BOOK_ORDER) {
    const picked = TEXTBOOKS[book].chapters
      .map((c, i) => (selected.has(chapterKey(book, i)) ? c.title : null))
      .filter((t): t is string => t !== null)
    if (picked.length) parts.push(`${TEXTBOOKS[book].label}：${picked.join('、')}`)
  }
  const e = extra.trim()
  if (e) parts.push(`其他：${e}`)
  return parts.join('；')
}
