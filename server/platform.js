import runtime from './rdfz-runtime/server.cjs'

const { startLessonApplication } = runtime

function json(value, status = 200) {
  return Response.json(value, { status, headers: { 'Cache-Control': 'no-store' } })
}

function convertMessages(messages) {
  return messages.map((message) => {
    if (!message || !['system', 'user', 'assistant'].includes(message.role)) {
      throw new Error('无效的消息角色')
    }
    if (typeof message.content === 'string') return message
    if (!Array.isArray(message.content)) throw new Error('无效的消息内容')
    return {
      role: message.role,
      content: message.content.map((part) => {
        if (part?.type === 'text' && typeof part.text === 'string') return part
        if (part?.type === 'image_url' && typeof part.image_url?.url === 'string') {
          const match = /^data:([a-zA-Z0-9.+-]+\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/.exec(part.image_url.url)
          if (!match || !match[1].startsWith('image/')) throw new Error('图片格式无效')
          return { type: 'image', image: { mimeType: match[1], data: match[2] } }
        }
        throw new Error('不支持的消息内容')
      }),
    }
  })
}

startLessonApplication(async ({ request, context, pathSegments, runtimeServices }) => {
  const route = pathSegments.slice(1).join('/')
  if (request.method === 'GET' && route === 'health') return json({ ok: true })
  if (request.method === 'GET' && route === 'session') {
    return json({ student: context.student ?? null, teacher: context.teacher ?? null })
  }
  if (request.method !== 'POST' || route !== 'chat') return json({ error: { message: '接口不存在' } }, 404)

  try {
    const body = await request.json()
    if (!Array.isArray(body.messages) || body.messages.length === 0) {
      return json({ error: { message: 'messages 不能为空' } }, 400)
    }
    const messages = convertMessages(body.messages)
    const result = await runtimeServices.chatCompletion({
      messages,
      maxTokens: 4096,
      timeoutMs: 120000,
      signal: request.signal,
    })
    return json({ choices: [{ message: { content: result.content } }] })
  } catch (error) {
    return json({ error: { message: error instanceof Error ? error.message : '模型请求失败' } }, 502)
  }
})
