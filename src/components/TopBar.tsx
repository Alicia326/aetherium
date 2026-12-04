export function TopBar() {
  return (
    <header className="flex items-center justify-between px-1 pb-5 pt-6">
      <div className="flex items-center gap-4">
        <div
          className="brand-mark grid h-[54px] w-[54px] place-items-center rounded-[16px] border border-[#b8dcd4]/70 bg-gradient-to-br from-[#dff5ee] via-primary-soft to-[#cfeee4] text-[28px] shadow-[0_8px_22px_rgba(12,125,102,0.14)]"
          aria-hidden
        >
          ⚗️
        </div>
        <div>
          <h1 className="font-display m-0 text-[26px] font-bold tracking-[0.04em] text-ink">
            万象记
          </h1>
          <p className="m-0 mt-1 text-[13px] tracking-wide text-ink-muted">
            先思考，后解析 · 化学学习辅助
          </p>
        </div>
      </div>
    </header>
  )
}
