import { toast } from 'sonner'
import { healthApiUrl } from '@/lib/ai'

let lastHealthOk: boolean | null = null
let lastHealthAt = 0

/**
 * 业务流程通用守卫：确认后台健康接口可达。
 * 返回 true 表示可以继续。
 */
export async function requireBackend(needVision = false): Promise<boolean> {
  void needVision // 视觉模型由后台配置，前端不再校验本地模型名
  const now = Date.now()
  if (lastHealthOk === true && now - lastHealthAt < 30_000) return true

  try {
    const res = await fetch(healthApiUrl(), { method: 'GET', cache: 'no-store' })
    lastHealthOk = res.ok
    lastHealthAt = now
    if (!res.ok) {
      toast.error('后台未就绪，请稍后重试或联系部署者检查服务')
      return false
    }
    return true
  } catch {
    lastHealthOk = false
    lastHealthAt = now
    toast.error('无法连接后台服务，请确认已启动并可访问')
    return false
  }
}

/** @deprecated 使用 requireBackend；保留别名避免遗漏引用 */
export const requireConfig = requireBackend
