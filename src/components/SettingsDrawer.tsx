import { useState } from 'react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input, Select } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Spinner } from '@/components/Spinner'
import { PRESETS, PRESET_IDS, presetLabel, type PresetId } from '@/data/presets'
import { callAI } from '@/lib/ai'
import { useConfig } from '@/store/config'
import { useSession } from '@/store/session'
import type { AIConfig } from '@/types'

export function SettingsDrawer() {
  const open = useSession((s) => s.settingsOpen)
  const setOpen = useSession((s) => s.setSettingsOpen)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <div className="flex items-center justify-between border-b border-line px-5 py-4 pr-12">
          <DialogTitle>API 设置</DialogTitle>
        </div>
        {/* Radix Dialog 关闭时会卸载内容，重新打开时表单自动重置为最新配置 */}
        <SettingsForm />
      </DialogContent>
    </Dialog>
  )
}

function SettingsForm() {
  const config = useConfig()
  const [form, setForm] = useState<AIConfig>(config)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState('')

  const patch = (p: Partial<AIConfig>) => setForm((f) => ({ ...f, ...p }))

  const onPresetChange = (id: PresetId) => {
    const preset = PRESETS[id]
    if (id !== 'custom') {
      patch({
        preset: id,
        baseURL: preset.baseURL,
        textModel: form.textModel || preset.textModel,
        visionModel: form.visionModel || preset.visionModel,
      })
    } else {
      patch({ preset: id })
    }
  }

  const saveAndTest = async () => {
    const trimmed: AIConfig = {
      preset: form.preset,
      baseURL: form.baseURL.trim(),
      apiKey: form.apiKey.trim(),
      textModel: form.textModel.trim(),
      visionModel: form.visionModel.trim(),
    }
    if (!trimmed.apiKey || !trimmed.baseURL || !trimmed.textModel) {
      setTestResult('✗ 请填写 API Key、接口地址和文本模型。')
      return
    }
    useConfig.getState().setConfig(trimmed)
    setTesting(true)
    setTestResult('')
    try {
      const reply = await callAI(
        trimmed,
        [{ role: 'user', content: '请只回复两个字：可用' }],
        trimmed.textModel,
        0
      )
      setTestResult(`✓ 连接成功：${reply.slice(0, 40)}`)
      toast.success('配置已保存')
    } catch (err) {
      setTestResult('✗ ' + (err instanceof Error ? err.message : String(err)))
    } finally {
      setTesting(false)
    }
  }

  const clearConfig = () => {
    useConfig.getState().clearConfig()
    setForm({
      preset: 'openai',
      baseURL: PRESETS.openai.baseURL,
      apiKey: '',
      textModel: PRESETS.openai.textModel,
      visionModel: PRESETS.openai.visionModel,
    })
    setTestResult('')
    toast.success('配置已清空')
  }

  return (
    <div className="flex-1 overflow-y-auto px-5 pb-7">
      <div className="mt-3 rounded-[10px] border border-[#c9e8df] bg-primary-soft px-3 py-2.5 text-[12.5px] leading-relaxed text-primary-dark">
        支持任何 OpenAI 兼容接口。填写后点击「保存并测试」。密钥仅存于本机浏览器。
      </div>

      <Label htmlFor="preset">服务商预设</Label>
      <Select
        id="preset"
        value={form.preset}
        onChange={(e) => onPresetChange(e.target.value as PresetId)}
      >
        {PRESET_IDS.map((id) => (
          <option key={id} value={id}>
            {presetLabel(id)}
          </option>
        ))}
      </Select>

      <Label htmlFor="base-url">接口地址 Base URL</Label>
      <Input
        id="base-url"
        value={form.baseURL}
        placeholder="https://api.openai.com/v1"
        onChange={(e) => patch({ baseURL: e.target.value })}
      />

      <Label htmlFor="api-key">API Key</Label>
      <Input
        id="api-key"
        type="password"
        value={form.apiKey}
        placeholder="sk-..."
        onChange={(e) => patch({ apiKey: e.target.value })}
      />

      <Label htmlFor="text-model">文本模型（引导学习）</Label>
      <Input
        id="text-model"
        value={form.textModel}
        placeholder="gpt-4o-mini"
        onChange={(e) => patch({ textModel: e.target.value })}
      />

      <Label htmlFor="vision-model">视觉模型（图片诊断，需支持图片输入）</Label>
      <Input
        id="vision-model"
        value={form.visionModel}
        placeholder="gpt-4o"
        onChange={(e) => patch({ visionModel: e.target.value })}
      />

      <div className="mt-5">
        <Button className="w-full" onClick={saveAndTest} disabled={testing}>
          {testing ? <Spinner text="正在测试连接…" /> : '保存并测试连接'}
        </Button>
        <Button variant="ghost" className="mt-2.5 w-full" onClick={clearConfig}>
          清空配置
        </Button>
      </div>

      {testResult && (
        <div
          className={
            'mt-3 text-[13px] ' + (testResult.startsWith('✓') ? 'text-primary' : 'text-danger')
          }
        >
          {testResult}
        </div>
      )}
    </div>
  )
}
