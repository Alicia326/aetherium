import type { Components } from 'react-markdown'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

/**
 * 轻量 Markdown 渲染。
 * 大模型输出里常有列表、加粗等，旧版只支持加粗和换行，这里统一修正。
 * react-markdown 默认不渲染原始 HTML，天然防注入。
 */
const components: Components = {
  p: ({ children }) => <p className="my-1.5 text-[13.5px] leading-relaxed">{children}</p>,
  ul: ({ children }) => <ul className="my-1.5 list-disc space-y-1 pl-5 text-[13.5px]">{children}</ul>,
  ol: ({ children }) => (
    <ol className="my-1.5 list-decimal space-y-1 pl-5 text-[13.5px]">{children}</ol>
  ),
  li: ({ children }) => <li className="mb-0.5">{children}</li>,
  strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
  blockquote: ({ children }) => (
    <blockquote className="my-2 border-l-[3px] border-line pl-3 text-[13px] text-ink-muted">
      {children}
    </blockquote>
  ),
  h1: ({ children }) => <h3 className="my-2 text-[15px] font-semibold">{children}</h3>,
  h2: ({ children }) => <h3 className="my-2 text-[14.5px] font-semibold">{children}</h3>,
  h3: ({ children }) => <h4 className="my-1.5 text-[13.5px] font-semibold">{children}</h4>,
  code: ({ children }) => (
    <code className="rounded bg-surface-soft px-1 py-0.5 font-mono text-[12.5px]">{children}</code>
  ),
}

export function Markdown({ children }: { children: string }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
      {children}
    </ReactMarkdown>
  )
}
