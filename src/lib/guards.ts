import { toast } from 'sonner'
import { useConfig } from '@/store/config'
import { useSession } from '@/store/session'

/**
 * 业务流程通用守卫：API 未配置时提示并打开设置抽屉。
 * 返回 true 表示可以继续。
 */
export function requireConfig(needVision = false): boolean {
  const config = useConfig.getState()
  const { setSettingsOpen } = useSession.getState()

  if (!config.apiKey || !config.baseURL || !config.textModel) {
    if (!config.apiKey) toast.error('请先在「设置」里填写 API Key')
    else if (!config.baseURL) toast.error('请先填写接口地址 Base URL')
    else toast.error('请先填写模型名称')
    setSettingsOpen(true)
    return false
  }
  if (needVision && !config.visionModel) {
    toast.error('请填写支持图片输入的视觉模型')
    setSettingsOpen(true)
    return false
  }
  return true
}
