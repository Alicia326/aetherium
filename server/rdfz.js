import runtime from './rdfz-runtime/server.cjs'

const { startLessonApplication } = runtime
const json = (value, status = 200) => new Response(JSON.stringify(value), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8' },
})

function convertContent(content) {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) throw new Error('消息内容格式无效')
  return content.map((part) => {
    if (part?.type === 'text' && typeof part.text === 'string') return { type: 'text', text: part.text }
    if (part?.type === 'image_url' && typeof part.image_url?.url === 'string') {
      const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([a-zA-Z0-9+/=]+)$/.exec(part.image_url.url)
      if (!match) throw new Error('图片须为 base64 data URL')
      return { type: 'image', image: { data: match[2], mimeType: match[1] } }
    }
    throw new Error('不支持的消息内容')
  })
}

startLessonApplication(async ({ request, context, pathSegments, runtimeServices }) => {
  const route = pathSegments.slice(1).join('/')
  if (request.method === 'GET' && route === 'health') return json({ ok: true })
  if (request.method === 'GET' && route === 'session') return json({ student: context.student ?? null })
  if (request.method !== 'POST' || route !== 'chat') return json({ error: { message: '接口不存在' } }, 404)

  let messages
  try {
    const body = await request.json()
    if (!Array.isArray(body.messages) || body.messages.length === 0) throw new Error('messages 不能为空')
    messages = body.messages.map((message) => {
      if (!['system', 'user', 'assistant'].includes(message?.role)) throw new Error('消息角色无效')
      return { role: message.role, content: convertContent(message.content) }
    })
  } catch (error) {
    return json({ error: { message: error instanceof Error ? error.message : '无效 JSON' } }, 400)
  }

  try {
    const result = await runtimeServices.chatCompletion({ messages, signal: request.signal })
    return json({ choices: [{ message: { content: result.content } }] })
  } catch (error) {
    return json({ error: { message: error instanceof Error ? error.message : '模型请求失败' } }, 502)
  }
})
