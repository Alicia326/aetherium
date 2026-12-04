export function TopBar() {
  return (
    <header className="flex items-center justify-between px-1 pb-4 pt-5">
      <div className="flex items-center gap-3.5">
        <div className="grid h-[50px] w-[50px] place-items-center rounded-[14px] bg-primary-soft text-[26px]">
          ⚗️
        </div>
        <div>
          <h1 className="m-0 text-[22px] font-semibold tracking-wide">万象书</h1>
          <p className="m-0 mt-0.5 text-[13px] text-ink-muted">
            先思考，后解析 · 化学学习辅助
          </p>
        </div>
      </div>
    </header>
  )
}
