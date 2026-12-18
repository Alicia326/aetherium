import { useSyncExternalStore } from 'react'
import { currentLessonStudent, onLessonStudentChange, requestLessonLogin } from '@/lib/identity'

export function TopBar() {
  const student = useSyncExternalStore(onLessonStudentChange, currentLessonStudent)
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 px-1 pb-5 pt-6">
      <div className="flex items-center gap-4">
        <div
          className="brand-mark grid h-[54px] w-[54px] place-items-center rounded-[16px] border border-[#b8dcd4]/70 bg-gradient-to-br from-[#dff5ee] via-primary-soft to-[#cfeee4] text-[28px] shadow-[0_8px_22px_rgba(12,125,102,0.14)]"
          aria-hidden
        >
          ⚗️
        </div>
        <div>
          <h1 className="font-display m-0 text-[26px] font-bold tracking-[0.04em] text-ink">万象记</h1>
          <p className="m-0 mt-1 text-[13px] tracking-wide text-ink-muted">先思考，后解析 · 化学学习辅助</p>
        </div>
      </div>
      <div className="max-w-sm text-sm text-ink-muted">
        <button type="button" className="cursor-pointer rounded-lg border border-line px-3 py-2 text-primary" onClick={requestLessonLogin}>
          {student ? `${student.name} · 切换身份` : '学生登录'}
        </button>
        <p className="mt-2">浏览和本机草稿可匿名使用，模型操作需登录。本机历史不上传，与登录数据分开保存，不自动认领。平台模型无需配置 API Key。</p>
      </div>
    </header>
  )
}
