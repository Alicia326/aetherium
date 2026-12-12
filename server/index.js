/**
 * 万象记 · 模型请求后台
 * 仅依赖 Node 内置模块，脱离源码树后可直接：node index.js
 *
 * 环境变量（部署者配置）：
 *   PORT / HOSTNAME / BASE_PATH
 *   AI_BASE_URL / AI_API_KEY / AI_TEXT_MODEL / AI_VISION_MODEL
 *   STATIC_DIR（可选，静态前端目录，默认 ../dist）
 * 也可在同目录放 config.json（字段同名，环境变量优先）。
 */

import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

function loadFileConfig() {
  const candidates = [
    path.join(__dirname, 'config.json'),
    path.join(process.cwd(), 'config.json'),
  ]
  for (const file of candidates) {
    try {
      if (fs.existsSync(file)) {
        return JSON.parse(fs.readFileSync(file, 'utf8'))
      }
    } catch {
      /* ignore broken config file */
    }
  }
  return {}
}

const fileCfg = loadFileConfig()

function env(name, fallback = '') {
  const v = process.env[name]
  if (v !== undefined && v !== '') return v
  const key = name
    .toLowerCase()
    .replace(/^ai_/, '')
    .replace(/_([a-z])/g, (_, c) => c.toUpperCase())
  // map AI_BASE_URL → baseURL, AI_API_KEY → apiKey, etc.
  const map = {
    AI_BASE_URL: 'baseURL',
    AI_API_KEY: 'apiKey',
    AI_TEXT_MODEL: 'textModel',
    AI_VISION_MODEL: 'visionModel',
    BASE_PATH: 'basePath',
    STATIC_DIR: 'staticDir',
    PORT: 'port',
    HOSTNAME: 'hostname',
  }
  const fk = map[name] || key
  if (fileCfg[fk] !== undefined && fileCfg[fk] !== '') return String(fileCfg[fk])
  return fallback
}

function normalizeBasePath(raw) {
  let p = String(raw || '').trim()
  if (!p || p === '/') return ''
  if (!p.startsWith('/')) p = '/' + p
  return p.replace(/\/+$/, '')
}

const PORT = Number(env('PORT', '3000')) || 3000
// HOSTNAME 仅当是合法绑定地址时才采用；
// Linux 沙箱常把 HOSTNAME 设为机器名（shell 惯例），不能当作监听地址
const rawHostname = env('HOSTNAME', '0.0.0.0')
const HOSTNAME = /^(localhost|127(?:\.\d+){3}|0\.0\.0\.0|(?:\d{1,3}\.){3}\d{1,3})$/.test(
  rawHostname
)
  ? rawHostname
  : '0.0.0.0'
const BASE_PATH = normalizeBasePath(env('BASE_PATH', ''))
const STATIC_DIR = path.resolve(
  env('STATIC_DIR', '') || path.join(__dirname, '..', 'dist')
)

const AI = {
  baseURL: env('AI_BASE_URL', '').replace(/\/+$/, ''),
  apiKey: env('AI_API_KEY', ''),
  textModel: env('AI_TEXT_MODEL', 'gpt-4o-mini'),
  visionModel: env('AI_VISION_MODEL', 'gpt-4o'),
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.map': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
}

function send(res, status, body, headers = {}) {
  const payload = typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body)
  res.writeHead(status, {
    'Content-Type': typeof body === 'string' || Buffer.isBuffer(body)
      ? headers['Content-Type'] || 'text/plain; charset=utf-8'
      : 'application/json; charset=utf-8',
    ...headers,
  })
  res.end(payload)
}

function readBody(req, limit = 20 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > limit) {
        reject(new Error('请求体过大'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}

function hasImage(messages) {
  if (!Array.isArray(messages)) return false
  for (const m of messages) {
    const c = m?.content
    if (Array.isArray(c) && c.some((p) => p && p.type === 'image_url')) return true
  }
  return false
}

function stripBase(urlPath) {
  if (!BASE_PATH) return urlPath || '/'
  if (urlPath === BASE_PATH) return '/'
  if (urlPath.startsWith(BASE_PATH + '/')) return urlPath.slice(BASE_PATH.length) || '/'
  return null
}

async function handleChat(req, res) {
  if (!AI.baseURL || !AI.apiKey) {
    send(res, 503, {
      error: { message: '后台未配置模型：请设置 AI_BASE_URL 与 AI_API_KEY（或 config.json）' },
    })
    return
  }

  let body
  try {
    const raw = await readBody(req)
    body = JSON.parse(raw.toString('utf8') || '{}')
  } catch (err) {
    send(res, 400, { error: { message: err instanceof Error ? err.message : '无效 JSON' } })
    return
  }

  const messages = body.messages
  if (!Array.isArray(messages) || messages.length === 0) {
    send(res, 400, { error: { message: 'messages 不能为空' } })
    return
  }

  const useVision =
    body.model === 'vision' || body.vision === true || hasImage(messages)
  const model =
    (typeof body.model === 'string' && body.model !== 'text' && body.model !== 'vision'
      ? body.model
      : null) || (useVision ? AI.visionModel : AI.textModel)
  const temperature = typeof body.temperature === 'number' ? body.temperature : 0.7

  const upstream = AI.baseURL + '/chat/completions'
  let upstreamRes
  try {
    upstreamRes = await fetch(upstream, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + AI.apiKey,
      },
      body: JSON.stringify({ model, messages, temperature, stream: false }),
    })
  } catch (err) {
    send(res, 502, {
      error: { message: `上游模型请求失败：${err instanceof Error ? err.message : String(err)}` },
    })
    return
  }

  const text = await upstreamRes.text()
  res.writeHead(upstreamRes.status, {
    'Content-Type': 'application/json; charset=utf-8',
  })
  res.end(text)
}

function safeJoin(root, rel) {
  const target = path.resolve(root, rel)
  if (!target.startsWith(root + path.sep) && target !== root) return null
  return target
}

async function serveStatic(relPath, res) {
  let filePath = safeJoin(STATIC_DIR, relPath.replace(/^\/+/, '') || 'index.html')
  if (!filePath) {
    send(res, 403, 'Forbidden')
    return
  }

  try {
    let st = await fs.promises.stat(filePath).catch(() => null)
    if (st?.isDirectory()) {
      filePath = path.join(filePath, 'index.html')
      st = await fs.promises.stat(filePath).catch(() => null)
    }
    if (!st?.isFile()) {
      // SPA fallback
      const index = path.join(STATIC_DIR, 'index.html')
      if (fs.existsSync(index)) {
        const html = await fs.promises.readFile(index)
        send(res, 200, html, { 'Content-Type': 'text/html; charset=utf-8' })
        return
      }
      send(res, 404, 'Not Found')
      return
    }
    const ext = path.extname(filePath).toLowerCase()
    const data = await fs.promises.readFile(filePath)
    send(res, 200, data, { 'Content-Type': MIME[ext] || 'application/octet-stream' })
  } catch {
    send(res, 500, 'Internal Server Error')
  }
}

const server = http.createServer(async (req, res) => {
  // CORS for local vite proxy / split hosting
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  if (req.method === 'OPTIONS') {
    res.writeHead(204)
    res.end()
    return
  }

  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`)
  const stripped = stripBase(url.pathname)
  if (stripped === null) {
    send(res, 404, 'Not Found')
    return
  }

  if (req.method === 'GET' && (stripped === '/api/health' || stripped === '/health')) {
    send(res, 200, { ok: true })
    return
  }

  if (req.method === 'POST' && stripped === '/api/chat') {
    await handleChat(req, res)
    return
  }

  if (req.method === 'GET' || req.method === 'HEAD') {
    await serveStatic(stripped, res)
    return
  }

  send(res, 405, 'Method Not Allowed')
})

server.listen(PORT, HOSTNAME, () => {
  const base = BASE_PATH || ''
  console.log(`[wanxiangji] listening on http://${HOSTNAME}:${PORT}${base || '/'}`)
  console.log(`[wanxiangji] health: http://${HOSTNAME}:${PORT}${base}/api/health`)
  console.log(`[wanxiangji] static: ${STATIC_DIR}`)
  console.log(
    `[wanxiangji] model: ${AI.baseURL ? AI.baseURL : '(未配置 AI_BASE_URL)'} · text=${AI.textModel} · vision=${AI.visionModel}`
  )
})
