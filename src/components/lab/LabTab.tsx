import { useCallback, useState } from 'react'
import { LabBench, type MistakeFocus } from '@/components/lab/LabBench'
import { Experiments } from '@/components/guide/Experiments'
import type { ChemExperiment } from '@/data/experiments'
import { getMistakeReagentIds } from '@/data/mistakeReagents'
import { toast } from 'sonner'

/** 「实验设计」页：虚拟实验台（自由尝试 + 自动识别课本实验）+ 实验易错点速查 */
export function LabTab() {
  /** 正在调配的易错点（点下方易错点序号后设置） */
  const [focus, setFocus] = useState<MistakeFocus | null>(null)

  /** 点击某条易错点 → 实验台标红所需试剂并滚回顶部 */
  const handleMistakeFocus = useCallback((exp: ChemExperiment, index: number) => {
    const reagents = getMistakeReagentIds(exp.id, index)
    if (reagents.length === 0) return
    setFocus({ expId: exp.id, expName: exp.name, index, reagents })
    window.scrollTo({ top: 0, behavior: 'smooth' })
    toast.success(`已在实验台标红「${exp.name}」易错点 ${index + 1} 所需试剂，去调配试试`)
  }, [])

  return (
    <div className="space-y-6">
      <LabBench focus={focus} onClearFocus={() => setFocus(null)} />
      <Experiments
        activeMistake={focus ? { expId: focus.expId, index: focus.index } : null}
        onMistakeFocus={handleMistakeFocus}
      />
    </div>
  )
}
