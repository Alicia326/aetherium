/**
 * 将 server/ 复制为可脱离源码树启动的 server-dist/
 * （仅 Node 内置依赖，无需再 pnpm install）
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const src = path.join(root, 'server')
const dest = path.join(root, 'server-dist')

fs.rmSync(dest, { recursive: true, force: true })
fs.mkdirSync(dest, { recursive: true })

for (const name of ['index.js', 'package.json', 'config.example.json']) {
  const from = path.join(src, name)
  if (!fs.existsSync(from)) continue
  fs.copyFileSync(from, path.join(dest, name))
}

console.log(`[build-server] wrote ${dest}`)
