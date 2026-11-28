import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { PRESETS } from '@/data/presets'
import type { AIConfig } from '@/types'

const defaultConfig: AIConfig = {
  preset: 'openai',
  baseURL: PRESETS.openai.baseURL,
  apiKey: '',
  textModel: PRESETS.openai.textModel,
  visionModel: PRESETS.openai.visionModel,
}

interface ConfigStore extends AIConfig {
  setConfig: (c: AIConfig) => void
  clearConfig: () => void
}

/**
 * API 配置。持久化到 localStorage（key: chemqi_config_v2）。
 * main.tsx 里会在首次启动时把旧版 chemqi_config_v1 的配置迁移过来。
 */
export const useConfig = create<ConfigStore>()(
  persist(
    (set) => ({
      ...defaultConfig,
      setConfig: (c) => set(c),
      clearConfig: () => set({ ...defaultConfig, preset: 'openai' }),
    }),
    { name: 'chemqi_config_v2' }
  )
)

export function isConfigured(c: AIConfig): boolean {
  return Boolean(c.apiKey && c.baseURL && c.textModel)
}
