import { useCallback, useEffect, useRef, useState } from 'react'
import { CheckCircle2, FileText, RefreshCw, Target, Trophy, XCircle } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Markdown } from '@/components/Markdown'
import {
  loadExamBank,
  pickQuestion,
  pickQuestions,
  EXAM_QUESTIONS,
  type ExamQuestion,
} from '@/data/examQuestions'
import { analyzeExamQuestion, type ExamAnalysis } from '@/lib/examAnalyze'
import { localMatchQuestions, matchExamQuestions } from '@/lib/examMatch'
import { splitExamStem } from '@/lib/examStem'
import { useSession } from '@/store/session'
import { cn } from '@/lib/utils'

const LETTERS = ['A', 'B', 'C', 'D'] as const

function ExamStem({ stem }: { stem: string }) {
  const { lead, items, tail } = splitExamStem(stem)
  if (items.length === 0) {
    // 仍无圈号结构时，也在圈号前强制换行，避免一整段糊在一起
    const lines = stem
      .replace(/([①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳❶❷❸❹❺❻❼❽❾❿])/g, '\n$1')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
    if (lines.length <= 1) {
      return <p className="mt-3 text-[14.5px] font-medium leading-relaxed">{stem}</p>
    }
    return (
      <div className="mt-3 space-y-1.5 text-[14.5px] font-medium leading-relaxed">
        {lines.map((line, i) => (
          <p key={i} className="m-0">
            {line}
          </p>
        ))}
      </div>
    )
  }
  return (
    <div className="mt-3 text-[14.5px] font-medium leading-relaxed">
      {lead ? <p className="m-0 mb-1.5">{lead}</p> : null}
      <ol className="m-0 list-none space-y-1.5 p-0">
        {items.map((item, i) => (
          <li key={i} className="m-0 font-normal text-ink">
            {item}
          </li>
        ))}
      </ol>
      {tail ? <p className="mt-2 mb-0">{tail}</p> : null}
    </div>
  )
}

export function ExamPractice() {
  const [pool, setPool] = useState<ExamQuestion[]>(EXAM_QUESTIONS)
  const [currentId, setCurrentId] = useState(() => pickQuestion(EXAM_QUESTIONS).id)
  const [picked, setPicked] = useState<number | null>(null)
  const [answered, setAnswered] = useState(0)
  const [correct, setCorrect] = useState(0)

  const [matched, setMatched] = useState<ExamQuestion[] | null>(null)
  const [matchedTopic, setMatchedTopic] = useState<string | null>(null)
  const [matchMethod, setMatchMethod] = useState<'keyword' | 'ai' | null>(null)
  const [matchedKeyword, setMatchedKeyword] = useState<string | null>(null)
  const [matching, setMatching] = useState(false)
  const [matchFailed, setMatchFailed] = useState(false)

  /** 答题后的 AI 详细解析 */
  const [analysis, setAnalysis] = useState<ExamAnalysis | null>(null)
  const [analysisLoading, setAnalysisLoading] = useState(false)
  const [analysisError, setAnalysisError] = useState('')
  /** 学生勾选的「不熟悉」知识点 */
  const [selectedKps, setSelectedKps] = useState<string[]>([])
  /** 是否已弹出「再练三道」询问 */
  const [askDrill, setAskDrill] = useState(false)
  /** 专项再练剩余题数（>0 时用 drillPool） */
  const [drillLeft, setDrillLeft] = useState(0)
  const [drillPool, setDrillPool] = useState<ExamQuestion[] | null>(null)

  const topic = useSession((s) => s.guideForm.topic)
  const analyzeSeq = useRef(0)

  useEffect(() => {
    let alive = true
    void loadExamBank().then((bank) => {
      if (alive && bank) setPool([...bank, ...EXAM_QUESTIONS])
    })
    return () => {
      alive = false
    }
  }, [])

  const effectivePool =
    drillLeft > 0 && drillPool && drillPool.length > 0
      ? drillPool
      : matched && matched.length > 0
        ? matched
        : pool
  const question = effectivePool.find((q) => q.id === currentId) ?? effectivePool[0]

  const matchTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => {
    if (drillLeft > 0) return
    const t = topic.trim()
    if (matchTimer.current) clearTimeout(matchTimer.current)
    matchTimer.current = setTimeout(() => {
      if (!t) {
        setMatched(null)
        setMatchedTopic(null)
        setMatchMethod(null)
        setMatchedKeyword(null)
        setMatchFailed(false)
        setMatching(false)
        return
      }
      const local = localMatchQuestions(t, pool)
      if (local) {
        setMatched(local.questions)
        setMatchedTopic(t)
        setMatchMethod('keyword')
        setMatchedKeyword(local.keyword)
        setMatchFailed(false)
        setMatching(false)
        setCurrentId((prev) =>
          local.questions.some((q) => q.id === prev) ? prev : pickQuestion(local.questions).id
        )
        return
      }
      setMatched(null)
      setMatchedTopic(null)
      setMatchMethod(null)
      setMatchedKeyword(null)
      setMatching(true)
      matchExamQuestions(t, pool)
        .then((res) => {
          const ok = res !== null && res.length > 0
          setMatched(ok ? res : null)
          setMatchedTopic(ok ? t : null)
          setMatchMethod(ok ? 'ai' : null)
          setMatchFailed(!ok)
          setCurrentId((prev) =>
            ok && res && !res.some((q) => q.id === prev) ? pickQuestion(res).id : prev
          )
        })
        .catch(() => {
          setMatched(null)
          setMatchedTopic(null)
          setMatchMethod(null)
          setMatchFailed(true)
        })
        .finally(() => setMatching(false))
    }, 250)
    return () => {
      if (matchTimer.current) clearTimeout(matchTimer.current)
    }
  }, [topic, pool, drillLeft])

  const resetAnswerUi = useCallback(() => {
    setPicked(null)
    setAnalysis(null)
    setAnalysisLoading(false)
    setAnalysisError('')
    setSelectedKps([])
    setAskDrill(false)
  }, [])

  const nextQuestion = useCallback(() => {
    if (drillLeft > 0) {
      const nextLeft = drillLeft - 1
      setDrillLeft(nextLeft)
      if (nextLeft <= 0) {
        setDrillPool(null)
      }
      const poolNow =
        nextLeft > 0 && drillPool && drillPool.length > 0
          ? drillPool
          : matched && matched.length > 0
            ? matched
            : pool
      resetAnswerUi()
      setCurrentId(pickQuestion(poolNow, question.id).id)
      return
    }
    resetAnswerUi()
    setCurrentId(pickQuestion(effectivePool, question.id).id)
  }, [drillLeft, drillPool, matched, pool, effectivePool, question.id, resetAnswerUi])

  function pick(i: number) {
    if (picked !== null) return
    setPicked(i)
    setAnswered((n) => n + 1)
    const isCorrect = i === question.answer
    if (isCorrect) setCorrect((n) => n + 1)

    const seq = ++analyzeSeq.current
    setAnalysis(null)
    setAnalysisError('')
    setSelectedKps([])
    setAskDrill(false)
    setAnalysisLoading(true)
    void analyzeExamQuestion(question)
      .then((res) => {
        if (analyzeSeq.current !== seq) return
        if (!res) {
          setAnalysisError('解析生成失败，请稍后重试或点「来一道新题」。')
          return
        }
        setAnalysis(res)
      })
      .catch((err) => {
        if (analyzeSeq.current !== seq) return
        setAnalysisError(err instanceof Error ? err.message : '解析请求失败')
      })
      .finally(() => {
        if (analyzeSeq.current === seq) setAnalysisLoading(false)
      })
  }

  function toggleKp(kp: string) {
    setSelectedKps((prev) => {
      const next = prev.includes(kp) ? prev.filter((x) => x !== kp) : [...prev, kp]
      setAskDrill(next.length > 0)
      return next
    })
  }

  async function startDrill() {
    if (selectedKps.length === 0) return
    const topicKp = selectedKps.join(' ')
    let related: ExamQuestion[] | null = null
    const local = localMatchQuestions(topicKp, pool)
    if (local && local.questions.length > 0) {
      related = local.questions
    } else {
      try {
        related = await matchExamQuestions(topicKp, pool)
      } catch {
        related = null
      }
    }
    const picks = pickQuestions(related && related.length > 0 ? related : pool, 3, [question.id])
    if (picks.length === 0) {
      setAskDrill(false)
      return
    }
    setDrillPool(picks)
    setDrillLeft(picks.length)
    setMatched(picks)
    setMatchedTopic(selectedKps.join('、'))
    setMatchMethod('keyword')
    setMatchedKeyword(selectedKps[0] ?? null)
    setMatchFailed(false)
    resetAnswerUi()
    setCurrentId(picks[0].id)
  }

  const isCorrectPick = picked === question.answer

  return (
    <Card className="mx-auto w-full max-w-[900px]">
      <CardHeader className="flex items-start justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-[18px] w-[18px] text-[#d9a441]" /> 历年真题挑战
          </CardTitle>
          <CardDescription className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <Target className="h-3.5 w-3.5" />
            {drillLeft > 0 ? (
              <span>
                知识点再练 · 还剩 <b className="text-primary">{drillLeft}</b> 道
              </span>
            ) : matching ? (
              <span>正在按专题筛选真题（约需十几秒），请稍候…</span>
            ) : matched ? (
              <span>
                专题「{matchedTopic}」·{' '}
                {matchMethod === 'keyword' ? (
                  <>
                    关键词「<b className="text-primary">{matchedKeyword}</b>」命中{' '}
                    <b className="text-primary">{matched.length}</b> 道相关真题
                  </>
                ) : (
                  <>
                    AI 匹配到 <b className="text-primary">{matched.length}</b> 道相关真题
                  </>
                )}
              </span>
            ) : matchFailed ? (
              <span className="text-[#8a5a12]">
                没匹配到与「{topic.trim()}」直接相关的真题，已回退为全库随机出题
              </span>
            ) : (
              <span>
                全部题库（{pool.length} 道）随机出题 · 在左侧填写学习主题可按专题筛选
              </span>
            )}
          </CardDescription>
        </div>
        <div className="text-right text-xs text-ink-muted">
          已答 <span className="font-semibold text-ink">{answered}</span> 题 · 答对{' '}
          <span className="font-semibold text-primary">{correct}</span> 题
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {matching ? (
          <div className="animate-pulse space-y-2.5" aria-busy="true">
            <div className="h-5 w-44 rounded-full border border-line bg-surface-soft" />
            <div className="mt-4 h-4 w-3/4 rounded border border-line bg-surface-soft" />
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-11 rounded-[10px] border border-line bg-surface-soft" />
            ))}
            <p className="pt-1 text-center text-xs text-ink-muted">
              正在为你的专题挑选相关真题，题目马上就位…
            </p>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="primary" className="gap-1">
                <FileText className="h-3 w-3" /> {question.source}
              </Badge>
              {question.stage && <Badge variant="muted">{question.stage}</Badge>}
              {pool.length > EXAM_QUESTIONS.length && (
                <span className="text-[11px] text-ink-muted">题库共 {pool.length} 道</span>
              )}
            </div>

            <ExamStem stem={question.stem} />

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
                      state === 'right' &&
                        'border-[#4caf7d] bg-[#e8f6ef] font-semibold text-[#2e7d54]',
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

                <div className="mt-2.5 border-t border-line/60 pt-2.5 text-ink">
                  <div className="mb-1 text-[12.5px] font-semibold text-primary-dark">详细解析</div>
                  {analysisLoading && (
                    <p className="text-[13px] text-ink-muted">AI 正在生成详细解析与知识点…</p>
                  )}
                  {!analysisLoading && analysis && <Markdown>{analysis.explain}</Markdown>}
                  {!analysisLoading && !analysis && (
                    <>
                      {question.explain ? (
                        <p className="mt-0.5 text-ink">{question.explain}</p>
                      ) : (
                        <p className="mt-0.5 text-ink-muted">
                          {analysisError || '本题暂无解析，可以在「思考对话」里追问相关知识点。'}
                        </p>
                      )}
                    </>
                  )}
                </div>

                {analysis && analysis.knowledge_points.length > 0 && (
                  <div className="mt-3 border-t border-line/60 pt-2.5">
                    <div className="mb-1.5 text-[12.5px] font-semibold text-primary-dark">
                      本题知识点（点选不熟悉的）
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {analysis.knowledge_points.map((kp) => {
                        const on = selectedKps.includes(kp)
                        return (
                          <button
                            key={kp}
                            type="button"
                            onClick={() => toggleKp(kp)}
                            className={cn(
                              'cursor-pointer rounded-md border px-2.5 py-1 text-[12px] transition-colors',
                              on
                                ? 'border-primary bg-primary-soft font-semibold text-primary-dark'
                                : 'border-line bg-white text-ink-muted hover:border-[#a9d9cd] hover:text-ink'
                            )}
                          >
                            {kp}
                          </button>
                        )
                      })}
                    </div>
                    {askDrill && selectedKps.length > 0 && (
                      <div className="mt-3 rounded-[10px] border border-[#c9e8df] bg-primary-soft/80 px-3 py-2.5 text-[13px] text-primary-dark">
                        <p className="m-0 font-medium">
                          是否要再做三道题，练练「{selectedKps.join('、')}」？
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          <Button size="sm" onClick={() => void startDrill()}>
                            好，再练三道
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setAskDrill(false)
                              setSelectedKps([])
                            }}
                          >
                            不用了
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-2.5 flex items-center gap-2.5">
                  <Button size="sm" onClick={nextQuestion}>
                    <RefreshCw /> 来一道新题
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
