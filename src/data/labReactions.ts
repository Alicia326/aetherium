/**
 * 虚拟化学实验台 · 反应引擎数据
 * 仿「NB 化学实验室」：自由添加试剂、加热、灼烧，引擎按规则判定反应，
 * 并自动识别组合对应的高中课本实验（关联 src/data/experiments.ts）。
 */

export type ReagentCategory = 'metal' | 'acid' | 'base' | 'salt' | 'oxide' | 'organic' | 'other'

export interface Reagent {
  id: string
  name: string
  formula: string
  category: ReagentCategory
  /** 加入后溶液颜色（css），null 表示固体 / 无色透明 */
  solutionColor?: string
  solid?: boolean
  /** 水溶液：隐含大量水，会与 Na、Na₂O₂ 等发生「与水反应」 */
  aqueous?: boolean
}

export type GasId = 'cl2' | 'h2' | 'o2' | 'co2' | 'nh3' | 'so2' | 'no2'

export interface GasInfo {
  id: GasId
  name: string
  formula: string
  /** 气体云颜色（css），无色气体用极浅色 */
  color: string
  note: string
}

export const GASES: Record<GasId, GasInfo> = {
  cl2: { id: 'cl2', name: '氯气', formula: 'Cl₂', color: '#a8c93a', note: '黄绿色 · 刺激性气味' },
  h2: { id: 'h2', name: '氢气', formula: 'H₂', color: '#eef2f5', note: '无色无味 · 可燃' },
  o2: { id: 'o2', name: '氧气', formula: 'O₂', color: '#eef2f5', note: '无色无味 · 助燃' },
  co2: { id: 'co2', name: '二氧化碳', formula: 'CO₂', color: '#eef2f5', note: '无色无味' },
  nh3: { id: 'nh3', name: '氨气', formula: 'NH₃', color: '#eef2f5', note: '无色 · 刺激性气味' },
  so2: { id: 'so2', name: '二氧化硫', formula: 'SO₂', color: '#eef2f5', note: '无色 · 刺激性气味' },
  no2: { id: 'no2', name: '二氧化氮', formula: 'NO₂', color: '#b56a3c', note: '红棕色 · 刺激性气味' },
}

export const REAGENTS: Reagent[] = [
  /* 金属 */
  { id: 'na', name: '钠块', formula: 'Na', category: 'metal', solid: true },
  { id: 'mg', name: '镁条', formula: 'Mg', category: 'metal', solid: true },
  { id: 'al', name: '铝片', formula: 'Al', category: 'metal', solid: true },
  { id: 'fe', name: '铁粉', formula: 'Fe', category: 'metal', solid: true },
  { id: 'cu', name: '铜片', formula: 'Cu', category: 'metal', solid: true },
  { id: 'zn', name: '锌粒', formula: 'Zn', category: 'metal', solid: true },
  /* 酸 */
  { id: 'dil-hcl', name: '稀盐酸', formula: 'HCl(稀)', category: 'acid', aqueous: true },
  { id: 'conc-hcl', name: '浓盐酸', formula: 'HCl(浓)', category: 'acid', aqueous: true },
  { id: 'dil-h2so4', name: '稀硫酸', formula: 'H₂SO₄(稀)', category: 'acid', aqueous: true },
  { id: 'conc-h2so4', name: '浓硫酸', formula: 'H₂SO₄(浓)', category: 'acid' },
  { id: 'conc-hno3', name: '浓硝酸', formula: 'HNO₃(浓)', category: 'acid' },
  { id: 'dil-hno3', name: '稀硝酸', formula: 'HNO₃(稀)', category: 'acid', aqueous: true },
  { id: 'acetic', name: '乙酸', formula: 'CH₃COOH', category: 'acid', solutionColor: '#f4f7ee', aqueous: true },
  /* 碱 */
  { id: 'naoh-sol', name: 'NaOH 溶液', formula: 'NaOH', category: 'base', aqueous: true },
  { id: 'caoh2-sol', name: '澄清石灰水', formula: 'Ca(OH)₂', category: 'base', aqueous: true },
  { id: 'ammonia', name: '氨水', formula: 'NH₃·H₂O', category: 'base', aqueous: true },
  { id: 'caoh2-solid', name: '熟石灰固体', formula: 'Ca(OH)₂', category: 'base', solid: true },
  /* 盐 */
  { id: 'nh4cl-solid', name: '氯化铵固体', formula: 'NH₄Cl', category: 'salt', solid: true },
  { id: 'na2co3', name: '碳酸钠溶液', formula: 'Na₂CO₃', category: 'salt', aqueous: true },
  { id: 'nahco3', name: '碳酸氢钠', formula: 'NaHCO₃', category: 'salt', solid: true },
  { id: 'caco3', name: '石灰石', formula: 'CaCO₃', category: 'salt', solid: true },
  { id: 'cuso4', name: 'CuSO₄ 溶液', formula: 'CuSO₄', category: 'salt', solutionColor: '#4a90d9', aqueous: true },
  { id: 'fecl3', name: 'FeCl₃ 溶液', formula: 'FeCl₃', category: 'salt', solutionColor: '#d9a441', aqueous: true },
  { id: 'feso4', name: '新制 FeSO₄ 溶液', formula: 'FeSO₄', category: 'salt', solutionColor: '#8fce8f', aqueous: true },
  { id: 'alcl3', name: 'AlCl₃ 溶液', formula: 'AlCl₃', category: 'salt', aqueous: true },
  { id: 'agno3', name: 'AgNO₃ 溶液', formula: 'AgNO₃', category: 'salt', aqueous: true },
  { id: 'kscn', name: 'KSCN 溶液', formula: 'KSCN', category: 'salt', aqueous: true },
  { id: 'ki-starch', name: '淀粉 KI 溶液', formula: 'KI + 淀粉', category: 'salt', solutionColor: '#f5f2e8', aqueous: true },
  { id: 'kmno4', name: '高锰酸钾', formula: 'KMnO₄', category: 'salt', solid: true, solutionColor: '#7a3fa0' },
  { id: 'agno3-amm', name: '银氨溶液', formula: 'Ag(NH₃)₂OH', category: 'salt', solutionColor: '#f7f8f5', aqueous: true },
  { id: 'bacl2', name: 'BaCl₂ 溶液', formula: 'BaCl₂', category: 'salt', aqueous: true },
  { id: 'nacl-sat', name: '饱和食盐水', formula: 'NaCl(饱和)', category: 'salt', aqueous: true },
  { id: 'nabr', name: 'NaBr 溶液', formula: 'NaBr', category: 'salt', aqueous: true },
  { id: 'nai', name: 'NaI 溶液', formula: 'NaI', category: 'salt', aqueous: true },
  { id: 'cucl2', name: 'CuCl₂ 溶液', formula: 'CuCl₂', category: 'salt', solutionColor: '#3aa0a0', aqueous: true },
  { id: 'k3fecn6', name: '铁氰化钾溶液', formula: 'K₃[Fe(CN)₆]', category: 'salt', solutionColor: '#c9b23c', aqueous: true },
  /* 氧化物 */
  { id: 'mno2', name: '二氧化锰', formula: 'MnO₂', category: 'oxide', solid: true },
  { id: 'na2o2', name: '过氧化钠', formula: 'Na₂O₂', category: 'oxide', solid: true },
  { id: 'fe2o3', name: '氧化铁', formula: 'Fe₂O₃', category: 'oxide', solid: true },
  /* 有机物 */
  { id: 'ethanol', name: '无水乙醇', formula: 'C₂H₅OH', category: 'organic', solutionColor: '#f7f8f5' },
  { id: 'glucose', name: '葡萄糖溶液', formula: 'C₆H₁₂O₆', category: 'organic', solutionColor: '#f7f8f5', aqueous: true },
  { id: 'starch-sol', name: '淀粉溶液', formula: '(C₆H₁₀O₅)ₙ', category: 'organic', solutionColor: '#f7f7f0', aqueous: true },
  { id: 'phenol', name: '苯酚溶液', formula: 'C₆H₅OH', category: 'organic', solutionColor: '#f2f2ee', aqueous: true },
  { id: 'sucrose', name: '蔗糖', formula: 'C₁₂H₂₂O₁₁', category: 'organic', solid: true },
  { id: 'benzene', name: '苯', formula: 'C₆H₆', category: 'organic', solutionColor: '#f7f7f2' },
  { id: 'ccl4', name: '四氯化碳', formula: 'CCl₄', category: 'organic', solutionColor: '#f2f4f1' },
  /* 其他 */
  { id: 'water', name: '蒸馏水', formula: 'H₂O', category: 'other', solutionColor: '#dceef5', aqueous: true },
  { id: 'h2o2', name: '双氧水', formula: 'H₂O₂', category: 'other', solutionColor: '#f2f8fb', aqueous: true },
  { id: 'chlorine-water', name: '氯水', formula: 'Cl₂ + H₂O', category: 'other', solutionColor: '#dfe8c4', aqueous: true },
  { id: 'iodine', name: '碘水', formula: 'I₂ + H₂O', category: 'other', solutionColor: '#b98a4a', aqueous: true },
  { id: 'bromine-water', name: '溴水', formula: 'Br₂ + H₂O', category: 'other', solutionColor: '#e8a33d', aqueous: true },
  { id: 'fuchsin', name: '品红溶液', formula: '—', category: 'other', solutionColor: '#e05a8a', aqueous: true },
  { id: 'sulfur', name: '硫粉', formula: 'S', category: 'other', solid: true },
  { id: 'phenolphthalein', name: '酚酞试液', formula: '—', category: 'other' },
  { id: 'litmus', name: '紫色石蕊试液', formula: '—', category: 'other', solutionColor: '#8e7bb5' },
]

export const REAGENT_MAP: Record<string, Reagent> = Object.fromEntries(
  REAGENTS.map((r) => [r.id, r])
)

/** 常用别名 → 试剂 id（供输入框检索） */
const SYNONYMS: Record<string, string> = {
  水: 'water', 蒸馏水: 'water', h2o: 'water',
  盐酸: 'dil-hcl', 稀盐酸: 'dil-hcl', 浓盐酸: 'conc-hcl',
  硫酸: 'dil-h2so4', 稀硫酸: 'dil-h2so4', 浓硫酸: 'conc-h2so4',
  浓硝酸: 'conc-hno3',
  醋酸: 'acetic',
  烧碱: 'naoh-sol', 氢氧化钠: 'naoh-sol', 苛性钠: 'naoh-sol',
  石灰水: 'caoh2-sol', 澄清石灰水: 'caoh2-sol',
  熟石灰: 'caoh2-solid', 消石灰: 'caoh2-solid', 氢氧化钙: 'caoh2-solid',
  氨水: 'ammonia',
  小苏打: 'nahco3', 碳酸氢钠: 'nahco3',
  纯碱: 'na2co3', 苏打: 'na2co3', 碳酸钠: 'na2co3',
  石灰石: 'caco3', 大理石: 'caco3', 碳酸钙: 'caco3',
  双氧水: 'h2o2', 过氧化氢: 'h2o2',
  铁粉: 'fe', 铁: 'fe', 铁钉: 'fe', 铁片: 'fe',
  铜: 'cu', 铜片: 'cu', 铜粉: 'cu', 铜丝: 'cu',
  锌: 'zn', 锌粒: 'zn', 锌粉: 'zn',
  镁: 'mg', 镁条: 'mg', 镁粉: 'mg',
  铝: 'al', 铝片: 'al', 铝粉: 'al',
  钠: 'na', 金属钠: 'na', 钠块: 'na',
  二氧化锰: 'mno2', mno2: 'mno2',
  过氧化钠: 'na2o2',
  氧化铁: 'fe2o3', 三氧化二铁: 'fe2o3',
  硫酸铜: 'cuso4', 氯化铁: 'fecl3', 三氯化铁: 'fecl3',
  硫酸亚铁: 'feso4', 氯化铝: 'alcl3', 三氯化铝: 'alcl3',
  硝酸银: 'agno3', 硫氰化钾: 'kscn', kscn: 'kscn',
  高锰酸钾: 'kmno4', kmno4: 'kmno4',
  银氨溶液: 'agno3-amm', 托伦试剂: 'agno3-amm',
  碘化钾淀粉: 'ki-starch', 淀粉碘化钾: 'ki-starch',
  酒精: 'ethanol', 无水乙醇: 'ethanol',
  葡萄糖: 'glucose', 淀粉: 'starch-sol',
  酚酞: 'phenolphthalein', 石蕊: 'litmus', 紫色石蕊: 'litmus',
  氯化铵: 'nh4cl-solid',
  氯水: 'chlorine-water', 新制氯水: 'chlorine-water',
  碘水: 'iodine', 溴水: 'bromine-water',
  品红: 'fuchsin', 品红溶液: 'fuchsin',
  硫粉: 'sulfur', 硫: 'sulfur', 硫磺: 'sulfur',
  苯: 'benzene', 苯酚: 'phenol', 蔗糖: 'sucrose',
  四氯化碳: 'ccl4', ccl4: 'ccl4', 四氯甲烷: 'ccl4',
  氯化钡: 'bacl2', bacl2: 'bacl2',
  食盐水: 'nacl-sat', 饱和氯化钠: 'nacl-sat',
  稀硝酸: 'dil-hno3',
  溴化钠: 'nabr', 碘化钠: 'nai',
  氯化铜: 'cucl2', 铁氰化钾: 'k3fecn6', 赤血盐: 'k3fecn6',
}

/** 按用户输入查找试剂：别名 → 名称全等 → 化学式 → 名称包含 */
export function findReagentByInput(input: string): Reagent | undefined {
  const s = input.trim().toLowerCase()
  if (!s) return undefined
  const synId = SYNONYMS[input.trim()]
  if (synId) return REAGENT_MAP[synId]
  // 化学式比较时统一去掉下标字符、ASCII 数字与空格（Fe2O3 / Fe₂O₃ / fe2o3 等价）
  const norm = (x: string) => x.toLowerCase().replace(/[₂₃₄₅]/g, '').replace(/[0-9]/g, '').replace(/\s+/g, '')
  return (
    REAGENTS.find((r) => r.name.toLowerCase() === s) ??
    REAGENTS.find((r) => norm(r.formula) === norm(s)) ??
    REAGENTS.find((r) => s.includes(r.name.toLowerCase()))
  )
}

export const CATEGORY_LABELS: Array<{ id: ReagentCategory | 'all'; label: string }> = [
  { id: 'all', label: '全部' },
  { id: 'metal', label: '金属' },
  { id: 'acid', label: '酸' },
  { id: 'base', label: '碱' },
  { id: 'salt', label: '盐' },
  { id: 'oxide', label: '氧化物' },
  { id: 'organic', label: '有机物' },
  { id: 'other', label: '其他' },
]

export type ReactionCondition = 'rt' | 'heat' | 'ignite'

export interface Reaction {
  id: string
  name: string
  reactants: string[]
  condition: ReactionCondition
  gas?: GasId
  /** 沉淀：{ color, name } */
  precipitate?: { color: string; name: string }
  /** 反应后溶液颜色（css） */
  solutionColor?: string
  /** 火焰颜色（灼烧 / 燃烧时） */
  flameColor?: string
  /** 反应后留在溶液中的生成物（可继续参与后续反应，如钠与水生成 NaOH） */
  yields?: string[]
  phenomenon: string
  equation?: string
  /** 对应高中课本实验（experiments.ts 的 id） */
  experimentId?: string
}

/** 气体 + 后加试剂 的二次反应 */
export interface GasReaction {
  id: string
  gas: GasId
  reagent: string
  solutionColor?: string
  precipitate?: { color: string; name: string }
  phenomenon: string
  equation?: string
  experimentId?: string
}

export const REACTIONS: Reaction[] = [
  /* ── 氯气 ── */
  {
    id: 'r-cl2-mno2', name: '实验室制氯气（MnO₂ + 浓盐酸）',
    reactants: ['mno2', 'conc-hcl'], condition: 'heat', gas: 'cl2',
    phenomenon: '加热后剧烈反应，产生大量黄绿色气体（Cl₂），圆底烧瓶内液面上方被黄绿色充满。',
    equation: 'MnO₂ + 4HCl(浓) —Δ→ MnCl₂ + Cl₂↑ + 2H₂O',
    experimentId: 'bx14',
  },
  {
    id: 'r-cl2-kmno4', name: '高锰酸钾氧化浓盐酸制氯气',
    reactants: ['kmno4', 'conc-hcl'], condition: 'rt', gas: 'cl2',
    phenomenon: '无需加热即剧烈反应，冒出黄绿色气体（Cl₂），紫色固体逐渐溶解。',
    equation: '2KMnO₄ + 16HCl(浓) → 2KCl + 2MnCl₂ + 5Cl₂↑ + 8H₂O',
    experimentId: 'bx14',
  },
  {
    id: 'r-agcl', name: '氯离子检验（AgNO₃ + 盐酸）',
    reactants: ['agno3', 'dil-hcl'], condition: 'rt',
    precipitate: { color: '#f2f2f0', name: '白色沉淀 AgCl' },
    phenomenon: '立即生成白色沉淀（AgCl），不溶于稀硝酸。',
    equation: 'AgNO₃ + HCl → AgCl↓ + HNO₃',
    experimentId: 'bx14',
  },
  /* ── 钠 ── */
  {
    id: 'r-na-water', name: '钠与水（或水溶液中的水）反应',
    reactants: ['na', 'water'], condition: 'rt', gas: 'h2',
    yields: ['naoh-sol'],
    phenomenon: '钠熔成闪亮小球浮在液面上，四处游动，发出嘶嘶声，逐渐变小直至消失——遇到 NaOH 溶液、CuSO₄ 溶液等水溶液时，钠也是先与水反应（生成的 NaOH 可使酚酞变红）。',
    equation: '2Na + 2H₂O → 2NaOH + H₂↑',
    experimentId: 'bx11',
  },
  {
    id: 'r-na-water-phen', name: '钠与滴有酚酞的水反应',
    reactants: ['na', 'water', 'phenolphthalein'], condition: 'rt', gas: 'h2',
    yields: ['naoh-sol'],
    solutionColor: '#e0708c',
    phenomenon: '钠浮在液面熔成小球四处游动，发出嘶嘶声，钠反应后溶液呈红色——生成的 NaOH 使酚酞变红。',
    equation: '2Na + 2H₂O → 2NaOH + H₂↑',
    experimentId: 'bx11',
  },
  {
    id: 'r-na-dil-hcl', name: '钠与稀盐酸反应',
    reactants: ['na', 'dil-hcl'], condition: 'rt', gas: 'h2',
    phenomenon: '比与水反应更剧烈，钠球在液面快速游动并消失，冒出大量无色气体（H₂）——酸中的 H⁺ 浓度更高。',
    equation: '2Na + 2HCl → 2NaCl + H₂↑',
    experimentId: 'bx11',
  },
  {
    id: 'r-na-dil-h2so4', name: '钠与稀硫酸反应',
    reactants: ['na', 'dil-h2so4'], condition: 'rt', gas: 'h2',
    phenomenon: '剧烈反应，钠迅速熔成小球游动并消失，冒出大量无色气体（H₂）。',
    equation: '2Na + H₂SO₄(稀) → Na₂SO₄ + H₂↑',
    experimentId: 'bx11',
  },
  {
    id: 'r-na-ignite', name: '钠在空气中燃烧',
    reactants: ['na'], condition: 'ignite', flameColor: '#f5c542',
    phenomenon: '钠剧烈燃烧，发出黄色火焰，生成淡黄色固体（Na₂O₂）。',
    equation: '2Na + O₂ —点燃→ Na₂O₂',
    experimentId: 'bx11',
  },
  {
    id: 'r-na2o2-water', name: '过氧化钠与水反应',
    reactants: ['na2o2', 'water'], condition: 'rt', gas: 'o2',
    yields: ['naoh-sol'],
    phenomenon: '淡黄色固体溶解并放出大量热，产生能使带火星木条复燃的无色气体（O₂），滴入酚酞变红。',
    equation: '2Na₂O₂ + 2H₂O → 4NaOH + O₂↑',
    experimentId: 'bx11',
  },
  {
    id: 'r-flame-na', name: '焰色试验（钠）',
    reactants: ['na2co3'], condition: 'ignite', flameColor: '#f5c542',
    phenomenon: '灼烧时火焰呈黄色——钠元素的焰色。',
    experimentId: 'bx13',
  },
  {
    id: 'r-flame-cu', name: '焰色试验（铜）',
    reactants: ['cuso4'], condition: 'ignite', flameColor: '#4fae6c',
    phenomenon: '灼烧时火焰呈绿色——铜元素的焰色。',
    experimentId: 'bx13',
  },
  {
    id: 'r-flame-ca', name: '焰色试验（钙）',
    reactants: ['caco3'], condition: 'ignite', flameColor: '#d95d5d',
    phenomenon: '灼烧时火焰呈砖红色——钙元素的焰色。',
    experimentId: 'bx13',
  },
  /* ── 碳酸钠 / 碳酸氢钠 ── */
  {
    id: 'r-nahco3-hcl', name: '碳酸氢钠与酸反应',
    reactants: ['nahco3', 'dil-hcl'], condition: 'rt', gas: 'co2',
    phenomenon: '固体迅速溶解，剧烈冒出无色无味气体（CO₂），比碳酸钠反应快得多。',
    equation: 'NaHCO₃ + HCl → NaCl + H₂O + CO₂↑',
    experimentId: 'bx12',
  },
  {
    id: 'r-na2co3-hcl', name: '碳酸钠与酸反应',
    reactants: ['na2co3', 'dil-hcl'], condition: 'rt', gas: 'co2',
    phenomenon: '冒出无色无味气体（CO₂），反应速率相对平缓（分步反应：先变 NaHCO₃）。',
    equation: 'Na₂CO₃ + 2HCl → 2NaCl + H₂O + CO₂↑',
    experimentId: 'bx12',
  },
  {
    id: 'r-na2co3-caoh2', name: '碳酸钠与澄清石灰水反应（苛化法制烧碱）',
    reactants: ['na2co3', 'caoh2-sol'], condition: 'rt',
    precipitate: { color: '#ece9e0', name: '白色沉淀 CaCO₃' },
    yields: ['naoh-sol'],
    phenomenon: '产生大量白色沉淀（CaCO₃）——工业上借此反应制烧碱；反应后溶液里的 NaOH 滴入酚酞会变红。',
    equation: 'Ca(OH)₂ + Na₂CO₃ → CaCO₃↓ + 2NaOH',
    experimentId: 'bx12',
  },
  {
    id: 'r-nahco3-caoh2', name: '碳酸氢钠与澄清石灰水反应',
    reactants: ['nahco3', 'caoh2-sol'], condition: 'rt',
    precipitate: { color: '#ece9e0', name: '白色沉淀 CaCO₃' },
    yields: ['naoh-sol'],
    phenomenon: '产生白色沉淀（CaCO₃）——碳酸氢钠与碱反应也生成碳酸钙。',
    equation: 'Ca(OH)₂ + NaHCO₃ → CaCO₃↓ + NaOH + H₂O',
  },
  /* ── 铁及其化合物 ── */
  {
    id: 'r-fe-cuso4', name: '铁与硫酸铜反应（湿法炼铜）',
    reactants: ['fe', 'cuso4'], condition: 'rt',
    precipitate: { color: '#b5563c', name: '红色固体 Cu' },
    solutionColor: '#8fce8f',
    phenomenon: '铁粉表面覆盖红色固体（Cu），蓝色溶液逐渐变为浅绿色（Fe²⁺）。',
    equation: 'Fe + CuSO₄ → FeSO₄ + Cu',
    experimentId: 'bx2',
  },
  {
    id: 'r-fe-dilute-acid', name: '铁与非氧化性酸反应',
    reactants: ['fe', 'dil-h2so4'], condition: 'rt', gas: 'h2',
    solutionColor: '#8fce8f',
    phenomenon: '铁粉逐渐溶解，冒出少量无色气泡（H₂），溶液变为浅绿色（Fe²⁺）。',
    equation: 'Fe + H₂SO₄(稀) → FeSO₄ + H₂↑',
    experimentId: 'bx2',
  },
  {
    id: 'r-fe-dil-hcl', name: '铁与稀盐酸反应',
    reactants: ['fe', 'dil-hcl'], condition: 'rt', gas: 'h2',
    solutionColor: '#8fce8f',
    phenomenon: '铁粉逐渐溶解，冒出少量无色气泡（H₂），溶液变为浅绿色（Fe²⁺）。',
    equation: 'Fe + 2HCl → FeCl₂ + H₂↑',
    experimentId: 'bx2',
  },
  {
    id: 'r-fecl3-naoh', name: 'FeCl₃ 与 NaOH 反应',
    reactants: ['fecl3', 'naoh-sol'], condition: 'rt',
    precipitate: { color: '#b3541e', name: '红褐色沉淀 Fe(OH)₃' },
    phenomenon: '立即生成红褐色沉淀（Fe(OH)₃）——注意这是沉淀，不是胶体；胶体要用饱和 FeCl₃ 滴入沸水制得。',
    equation: 'Fe³⁺ + 3OH⁻ → Fe(OH)₃↓',
    experimentId: 'bx10',
  },
  {
    id: 'r-fecl3-kscn', name: 'Fe³⁺ 的检验（KSCN）',
    reactants: ['fecl3', 'kscn'], condition: 'rt',
    solutionColor: '#b03a2e',
    phenomenon: '溶液立即变为血红色——Fe³⁺ 的特征检验。',
    equation: 'Fe³⁺ + 3SCN⁻ → Fe(SCN)₃',
    experimentId: 'bx2',
  },
  {
    id: 'r-fecl3-cu', name: '铜与氯化铁溶液反应',
    reactants: ['fecl3', 'cu'], condition: 'rt',
    solutionColor: '#3fa4a9',
    yields: ['cucl2'],
    phenomenon: '铜片逐渐溶解，溶液由棕黄色（Fe³⁺）变为蓝绿色（生成 Cu²⁺ 与 Fe²⁺）——这是印刷电路板腐蚀的反应。',
    equation: 'Cu + 2FeCl₃ → CuCl₂ + 2FeCl₂',
    experimentId: 'bx2',
  },
  {
    id: 'r-feoh2', name: '氢氧化亚铁的制备',
    reactants: ['feso4', 'naoh-sol'], condition: 'rt',
    precipitate: { color: '#e8e6df', name: '白色沉淀 Fe(OH)₂' },
    phenomenon: '先生成白色沉淀（Fe(OH)₂），随后迅速变灰绿色，最终变为红褐色（Fe(OH)₃）——这是本实验最容易观察错的地方。',
    equation: 'Fe²⁺ + 2OH⁻ → Fe(OH)₂↓（后被 O₂ 氧化为 Fe(OH)₃）',
    experimentId: 'bx15',
  },
  /* ── 氢氧化铁胶体 ── */
  {
    id: 'r-feoh3-colloid', name: '氢氧化铁胶体的制备',
    reactants: ['fecl3', 'water'], condition: 'heat',
    solutionColor: '#b3541e',
    phenomenon: '红褐色液体透明均一——继续加热会变浑浊产生沉淀，这是本实验的高频易错点。',
    equation: 'FeCl₃ + 3H₂O —Δ→ Fe(OH)₃(胶体) + 3HCl',
    experimentId: 'bx10',
  },
  /* ── 氨气 ── */
  {
    id: 'r-nh3-prep', name: '实验室制氨气',
    reactants: ['nh4cl-solid', 'caoh2-solid'], condition: 'heat', gas: 'nh3',
    phenomenon: '加热后产生无色刺激性气味气体（NH₃），湿润的红色石蕊试纸变蓝。',
    equation: '2NH₄Cl + Ca(OH)₂ —Δ→ CaCl₂ + 2NH₃↑ + 2H₂O',
    experimentId: 'bx17',
  },
  /* ── 浓硫酸 + 铜 ── */
  {
    id: 'r-cu-conc-h2so4', name: '铜与浓硫酸反应',
    reactants: ['cu', 'conc-h2so4'], condition: 'heat', gas: 'so2',
    solutionColor: '#3fa4a9',
    phenomenon: '加热后铜片溶解，产生刺激性气味气体（SO₂），溶液变蓝绿色——稀硫酸与铜不反应。',
    equation: 'Cu + 2H₂SO₄(浓) —Δ→ CuSO₄ + SO₂↑ + 2H₂O',
    experimentId: 'bx18',
  },
  {
    id: 'r-cu-conc-hno3', name: '铜与浓硝酸反应',
    reactants: ['cu', 'conc-hno3'], condition: 'rt', gas: 'no2',
    solutionColor: '#3fa4a9',
    phenomenon: '剧烈反应，产生红棕色气体（NO₂），溶液变蓝绿色。',
    equation: 'Cu + 4HNO₃(浓) → Cu(NO₃)₂ + 2NO₂↑ + 2H₂O',
  },
  /* ── 铝 ── */
  {
    id: 'r-thermite', name: '铝热反应',
    reactants: ['al', 'fe2o3'], condition: 'ignite',
    precipitate: { color: '#6b6b6b', name: '熔融铁珠' },
    phenomenon: '镁条引燃后剧烈反应，火星四射，放出大量热，落下熔融的铁珠。',
    equation: '2Al + Fe₂O₃ —点燃→ Al₂O₃ + 2Fe',
    experimentId: 'bx16',
  },
  {
    id: 'r-al-naoh', name: '铝与 NaOH 溶液反应',
    reactants: ['al', 'naoh-sol'], condition: 'rt', gas: 'h2',
    phenomenon: '铝片溶解，冒出无色气泡（H₂）——铝既能与酸又能与强碱反应。',
    equation: '2Al + 2NaOH + 2H₂O → 2NaAlO₂ + 3H₂↑',
    experimentId: 'bx16',
  },
  {
    id: 'r-alcl3-naoh', name: '氯化铝与 NaOH 反应',
    reactants: ['alcl3', 'naoh-sol'], condition: 'rt',
    precipitate: { color: '#f2f2f0', name: '白色沉淀 Al(OH)₃' },
    phenomenon: '生成白色絮状沉淀（Al(OH)₃）——NaOH 过量时沉淀会溶解。',
    equation: 'Al³⁺ + 3OH⁻ → Al(OH)₃↓',
    experimentId: 'bx16',
  },
  /* ── 反应速率 ── */
  {
    id: 'r-h2o2-mno2', name: '双氧水分解（MnO₂ 催化）',
    reactants: ['h2o2', 'mno2'], condition: 'rt', gas: 'o2',
    phenomenon: '加入 MnO₂ 后立即剧烈冒出无色气体（O₂）——催化剂大幅加快反应速率。',
    equation: '2H₂O₂ —MnO₂→ 2H₂O + O₂↑',
    experimentId: 'bx7',
  },
  /* ── 乙醇 / 乙酸 ── */
  {
    id: 'r-ethanol-na', name: '乙醇与钠反应',
    reactants: ['ethanol', 'na'], condition: 'rt', gas: 'h2',
    phenomenon: '钠沉入乙醇底部，缓慢冒出无色气泡（H₂）——比与水反应平缓得多。',
    equation: '2C₂H₅OH + 2Na → 2C₂H₅ONa + H₂↑',
    experimentId: 'bx9',
  },
  {
    id: 'r-acetic-nahco3', name: '乙酸与碳酸氢钠反应',
    reactants: ['acetic', 'nahco3'], condition: 'rt', gas: 'co2',
    phenomenon: '冒出无色气体（CO₂），说明乙酸酸性强于碳酸。',
    equation: 'CH₃COOH + NaHCO₃ → CH₃COONa + H₂O + CO₂↑',
    experimentId: 'bx9',
  },
  /* ── 乙酸乙酯 ── */
  {
    id: 'r-ester', name: '乙酸乙酯的制备',
    reactants: ['ethanol', 'acetic', 'conc-h2so4'], condition: 'heat',
    phenomenon: '加热后液面上方飘出带芳香气味的蒸气（乙酸乙酯）——浓硫酸作催化剂和吸水剂。',
    equation: 'CH₃COOH + C₂H₅OH —浓硫酸/Δ→ CH₃COOC₂H₅ + H₂O',
    experimentId: 'xb7',
  },
  /* ── 糖类 / 官能团检验 ── */
  {
    id: 'r-silver-mirror', name: '银镜反应（葡萄糖）',
    reactants: ['agno3-amm', 'glucose'], condition: 'heat',
    phenomenon: '水浴加热后试管内壁出现光亮的银镜——葡萄糖含醛基。',
    equation: 'CH₂OH(CHOH)₄CHO + 2Ag(NH₃)₂OH —Δ→ 葡萄糖酸铵 + 2Ag↓ + …',
    experimentId: 'xb9',
  },
  {
    id: 'r-glucose-cuoh2', name: '葡萄糖与新制 Cu(OH)₂ 反应',
    reactants: ['glucose', 'cuso4', 'naoh-sol'], condition: 'heat',
    precipitate: { color: '#b3541e', name: '砖红色沉淀 Cu₂O' },
    phenomenon: '先生成蓝色沉淀（Cu(OH)₂），加热后变为砖红色沉淀（Cu₂O）——醛基检验。',
    experimentId: 'xb9',
  },
  {
    id: 'r-starch-iodine', name: '淀粉的检验',
    reactants: ['starch-sol', 'ki-starch'], condition: 'rt',
    solutionColor: '#2b3a8f',
    phenomenon: '溶液变为蓝色——淀粉遇碘变蓝。',
    experimentId: 'xb9',
  },
  /* ── 酸碱指示剂（自由尝试） ── */
  {
    id: 'r-naoh-phen', name: 'NaOH 使酚酞变红',
    reactants: ['naoh-sol', 'phenolphthalein'], condition: 'rt',
    solutionColor: '#e0708c',
    phenomenon: '溶液变为红色——碱性使酚酞变红。',
  },
  {
    id: 'r-acid-phen-fade', name: '盐酸使红色酚酞褪色',
    reactants: ['dil-hcl', 'phenolphthalein', 'naoh-sol'], condition: 'rt',
    solutionColor: '#dceef5',
    phenomenon: '红色褪去——酸碱发生中和反应，酚酞在近中性时无色。',
    equation: 'HCl + NaOH → NaCl + H₂O',
  },
  {
    id: 'r-acid-litmus', name: '酸使石蕊变红',
    reactants: ['dil-hcl', 'litmus'], condition: 'rt',
    solutionColor: '#c05a5a',
    phenomenon: '溶液变为红色——酸性使石蕊变红。',
  },
  {
    id: 'r-base-litmus', name: '碱使石蕊变蓝',
    reactants: ['naoh-sol', 'litmus'], condition: 'rt',
    solutionColor: '#5a7ac0',
    phenomenon: '溶液变为蓝色——碱性使石蕊变蓝。',
  },
  /* ── 其他常见自由尝试反应 ── */
  {
    id: 'r-caco3-dil-h2so4', name: '石灰石与稀硫酸反应',
    reactants: ['caco3', 'dil-h2so4'], condition: 'rt', gas: 'co2',
    phenomenon: '开始时冒出少量气泡（CO₂），但很快减慢直至停止——生成的 CaSO₄ 微溶于水，覆盖在石灰石表面阻止反应继续进行。所以实验室制 CO₂ 用稀盐酸而不用稀硫酸。',
    equation: 'CaCO₃ + H₂SO₄(稀) → CaSO₄ + H₂O + CO₂↑',
  },
  {
    id: 'r-caco3-hcl', name: '石灰石与稀盐酸反应',
    reactants: ['caco3', 'dil-hcl'], condition: 'rt', gas: 'co2',
    phenomenon: '石灰石表面持续冒出无色无味气泡（CO₂），固体逐渐溶解。',
    equation: 'CaCO₃ + 2HCl → CaCl₂ + H₂O + CO₂↑',
  },
  {
    id: 'r-zn-hcl', name: '锌与稀盐酸反应',
    reactants: ['zn', 'dil-hcl'], condition: 'rt', gas: 'h2',
    phenomenon: '锌粒表面冒出无色气泡（H₂），逐渐溶解。',
    equation: 'Zn + 2HCl → ZnCl₂ + H₂↑',
  },
  {
    id: 'r-zn-h2so4', name: '锌与稀硫酸反应',
    reactants: ['zn', 'dil-h2so4'], condition: 'rt', gas: 'h2',
    phenomenon: '锌粒表面冒出无色气泡（H₂），逐渐溶解。',
    equation: 'Zn + H₂SO₄(稀) → ZnSO₄ + H₂↑',
  },
  {
    id: 'r-mg-hcl', name: '镁与稀盐酸反应',
    reactants: ['mg', 'dil-hcl'], condition: 'rt', gas: 'h2',
    phenomenon: '镁条剧烈反应，冒出大量无色气泡（H₂），镁条逐渐溶解。',
    equation: 'Mg + 2HCl → MgCl₂ + H₂↑',
  },
  {
    id: 'r-cuoh2', name: 'CuSO₄ 与 NaOH 反应',
    reactants: ['cuso4', 'naoh-sol'], condition: 'rt',
    precipitate: { color: '#5b8dd9', name: '蓝色沉淀 Cu(OH)₂' },
    phenomenon: '生成蓝色絮状沉淀（Cu(OH)₂）。',
    equation: 'Cu²⁺ + 2OH⁻ → Cu(OH)₂↓',
  },
  {
    id: 'r-agno3-naoh', name: 'AgNO₃ 与 NaOH 反应',
    reactants: ['agno3', 'naoh-sol'], condition: 'rt',
    precipitate: { color: '#6b6b6b', name: '棕黑色沉淀 Ag₂O' },
    phenomenon: '先生成白色 AgOH 沉淀，立即脱水变为棕黑色 Ag₂O。',
    equation: '2Ag⁺ + 2OH⁻ → Ag₂O↓ + H₂O',
  },
  {
    id: 'r-zn-cuso4', name: '锌与硫酸铜反应（置换）',
    reactants: ['zn', 'cuso4'], condition: 'rt',
    precipitate: { color: '#b5563c', name: '红色固体 Cu' },
    solutionColor: '#dceef5',
    phenomenon: '锌粒表面析出红色固体（Cu），蓝色溶液逐渐变浅——活动性 Zn > Cu。',
    equation: 'Zn + CuSO₄ → ZnSO₄ + Cu',
  },
  /* ── 卤素置换与氯水性质 ── */
  {
    id: 'r-cl2water-nabr', name: '氯水置换 NaBr',
    reactants: ['chlorine-water', 'nabr'], condition: 'rt',
    solutionColor: '#e8a33d',
    phenomenon: '溶液变为橙色——氯把溴从溴化钠中置换出来（Br₂）。',
    equation: 'Cl₂ + 2NaBr → 2NaCl + Br₂',
    experimentId: 'bx3',
  },
  {
    id: 'r-cl2water-nai', name: '氯水置换 NaI',
    reactants: ['chlorine-water', 'nai'], condition: 'rt',
    solutionColor: '#8a5a2a',
    phenomenon: '溶液变为棕黄色（生成 I₂）——氧化性 Cl₂ > Br₂ > I₂。',
    equation: 'Cl₂ + 2NaI → 2NaCl + I₂',
    experimentId: 'bx3',
  },
  {
    id: 'r-cl2water-kistarch', name: '氯水使淀粉 KI 变蓝',
    reactants: ['chlorine-water', 'ki-starch'], condition: 'rt',
    solutionColor: '#2b3a8f',
    phenomenon: '溶液变蓝——Cl₂ 氧化 I⁻ 生成 I₂，遇淀粉变蓝（氯气验满同理）。',
    equation: 'Cl₂ + 2KI → 2KCl + I₂',
    experimentId: 'bx14',
  },
  {
    id: 'r-cl2water-fuchsin', name: '氯水漂白品红',
    reactants: ['chlorine-water', 'fuchsin'], condition: 'rt',
    solutionColor: '#f7f7f5',
    phenomenon: '品红褪色且加热不恢复——氯水生成的 HClO 漂白是不可逆的（与 SO₂ 区别）。',
    equation: 'Cl₂ + H₂O ⇌ HClO + HCl（HClO 漂白）',
    experimentId: 'bx14',
  },
  {
    id: 'r-fe-chlorine-water', name: '铁与氯水反应',
    reactants: ['fe', 'chlorine-water'], condition: 'rt',
    solutionColor: '#d9a441',
    phenomenon: '铁粉逐渐溶解，溶液变为黄色（Fe³⁺）——氯气氧化性强，铁被氧化到 +3 价。',
    equation: '2Fe + 3Cl₂ → 2FeCl₃',
    experimentId: 'bx2',
  },
  /* ── 沉淀反应扩充 ── */
  {
    id: 'r-bacl2-h2so4', name: 'BaCl₂ 与硫酸反应（SO₄²⁻ 检验）',
    reactants: ['bacl2', 'dil-h2so4'], condition: 'rt',
    precipitate: { color: '#f2f2f0', name: '白色沉淀 BaSO₄' },
    phenomenon: '生成不溶于稀硝酸的白色沉淀（BaSO₄）——SO₄²⁻ 的检验方法。',
    equation: 'Ba²⁺ + SO₄²⁻ → BaSO₄↓',
    experimentId: 'bx4',
  },
  {
    id: 'r-agno3-nacl', name: 'AgNO₃ 与食盐水反应',
    reactants: ['agno3', 'nacl-sat'], condition: 'rt',
    precipitate: { color: '#f2f2f0', name: '白色沉淀 AgCl' },
    phenomenon: '生成白色沉淀（AgCl），不溶于稀硝酸。',
    equation: 'Ag⁺ + Cl⁻ → AgCl↓',
    experimentId: 'bx14',
  },
  {
    id: 'r-cucl2-naoh', name: 'CuCl₂ 与 NaOH 反应',
    reactants: ['cucl2', 'naoh-sol'], condition: 'rt',
    precipitate: { color: '#5b8dd9', name: '蓝色沉淀 Cu(OH)₂' },
    phenomenon: '生成蓝色絮状沉淀（Cu(OH)₂）。',
    equation: 'Cu²⁺ + 2OH⁻ → Cu(OH)₂↓',
    experimentId: 'xb1',
  },
  {
    id: 'r-alcl3-ammonia', name: 'AlCl₃ 与氨水反应（制氢氧化铝）',
    reactants: ['alcl3', 'ammonia'], condition: 'rt',
    precipitate: { color: '#f2f2ee', name: '白色沉淀 Al(OH)₃' },
    phenomenon: '生成白色沉淀（Al(OH)₃），氨水过量沉淀也不溶解——实验室用弱碱制 Al(OH)₃ 的原因。',
    equation: 'Al³⁺ + 3NH₃·H₂O → Al(OH)₃↓ + 3NH₄⁺',
    experimentId: 'bx16',
  },
  {
    id: 'r-fecl3-k3fecn6', name: 'Fe³⁺ 与铁氰化钾反应',
    reactants: ['fecl3', 'k3fecn6'], condition: 'rt',
    precipitate: { color: '#2b5fa8', name: '蓝色沉淀' },
    phenomenon: '生成蓝色沉淀——Fe³⁺ 的另一种检验方法。',
    equation: 'Fe³⁺ + [Fe(CN)₆]³⁻ → 蓝色配合物',
    experimentId: 'xb6',
  },
  /* ── 有机扩充 ── */
  {
    id: 'r-fecl3-phenol', name: '苯酚与 FeCl₃ 显色',
    reactants: ['fecl3', 'phenol'], condition: 'rt',
    solutionColor: '#7b4a9e',
    phenomenon: '溶液显紫色——苯酚的直接显色检验。',
    equation: 'C₆H₅OH 与 Fe³⁺ 形成紫色配合物',
    experimentId: 'xb8',
  },
  {
    id: 'r-phenol-bromine', name: '苯酚与溴水反应',
    reactants: ['phenol', 'bromine-water'], condition: 'rt',
    precipitate: { color: '#f2f2f0', name: '白色沉淀三溴苯酚' },
    phenomenon: '产生白色沉淀（三溴苯酚）——苯酚使浓溴水褪色并生成白色沉淀。',
    equation: 'C₆H₅OH + 3Br₂ → 三溴苯酚↓ + 3HBr',
    experimentId: 'xb8',
  },
  {
    id: 'r-iodine-starch', name: '碘水检验淀粉',
    reactants: ['iodine', 'starch-sol'], condition: 'rt',
    solutionColor: '#2b3a8f',
    phenomenon: '溶液变蓝——碘单质遇淀粉变蓝。',
    equation: 'I₂ 遇淀粉显蓝色',
    experimentId: 'bx20',
  },
  {
    id: 'r-sucrose-conch2so4', name: '浓硫酸脱水蔗糖（碳化）',
    reactants: ['sucrose', 'conc-h2so4'], condition: 'rt',
    solutionColor: '#3a3a3a',
    phenomenon: '蔗糖逐渐变黑、体积膨胀（碳化）——浓硫酸的脱水性。',
    equation: 'C₁₂H₂₂O₁₁ --浓硫酸--> 12C + 11H₂O',
    experimentId: 'bx18',
  },
  /* ── 无明显现象的真实反应（中和等）——现象看不见，反应式必须给出 ── */
  {
    id: 'r-hcl-naoh-neutral', name: '盐酸与 NaOH 中和',
    reactants: ['dil-hcl', 'naoh-sol'], condition: 'rt',
    phenomenon: '酸碱发生中和反应，溶液保持无色，无明显现象（可先滴酚酞变红，再加盐酸观察红色褪去）。',
    equation: 'HCl + NaOH → NaCl + H₂O',
  },
  {
    id: 'r-h2so4-naoh-neutral', name: '硫酸与 NaOH 中和',
    reactants: ['dil-h2so4', 'naoh-sol'], condition: 'rt',
    phenomenon: '酸碱发生中和反应，溶液保持无色，无明显现象（可借助酚酞指示剂观察终点）。',
    equation: 'H₂SO₄ + 2NaOH → Na₂SO₄ + 2H₂O',
  },
  {
    id: 'r-hno3-naoh-neutral', name: '硝酸与 NaOH 中和',
    reactants: ['dil-hno3', 'naoh-sol'], condition: 'rt',
    phenomenon: '酸碱发生中和反应，无明显现象（可借助酚酞指示剂观察终点）。',
    equation: 'HNO₃ + NaOH → NaNO₃ + H₂O',
  },
  {
    id: 'r-acetic-naoh-neutral', name: '乙酸与 NaOH 中和',
    reactants: ['acetic', 'naoh-sol'], condition: 'rt',
    phenomenon: '乙酸与碱发生中和反应，无明显现象——乙酸的酸性需借助指示剂或pH验证。',
    equation: 'CH₃COOH + NaOH → CH₃COONa + H₂O',
  },
  {
    id: 'r-hcl-ammonia-neutral', name: '盐酸与氨水中和',
    reactants: ['dil-hcl', 'ammonia'], condition: 'rt',
    phenomenon: '酸碱发生中和反应，无明显现象（稀溶液混合看不到白烟；白烟是浓盐酸与浓氨水挥发气体相遇）。',
    equation: 'HCl + NH₃·H₂O → NH₄Cl + H₂O',
  },
  {
    id: 'r-hcl-caoh2-neutral', name: '盐酸与石灰水中和',
    reactants: ['dil-hcl', 'caoh2-sol'], condition: 'rt',
    phenomenon: '酸碱发生中和反应，溶液保持无色透明，无明显现象（与 CO₂ 使石灰水变浑浊形成对比）。',
    equation: '2HCl + Ca(OH)₂ → CaCl₂ + 2H₂O',
  },
]

/** 气体与后加试剂的二次反应（如 CO₂ 使石灰水变浑浊） */
export const GAS_REACTIONS: GasReaction[] = [
  {
    id: 'g-co2-limewater', gas: 'co2', reagent: 'caoh2-sol',
    precipitate: { color: '#f2f2f0', name: '白色浑浊 CaCO₃' },
    phenomenon: '澄清石灰水变浑浊（生成 CaCO₃ 沉淀）——检验 CO₂ 的标准方法。',
    equation: 'CO₂ + Ca(OH)₂ → CaCO₃↓ + H₂O',
  },
  {
    id: 'g-co2-litmus', gas: 'co2', reagent: 'litmus',
    solutionColor: '#c05a5a',
    phenomenon: '石蕊变红——CO₂ 溶于水生成碳酸。',
  },
  {
    id: 'g-cl2-kistarch', gas: 'cl2', reagent: 'ki-starch',
    solutionColor: '#2b3a8f',
    phenomenon: '溶液变蓝——Cl₂ 置换出 I₂，碘遇淀粉变蓝，这是检验 Cl₂ 的经典方法。',
    equation: 'Cl₂ + 2KI → 2KCl + I₂',
    experimentId: 'bx14',
  },
  {
    id: 'g-cl2-litmus', gas: 'cl2', reagent: 'litmus',
    solutionColor: '#dceef5',
    phenomenon: '石蕊先变红后褪色——Cl₂ 与水生成的 HClO 有漂白性。',
    experimentId: 'bx14',
  },
  {
    id: 'g-cl2-naoh', gas: 'cl2', reagent: 'naoh-sol',
    phenomenon: '黄绿色迅速褪去——NaOH 吸收 Cl₂（尾气处理）。',
    equation: 'Cl₂ + 2NaOH → NaCl + NaClO + H₂O',
    experimentId: 'bx14',
  },
  {
    id: 'g-nh3-phen', gas: 'nh3', reagent: 'phenolphthalein',
    solutionColor: '#e0708c',
    phenomenon: '溶液变红——NH₃ 极易溶于水生成氨水，显碱性（喷泉实验的原理）。',
    equation: 'NH₃ + H₂O ⇌ NH₃·H₂O ⇌ NH₄⁺ + OH⁻',
    experimentId: 'bx17',
  },
  {
    id: 'g-so2-litmus', gas: 'so2', reagent: 'litmus',
    solutionColor: '#dceef5',
    phenomenon: '石蕊变红后逐渐褪色——SO₂ 的漂白性（可逆，久置恢复红色）。',
  },
  {
    id: 'g-co2-naoh', gas: 'co2', reagent: 'naoh-sol',
    phenomenon: 'CO₂ 被氢氧化钠溶液吸收，无明显现象——检验 CO₂ 用澄清石灰水（变浑浊），吸收 CO₂ 用 NaOH 溶液。',
    equation: 'CO₂ + 2NaOH → Na₂CO₃ + H₂O',
  },
  {
    id: 'g-h2-naoh', gas: 'h2', reagent: 'naoh-sol',
    phenomenon: 'H₂ 难溶于水也不与碱反应，无明显现象。',
  },
]

export function findReaction(
  contents: string[],
  condition: ReactionCondition,
  opts?: { addedId?: string; generated?: string[] }
): Reaction | undefined {
  // 有效物种 = 直接加入的试剂 + 水溶液试剂隐含的「水」 + 之前反应留在溶液中的生成物
  // （钠块遇到 NaOH 溶液、CuSO₄ 溶液等，都会与其中的水反应；
  //   钠与水反应生成的 NaOH，滴酚酞也会变红）
  const species = new Set<string>(contents)
  for (const id of contents) {
    if (REAGENT_MAP[id]?.aqueous) species.add('water')
  }
  for (const id of opts?.generated ?? []) species.add(id)

  const candidates = REACTIONS.filter(
    (r) =>
      r.condition === condition &&
      r.reactants.length > 0 &&
      r.reactants.every((id) => species.has(id))
  )
  if (candidates.length === 0) return undefined
  // 优先级：① 含本次新加入的试剂（避免老反应反复触发、抢走新生成物组合）；
  // ② 直接命中的具体试剂越多越好（具体反应 > 隐含水/生成物反应），
  // ③ 其次反应物覆盖数量，再次带实验映射的
  const addedId = opts?.addedId
  return candidates.sort((a, b) => {
    const hasAdded = (r: Reaction) => (addedId ? (r.reactants.includes(addedId) ? 1 : 0) : 1)
    const concrete = (r: Reaction) => r.reactants.filter((id) => contents.includes(id)).length
    return (
      hasAdded(b) - hasAdded(a) ||
      concrete(b) - concrete(a) ||
      b.reactants.length - a.reactants.length ||
      (b.experimentId ? 1 : 0) - (a.experimentId ? 1 : 0)
    )
  })[0]
}

export function findGasReaction(gas: GasId, reagent: string): GasReaction | undefined {
  return GAS_REACTIONS.find((g) => g.gas === gas && g.reagent === reagent)
}
