import { useRef, type ReactNode } from 'react'
import { ClipboardList, Link2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Markdown } from '@/components/Markdown'
import type { GuideEntry } from '@/types'

const block = 'rounded-xl border border-line bg-surface-soft p-3.5'
const blockTitle = 'mb-2 flex items-center gap-1.5 text-[14.5px] font-semibold text-primary-dark'

interface Props {
  entries: GuideEntry[]
  /** 是否显示作答 / 追问输入框（只在实时对话中为 true，历史详情里为 false） */
  interactive?: boolean
  onAnswer?: (text: string) => void
  onFollowup?: (text: string) => void
  /** 点击「生成学习总结」按钮 */
  onSummary?: () => void
  /** 总结生成中，按钮禁用 */
  summaryLoading?: boolean
}

/** 引导学习对话流（实时对话与历史详情共用） */
export function Conversation({
  entries,
  interactive = false,
  onAnswer,
  onFollowup,
  onSummary,
  summaryLoading = false,
}: Props) {
  if (entries.length === 0) {
    return (
      <div className="flex min-h-[280px] flex-col items-center justify-start pt-10 text-center text-ink-muted">
        <div className="mb-3 grid h-14 w-14 place-items-center rounded-2xl border border-line bg-primary-soft/80 text-[26px]">
          💭
        </div>
        <p className="text-[13.5px] leading-snug">
          填写左侧主题，点击「生成引导问题」
          <br />
          开始一次独立思考之旅
        </p>
      </div>
    )
  }

  return (
    <div>
      {entries.map((entry, i) => (
        <EntryView
          key={i}
          entry={entry}
          interactive={interactive}
          isLast={i === entries.length - 1}
          onAnswer={onAnswer}
          onFollowup={onFollowup}
          onSummary={onSummary}
          summaryLoading={summaryLoading}
        />
      ))}
    </div>
  )
}

function EntryView({
  entry,
  interactive,
  isLast,
  onAnswer,
  onFollowup,
  onSummary,
  summaryLoading,
}: {
  entry: GuideEntry
  interactive: boolean
  isLast: boolean
  onAnswer?: (text: string) => void
  onFollowup?: (text: string) => void
  onSummary?: () => void
  summaryLoading?: boolean
}) {
  switch (entry.type) {
    case 'setup': {
      const meta = `学段：${entry.grade}${entry.learned ? ` · 已学：${entry.learned}` : ''}`
      return (
        <UserMsg name="我" avatar="🧑‍🎓">
          <p>
            <strong>主题：</strong>
            {entry.topic}
          </p>
          <p className="mt-0.5 text-[12.5px] text-ink-muted">{meta}</p>
        </UserMsg>
      )
    }
    case 'guide1':
      return (
        <AiMsg avatar="🧪">
          <Badge variant="accent">第一步 · 先导思考</Badge>
          {entry.data.intro && <Markdown>{entry.data.intro}</Markdown>}
          {entry.data.anchor && (
            <div className={`${block} border-[#f3dcb6] bg-accent-soft`}>
              <h3 className={blockTitle}>
                <Link2 className="size-4" /> 类比锚点
              </h3>
              <Markdown>{entry.data.anchor}</Markdown>
            </div>
          )}
          {entry.data.questions.length > 0 && (
            <div className={block}>
              <h3 className={blockTitle}>❓ 想一想</h3>
              <ol className="m-0 list-decimal space-y-1 pl-5 text-[13.5px]">
                {entry.data.questions.map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ol>
            </div>
          )}
          {entry.data.hint && <p className="text-[12.5px] text-ink-muted">💡 {entry.data.hint}</p>}
          {interactive && isLast && <AnswerBox onSubmit={onAnswer} />}
        </AiMsg>
      )
    case 'aiRaw':
      return (
        <AiMsg avatar="🧪">
          <Markdown>{entry.text}</Markdown>
          {interactive && isLast && <AnswerBox onSubmit={onAnswer} />}
        </AiMsg>
      )
    case 'answer':
      return (
        <UserMsg name="我" avatar="🧑‍🎓">
          <p>{entry.text}</p>
        </UserMsg>
      )
    case 'guide2':
      return (
        <AiMsg avatar="🧪">
          <Badge variant="primary">第二步 · 解析与易错点</Badge>
          {entry.data.evaluation && (
            <div className={`${block} border-line bg-primary-soft`}>
              <h3 className={blockTitle}>👍 点评</h3>
              <Markdown>{entry.data.evaluation}</Markdown>
            </div>
          )}
          {entry.data.analysis && (
            <div className={block}>
              <h3 className={blockTitle}>📖 完整解析</h3>
              <Markdown>{entry.data.analysis}</Markdown>
            </div>
          )}
          {entry.data.easy_mistakes.length > 0 && (
            <div className={block}>
              <h3 className={blockTitle}>🔍 错因分析</h3>
              {entry.data.easy_mistakes.map((m, i) => (
                <div key={i} className="my-2.5 rounded-lg border-l-[3px] border-accent bg-white p-2.5">
                  <div className="text-sm font-semibold text-[#8a5a12]">{m.point}</div>
                  <div className="mt-1 text-[13px]">
                    <span className="mr-1 font-semibold text-ink-muted">错因：</span>
                    {m.why_wrong}
                  </div>
                  <div className="mt-0.5 text-[13px]">
                    <span className="mr-1 font-semibold text-ink-muted">正确理解：</span>
                    {m.correct}
                  </div>
                </div>
              ))}
            </div>
          )}
          {entry.data.analogy_summary && (
            <div className={`${block} border-line bg-primary-soft`}>
              <h3 className={blockTitle}>
                <Link2 className="size-4" /> 类比总结
              </h3>
              <Markdown>{entry.data.analogy_summary}</Markdown>
            </div>
          )}
          {entry.data.follow_up && (
            <div className="rounded-xl border border-[#dbe4fb] bg-[#eef3ff] p-3.5">
              <h3 className={blockTitle}>➡️ 再进一步</h3>
              <Markdown>{entry.data.follow_up}</Markdown>
            </div>
          )}
          {interactive && isLast && (
            <>
              <FollowupBox onSubmit={onFollowup} />
              <SummaryButton onClick={onSummary} loading={summaryLoading} />
            </>
          )}
        </AiMsg>
      )
    case 'followupQ':
      return (
        <UserMsg name="我" avatar="🧑‍🎓">
          <p>{entry.text}</p>
        </UserMsg>
      )
    case 'followupA':
      return (
        <AiMsg avatar="🧪">
          <Markdown>{entry.text}</Markdown>
          {interactive && isLast && (
            <>
              <FollowupBox onSubmit={onFollowup} />
              <SummaryButton onClick={onSummary} loading={summaryLoading} />
            </>
          )}
        </AiMsg>
      )
    case 'summary':
      return (
        <AiMsg avatar="🧪">
          <Badge variant="accent">
            <ClipboardList className="size-3.5" /> 学习总结
          </Badge>
          {entry.data.overview && (
            <div className={`${block} border-[#f3dcb6] bg-accent-soft`}>
              <Markdown>{entry.data.overview}</Markdown>
            </div>
          )}
          {entry.data.key_points.length > 0 && (
            <div className={block}>
              <h3 className={blockTitle}>✅ 核心要点</h3>
              <ul className="m-0 list-disc space-y-1 pl-5 text-[13.5px]">
                {entry.data.key_points.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            </div>
          )}
          {entry.data.easy_mistakes.length > 0 && (
            <div className={block}>
              <h3 className={blockTitle}>⚠️ 易错点提醒</h3>
              <ul className="m-0 list-disc space-y-1 pl-5 text-[13.5px]">
                {entry.data.easy_mistakes.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            </div>
          )}
          {entry.data.next_steps && (
            <div className={`${block} border-line bg-primary-soft`}>
              <h3 className={blockTitle}>🚀 下一步</h3>
              <Markdown>{entry.data.next_steps}</Markdown>
            </div>
          )}
        </AiMsg>
      )
    case 'error':
      return (
        <AiMsg avatar="🧪">
          <p className="text-danger">生成失败：{entry.message}</p>
        </AiMsg>
      )
  }
}

function UserMsg({ name, avatar, children }: { name: string; avatar: string; children: ReactNode }) {
  return (
    <Msg name={name} avatar={avatar} user>
      {children}
    </Msg>
  )
}

function AiMsg({ avatar, children }: { avatar: string; children: ReactNode }) {
  return (
    <Msg name="万象记" avatar={avatar}>
      {children}
    </Msg>
  )
}

function Msg({
  name,
  avatar,
  user = false,
  children,
}: {
  name: string
  avatar: string
  user?: boolean
  children: ReactNode
}) {
  return (
    <div className="mb-4 flex gap-2.5">
      <div
        className={
          'grid h-[34px] w-[34px] shrink-0 place-items-center rounded-[10px] text-[15px] ' +
          (user ? 'bg-[#eceff8]' : 'bg-primary-soft')
        }
      >
        {avatar}
      </div>
      <div className="min-w-0 flex-1">
        <div className="mb-1 text-xs font-semibold text-ink-muted">{name}</div>
        <div
          className={
            user
              ? 'rounded-[12px_4px_12px_12px] border border-[#dbe4fb] bg-[#eef3ff] px-3.5 py-3'
              : 'rounded-[4px_12px_12px_12px] border border-line bg-surface px-3.5 py-3'
          }
        >
          {children}
        </div>
      </div>
    </div>
  )
}

function AnswerBox({ onSubmit }: { onSubmit?: (text: string) => void }) {
  return (
    <MessageBox
      label="写下你的思考（哪怕不完整也没关系）"
      placeholder="我的想法是……"
      primaryText="提交我的思考 → 看解析"
      ghostText="直接看解析"
      onPrimary={onSubmit}
      onGhost={onSubmit}
    />
  )
}

function FollowupBox({ onSubmit }: { onSubmit?: (text: string) => void }) {
  return (
    <MessageBox
      label="继续追问"
      placeholder="还有什么没想通？继续问……"
      primaryText="发送追问"
      onPrimary={onSubmit}
    />
  )
}

function SummaryButton({ onClick, loading = false }: { onClick?: () => void; loading?: boolean }) {
  return (
    <button
      type="button"
      disabled={loading}
      onClick={onClick}
      className="mt-2 flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-[10px] border border-[#f3dcb6] bg-accent-soft text-[13px] font-medium text-[#8a5a12] transition-colors hover:bg-[#f7ecd4] disabled:cursor-not-allowed disabled:opacity-60"
    >
      <ClipboardList className="size-4" />
      {loading ? '正在生成总结…' : '生成学习总结'}
    </button>
  )
}

function MessageBox({
  label,
  placeholder,
  primaryText,
  ghostText,
  onPrimary,
  onGhost,
}: {
  label: string
  placeholder: string
  primaryText: string
  ghostText?: string
  onPrimary?: (text: string) => void
  onGhost?: (text: string) => void
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const getValue = () => textareaRef.current?.value ?? ''

  return (
    <div className="mt-3">
      <textarea
        ref={textareaRef}
        rows={3}
        aria-label={label}
        placeholder={placeholder}
        className="w-full resize-y rounded-[10px] border border-line bg-white px-3 py-2.5 text-sm outline-none transition-colors placeholder:text-[#a8b5b1] focus:border-primary"
      />
      <div className="mt-3 flex gap-2.5">
        <button
          type="button"
          className="h-10 flex-1 cursor-pointer rounded-[10px] border border-primary bg-primary font-medium text-white transition-colors hover:bg-primary-dark"
          onClick={() => onPrimary?.(getValue())}
        >
          {primaryText}
        </button>
        {ghostText && onGhost && (
          <button
            type="button"
            className="h-10 flex-1 cursor-pointer rounded-[10px] border border-line bg-transparent font-medium text-ink transition-colors hover:bg-surface-soft"
            onClick={() => onGhost('（我暂时没有思路，想直接看解析。）')}
          >
            {ghostText}
          </button>
        )}
      </div>
    </div>
  )
}
