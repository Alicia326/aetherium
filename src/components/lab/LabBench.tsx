import { useMemo, useRef, useState } from 'react'
import { Eraser, Flame, FlaskConical, Lightbulb, Plus, Sparkles } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  CATEGORY_LABELS,
  GASES,
  REAGENTS,
  REAGENT_MAP,
  findGasReaction,
  findReagentByInput,
  findReaction,
  type GasId,
  type GasReaction,
  type Reaction,
  type ReagentCategory,
} from '@/data/labReactions'
import { findExperiment } from '@/data/experiments'
import { judgeReactionLab, matchReagentByAI } from '@/lib/ai'
import { cn } from '@/lib/utils'

type VesselId = 'flask' | 'conical' | 'tube' | 'beaker'

const VESSELS: Array<{ id: VesselId; label: string }> = [
  { id: 'flask', label: '圆底烧瓶' },
  { id: 'conical', label: '锥形瓶' },
  { id: 'tube', label: '试管' },
  { id: 'beaker', label: '烧杯' },
]

/** 可叠加的玻璃仪器附件（不占容器位，可与任意容器组合） */
type AccessoryId = 'funnel' | 'thistle' | 'sepfunnel' | 'rod'

const ACCESSORIES: Array<{ id: AccessoryId; label: string; tip: string }> = [
  { id: 'funnel', label: '漏斗', tip: '过滤沉淀（配合玻璃棒引流）' },
  { id: 'thistle', label: '长颈漏斗', tip: '简易气体发生器加液——末端须插入液面以下（液封）' },
  { id: 'sepfunnel', label: '分液漏斗', tip: '控制滴加速度，也可分离互不相溶的液体' },
  { id: 'rod', label: '玻璃棒', tip: '搅拌加速溶解 / 过滤引流' },
]

interface LogEntry {
  id: number
  text: string
  equation?: string
  kind: 'add' | 'phenomenon' | 'action'
}

interface LabState {
  gas: GasId | null
  solutionColor: string | null
  precipitate: { color: string; name: string } | null
  flameColor: string | null
  /** 萃取分液后的两层液体（有机层 + 水层），null 表示未分层 */
  layers: { top: { color: string; name: string } | null; bottom: { color: string; name: string } | null } | null
  /** 过滤后放到一旁的固体（滤纸上截留的沉淀），画面中标注成分 */
  filteredSolid: { name: string; color: string } | null
  /** 反应后留在溶液中的生成物试剂 id（如钠与水生成的 NaOH，可继续与酚酞等反应） */
  generated: string[]
}

const EMPTY_STATE: LabState = {
  gas: null,
  solutionColor: null,
  precipitate: null,
  flameColor: null,
  layers: null,
  filteredSolid: null,
  generated: [],
}

/** 无色透明液体在场景里的颜色 */
const CLEAR_LIQUID = '#e3eef2'

/** 正在调配的易错点（点下方「易错点速查」的带序号条目后设置） */
export interface MistakeFocus {
  expId: string
  expName: string
  /** 易错点序号（从 0 开始） */
  index: number
  /** 该易错点所需的试剂 id 列表 */
  reagents: string[]
}

/** 过滤回收的沉淀产物（可再次加入实验台继续反应，实现分步实验） */
interface CollectedItem {
  key: string
  name: string
  /** 能对应试剂库固体试剂时的试剂 id（如「红色固体 Cu」→ cu） */
  reagentId?: string
}

interface LabBenchProps {
  focus?: MistakeFocus | null
  onClearFocus?: () => void
}

/** 沉淀名 → 固体试剂 id：名字末尾直接是试剂化学式/名称时才算匹配（如「红色固体 Cu」→ cu，「白色浑浊 CaCO₃」→ caco3） */
function matchPrecipitateReagent(name: string): string | undefined {
  const cleaned = name.replace(/↓$/, '')
  const solids = REAGENTS.filter((r) => r.solid).sort((a, b) => b.formula.length - a.formula.length)
  for (const r of solids) {
    if (cleaned.endsWith(r.formula) || cleaned.endsWith(r.name)) return r.id
  }
  return undefined
}

let logSeq = 0

export function LabBench({ focus, onClearFocus }: LabBenchProps) {
  const [vessel, setVessel] = useState<VesselId>('flask')
  const [contents, setContents] = useState<string[]>([])
  const [heating, setHeating] = useState(false)
  const [state, setState] = useState<LabState>(EMPTY_STATE)
  const [log, setLog] = useState<LogEntry[]>([])
  const [detectedId, setDetectedId] = useState<string | null>(null)
  /** 本次实验中发生过的所有反应（场景下方常驻汇总反应式，新的在上，去重） */
  const [reactions, setReactions] = useState<{ name: string; equation: string }[]>([])
  const [category, setCategory] = useState<ReagentCategory | 'all'>('all')
  const [customInput, setCustomInput] = useState('')
  /** 已安装的仪器附件（可多选） */
  const [accessories, setAccessories] = useState<AccessoryId[]>([])
  /** 过滤回收的沉淀产物架 */
  const [collected, setCollected] = useState<CollectedItem[]>([])
  /** 后台模型是否已判定不可用（未配 Key / 请求失败）——为 true 时跳过「AI 正在判断」提示，直接走预设库 */
  const aiDeadRef = useRef(false)

  const filteredReagents = useMemo(
    () => (category === 'all' ? REAGENTS : REAGENTS.filter((r) => r.category === category)),
    [category]
  )

  /** 调配模式：显示全部试剂（保证被标红的试剂不被分类过滤掉） */
  const shownReagents = focus ? REAGENTS : filteredReagents
  const focusSet = useMemo(() => new Set(focus?.reagents ?? []), [focus])
  const NUMBERS = ['①', '②', '③', '④', '⑤', '⑥'] as const

  /** 器皿内容物标注：试剂名 + 反应生成物（去重），显示在场景下方 */
  const contentsLabel = useMemo(() => {
    const names: string[] = []
    for (const id of contents) {
      if (REAGENT_MAP[id]) names.push(REAGENT_MAP[id].name)
      else {
        const c = collected.find((x) => `collected-${x.key}` === id)
        if (c) names.push(c.name)
      }
    }
    for (const id of state.generated) {
      const n = REAGENT_MAP[id]?.name
      if (n && !names.includes(n)) names.push(n)
    }
    return names.join('、')
  }, [contents, collected, state.generated])

  function pushLog(text: string, kind: LogEntry['kind'], equation?: string) {
    setLog((prev) => [{ id: ++logSeq, text, kind, equation }, ...prev].slice(0, 40))
  }

  /** 把一条反应的结果画到场景里并记录 */
  function applyReaction(opts: {
    name?: string
    phenomenon: string
    equation?: string
    gas?: GasId
    /** 气体被反应/吸收掉时置空器皿里的气体 */
    clearGas?: boolean
    solutionColor?: string
    precipitate?: { color: string; name: string }
    flameColor?: string
    experimentId?: string
    yields?: string[]
  }) {
    setState((prev) => ({
      gas: opts.clearGas ? null : (opts.gas ?? prev.gas),
      solutionColor: opts.solutionColor ?? prev.solutionColor,
      precipitate: opts.precipitate ?? prev.precipitate,
      flameColor: opts.flameColor ?? prev.flameColor,
      layers: opts.solutionColor || opts.precipitate || opts.gas ? null : prev.layers,
      filteredSolid: opts.precipitate ? null : prev.filteredSolid,
      generated: Array.from(new Set([...prev.generated, ...(opts.yields ?? [])])),
    }))
    pushLog(opts.name ? `【${opts.name}】${opts.phenomenon}` : opts.phenomenon, 'phenomenon', opts.equation)
    if (opts.equation) {
      const item = { name: opts.name ?? '反应', equation: opts.equation }
      setReactions((prev) => (prev.some((x) => x.equation === item.equation) ? prev : [item, ...prev]))
    }
    if (opts.experimentId) setDetectedId(opts.experimentId)
  }

  /**
   * 气体与器皿里已有试剂的二次反应（双向判定）：
   * 不管气体是器皿里生成的（如 CaCO₃+盐酸 出 CO₂）还是外面通入的，
   * 只要器皿里已有能吸收它的试剂（如澄清石灰水），立即判定并出现象。
   */
  function applyGasWithContents(gas: GasId, combo: string[]) {
    const hit = combo
      .map((id) => ({ id, gr: REAGENT_MAP[id] ? findGasReaction(gas, id) : undefined }))
      .find((x) => x.gr)
    if (!hit?.gr) return false
    applyReaction({
      name: `${GASES[gas].name}与${REAGENT_MAP[hit.id].name}反应`,
      phenomenon: hit.gr.phenomenon,
      equation: hit.gr.equation,
      solutionColor: hit.gr.solutionColor,
      precipitate: hit.gr.precipitate,
      experimentId: hit.gr.experimentId,
      clearGas: true,
    })
    return true
  }

  function addReagent(id: string) {
    if (contents.includes(id)) return
    const next = [...contents, id]
    setContents(next)
    const r = REAGENT_MAP[id]
    // 液体类试剂让器皿出现液体；无色液体也显示为极浅色
    setState((prev) => ({
      ...prev,
      solutionColor: prev.solutionColor ?? (r.solid ? null : (r.solutionColor ?? CLEAR_LIQUID)),
    }))
    // 预设库仅作兜底与实验识别：器皿已有气体时「气体+新加试剂」优先，其次常温反应
    const presetHit: Reaction | GasReaction | undefined = state.gas
      ? (findGasReaction(state.gas, id) ??
        findReaction(next, 'rt', { addedId: id, generated: state.generated }))
      : findReaction(next, 'rt', { addedId: id, generated: state.generated })
    // 长颈漏斗液封易错点：会产生气体但漏斗末端未液封
    if (
      presetHit &&
      'reactants' in presetHit &&
      presetHit.gas &&
      accessories.includes('thistle') &&
      !state.solutionColor
    ) {
      pushLog('⚠️ 易错点：长颈漏斗末端没有插入液面以下（未液封），生成的气体正从漏斗口逸出！', 'phenomenon')
    }
    // 萃取条件自动检测：碘水/溴水与萃取剂（苯/四氯化碳）凑齐即自动完成萃取分液（物理过程，无需 AI 判定）
    const addedExtractor = id === 'benzene' || id === 'ccl4'
    const addedSolute = id === 'iodine' || id === 'bromine-water'
    const soluteReady = next.includes('iodine') || next.includes('bromine-water')
    const extractorReady = next.includes('benzene') || next.includes('ccl4')
    if ((addedExtractor || addedSolute) && soluteReady && extractorReady && !next.includes('ethanol')) {
      if (accessories.includes('sepfunnel')) {
        pushLog('碘/溴与萃取剂已就位，自动进行萃取分液……', 'action')
        doExtract(next)
        return
      }
      pushLog('已具备萃取条件——再在「仪器」里勾选分液漏斗，即可萃取分液。', 'action')
    }
    judgeVessel(next, undefined, presetHit)
  }

  /** 一键加入标红的所需试剂（避免连续多次 addReagent 的过期状态问题） */
  function addFocusReagents() {
    if (!focus) return
    const missing = focus.reagents.filter((id) => !contents.includes(id) && REAGENT_MAP[id])
    if (missing.length === 0) {
      pushLog('所需试剂都已在器皿中。', 'action')
      return
    }
    const next = [...contents, ...missing]
    setContents(next)
    const firstLiquid = missing.map((id) => REAGENT_MAP[id]).find((r) => !r.solid)
    setState((prev) => ({
      ...prev,
      solutionColor:
        prev.solutionColor ?? (firstLiquid ? (firstLiquid.solutionColor ?? CLEAR_LIQUID) : null),
    }))
    const presetHit = findReaction(next, 'rt', { generated: state.generated })
    judgeVessel(next, undefined, presetHit)
  }

  function toggleHeating() {
    const next = !heating
    setHeating(next)
    if (!next) {
      pushLog('熄灭酒精灯。', 'action')
      return
    }
    pushLog('点燃酒精灯，开始加热……', 'action')
    if (contents.length === 0) return
    const presetHit = findReaction(contents, 'heat', { generated: state.generated })
    judgeVessel(contents, '加热', presetHit)
  }

  function ignite() {
    pushLog('在火焰上灼烧……', 'action')
    if (contents.length === 0) return
    // 灼烧以预设优先（焰色反应是物理变化，AI 容易误判为「不反应」）
    const presetHit = findReaction(contents, 'ignite', { generated: state.generated })
    if (presetHit) {
      applyReaction({
        name: presetHit.name,
        phenomenon: presetHit.phenomenon,
        equation: presetHit.equation,
        gas: presetHit.gas,
        solutionColor: presetHit.solutionColor,
        precipitate: presetHit.precipitate,
        flameColor: presetHit.flameColor,
        experimentId: presetHit.experimentId,
        yields: presetHit.yields,
      })
    } else {
      judgeVessel(contents, '灼烧')
    }
  }

  function resetBench() {
    setContents([])
    setHeating(false)
    setState(EMPTY_STATE)
    setDetectedId(null)
    setReactions([])
    setLog([])
    setCustomInput('')
  }

  function toggleAccessory(id: AccessoryId) {
    setAccessories((prev) => {
      const next = prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]
      const info = ACCESSORIES.find((a) => a.id === id)
      pushLog(prev.includes(id) ? `取下${info?.label}。` : `装上${info?.label}（${info?.tip}）。`, 'action')
      return next
    })
  }

  /** 过滤：需漏斗 + 有液体；沉淀被滤走并回收到「回收产物」架（可再次加入继续反应），玻璃棒引流是易错点 */
  function doFilter() {
    if (!accessories.includes('funnel')) {
      pushLog('先装上漏斗才能过滤（试剂架上方「仪器」里勾选）。', 'action')
      return
    }
    if (!state.solutionColor) {
      pushLog('器皿里没有液体，没什么可过滤的。', 'action')
      return
    }
    if (state.precipitate) {
      const p = state.precipitate
      const reagentId = matchPrecipitateReagent(p.name)
      if (!collected.some((c) => c.name === p.name)) {
        setCollected((prev) => [...prev, { key: `col-${++logSeq}`, name: p.name, reagentId }])
      }
      setState((prev) => ({ ...prev, precipitate: null, filteredSolid: { name: p.name, color: p.color } }))
      pushLog(
        accessories.includes('rod')
          ? `过滤完成（一贴二低三靠）：滤液沿漏斗流入下方烧杯，「${p.name}」截留在滤纸上，已放到一旁并标注成分——点「回收产物」里的它可再次加入实验台继续做实验。`
          : `过滤完成，但没用玻璃棒引流——易错点！液体易溅出、易冲破滤纸。滤液流入下方烧杯，「${p.name}」截留在滤纸上，已放到一旁标注成分。`,
        'phenomenon'
      )
    } else {
      pushLog('过滤了半天，滤纸上什么都没留下——液体里本来就没有沉淀。', 'phenomenon')
    }
  }

  /** 把回收的沉淀产物加入实验台：对应试剂库的直接加入；自定义沉淀也参与 AI 判定 */
  function addCollected(item: CollectedItem) {
    if (item.reagentId) {
      const r = REAGENT_MAP[item.reagentId]
      if (contents.includes(item.reagentId)) {
        pushLog(`器皿中已有 ${r?.name ?? item.name}。`, 'action')
        return
      }
      pushLog(`把回收的「${item.name}」加入实验台（${r?.formula ?? ''}）。`, 'add')
      addReagent(item.reagentId)
      return
    }
    const id = `collected-${item.key}`
    if (contents.includes(id)) return
    const next = [...contents, id]
    setContents(next)
    setState((prev) => ({ ...prev, solutionColor: prev.solutionColor ?? CLEAR_LIQUID }))
    pushLog(`把回收的「${item.name}」加入实验台。`, 'add')
    judgeVessel(next, undefined, undefined, [item.name])
  }

  /** 搅拌：需玻璃棒 + 有液体 */
  function doStir() {
    if (!accessories.includes('rod')) {
      pushLog('先装上玻璃棒才能搅拌（「仪器」里勾选）。', 'action')
      return
    }
    if (!state.solutionColor) {
      pushLog('器皿里没有液体，玻璃棒干搅。', 'action')
      return
    }
    pushLog('玻璃棒搅拌，固体溶解加快、溶液混合均匀。', 'phenomenon')
  }

  /** 萃取分液：需分液漏斗 + 萃取剂（四氯化碳/苯）+ 含碘或溴的溶液；list 参数用于加入试剂后立即自动调用 */
  function doExtract(list: string[] = contents) {
    if (!accessories.includes('sepfunnel')) {
      pushLog('先装上分液漏斗才能萃取分液（「仪器」里勾选）。', 'action')
      return
    }
    if (!state.solutionColor) {
      pushLog('器皿里没有液体，没什么可萃取的。', 'action')
      return
    }
    const hasIodine = list.includes('iodine')
    const hasBromine = list.includes('bromine-water')
    if (!hasIodine && !hasBromine) {
      pushLog('萃取一般用于从水溶液里提取碘或溴——先加入碘水或溴水，再试。', 'action')
      return
    }
    if (list.includes('ethanol')) {
      pushLog('⚠️ 易错点：酒精与水互溶，不能作萃取剂！萃取剂必须与水互不相溶、且不与溶质反应。', 'phenomenon')
      return
    }
    if (!list.includes('ccl4') && !list.includes('benzene')) {
      pushLog('还没加萃取剂——四氯化碳（密度比水大，下层）或苯（密度比水小，上层）都行。', 'action')
      return
    }
    const solute = hasIodine
      ? { name: '碘 I₂', organic: '#7b2d8e' }
      : { name: '溴 Br₂', organic: '#e07a2f' }
    const waterPale = '#e7f0f4'
    const ccl4 = list.includes('ccl4')
    // 四氯化碳密度大于水 → 有机层在下；苯密度小于水 → 有机层在上
    const organicLayer = { color: solute.organic, name: `${solute.name} 的萃取剂层` }
    const waterLayer = { color: waterPale, name: '水层（溶质已被抽走，接近无色）' }
    const layers = ccl4
      ? { top: waterLayer, bottom: organicLayer }
      : { top: organicLayer, bottom: waterLayer }
    setState((prev) => ({ ...prev, layers, solutionColor: null }))
    const position = ccl4 ? '下层' : '上层'
    pushLog(
      `充分振荡、静置分层：${solute.name} 转移到${position}的萃取剂里，${position}呈${hasIodine ? '紫红色' : '橙红色'}，水层接近无色。`,
      'phenomenon'
    )
    pushLog(
      ccl4
        ? '⚠️ 易错点：四氯化碳密度比水大，有色层在下层。分液时下层液体从下口放出，上层液体从上口倒出，不能颠倒。'
        : '⚠️ 易错点：苯密度比水小，有色层在上层。分液时下层液体从下口放出，上层液体从上口倒出，不能颠倒。',
      'phenomenon'
    )
    pushLog('操作要点：先放气再振荡；振荡后静置分层；萃取剂应与原溶剂互不相溶、不与溶质反应（酒精不行）。', 'action')
  }

  /**
   * AI 主判定：把器皿里的所有试剂（含反应生成物、已有气体、回收产物）发给后台模型，
   * 判断是否反应、生成什么、什么颜色、高考标准方程式。
   * 预设反应库降级为：AI 不可用时的兜底 + 「识别到高中实验」的映射来源。
   */
  function judgeVessel(
    combo: string[],
    condition?: string,
    presetHit?: Reaction | GasReaction,
    extraNames: string[] = []
  ) {
    const names = combo.map((id) => REAGENT_MAP[id]?.name).filter((n): n is string => Boolean(n))
    for (const g of state.generated) {
      const n = REAGENT_MAP[g]?.name
      if (n && !names.some((x) => x.startsWith(n))) names.push(`${n}（反应生成，已在器皿中）`)
    }
    if (state.gas) names.push(`${GASES[state.gas].name}（器皿中已有气体）`)
    names.push(...extraNames)
    const hadGas = state.gas
    if (names.length < 2) {
      fallbackToPreset(presetHit, false)
      return
    }
    if (!aiDeadRef.current) pushLog('🤖 AI 正在判断是否反应……', 'action')
    void judgeReactionLab(names, condition).then((result) => {
      if (!result) {
        // 后台模型不可用 → 回退预设反应库
        const wasDead = aiDeadRef.current
        aiDeadRef.current = true
        fallbackToPreset(presetHit, !wasDead)
        return
      }
      aiDeadRef.current = false
      if (!result.reaction) {
        pushLog(`AI 判定：不反应——${result.phenomenon}`, 'phenomenon')
        return
      }
      const gasOk =
        result.gas && result.gas in GASES ? (result.gas as keyof typeof GASES) : undefined
      applyReaction({
        name: `AI 判定 · ${result.name || '化学反应'}`,
        phenomenon: result.phenomenon || '发生反应。',
        equation: result.equation || undefined,
        gas: gasOk,
        clearGas: hadGas ? true : undefined,
        solutionColor: /^#[0-9a-fA-F]{6}$/.test(result.solutionColor ?? '') ? result.solutionColor! : undefined,
        precipitate: result.precipitate?.color && result.precipitate.name
          ? { color: result.precipitate.color, name: result.precipitate.name }
          : undefined,
        experimentId: presetHit?.experimentId,
      })
    })
  }

  /** AI 不可用（未配 Key / 请求失败）时回退预设反应库 */
  function fallbackToPreset(presetHit?: Reaction | GasReaction, aiFailed = false, combo: string[] = []) {
    if (presetHit) {
      applyReaction({
        name: 'reactants' in presetHit ? presetHit.name : '气体反应',
        phenomenon: presetHit.phenomenon,
        equation: presetHit.equation,
        gas: 'reactants' in presetHit ? presetHit.gas : undefined,
        clearGas: !('reactants' in presetHit && presetHit.gas),
        solutionColor: presetHit.solutionColor,
        precipitate: presetHit.precipitate,
        experimentId: presetHit.experimentId,
        yields: 'reactants' in presetHit ? presetHit.yields : undefined,
      })
      // 兜底也补上「生成的气体与器皿里已有试剂」的二次反应（如石灰水已在器皿中）
      if ('reactants' in presetHit && presetHit.gas) applyGasWithContents(presetHit.gas, combo)
      return
    }
    pushLog(
      aiFailed
        ? '后台模型不可用（未配置 Key 或请求失败），预设反应库也没有这一组合——暂判「未见明显现象」。'
        : '未见明显现象。',
      'add'
    )
  }

  /** 下标字符归一化，方便用 CO2 / CO₂ 两种写法匹配气体 */
  const normalizeSub = (s: string) =>
    s.toLowerCase().replace(/[₂]/g, '2').replace(/[₃]/g, '3').replace(/[₄]/g, '4')

  /** 输入框加入试剂：能匹配库里试剂则正常参与反应；输入气体名（如「二氧化碳」）则通入气体 */
  function addFromInput() {
    const input = customInput.trim()
    if (!input) return
    const known = findReagentByInput(input)
    if (known) {
      if (contents.includes(known.id)) {
        pushLog(`器皿中已有 ${known.name}。`, 'action')
      } else {
        pushLog(`输入「${input}」识别为：${known.name}（${known.formula}）`, 'action')
        addReagent(known.id)
      }
      setCustomInput('')
      return
    }
    // 气体通入：输入气体名称或化学式（CO₂ / CO2 / 二氧化碳…）即视为向器皿通入该气体
    const gasEntry = Object.values(GASES).find(
      (g) => input === g.name || normalizeSub(input) === normalizeSub(g.formula) || (input.length >= 3 && input.includes(g.name))
    )
    if (gasEntry) {
      setState((prev) => ({ ...prev, gas: gasEntry.id }))
      pushLog(`向器皿中通入 ${gasEntry.name}（${gasEntry.formula}）……`, 'action')
      const hit = contents
        .map((id) => ({ id, gr: REAGENT_MAP[id] ? findGasReaction(gasEntry.id, id) : undefined }))
        .find((x) => x.gr)
      if (hit?.gr) {
        applyReaction({
          name: `${gasEntry.name}与${REAGENT_MAP[hit.id].name}反应`,
          phenomenon: hit.gr.phenomenon,
          equation: hit.gr.equation,
          solutionColor: hit.gr.solutionColor,
          precipitate: hit.gr.precipitate,
          experimentId: hit.gr.experimentId,
          clearGas: true,
        })
      } else if (contents.length > 0) {
        judgeVessel(contents, '常温下通入气体', undefined, [gasEntry.name])
      } else {
        pushLog(`气体通入空器皿，未见明显现象。`, 'phenomenon')
      }
      setCustomInput('')
      return
    }
    // 别名表没有 → 问 AI 识别（如「小苏打」→ 碳酸氢钠）
    pushLog(`正在识别「${input}」……`, 'action')
    void matchReagentByAI(input).then((name) => {
      const rid = name ? REAGENTS.find((x) => x.name === name)?.id : undefined
      if (rid) {
        pushLog(`「${input}」识别为：${REAGENT_MAP[rid].name}（${REAGENT_MAP[rid].formula}）`, 'action')
        addReagent(rid)
      } else {
        pushLog(`「${input}」未能识别为试剂库中的试剂，作为自定义试剂加入。`, 'add')
        const id = `custom-${++logSeq}`
        setContents((prev) => [...prev, id])
        setState((prev) => ({ ...prev, solutionColor: prev.solutionColor ?? CLEAR_LIQUID }))
        judgeVessel([...contents, id], undefined, undefined, [input])
      }
      setCustomInput('')
    })
  }

  const experiment = detectedId ? findExperiment(detectedId) : undefined
  const gasInfo = state.gas ? GASES[state.gas] : null

  return (
    <Card className="mx-auto w-full max-w-[900px]">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FlaskConical className="h-[18px] w-[18px] text-[#d9a441]" /> 虚拟实验台 · 自由尝试
        </CardTitle>
        <CardDescription>
          选器材 → 加试剂 → 点燃酒精灯 / 灼烧，自由组合。每次加试剂都由后台模型按高中化学规律判定是否反应、
          生成什么、什么颜色，并给出高考标准方程式；过滤得到的沉淀会回收到「回收产物」，可以再次加入继续反应（分步实验）。
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 器材 + 操作 */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-ink-muted">器材：</span>
          {VESSELS.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setVessel(v.id)}
              className={cn(
                'cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                vessel === v.id
                  ? 'border-primary bg-primary text-white'
                  : 'border-line bg-white text-ink-muted hover:border-primary/40 hover:text-primary'
              )}
            >
              {v.label}
            </button>
          ))}
          <span className="grow" />
          <Button size="sm" variant={heating ? 'danger' : 'soft'} onClick={toggleHeating}>
            <Flame /> {heating ? '熄灭酒精灯' : '点燃酒精灯'}
          </Button>
          <Button size="sm" variant="soft" onClick={ignite}>
            <Sparkles /> 灼烧
          </Button>
          <Button size="sm" variant="ghost" onClick={resetBench}>
            <Eraser /> 清洗倒空
          </Button>
        </div>

        {/* 仪器附件（可多选叠加） + 过滤/搅拌操作 */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-ink-muted">仪器：</span>
          {ACCESSORIES.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => toggleAccessory(a.id)}
              title={a.tip}
              className={cn(
                'cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                accessories.includes(a.id)
                  ? 'border-primary bg-primary text-white'
                  : 'border-line bg-white text-ink-muted hover:border-primary/40 hover:text-primary'
              )}
            >
              {a.label}
            </button>
          ))}
          <span className="grow" />
          <Button size="sm" variant="soft" onClick={doFilter}>
            过滤
          </Button>
          <Button size="sm" variant="soft" onClick={() => doExtract()}>
            萃取分液
          </Button>
          <Button size="sm" variant="soft" onClick={doStir}>
            搅拌
          </Button>
        </div>

        {/* 实验场景 */}
        <div className="overflow-hidden rounded-[14px] border border-line/70 bg-gradient-to-b from-[#f7faf9] to-[#eef4f1]">
          <LabScene
            vessel={vessel}
            heating={heating}
            solutionColor={state.solutionColor}
            precipitate={state.precipitate}
            flameColor={state.flameColor}
            gasInfo={gasInfo}
            accessories={accessories}
            layers={state.layers}
            filteredSolid={state.filteredSolid}
            contentsLabel={contentsLabel}
            precipName={state.precipitate?.name ?? null}
          />
        </div>

        {/* 反应式汇总：本次实验里发生过的所有反应都累积展示，新的在上 */}
        {reactions.length > 0 && (
          <div className="rounded-[12px] border border-primary/25 bg-white/80 px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <Badge className="bg-primary text-white">
                <FlaskConical className="size-3" /> 反应式汇总
              </Badge>
              <span className="text-[11px] text-ink-muted">
                共 {reactions.length} 个反应{reactions.length > 1 ? '，按发生时间倒序' : ''}
              </span>
            </div>
            <div className="mt-1.5 grid gap-1">
              {reactions.map((r, i) => (
                <div key={r.equation} className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span
                    className={cn(
                      'font-mono text-[13px] text-ink',
                      i === 0 && reactions.length > 1 ? 'font-semibold' : ''
                    )}
                  >
                    {r.equation}
                  </span>
                  <span className="text-[11px] text-ink-muted">
                    （{r.name}
                    {i === 0 && reactions.length > 1 ? ' · 最新' : ''}）
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 识别到的实验 */}
        {experiment && (
          <div className="rounded-[12px] border border-primary/25 bg-primary-soft/60 p-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-primary text-white">
                <Lightbulb className="size-3" /> 识别到高中实验
              </Badge>
              <span className="text-sm font-bold text-primary-dark">{experiment.name}</span>
              <Badge variant="muted" className="text-ink-muted">
                {experiment.part} · {experiment.book}
              </Badge>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
              实验目的：{experiment.purpose}
            </p>
            <ul className="mt-1.5 space-y-1">
              {experiment.mistakes.slice(0, 2).map((m, i) => (
                <li key={i} className="text-xs leading-relaxed text-ink">
                  ⚠️ 易错点 {i + 1}：{m}
                </li>
              ))}
            </ul>
            <p className="mt-1.5 text-[11px] text-ink-muted/80">
              完整易错点见下方「高中化学实验 · 易错点速查」。识别只看试剂组合是否对应，不要求完全按课本步骤操作。
            </p>
          </div>
        )}

        {/* 试剂架 */}
        <div className="space-y-2">
          {/* 调配提示横幅 */}
          {focus && (
            <div className="flex flex-wrap items-center gap-2 rounded-[10px] border border-[#e8b4b4] bg-[#fdeeee] px-3 py-2">
              <span className="text-xs font-semibold text-[#c23b3b]">
                正在调配：{focus.expName} · 易错点{NUMBERS[focus.index]}——所需试剂已标红
              </span>
              <span className="grow" />
              <Button size="sm" variant="danger" onClick={addFocusReagents}>
                <Plus /> 一键加入所需试剂
              </Button>
              <Button size="sm" variant="ghost" onClick={onClearFocus}>
                清除标记
              </Button>
            </div>
          )}
          {/* 自定义输入 */}
          <div className="flex items-center gap-2">
            <input
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') addFromInput()
              }}
              placeholder="直接输入试剂或气体名，如：水、稀盐酸、NaOH、二氧化碳、CO2、FeCl₃……"
              className="min-w-0 grow rounded-[10px] border border-line bg-white px-3 py-1.5 text-sm text-ink outline-none placeholder:text-ink-muted/60 focus:border-primary/60"
            />
            <Button size="sm" onClick={addFromInput}>
              <Plus /> 加入
            </Button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORY_LABELS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={cn(
                  'cursor-pointer rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors',
                  category === c.id
                    ? 'bg-primary text-white'
                    : 'bg-primary-soft/70 text-ink-muted hover:text-primary'
                )}
              >
                {c.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {shownReagents.map((r) => {
              const inVessel = contents.includes(r.id)
              const needed = focusSet.has(r.id)
              return (
                <button
                  key={r.id}
                  type="button"
                  disabled={inVessel}
                  onClick={() => addReagent(r.id)}
                  title={needed ? `${r.formula}（易错点所需试剂）` : r.formula}
                  className={cn(
                    'cursor-pointer rounded-lg border px-2.5 py-1 text-xs transition-colors',
                    inVessel
                      ? 'cursor-not-allowed border-line/60 bg-line/20 text-ink-muted/50 line-through'
                      : needed
                        ? 'border-[#e05252] bg-[#fdeeee] font-semibold text-[#c23b3b] shadow-[0_0_0_3px_rgba(224,82,82,0.15)] hover:bg-[#e05252] hover:text-white'
                        : 'border-line bg-white text-ink hover:border-primary/50 hover:bg-primary-soft/50 hover:text-primary-dark'
                  )}
                >
                  {r.name}
                  {r.solid && <span className="ml-1 text-[10px] text-ink-muted/70">固</span>}
                  {needed && !inVessel && <span className="ml-1 text-[10px]">需</span>}
                </button>
              )
            })}
          </div>
        </div>

        {/* 回收产物：过滤得到的沉淀可再次加入实验台，实现分步实验 */}
        {collected.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-ink-muted">回收产物：</span>
            {collected.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => addCollected(c)}
                title="点击加入实验台继续反应"
                className="cursor-pointer rounded-lg border border-dashed border-primary/40 bg-primary-soft/40 px-2.5 py-1 text-xs text-ink transition-colors hover:border-primary hover:bg-primary-soft/70 hover:text-primary-dark"
              >
                {c.name}
              </button>
            ))}
            <span className="text-[11px] text-ink-muted/70">（过滤得到的沉淀，点击再次加入继续做实验）</span>
          </div>
        )}

        {/* 现象记录 */}
        <div className="rounded-[12px] border border-line/70 bg-white/80 p-3">
          <p className="mb-1.5 text-xs font-bold text-ink-muted">现象记录</p>
          {log.length === 0 ? (
            <p className="text-xs text-ink-muted/70">
              还没有操作。试试：装上分液漏斗，加「碘水」和「四氯化碳」——条件齐了会自动萃取分液……
            </p>
          ) : (
            <ul className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
              {log.map((e) => (
                <li
                  key={e.id}
                  className={cn(
                    'text-xs leading-relaxed',
                    e.kind === 'phenomenon' && 'font-medium text-primary-dark',
                    e.kind === 'action' && 'text-ink-muted/80',
                    e.kind === 'add' && 'text-ink-muted'
                  )}
                >
                  {e.text}
                  {e.equation && (
                    <span className="mt-0.5 block font-mono text-[11px] text-ink-muted/80">
                      {e.equation}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

/* ───────────────── 场景绘制 ───────────────── */

const GLASS = '#cfe0da'
const GLASS_STROKE = '#8fb0a6'

function LabScene(props: {
  vessel: VesselId
  heating: boolean
  solutionColor: string | null
  precipitate: { color: string; name: string } | null
  flameColor: string | null
  gasInfo: { name: string; formula: string; color: string; note: string } | null
  accessories: AccessoryId[]
  layers: { top: { color: string; name: string } | null; bottom: { color: string; name: string } | null } | null
  filteredSolid: { name: string; color: string } | null
  /** 器皿内容物标注（试剂名 + 生成物，顿号分隔；空串不显示） */
  contentsLabel: string
  /** 当前沉淀名（跟在内含标注后面显示） */
  precipName: string | null
}) {
  const { vessel, heating, solutionColor, precipitate, flameColor, gasInfo, accessories, layers, filteredSolid, contentsLabel, precipName } = props
  return (
    <svg
      viewBox="0 0 460 280"
      className="mx-auto block h-auto w-full max-w-[460px]"
      role="img"
      aria-label="虚拟化学实验台场景"
    >
      <style>{`
        @keyframes lab-bub { 0% { transform: translateY(0); opacity: .9 } 100% { transform: translateY(-26px); opacity: 0 } }
        @keyframes lab-gas { 0% { transform: translateY(0); opacity: .85 } 50% { opacity: .55 } 100% { transform: translateY(-8px); opacity: .25 } }
        @keyframes lab-flame { 0%,100% { transform: scaleY(1) } 50% { transform: scaleY(1.22) } }
        @keyframes lab-drip { 0% { transform: translateY(0); opacity: .85 } 80% { opacity: .55 } 100% { transform: translateY(20px); opacity: 0 } }
        .lab-bub { animation: lab-bub 1.4s linear infinite; }
        .lab-gas { animation: lab-gas 2.2s ease-in-out infinite; }
        .lab-flame { animation: lab-flame .35s ease-in-out infinite; transform-origin: center bottom; }
        .lab-drip { animation: lab-drip 1s linear infinite; }
      `}</style>

      {/* 桌面 */}
      <rect x="30" y="228" width="400" height="10" rx="4" fill="#d9c9a8" />
      <rect x="30" y="238" width="400" height="6" fill="#c4b190" />

      {/* 物质标注：器皿内含的试剂与生成物，沉淀名跟在后面 */}
      {contentsLabel && (
        <text x="230" y="260" textAnchor="middle" fontSize="11" fontWeight="600" fill="#52695f">
          内含：{contentsLabel}
          {precipName ? `　·　沉淀：${precipName}` : ''}
        </text>
      )}

      {/* 铁架台 */}
      <rect x="96" y="120" width="6" height="110" fill="#8a9aa0" />
      <rect x="96" y="128" width="70" height="6" rx="3" fill="#8a9aa0" />
      <circle cx="164" cy="131" r="4" fill="#6f838b" />

      {/* 酒精灯（加热时） */}
      {heating && (
        <g>
          <path d="M196 246 q14 -4 28 0 l-3 12 h-22 z" fill="#9db4bd" />
          <ellipse className="lab-flame" cx="210" cy="236" rx="7" ry="14" fill="#f59e42" />
          <ellipse className="lab-flame" cx="210" cy="240" rx="4" ry="8" fill="#fbd45c" />
        </g>
      )}

      {/* 器皿 */}
      <VesselShape vessel={vessel} />

      {/* 液体（萃取分液后显示两层） */}
      {layers && (layers.top || layers.bottom) ? (
        <LiquidFill
          vessel={vessel}
          color={layers.bottom?.color ?? CLEAR_LIQUID}
          topColor={layers.top?.color ?? CLEAR_LIQUID}
        />
      ) : (
        solutionColor && <LiquidFill vessel={vessel} color={solutionColor} />
      )}

      {/* 沉淀 */}
      {precipitate && (
        <ellipse
          cx="210"
          cy={vessel === 'flask' ? 215 : vessel === 'tube' ? 203 : 211}
          rx={vessel === 'tube' ? 11 : 26}
          ry={vessel === 'tube' ? 5 : 7}
          fill={precipitate.color}
          opacity="0.9"
        />
      )}

      {/* 仪器附件（横向错开避免互相遮挡） */}
      {accessories.includes('sepfunnel') && (
        <g>
          <path d="M188 28 C204 36 206 48 200 56 C195 63 181 63 176 56 C170 48 172 36 188 28 Z" fill={GLASS} fillOpacity="0.35" stroke={GLASS_STROKE} strokeWidth="2.5" />
          <rect x="184" y="62" width="8" height="22" fill={GLASS} fillOpacity="0.35" stroke={GLASS_STROKE} strokeWidth="2" />
          <rect x="177" y="84" width="22" height="5" rx="2" fill="#6f838b" />
          <rect x="184" y="89" width="8" height="17" fill={GLASS} fillOpacity="0.35" stroke={GLASS_STROKE} strokeWidth="2" />
        </g>
      )}
      {accessories.includes('funnel') && (
        <g>
          {/* 滤纸（锥形，略高出漏斗口） */}
          <path d="M250 52 L270 82 L290 52" fill="#f7f3e8" fillOpacity="0.9" stroke="#c9b98f" strokeWidth="1.5" />
          <path d="M260 54 L270 76 M280 54 L270 76" stroke="#c9b98f" strokeWidth="1" fill="none" opacity="0.7" />
          {/* 混合液中有沉淀时：滤纸截留固体 */}
          {precipitate && <ellipse cx="270" cy="78" rx="9" ry="3.5" fill={precipitate.color} opacity="0.95" />}
          {/* 漏斗：颈管伸入烧杯、下端管口紧靠烧杯内壁（三靠） */}
          <ellipse cx="270" cy="56" rx="26" ry="7" fill={GLASS} fillOpacity="0.2" stroke={GLASS_STROKE} strokeWidth="2.5" />
          <path d="M246 56 L270 88 L294 56" fill="none" stroke={GLASS_STROKE} strokeWidth="2.5" />
          <rect x="264" y="86" width="8" height="90" fill={GLASS} fillOpacity="0.2" stroke={GLASS_STROKE} strokeWidth="2" />
          {/* 倾倒的小试管：把器皿内的液体倒入滤纸 */}
          {solutionColor && (
            <g>
              <g transform="rotate(50 218 40)">
                <rect x="210" y="16" width="16" height="48" rx="8" fill={GLASS} fillOpacity="0.35" stroke={GLASS_STROKE} strokeWidth="2" />
                <rect x="213" y="20" width="10" height="14" rx="5" fill={solutionColor} opacity="0.8" />
              </g>
              {/* 倾倒液流 */}
              <path d="M241 32 Q252 44 266 58" fill="none" stroke={solutionColor} strokeWidth="3.5" strokeLinecap="round" opacity="0.75" />
              {/* 玻璃棒引流（装了玻璃棒时） */}
              {accessories.includes('rod') && (
                <line x1="245" y1="26" x2="263" y2="57" stroke={GLASS_STROKE} strokeWidth="4" strokeLinecap="round" opacity="0.9" />
              )}
            </g>
          )}
          {/* 滤液沿内壁滴入下方接收烧杯 */}
          {solutionColor && (
            <g>
              {[0, 1].map((i) => (
                <circle key={i} className="lab-drip" cx="269" cy="178" r="2.5" fill={solutionColor} opacity="0.8" style={{ animationDelay: `${i * 0.5}s` }} />
              ))}
            </g>
          )}
          {/* 接收烧杯：滤液流入 */}
          <path d="M262 152 L262 224 L312 224 L312 152" fill={GLASS} fillOpacity="0.2" stroke={GLASS_STROKE} strokeWidth="2.5" />
          {solutionColor && (
            <g>
              <rect x="264" y="198" width="46" height="24" fill={solutionColor} opacity="0.75" />
              <ellipse cx="287" cy="198" rx="23" ry="3.5" fill={solutionColor} opacity="0.55" />
            </g>
          )}
          {/* 滤出的固体放到一旁并标注成分 */}
          {filteredSolid && (
            <g>
              <text x="366" y="206" textAnchor="middle" fontSize="11" fontWeight="700" fill="#274036">
                {filteredSolid.name}
              </text>
              <path d="M350 226 Q356 216 366 220 Q378 214 384 224 Z" fill={filteredSolid.color} opacity="0.95" />
              <text x="366" y="236" textAnchor="middle" fontSize="9" fill="#6b7f74">（滤纸截留固体）</text>
            </g>
          )}
        </g>
      )}
      {accessories.includes('thistle') && (
        <g>
          <ellipse cx="232" cy="46" rx="18" ry="6" fill={GLASS} fillOpacity="0.35" stroke={GLASS_STROKE} strokeWidth="2.5" />
          <path d="M214 46 L232 60 L250 46" fill="none" stroke={GLASS_STROKE} strokeWidth="2.5" />
          <rect x="228" y="58" width="8" height="124" fill={GLASS} fillOpacity="0.35" stroke={GLASS_STROKE} strokeWidth="2" />
        </g>
      )}
      {accessories.includes('rod') && (
        <line x1="256" y1="84" x2="224" y2="192" stroke={GLASS_STROKE} strokeWidth="5" strokeLinecap="round" opacity="0.9" />
      )}

      {/* 气泡（有液体且有气体时） */}
      {gasInfo && solutionColor && (
        <g>
          {[0, 1, 2, 3].map((i) => (
            <circle
              key={i}
              className="lab-bub"
              cx={vessel === 'tube' ? 202 + i * 6 : 196 + i * 10}
              cy={vessel === 'flask' ? 204 : vessel === 'tube' ? 198 : 200}
              r={3 + (i % 2)}
              fill="none"
              stroke="#ffffff"
              strokeWidth="1.6"
              style={{ animationDelay: `${i * 0.35}s` }}
            />
          ))}
        </g>
      )}

      {/* 气体云 */}
      {gasInfo && (
        <g className="lab-gas">
          <ellipse cx="230" cy="82" rx="58" ry="26" fill={gasInfo.color} opacity="0.75" />
          <ellipse cx="268" cy="70" rx="34" ry="16" fill={gasInfo.color} opacity="0.55" />
          <text x="230" y="78" textAnchor="middle" fontSize="13" fontWeight="700" fill="#274036">
            {gasInfo.formula} {gasInfo.name}
          </text>
          <text x="230" y="94" textAnchor="middle" fontSize="10" fill="#274036" opacity="0.8">
            {gasInfo.note}
          </text>
        </g>
      )}

      {/* 焰色试验火焰 */}
      {flameColor && !gasInfo && (
        <g>
          <ellipse className="lab-flame" cx="230" cy="150" rx="46" ry="30" fill={flameColor} opacity="0.8" />
          <ellipse className="lab-flame" cx="230" cy="158" rx="24" ry="16" fill="#ffffff" opacity="0.5" />
        </g>
      )}
    </svg>
  )
}

function VesselShape({ vessel }: { vessel: VesselId }) {
  const common = { fill: GLASS, fillOpacity: 0.35, stroke: GLASS_STROKE, strokeWidth: 2.5 }
  if (vessel === 'flask') {
    return (
      <g>
        {/* 瓶颈（下端插入球形瓶身） */}
        <rect x="201" y="102" width="18" height="40" {...common} />
        {/* 球形瓶身 */}
        <circle cx="210" cy="182" r="42" {...common} />
        {/* 瓶口沿（紧贴瓶颈顶部） */}
        <rect x="197" y="96" width="26" height="6" rx="3" {...common} />
      </g>
    )
  }
  if (vessel === 'conical') {
    return (
      <g>
        <rect x="200" y="104" width="20" height="30" {...common} />
        <path d="M200 134 L160 216 L260 216 L220 134 Z" {...common} />
        <rect x="194" y="98" width="32" height="8" rx="3" {...common} />
      </g>
    )
  }
  if (vessel === 'tube') {
    return (
      <g>
        {/* 管身：竖直、平底直壁过渡到半球形圆底 */}
        <path d="M196 108 L196 199 A15 15 0 0 0 226 199 L226 108 Z" {...common} />
        {/* 管口卷边（外翻唇口） */}
        <rect x="191" y="101" width="40" height="8" rx="4" {...common} />
        {/* 玻璃高光 */}
        <line x1="203" y1="118" x2="203" y2="194" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" opacity="0.45" />
        <line x1="219" y1="122" x2="219" y2="150" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" opacity="0.25" />
      </g>
    )
  }
  return (
    <g>
      <path d="M170 130 L170 216 L250 216 L250 130" {...common} fill="none" />
      <path d="M170 130 l-10 -9 M170 130 l12 -9" {...common} fill="none" />
    </g>
  )
}

/** 各器皿液体区域的上下边界与分层线（用于萃取分层的裁切） */
const LIQUID_BOUNDS: Record<VesselId, [number, number, number]> = {
  flask: [150, 192, 224],
  conical: [196, 204, 216],
  tube: [178, 194, 210],
  beaker: [196, 204, 214],
}

function LiquidFill({ vessel, color, topColor }: { vessel: VesselId; color: string; topColor?: string }) {
  const isClear = color === CLEAR_LIQUID
  const opacity = isClear ? 0.4 : 0.8
  const shape = (fill: string, o: number) => {
    if (vessel === 'flask') {
      // 圆形瓶身底部的圆缺：弦（液面）+ 下弧（瓶底），圆心 (210,182) r=42
      return <path d="M169.2 192 A42 42 0 0 0 250.8 192 Z" fill={fill} opacity={o} />
    }
    if (vessel === 'conical') {
      return <path d="M180 196 L164 214 L256 214 L240 196 Z" fill={fill} opacity={o} />
    }
    if (vessel === 'tube') {
      // 液体沉在管底：直壁 + 半球底（裁切决定液面高度）
      return <path d="M198 176 L198 199 A13 13 0 0 0 224 199 L224 176 Z" fill={fill} opacity={o} />
    }
    return <rect x="174" y="196" width="72" height="18" fill={fill} opacity={o} />
  }
  if (!topColor) return shape(color, opacity)
  // 分层：用裁切把液体区域上下分成两层（topColor 为上层）
  const [y0, ym, y1] = LIQUID_BOUNDS[vessel]
  return (
    <g>
      <defs>
        <clipPath id="lab-liquid-top">
          <rect x="110" y={y0} width="240" height={ym - y0} />
        </clipPath>
        <clipPath id="lab-liquid-bottom">
          <rect x="110" y={ym} width="240" height={y1 - ym} />
        </clipPath>
      </defs>
      <g clipPath="url(#lab-liquid-top)">{shape(topColor, 0.85)}</g>
      <g clipPath="url(#lab-liquid-bottom)">{shape(color, opacity)}</g>
    </g>
  )
}
