/**
 * 「易错点 → 所需试剂」映射：key 为实验 id，数组与 experiments.ts 中 mistakes 的索引一一对应。
 * - 每项是该易错点涉及的试剂 id 列表（点击易错点后实验台上会标红）；
 * - null 表示操作性提示（无对应试剂），不可点击。
 */
export const MISTAKE_REAGENTS: Record<string, (string[] | null)[]> = {
  /* ── 必修 · 课标必做 ── */
  bx1: [null, null, null, null, null], // 配制溶液：纯操作类
  bx2: [
    ['kscn', 'chlorine-water'], // 检验 Fe²⁺：先 KSCN 不变红，再加氯水变红
    ['fe', 'water'], // 铁与水蒸气 → Fe₃O₄
    ['feso4', 'naoh-sol'], // Fe(OH)₂ 防氧化制备
    ['fecl3', 'kscn'], // Fe³⁺ + SCN⁻ 血红色
    ['fe', 'chlorine-water'], // 铁与 Cl₂ / 硫的价态对比
  ],
  bx3: [
    ['chlorine-water'], // 必须用新制氯水
    ['na', 'mg', 'water'], // 钠镁与水对比
    ['alcl3', 'naoh-sol', 'ammonia'], // Al(OH)₃ 只溶于强碱
    ['chlorine-water', 'nabr', 'nai'], // 卤素置换
  ],
  bx4: [
    ['bacl2', 'naoh-sol', 'na2co3'], // 除杂试剂顺序
    ['bacl2', 'naoh-sol', 'na2co3'], // 试剂稍过量
    ['dil-hcl'], // 盐酸最后加
    null, // 蒸发操作
    ['dil-hcl'], // 盐酸除尽检验
  ],
  bx5: [
    ['naoh-sol'], // SO₂ 尾气吸收
    ['cu', 'conc-h2so4'], // 铜与浓硫酸必须加热
    ['fuchsin'], // 品红检验 SO₂
    ['fe', 'chlorine-water'], // 铁 +2 / +3 价对比
    ['fe', 'sulfur'], // 铁与硫灼热引发
  ],
  bx6: [
    null,
    null,
    ['zn', 'cu', 'dil-h2so4'], // 铜锌原电池
    ['fe', 'cu', 'dil-h2so4'], // 铁片代替锌片
    null,
  ],
  bx7: [
    null,
    null,
    ['mno2', 'fecl3', 'h2o2'], // 催化剂只改速率
    null,
  ],
  bx8: [null, null, null, null], // 球棍模型：无试剂
  bx9: [
    ['na', 'ethanol'], // 钠与乙醇
    ['ethanol', 'cu'], // 乙醇催化氧化
    ['ethanol', 'conc-h2so4', 'acetic'], // 乙酸乙酯加料顺序
    ['na2co3'], // 导管不插入液面下
    null,
  ],
  /* ── 必修 · 教材重点 ── */
  bx10: [
    ['fecl3', 'water'], // 沸水滴加饱和 FeCl₃
    ['fecl3'], // 不能搅拌 / 不能加电解质
    null,
    null,
    null,
  ],
  bx11: [
    ['na'], // 钠的保存与取用
    ['na', 'water', 'phenolphthalein'], // 五字诀（浮熔游响红）
    ['na'], // 钠的燃烧
    ['na2o2', 'water', 'phenolphthalein'], // Na₂O₂ 与水
    ['na', 'water', 'phenolphthalein'], // 红色先深后褪
  ],
  bx12: [
    ['nahco3', 'na2co3'], // 套管热稳定性
    ['nahco3', 'na2co3', 'dil-hcl'], // 与盐酸速率
    null,
    ['na2co3', 'nahco3', 'phenolphthalein'], // 酚酞深浅
    ['bacl2', 'nahco3', 'na2co3'], // BaCl₂ 区分
  ],
  bx13: [
    ['dil-hcl'], // 稀盐酸洗铂丝
    ['dil-hcl'], // 不能用稀硫酸
    null, // 钴玻璃
    null,
  ],
  bx14: [
    ['mno2', 'conc-hcl'], // 浓盐酸 + MnO₂ 共热
    ['nacl-sat', 'conc-h2so4'], // 净化顺序
    ['naoh-sol', 'ki-starch'], // 尾气吸收与验满
    null, // 干燥氯气无漂白性
    ['dil-hno3', 'agno3'], // Cl⁻ 检验：先稀硝酸酸化
  ],
  bx15: [
    ['feso4', 'naoh-sol'], // 白→灰绿→红褐
    ['feso4', 'naoh-sol', 'benzene'], // 煮沸除氧 + 苯覆蓋
    ['naoh-sol'], // 滴管插入液面下
    ['feso4', 'fe'], // 新制 FeSO₄ 加铁粉
  ],
  bx16: [
    ['al'], // 铝箔加热不燃烧
    ['al', 'dil-hcl', 'naoh-sol'], // 铝的两性
    ['alcl3', 'ammonia', 'naoh-sol'], // 制 Al(OH)₃ 用弱碱
    ['al', 'fe2o3', 'mg'], // 铝热反应
  ],
  bx17: [
    ['nh4cl-solid', 'caoh2-solid'], // 制氨气原料
    null,
    null,
    ['ammonia', 'water', 'phenolphthalein'], // 喷泉实验原理
    null,
  ],
  bx18: [
    ['cu', 'conc-h2so4'], // 必须加热
    ['fuchsin', 'naoh-sol'], // SO₂ 品红 / 尾气
    null,
    ['sucrose', 'conc-h2so4'], // 脱水性（蔗糖碳化）
    null,
  ],
  bx19: [
    null,
    null,
    ['dil-hcl', 'naoh-sol'], // 酸碱浓度宜稀
    null,
    null,
  ],
  bx20: [
    ['h2o2', 'chlorine-water'], // I⁻ 氧化为 I₂
    ['ethanol'], // 酒精不能作萃取剂（对比）
    null, // 分液操作
    ['starch-sol', 'iodine'], // 淀粉检验碘
  ],
  /* ── 选择性必修 ── */
  xb1: [
    null,
    ['fecl3', 'kscn'], // 平衡：浓度影响颜色
    null,
    ['cucl2', 'water'], // CuCl₂ 加热变黄
  ],
  xb2: [null, null, null, null, null], // 滴定：纯操作类
  xb3: [
    ['fecl3', 'conc-hcl'], // 配制 FeCl₃ 先溶于浓盐酸
    null,
    ['na2co3', 'nahco3'], // 水解程度 pH
    ['alcl3', 'nahco3'], // 泡沫灭火器双水解
    ['na2co3'], // 热纯碱去油污
  ],
  xb4: [null, null, null, null], // 电镀：装置类
  xb5: [null, null, null, null], // 燃料电池：装置类
  xb6: [
    ['fecl3', 'kscn'], // 血红色溶液
    ['fecl3', 'k3fecn6'], // 铁氰化钾蓝色沉淀
    ['k3fecn6', 'kscn'], // 配离子稳定性
    ['agno3', 'dil-hcl', 'ammonia'], // AgCl 溶于氨水
  ],
  xb7: [
    ['ethanol', 'conc-h2so4', 'acetic'], // 加料顺序
    ['ethanol', 'acetic', 'conc-h2so4'], // 浓硫酸双重作用
    ['na2co3'], // 防倒吸
    ['naoh-sol'], // 碱性水解更彻底
    null,
  ],
  xb8: [
    ['agno3-amm', 'glucose', 'naoh-sol'], // 醛基检验（水浴）
    ['agno3', 'ammonia', 'naoh-sol'], // 银氨 / 新制 Cu(OH)₂ 配制
    ['bromine-water', 'kmno4'], // 双键褪色（含干扰）
    ['agno3-amm', 'bromine-water'], // 先除醛基再验双键
    ['fecl3', 'phenol', 'bromine-water'], // 苯酚检验
  ],
  xb9: [
    ['glucose', 'naoh-sol', 'agno3-amm'], // 必须碱性环境
    ['sucrose', 'dil-h2so4', 'naoh-sol', 'agno3-amm'], // 水解后先中和
    ['starch-sol', 'iodine', 'agno3-amm'], // 双管齐下判断水解程度
    ['starch-sol', 'iodine'], // 淀粉遇碘变蓝
    null, // 蛋白质类
  ],
}

/** 取某实验某条易错点对应的试剂 id 列表（无则为空数组） */
export function getMistakeReagentIds(expId: string, index: number): string[] {
  return MISTAKE_REAGENTS[expId]?.[index] ?? []
}
