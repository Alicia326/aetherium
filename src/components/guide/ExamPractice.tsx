import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, FileText, RefreshCw, Trophy, XCircle } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { loadExamBank, pickQuestion, EXAM_QUESTIONS, type ExamQuestion } from '@/data/examQuestions'
import { cn } from '@/lib/utils'

/** 答错后自动换题的等待秒数 */
const AUTO_SWAP_SECONDS = 8

const LETTERS = ['A', 'B', 'C', 'D'] as const

export function ExamPractice() {
  const [pool, setPool] = useState<ExamQuestion[]>(EXAM_QUESTIONS)
  const [question, setQuestion] = useState<ExamQuestion>(() => pickQuestion(EXAM_QUESTIONS))
  const [picked, setPicked] = useState<number | null>(null)
  const [autoIn, setAutoIn] = useState<number | null>(null)
  const [answered, setAnswered] = useState(0)
  const [correct, setCorrect] = useState(0)

  /** 启动时加载真题库 JSON（C-MHChem），失败回退到内置 12 道 */
  useEffect(() => {
    let alive = true
    void loadExamBank().then((bank) => {
      if (alive && bank) setPool([...bank, ...EXAM_QUESTIONS])
    })
    return () => {
      alive = false
    }
  }, [])

  const nextQuestion = useCallback(() => {
    setAutoIn(null)
    setQuestion((prev) => pickQuestion(pool, prev.id))
    setPicked(null)
  }, [pool])

  /** 答错时启动倒计时，到 0 自动换题 */
  useEffect(() => {
    if (autoIn === null) return
    const t = setTimeout(() => {
      if (autoIn <= 1) {
        nextQuestion()
      } else {
        setAutoIn(autoIn - 1)
      }
    }, 1000)
    return () => clearTimeout(t)
  }, [autoIn, nextQuestion])

  function pick(i: number) {
    if (picked !== null) return
    setPicked(i)
    setAnswered((n) => n + 1)
    const isCorrect = i === question.answer
    if (isCorrect) {
      setCorrect((n) => n + 1)
    } else {
      // 做错 → 自动换一道
      setAutoIn(AUTO_SWAP_SECONDS)
    }
  }

  const isCorrectPick = picked === question.answer

  return (
    <Card className="mx-auto w-full max-w-[900px]">
      <CardHeader className="flex items-start justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-[18px] w-[18px] text-[#d9a441]" /> 历年真题挑战
          </CardTitle>
          <CardDescription>随机真题 · 做错会自动换下一道 · 答对可继续挑战</CardDescription>
        </div>
        <div className="text-right text-xs text-ink-muted">
          已答 <span className="font-semibold text-ink">{answered}</span> 题 · 答对{' '}
          <span className="font-semibold text-primary">{correct}</span> 题
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="primary" className="gap-1">
            <FileText className="h-3 w-3" /> {question.source}
          </Badge>
          {question.stage && <Badge variant="muted">{question.stage}</Badge>}
          {pool.length > EXAM_QUESTIONS.length && (
            <span className="text-[11px] text-ink-muted">题库共 {pool.length} 道</span>
          )}
        </div>

        <p className="mt-3 text-[14.5px] leading-relaxed font-medium">{question.stem}</p>

        <div className="mt-3 grid gap-2">
          {question.options.map((opt, i) => {
            const state =
              picked === null
                ? 'idle'
                : i === question.answer
                  ? 'right'
                  : i === picked
                    ? 'wrong'
                    : 'dim'
            return (
              <button
                key={i}
                type="button"
                disabled={picked !== null}
                onClick={() => pick(i)}
                className={cn(
                  'flex cursor-pointer items-center gap-2.5 rounded-[10px] border px-3 py-2.5 text-left text-[13.5px] transition-colors',
                  state === 'idle' &&
                    'border-line bg-surface-soft hover:border-[#a9d9cd] hover:bg-[#eef7f4]',
                  state === 'right' && 'border-[#4caf7d] bg-[#e8f6ef] font-semibold text-[#2e7d54]',
                  state === 'wrong' && 'border-danger bg-[#fdeeee] font-semibold text-danger',
                  state === 'dim' && 'border-line bg-surface-soft text-ink-muted'
                )}
              >
                <span
                  className={cn(
                    'grid h-6 w-6 shrink-0 place-items-center rounded-full border text-xs font-bold',
                    state === 'right'
                      ? 'border-[#4caf7d] bg-[#4caf7d] text-white'
                      : state === 'wrong'
                        ? 'border-danger bg-danger text-white'
                        : 'border-line bg-white text-ink-muted'
                  )}
                >
                  {LETTERS[i]}
                </span>
                <span>{opt}</span>
              </button>
            )
          })}
        </div>

        {picked !== null && (
          <div
            className={cn(
              'mt-3 rounded-[10px] border px-3.5 py-3 text-[13px] leading-relaxed',
              isCorrectPick
                ? 'border-[#bfe3d1] bg-[#f0faf5] text-[#2e7d54]'
                : 'border-[#f3c1c1] bg-[#fdf4f4] text-danger'
            )}
          >
            <div className="flex items-center gap-1.5 font-semibold">
              {isCorrectPick ? (
                <>
                  <CheckCircle2 className="h-4 w-4" /> 回答正确，很棒！
                </>
              ) : (
                <>
                  <XCircle className="h-4 w-4" /> 回答错误，正确答案是{' '}
                  {LETTERS[question.answer]}
                </>
              )}
            </div>
            {question.explain ? (
              <p className="mt-1.5 text-ink">{question.explain}</p>
            ) : (
              <p className="mt-1.5 text-ink-muted">本题暂无解析，可以在「思考对话」里追问相关知识点。</p>
            )}
            <div className="mt-2.5 flex items-center gap-2.5">
              <Button size="sm" onClick={nextQuestion}>
                <RefreshCw /> 来一道新题
              </Button>
              {!isCorrectPick && autoIn !== null && (
                <span className="text-xs text-ink-muted">
                  {autoIn} 秒后自动换题…
                </span>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
