import { Settings } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { presetLabel } from '@/data/presets'
import { isConfigured, useConfig } from '@/store/config'
import { useSession } from '@/store/session'
import { cn } from '@/lib/utils'

export function TopBar() {
  const config = useConfig()
  const setSettingsOpen = useSession((s) => s.setSettingsOpen)
  const ok = isConfigured(config)

  return (
    <header className="flex items-center justify-between px-1 pb-4 pt-5">
      <div className="flex items-center gap-3.5">
        <div className="grid h-[50px] w-[50px] place-items-center rounded-[14px] bg-primary-soft text-[26px]">
          ⚗️
        </div>
        <div>
          <h1 className="m-0 text-[22px] font-semibold tracking-wide">化学启思</h1>
          <p className="m-0 mt-0.5 text-[13px] text-ink-muted">
            先思考，后解析 · 培养独立思考的化学学习伙伴
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <span
          className={cn(
            'flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs',
            ok
              ? 'border-[#b8e2d8] bg-primary-soft text-primary'
              : 'border-line bg-surface text-ink-muted'
          )}
        >
          <span
            className={cn('h-[7px] w-[7px] rounded-full', ok ? 'bg-primary' : 'bg-[#b7c1be]')}
          />
          {ok ? `已配置 · ${presetLabel(config.preset)}` : '未配置 API'}
        </span>
        <Button variant="ghost" size="sm" onClick={() => setSettingsOpen(true)}>
          <Settings /> 设置
        </Button>
      </div>
    </header>
  )
}
