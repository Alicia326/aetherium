export const PRESETS = {
  openai: {
    label: 'OpenAI',
    baseURL: 'https://api.openai.com/v1',
    textModel: 'gpt-4o-mini',
    visionModel: 'gpt-4o',
  },
  deepseek: {
    label: 'DeepSeek',
    baseURL: 'https://api.deepseek.com/v1',
    textModel: 'deepseek-chat',
    visionModel: 'deepseek-chat',
  },
  qwen: {
    label: '通义千问（百炼兼容模式）',
    baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    textModel: 'qwen-plus',
    visionModel: 'qwen-vl-max',
  },
  kimi: {
    label: '月之暗面 Kimi',
    baseURL: 'https://api.moonshot.cn/v1',
    textModel: 'moonshot-v1-8k',
    visionModel: 'moonshot-v1-8k',
  },
  glm: {
    label: '智谱 GLM',
    baseURL: 'https://open.bigmodel.cn/api/paas/v4',
    textModel: 'glm-4-flash',
    visionModel: 'glm-4v-flash',
  },
  custom: {
    label: '自定义',
    baseURL: '',
    textModel: '',
    visionModel: '',
  },
} as const

export type PresetId = keyof typeof PRESETS

export const PRESET_IDS = Object.keys(PRESETS) as PresetId[]

export function presetLabel(id: string): string {
  return (PRESETS as Record<string, { label: string }>)[id]?.label ?? '自定义'
}
