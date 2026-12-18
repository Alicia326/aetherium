import { BookOpen, Camera, FlaskConical, History } from 'lucide-react'
import { Toaster } from 'sonner'
import { TopBar } from '@/components/TopBar'
import { DiagnoseTab } from '@/components/diagnose/DiagnoseTab'
import { GuideTab } from '@/components/guide/GuideTab'
import { HistoryTab } from '@/components/history/HistoryTab'
import { LabTab } from '@/components/lab/LabTab'
import { useSession } from '@/store/session'
import { cn } from '@/lib/utils'

const TABS = [
  { id: 'diagnose' as const, label: '图片诊断', icon: Camera },
  { id: 'guide' as const, label: '引导学习', icon: BookOpen },
  { id: 'lab' as const, label: '实验设计', icon: FlaskConical },
  { id: 'history' as const, label: '历史记录', icon: History },
]

export default function App() {
  const activeTab = useSession((s) => s.activeTab)
  const setTab = useSession((s) => s.setTab)

  return (
    <div className="app-shell mx-auto max-w-[1240px] px-[22px] pb-12">
      <TopBar />

      <nav
        className="mb-6 flex gap-1.5 rounded-[14px] border border-line/80 bg-white/70 p-1.5 shadow-[0_4px_18px_rgba(15,61,52,0.05)] backdrop-blur-md"
        role="tablist"
        aria-label="功能切换"
      >
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id
          return (
            <button
              key={id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => setTab(id)}
              className={cn(
                'inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-transparent bg-transparent px-3 py-2.5 text-sm font-semibold transition-all duration-200',
                active
                  ? 'border-primary/15 bg-primary text-white shadow-[0_6px_16px_rgba(12,125,102,0.28)]'
                  : 'text-ink-muted hover:bg-primary-soft/70 hover:text-primary-dark'
              )}
            >
              <Icon className="size-4 opacity-90" /> {label}
            </button>
          )
        })}
      </nav>

      <main key={activeTab} className="tab-panel-enter">
        {activeTab === 'diagnose' && <DiagnoseTab />}
        {activeTab === 'guide' && <GuideTab />}
        {activeTab === 'lab' && <LabTab />}
        {activeTab === 'history' && <HistoryTab />}
      </main>

      <footer className="pt-8 text-center text-xs tracking-wide text-ink-muted/90">
        模型请求经本站后台转发，密钥由部署者配置 · 学习记录仅保存在本机 · 万象记
      </footer>

      <Toaster position="bottom-center" richColors />
    </div>
  )
}
