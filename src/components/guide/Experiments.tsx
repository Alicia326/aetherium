import { useMemo, useState } from 'react'
import { ChevronDown, FlaskConical, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { EXPERIMENTS, type ChemExperiment } from '@/data/experiments'
import { getMistakeReagentIds } from '@/data/mistakeReagents'
import { cn } from '@/lib/utils'

type PartFilter = '全部' | '必修' | '选择性必修'

const PARTS: PartFilter[] = ['全部', '必修', '选择性必修']

/** 易错点序号（①②③……） */
const NUMBERS = ['①', '②', '③', '④', '⑤', '⑥'] as const

export interface ActiveMistake {
  expId: string
  index: number
}

interface ExperimentsProps {
  /** 实验台上正在调配的易错点（高亮显示） */
  activeMistake?: ActiveMistake | null
  /** 点击带试剂的易错点 → 通知实验台标红所需试剂 */
  onMistakeFocus?: (exp: ChemExperiment, index: number) => void
}

/** 「高中化学实验」栏：29 个必做/重点实验 + 易错点速查（现位于「实验设计」页） */
export function Experiments({ activeMistake, onMistakeFocus }: ExperimentsProps) {
  const [part, setPart] = useState<PartFilter>('全部')
  const [keyword, setKeyword] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)

  const list = useMemo(() => {
    const kw = keyword.trim().toLowerCase()
    return EXPERIMENTS.filter(
      (e) =>
        (part === '全部' || e.part === part) &&
        (!kw || e.name.toLowerCase().includes(kw) || e.purpose.toLowerCase().includes(kw))
    )
  }, [part, keyword])

  const requiredCount = EXPERIMENTS.filter((e) => e.tag === '课标必做').length

  /** 进入上方实验台调配：选中该实验第一条带试剂的易错点（标红试剂 + 滚到实验台） */
  function bringToBench(e: ChemExperiment) {
    const first = e.mistakes.findIndex((_, i) => getMistakeReagentIds(e.id, i).length > 0)
    if (first < 0 || !onMistakeFocus) {
      toast.info(`「${e.name}」以操作要点为主（检漏、搅拌、读数等），没有可直接调配的试剂组合，可以在实验台自由尝试。`)
      return
    }
    onMistakeFocus(e, first)
  }

  return (
    <Card className="mx-auto w-full max-w-[900px]">
      <CardHeader className="flex items-start justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <FlaskConical className="h-[18px] w-[18px] text-primary" /> 高中化学实验 · 易错点速查
          </CardTitle>
          <CardDescription className="mt-1">
            {EXPERIMENTS.length} 个实验（课标必做 {requiredCount} 个 + 教材重点），点开看实验目的与易错点
          </CardDescription>
        </div>
        <div className="text-right text-xs text-ink-muted">
          当前显示 <span className="font-semibold text-ink">{list.length}</span> 个
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {/* 筛选与搜索 */}
        <div className="flex flex-wrap items-center gap-2">
          {PARTS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPart(p)}
              className={cn(
                'cursor-pointer rounded-full border px-3 py-1 text-[12.5px] font-medium transition-colors',
                part === p
                  ? 'border-primary bg-primary text-white'
                  : 'border-line bg-surface-soft text-ink-muted hover:border-[#bcd4cd] hover:text-ink'
              )}
            >
              {p}
            </button>
          ))}
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="搜索实验名，如：滴定、胶体……"
            className="ml-auto w-[190px] rounded-full border border-line bg-surface-soft px-3.5 py-1.5 text-[12.5px] outline-none transition-colors placeholder:text-[#a8b5b1] focus:border-primary focus:bg-white"
          />
        </div>

        {/* 实验列表 */}
        <div className="mt-3 grid gap-2">
          {list.map((e) => {
            const open = openId === e.id
            return (
              <div
                key={e.id}
                className={cn(
                  'rounded-[12px] border transition-colors',
                  open ? 'border-[#bcd4cd] bg-[#f4faf7]' : 'border-line bg-surface-soft hover:border-[#bcd4cd]'
                )}
              >
                <button
                  type="button"
                  onClick={() => setOpenId(open ? null : e.id)}
                  className="flex w-full cursor-pointer flex-wrap items-center gap-x-2 gap-y-1 px-3.5 py-2.5 text-left"
                >
                  <ChevronDown
                    className={cn('h-4 w-4 shrink-0 text-ink-muted transition-transform', open && 'rotate-180')}
                  />
                  <span className="text-[14px] font-semibold">{e.name}</span>
                  <Badge variant={e.tag === '课标必做' ? 'danger' : 'muted'}>{e.tag}</Badge>
                  <Badge variant={e.part === '必修' ? 'primary' : 'info'}>{e.part}</Badge>
                  <span className="ml-auto text-[11.5px] text-ink-muted">{e.book}</span>
                </button>
                {open && (
                  <div className="px-3.5 pb-3.5">
                    <p className="rounded-[10px] border border-line bg-white px-3 py-2.5 text-[13px] leading-relaxed text-ink">
                      <span className="font-semibold text-primary-dark">实验目的：</span>
                      {e.purpose}
                    </p>
                    <div className="mt-2 rounded-[10px] border border-[#f3c1c1] bg-[#fdf4f4] px-3 py-2.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <div className="flex items-center gap-1.5 text-[13px] font-semibold text-danger">
                          <TriangleAlert className="h-4 w-4" /> 易错点
                        </div>
                        <span className="text-[11px] text-ink-muted">
                          带序号的可点击：点它去上方实验台，所需试剂会标红
                        </span>
                      </div>
                      <ul className="mt-1.5 grid gap-1.5">
                        {e.mistakes.map((m, i) => {
                          const reagents = getMistakeReagentIds(e.id, i)
                          const clickable = reagents.length > 0 && !!onMistakeFocus
                          const active = activeMistake?.expId === e.id && activeMistake.index === i
                          return (
                            <li key={i} className="flex gap-2 text-[13px] leading-relaxed text-ink">
                              {clickable ? (
                                <button
                                  type="button"
                                  onClick={() => onMistakeFocus?.(e, i)}
                                  title="点击后在实验台标红所需试剂"
                                  className={cn(
                                    'mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded-full border text-center text-[11px] font-bold leading-none transition-all',
                                    active
                                      ? 'border-[#c23b3b] bg-[#c23b3b] text-white shadow-[0_0_0_3px_rgba(194,59,59,0.18)]'
                                      : 'border-danger/50 bg-white text-danger hover:bg-danger hover:text-white'
                                  )}
                                >
                                  {NUMBERS[i]}
                                </button>
                              ) : (
                                <span className="mt-0.5 h-5 w-5 shrink-0 text-center text-[13px] font-semibold leading-none text-danger/70">
                                  {NUMBERS[i]}
                                </span>
                              )}
                              <span className={cn(active && 'font-semibold text-[#c23b3b]')}>{m}</span>
                            </li>
                          )
                        })}
                      </ul>
                    </div>
                    <Button variant="soft" size="sm" className="mt-2.5" onClick={() => bringToBench(e)}>
                      带入实验台调配
                    </Button>
                  </div>
                )}
              </div>
            )
          })}
          {list.length === 0 && (
            <p className="py-6 text-center text-[13px] text-ink-muted">没有匹配「{keyword}」的实验，换个关键词试试</p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
