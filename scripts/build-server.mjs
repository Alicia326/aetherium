import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dest = path.join(root, 'server-dist')

fs.rmSync(dest, { recursive: true, force: true })
fs.mkdirSync(path.join(dest, 'rdfz-runtime'), { recursive: true })
fs.copyFileSync(path.join(root, 'server', 'platform.js'), path.join(dest, 'index.js'))
fs.copyFileSync(path.join(root, 'server', 'package.json'), path.join(dest, 'package.json'))
fs.copyFileSync(
  path.join(root, 'rdfz-runtime', 'server.cjs'),
  path.join(dest, 'rdfz-runtime', 'server.cjs')
)
