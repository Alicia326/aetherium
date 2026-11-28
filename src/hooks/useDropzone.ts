import { useCallback, useState } from 'react'

/**
 * 拖拽上传支持（点击选择由调用方自己实现）。
 * 返回 dragOver 状态与需要展开到目标元素上的事件 handlers。
 */
export function useDropzone(onFile: (file: File | undefined) => void) {
  const [dragOver, setDragOver] = useState(false)

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(true)
  }, [])

  const onDragLeave = useCallback(() => setDragOver(false), [])

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setDragOver(false)
      onFile(e.dataTransfer.files?.[0])
    },
    [onFile]
  )

  return { dragOver, handlers: { onDragOver, onDragLeave, onDrop } }
}
