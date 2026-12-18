/** 真题选择题（内置精选 + 真题库 JSON），用于「引导学习」页底部的真题挑战 */
export interface ExamQuestion {
  id: string
  /** 真题出处标注，如「2022·北京中考」或「历年真题汇编（近25年）」 */
  source: string
  stage?: '初中' | '高中'
  stem: string
  options: string[]
  /** 正确选项的下标（0 → A） */
  answer: number
  /** 解析（真题库批量导入的题目可能没有） */
  explain?: string
}

export const EXAM_QUESTIONS: ExamQuestion[] = [
  {
    id: 'q1',
    source: '2022·北京中考',
    stage: '初中',
    stem: '下列变化过程中，发生了化学变化的是',
    options: ['冰雪融化', '西瓜榨成汁', '粮食酿酒', '铁丝弯曲'],
    answer: 2,
    explain: '粮食酿酒生成了新物质（乙醇），属于化学变化；融化、榨汁、弯曲只是形状或状态的改变，没有新物质生成，是物理变化。',
  },
  {
    id: 'q2',
    source: '2021·广州中考',
    stage: '初中',
    stem: '空气中体积分数约占 78% 的气体是',
    options: ['氧气', '氮气', '二氧化碳', '稀有气体'],
    answer: 1,
    explain: '空气按体积分数计：氮气约 78%、氧气约 21%、稀有气体约 0.94%、二氧化碳约 0.03%。',
  },
  {
    id: 'q3',
    source: '2023·重庆中考',
    stage: '初中',
    stem: '检验某气体是否为二氧化碳，最可靠的方法是',
    options: [
      '将带火星的木条伸入，观察是否复燃',
      '将气体通入澄清石灰水，观察是否变浑浊',
      '用鼻子闻气味',
      '观察气体是否无色',
    ],
    answer: 1,
    explain: '二氧化碳能使澄清石灰水变浑浊（生成碳酸钙沉淀），这是检验 CO₂ 的标准方法；带火星木条复燃用于检验氧气，闻气味既不严谨也不安全。',
  },
  {
    id: 'q4',
    source: '2020·南京中考',
    stage: '初中',
    stem: '锌、铁、铜三种金属的活动性由强到弱的顺序是',
    options: ['锌 > 铁 > 铜', '铁 > 锌 > 铜', '铜 > 铁 > 锌', '锌 > 铜 > 铁'],
    answer: 0,
    explain: '金属活动性顺序（部分）：K Ca Na Mg Al Zn Fe Sn Pb (H) Cu Hg Ag Pt Au，所以锌 > 铁 > 铜。',
  },
  {
    id: 'q5',
    source: '2019·杭州中考',
    stage: '初中',
    stem: '化学反应前后，一定不变的是',
    options: ['分子的数目', '原子的种类', '物质的种类', '分子的种类'],
    answer: 1,
    explain: '由质量守恒定律的微观实质可知：化学反应前后原子的种类、数目、质量都不变；分子种类一定变（分子本身发生了改变），分子数目和物质种类可能变也可能不变。',
  },
  {
    id: 'q6',
    source: '2021·武汉中考',
    stage: '初中',
    stem: '某酸性溶液的 pH = 3，加水不断稀释后，其 pH 的变化情况是',
    options: ['保持不变', '逐渐增大，无限接近 7 但小于 7', '逐渐减小', '增大到大于 7'],
    answer: 1,
    explain: '酸溶液加水稀释，酸性减弱，pH 增大；但只要还是酸溶液，pH 就始终小于 7，只能无限接近 7 而不会达到或超过 7。',
  },
  {
    id: 'q7',
    source: '2018·河北中考',
    stage: '初中',
    stem: '炒菜时油锅不慎起火，最合适的灭火措施及其原理是',
    options: [
      '用水浇灭——降低可燃物温度',
      '盖上锅盖——隔绝氧气（空气）',
      '把油锅端走——清除可燃物',
      '向油锅中加大量冷水——降温',
    ],
    answer: 1,
    explain: '油锅起火盖上锅盖是隔绝氧气灭火，简便有效。往油锅里浇水会使热油飞溅、火势扩大，十分危险。',
  },
  {
    id: 'q8',
    source: '2022·河南中考',
    stage: '初中',
    stem: '二氧化碳能用于灭火，主要利用的性质是',
    options: [
      '能溶于水生成碳酸',
      '不燃烧、不支持燃烧，且密度比空气大',
      '能与石灰水反应',
      '无色无味的气体',
    ],
    answer: 1,
    explain: '灭火利用的是「不燃烧、不支持燃烧（化学性质）＋密度比空气大、能覆盖在可燃物表面隔绝空气（物理性质）」的组合；溶于水生成碳酸与灭火无关。',
  },
  {
    id: 'q9',
    source: '2020·江西中考',
    stage: '初中',
    stem: 't℃ 时，硝酸钾的溶解度为 31.6 g。下列说法正确的是',
    options: [
      't℃ 时，100 g 硝酸钾饱和溶液中含 31.6 g 硝酸钾',
      't℃ 时，100 g 水中最多能溶解 31.6 g 硝酸钾',
      '任意温度下，31.6 g 硝酸钾溶于 100 g 水都恰好得到饱和溶液',
      '硝酸钾的溶解度固定是 31.6 g，与温度无关',
    ],
    answer: 1,
    explain: '溶解度的定义是「某温度下，100 g 溶剂（水）里达到饱和状态时所溶解的溶质质量」。A 错在把「100 g 溶液」当成了「100 g 水」；C 错在忽略了溶解度随温度变化，31.6 g 只有在 t℃ 时才恰好饱和；D 与溶解度随温度改变的事实矛盾。',
  },
  {
    id: 'q10',
    source: '2021·全国乙卷（节选风格）',
    stage: '高中',
    stem: '设 NA 为阿伏加德罗常数的值，下列说法正确的是',
    options: [
      '18 g 水含有的水分子数为 NA',
      '1 mol/L 的 NaCl 溶液中含有 NA 个 Na⁺',
      '标准状况下，22.4 L 水含有的水分子数为 NA',
      '1 mol 铁与足量稀盐酸反应失去 3NA 个电子',
    ],
    answer: 0,
    explain: '18 g 水即 1 mol，含 NA 个水分子，A 正确。B 缺少溶液体积，无法计算离子数；C 中标准状况下水是液体，不能用 22.4 L/mol 换算；D 中铁与盐酸反应生成 Fe²⁺，1 mol 铁只失去 2NA 个电子。',
  },
  {
    id: 'q11',
    source: '2019·海南中考改编（高中版）',
    stage: '高中',
    stem: '下列离子组在无色、酸性溶液中能大量共存的是',
    options: [
      'Na⁺、K⁺、SO₄²⁻、NO₃⁻',
      'Na⁺、K⁺、CO₃²⁻、Cl⁻',
      'K⁺、Fe³⁺、SO₄²⁻、Cl⁻',
      'Ba²⁺、K⁺、OH⁻、NO₃⁻',
    ],
    answer: 0,
    explain: '酸性溶液中不能大量存在 CO₃²⁻（会反应生成 CO₂）和 OH⁻（被 H⁺ 中和）；Fe³⁺ 在溶液中呈黄色，不符合「无色」条件；A 组各离子既无色，也不与 H⁺ 反应，可以共存。',
  },
  {
    id: 'q12',
    source: '2022·广东中考',
    stage: '初中',
    stem: '下列关于水的说法不正确的是',
    options: [
      '水电解生成氢气和氧气，说明水由氢元素和氧元素组成',
      '用肥皂水可以区分硬水和软水',
      '活性炭吸附水中的色素和异味，是化学变化',
      '生活中通过煮沸可以降低水的硬度',
    ],
    answer: 2,
    explain: '活性炭吸附色素和异味没有生成新物质，属于物理变化，所以 C 不正确。其余均为教材标准结论。',
  },
]

/** 从题池中随机挑一道与 excludeId 不同的真题 */
export function pickQuestion(pool: ExamQuestion[], excludeId?: string): ExamQuestion {
  const candidates = pool.length > 1 ? pool.filter((q) => q.id !== excludeId) : pool
  return candidates[Math.floor(Math.random() * candidates.length)]
}

/** 随机挑最多 n 道，排除 excludeIds */
export function pickQuestions(
  pool: ExamQuestion[],
  n: number,
  excludeIds: string[] = []
): ExamQuestion[] {
  const exclude = new Set(excludeIds)
  const candidates = pool.filter((q) => !exclude.has(q.id))
  const bag = candidates.length > 0 ? [...candidates] : [...pool]
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[bag[i], bag[j]] = [bag[j], bag[i]]
  }
  return bag.slice(0, Math.min(n, bag.length))
}

/** 粗校验题库 JSON 里的单道题 */
function isValidExamQuestion(q: unknown): q is ExamQuestion {
  if (typeof q !== 'object' || q === null) return false
  const x = q as Record<string, unknown>
  return (
    typeof x.id === 'string' &&
    typeof x.source === 'string' &&
    typeof x.stem === 'string' &&
    x.stem.trim().length > 0 &&
    Array.isArray(x.options) &&
    x.options.length === 4 &&
    x.options.every((o) => typeof o === 'string' && o.trim().length > 0) &&
    typeof x.answer === 'number' &&
    x.answer >= 0 &&
    x.answer <= 3
  )
}

/**
 * 加载真题库（public/exam-bank.json，来自 C-MHChem 数据集清洗）。
 * 失败时返回 null，调用方回退到内置题库。
 */
export async function loadExamBank(): Promise<ExamQuestion[] | null> {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}exam-bank.json`)
    if (!res.ok) return null
    const data: unknown = await res.json()
    const qs = Array.isArray((data as { questions?: unknown[] })?.questions)
      ? (data as { questions: unknown[] }).questions
      : []
    const valid = qs.filter(isValidExamQuestion)
    return valid.length > 0 ? valid : null
  } catch {
    return null
  }
}
