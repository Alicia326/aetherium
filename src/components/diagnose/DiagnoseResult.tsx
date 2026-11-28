import { CheckCircle2, Compass, FileText, KeyRound, Link2, Search, Target } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Markdown } from '@/components/Markdown'
import type { DiagnosisReport } from '@/types'

const block = 'mb-3 rounded-xl border border-line bg-surface-soft p-3.5'
const blockTitle = 'mb-2 flex items-center gap-1.5 text-[14.5px] font-semibold text-primary-dark'

interface Props {
  data: DiagnosisReport
  /** 提供时显示「去引导学习」跳转按钮（历史详情里不显示） */
  onJump?: (topic: string, note?: string) => void
}

export function DiagnoseResult({ data, onJump }: Props) {
  const questionType = data.question_type.split(/[，,、/]/)[0].trim() || data.question_type

  return (
    <div>
      <div className={block}>
        <h3 className={blockTitle}>
          <FileText className="size-4" /> 内容概述
        </h3>
        <Markdown>{data.summary || '—'}</Markdown>
      </div>

      {data.question_type && (
        <div className="mb-3 rounded-xl border border-[#dbe4fb] bg-[#eef3ff] p-3.5">
          <h3 className="mb-2 flex items-center gap-1.5 text-[14.5px] font-semibold text-primary-dark">
            <Target className="size-4" /> 题型识别
          </h3>
          <span className="inline-block rounded-lg border border-[#dbe4fb] bg-white px-3 py-1.5 text-[15px] font-bold text-[#4a56a8]">
            {data.question_type}
          </span>
          {data.type_structure && (
            <div className="mt-2">
              <Markdown>{data.type_structure}</Markdown>
            </div>
          )}
          {onJump && (
            <Button
              variant="soft"
              size="sm"
              className="mt-2.5"
              onClick={() => onJump(questionType)}
            >
              <Compass /> 针对这个题型去引导学习
            </Button>
          )}
        </div>
      )}

      {data.knowledge_points.length > 0 && (
        <div className={block}>
          <h3 className={blockTitle}>
            <KeyRound className="size-4" /> 涉及知识点
          </h3>
          <ul className="m-0 space-y-1 pl-4 text-[13.5px]">
            {data.knowledge_points.map((k, i) => (
              <li key={i}>
                <Markdown>{k}</Markdown>
                {onJump && k.trim() && (
                  <Button
                    variant="soft"
                    size="sm"
                    className="ml-1.5 h-6 rounded-md px-2 text-[11px]"
                    onClick={() => onJump(k)}
                  >
                    去引导学习 →
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {data.error_causes.length > 0 && (
        <div className={block}>
          <h3 className={blockTitle}>
            <Search className="size-4" /> 错因诊断
            <span className="font-normal text-xs text-ink-muted">（按解题链条顺序）</span>
          </h3>
          {data.error_causes.map((m, idx) => {
            const note = `${m.point}，错因：${m.why_wrong || ''}`
            return (
              <div
                key={idx}
                className="my-2.5 rounded-lg border-l-[3px] border-accent bg-white p-2.5"
              >
                <div className="flex items-center gap-2">
                  <span className="grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full bg-accent text-xs font-bold text-white">
                    {idx + 1}
                  </span>
                  <span className="text-sm font-semibold text-[#8a5a12]">{m.point}</span>
                </div>
                {(m.stage || m.cause_type) && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {m.stage && <Badge variant="primary">环节：{m.stage}</Badge>}
                    {m.cause_type && <Badge variant="danger">{m.cause_type}</Badge>}
                  </div>
                )}
                {m.why_wrong && (
                  <div className="mt-1.5 text-[13px]">
                    <span className="mr-1 font-semibold text-ink-muted">错因：</span>
                    <Markdown>{m.why_wrong}</Markdown>
                  </div>
                )}
                {m.correct && (
                  <div className="mt-1 text-[13px]">
                    <span className="mr-1 font-semibold text-ink-muted">正确思路：</span>
                    <Markdown>{m.correct}</Markdown>
                  </div>
                )}
                {m.analogy && (
                  <div className="mt-2 flex items-start gap-1.5 rounded-lg bg-primary-soft p-2 text-[12.5px] text-primary-dark">
                    <Link2 className="mt-0.5 size-3.5 shrink-0" />
                    <span>类比已学：{m.analogy}</span>
                  </div>
                )}
                {onJump && (m.learn_topic || m.point) && (
                  <Button
                    variant="soft"
                    size="sm"
                    className="mt-2"
                    onClick={() => onJump(m.learn_topic || m.point, note)}
                  >
                    <Compass /> 就这一点去引导学习
                  </Button>
                )}
              </div>
            )
          })}
        </div>
      )}

      {data.advice && (
        <div className="mb-0 rounded-xl border border-line bg-primary-soft p-3.5">
          <h3 className={blockTitle}>
            <CheckCircle2 className="size-4" /> 学习建议
          </h3>
          <Markdown>{data.advice}</Markdown>
        </div>
      )}
    </div>
  )
}
