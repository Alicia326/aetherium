import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { BookOpen, Camera, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Markdown } from '@/components/Markdown'
import { Spinner } from '@/components/Spinner'
import { DiagnoseResult } from '@/components/diagnose/DiagnoseResult'
import { Conversation } from '@/components/guide/Conversation'
import { clearSessions, deleteSession, listSessions, type SessionRecord } from '@/lib/history'
import type { DiagnoseHistoryPayload, GuideHistoryPayload } from '@/types'

function fmt(ts: number): string {
  return new Date(ts).toLocaleString('zh-CN', { hour12: false })
}

export function HistoryTab() {
  const [items, setItems] = useState<SessionRecord[] | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)
  const [version, setVersion] = useState(0)

  /* 首次与数据变更后从 IndexedDB 重新加载 */
  useEffect(() => {
    let alive = true
    listSessions()
      .then((list) => {
        if (alive) setItems(list)
      })
      .catch(() => {
        if (alive) setItems([])
      })
    return () => {
      alive = false
    }
  }, [version])

  const refresh = () => setVersion((v) => v + 1)

  const detail = items?.find((x) => x.id === selectedId) ?? null

  async function remove(id: string) {
    await deleteSession(id)
    toast.success('已删除该条记录')
    setSelectedId((prev) => (prev === id ? null : prev))
    refresh()
  }

  async function clearAll() {
    if (!confirmClear) {
      setConfirmClear(true)
      return
    }
    await clearSessions()
    setConfirmClear(false)
    toast.success('历史记录已清空')
    setSelectedId(null)
    refresh()
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(280px,360px)_1fr]">
      {/* 左：列表 */}
      <Card>
        <CardHeader className="flex items-start justify-between">
          <div>
            <CardTitle>学习记录</CardTitle>
            <CardDescription>保存在本机浏览器，不会上传</CardDescription>
          </div>
          {items && items.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className={confirmClear ? 'border-danger text-danger' : ''}
              onClick={clearAll}
              onBlur={() => setConfirmClear(false)}
            >
              <Trash2 /> {confirmClear ? '确认清空？' : '清空'}
            </Button>
          )}
        </CardHeader>
        <CardContent className="max-h-[70vh] overflow-y-auto pt-0 lg:max-h-[calc(100vh-220px)]">
          {items === null && (
            <div className="py-10 text-center">
              <Spinner text="加载中…" />
            </div>
          )}
          {items !== null && items.length === 0 && (
            <div className="flex flex-col items-center justify-start pt-8 pb-6 text-center text-ink-muted">
              <div className="mb-3 grid h-14 w-14 place-items-center rounded-2xl border border-line bg-primary-soft/80 text-[26px]">
                🗂️
              </div>
              <p className="text-[13.5px] leading-snug">
                还没有学习记录
                <br />
                完成一次图片诊断或引导学习后会自动保存到这里
              </p>
            </div>
          )}
          {items !== null && items.length > 0 && (
            <div className="-m-1">
              {items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={
                    'flex w-full cursor-pointer items-center gap-2 rounded-[10px] border border-transparent px-3 py-2.5 text-left transition-all duration-200 hover:bg-[#eef7f4] ' +
                    (item.id === selectedId ? 'border-[#a9d9cd] bg-primary-soft shadow-[0_4px_12px_rgba(12,125,102,0.08)]' : '')
                  }
                >
                  {item.kind === 'diagnose' ? (
                    <Camera className="size-4 shrink-0 text-primary" />
                  ) : (
                    <BookOpen className="size-4 shrink-0 text-primary" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-semibold">{item.title}</span>
                    <span className="block text-[11px] text-ink-muted">{fmt(item.updatedAt)}</span>
                  </span>
                  <span
                    role="button"
                    aria-label="删除这条记录"
                    className="rounded-md p-1.5 text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger"
                    onClick={(e) => {
                      e.stopPropagation()
                      void remove(item.id)
                    }}
                  >
                    <Trash2 className="size-4" />
                  </span>
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 右：详情 */}
      <Card>
        <CardHeader>
          <CardTitle>{detail ? detail.title : '记录详情'}</CardTitle>
          <CardDescription>
            {detail ? (detail.kind === 'diagnose' ? '图片诊断报告' : '引导学习对话') : '点击左侧记录查看'}
          </CardDescription>
        </CardHeader>
        <CardContent className="max-h-[70vh] overflow-y-auto pt-0 lg:max-h-[calc(100vh-220px)]">
          {!detail && (
            <div className="flex min-h-[280px] flex-col items-center justify-start pt-10 text-center text-ink-muted">
              <div className="mb-3 grid h-14 w-14 place-items-center rounded-2xl border border-line bg-primary-soft/80 text-[26px]">
                👈
              </div>
              <p className="text-[13.5px] leading-snug">从左侧选择一条记录查看</p>
            </div>
          )}
          {detail && detail.kind === 'diagnose' && <DiagnoseDetail record={detail} />}
          {detail && detail.kind === 'guide' && <GuideDetail record={detail} />}
        </CardContent>
      </Card>
    </div>
  )
}

function DiagnoseDetail({ record }: { record: SessionRecord }) {
  const p = record.payload as DiagnoseHistoryPayload
  return (
    <div>
      {p.imageDataUrl && (
        <img
          src={p.imageDataUrl}
          alt="当时的题目图片"
          className="mb-3 max-h-[260px] w-full rounded-[10px] border border-line bg-white object-contain"
        />
      )}
      {(p.focus || p.answer) && (
        <div className="mb-3 space-y-1 text-[13px] text-ink-muted">
          {p.focus && <div>重点关注：{p.focus}</div>}
          {p.answer && <div>我的作答：{p.answer}</div>}
        </div>
      )}
      {p.report ? (
        <DiagnoseResult data={p.report} />
      ) : (
        <div className="rounded-xl border border-line bg-surface-soft p-4">
          <h3 className="mb-2 font-semibold">⚠️ 当时的输出未解析成功，以下为原始内容</h3>
          <Markdown>{p.raw}</Markdown>
        </div>
      )}
    </div>
  )
}

function GuideDetail({ record }: { record: SessionRecord }) {
  const p = record.payload as GuideHistoryPayload
  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        <Badge variant="info">{p.grade}</Badge>
        <Badge variant="muted">{p.topic}</Badge>
      </div>
      <Conversation entries={p.entries} />
    </div>
  )
}
