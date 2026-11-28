import { Loader2 } from 'lucide-react'

export function Spinner({ text }: { text?: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-[13px] text-ink-muted">
      <Loader2 className="size-3.5 animate-spin" />
      {text ?? '思考中…'}
    </span>
  )
}
