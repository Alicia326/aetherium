import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dest = path.join(root, 'server-dist')
const runtime = path.join(root, 'rdfz-runtime', 'server.cjs')
if (!fs.existsSync(runtime)) throw new Error('平台 SDK 文件不存在：rdfz-runtime/server.cjs')

fs.rmSync(dest, { recursive: true, force: true })
fs.mkdirSync(path.join(dest, 'rdfz-runtime'), { recursive: true })
fs.copyFileSync(path.join(root, 'server', 'rdfz.js'), path.join(dest, 'rdfz.js'))
fs.copyFileSync(path.join(root, 'server', 'package.json'), path.join(dest, 'package.json'))
fs.copyFileSync(runtime, path.join(dest, 'rdfz-runtime', 'server.cjs'))
