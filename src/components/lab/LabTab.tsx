import { LabBench } from '@/components/lab/LabBench'
import { Experiments } from '@/components/guide/Experiments'

/** 「实验设计」页：虚拟实验台（自由尝试 + 自动识别课本实验）+ 实验易错点速查 */
export function LabTab() {
  return (
    <div className="space-y-6">
      <LabBench />
      <Experiments />
    </div>
  )
}
