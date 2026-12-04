# 化学启思 · 独立思考的化学学习伙伴

> 先思考，后解析。拍照诊断错因 + AI 苏格拉底式引导学习。

原版为单个 `app.js` + 手写 HTML/CSS 的纯静态页面（见 [aetherium 仓库](https://github.com/Alicia326/aetherium)），本项目是它的正式工程化重构版本。

## 功能

- **📷 图片诊断**：上传题目 / 笔记照片，AI 按题型结构化定位错因、给出类比与学习建议，并可一键跳转到对应知识点的引导学习
- **🧠 引导学习**：苏格拉底式两阶段引导——先出类比锚点和递进问题，学生写下思考后再给完整解析与错因分析，支持继续追问
- **📚 人教版教材体系**：初中 + 高中必修/选择性必修共 6 本教材章节，按已学章节自动选取类比锚点
- **🗂️ 本地历史记录**：诊断报告与学习对话自动保存在浏览器 IndexedDB，刷新不丢
- **🖥️ 随课件发布的模型后台**：浏览器只请求本站 Node 后台；模型端点与 Key 由部署者配置，学生无需填写凭据

## 技术栈

| 类别 | 选型 |
| --- | --- |
| 构建 | Vite + pnpm |
| 框架 | React 19 + TypeScript（strict） |
| 样式 | Tailwind CSS v4 |
| 组件 | shadcn/ui 风格组件 + Radix Primitives |
| 图标 | lucide-react |
| 状态 | zustand |
| 校验 | zod（大模型 JSON 输出的 schema 校验） |
| 存储 | IndexedDB（历史记录，`idb`）；模型凭据仅在服务端 |
| 后台 | Node 内置 `http`（零第三方依赖） |
| 质量 | ESLint + tsc，统一 LF（`.gitattributes` / `.editorconfig`） |

## 快速开始（开发）

```bash
pnpm install --frozen-lockfile
pnpm run dev:server   # 后台，默认 http://127.0.0.1:3000
pnpm dev              # 前端，默认 http://localhost:5173（/api 已代理到后台）
```

开发前请配置模型（环境变量或 `server/config.json`，参见下方「部署者配置」）。

## 构建与产物

```bash
pnpm install --frozen-lockfile
pnpm run build
```

一次 `pnpm run build` 会生成：

| 产物目录 | 说明 |
| --- | --- |
| `dist/` | 前端静态资源（HTML / JS / CSS） |
| `server-dist/` | 独立后台目录（可拷贝出源码树） |

启动入口（脱离源码树亦可）：

```bash
# 在仓库根目录
pnpm start
# 或
node server-dist/index.js

# 也可只带走 server-dist/ + dist/：
#   cp -R server-dist /path/to/publish/server
#   cp -R dist /path/to/publish/dist
#   cd /path/to/publish/server && node index.js
# （默认读取 ../dist 作为静态目录，可用 STATIC_DIR 覆盖）
```

就绪后健康检查可匿名访问，返回 HTTP 200：

```text
GET /api/health
```

若配置了部署基址（见下），则为 `GET {BASE_PATH}/api/health`。

其他脚本：`pnpm preview`（仅预览静态前端）、`pnpm lint`、`pnpm typecheck`。

## 部署基址（页面 / 资源 / API）

页面、静态资源与 API 共用同一可配置基址，前后端保持一致：

| 变量 | 作用 |
| --- | --- |
| `BASE_PATH` / `VITE_BASE_PATH` | 构建前端时写入资源路径；运行后台时挂载路由前缀。例：`/chem-qisi` |

```bash
# 构建（写入静态资源前缀）
BASE_PATH=/chem-qisi pnpm run build

# 启动（路由与健康检查带同一前缀）
BASE_PATH=/chem-qisi node server-dist/index.js
```

此时页面在 `/chem-qisi/`，API 在 `/chem-qisi/api/chat`，健康检查在 `/chem-qisi/api/health`。

## 部署者配置（模型与监听）

后台读取以下环境变量（也可用同目录 `config.json`，字段见 `server/config.example.json`；**环境变量优先**）：

| 变量 | 含义 | 默认 |
| --- | --- | --- |
| `PORT` | 监听端口 | `3000` |
| `HOSTNAME` | 监听地址 | `0.0.0.0` |
| `BASE_PATH` | 部署基址 | 空（根路径） |
| `AI_BASE_URL` | OpenAI 兼容接口 Base URL | （必填） |
| `AI_API_KEY` | 接口密钥 | （必填） |
| `AI_TEXT_MODEL` | 文本模型（引导 / 追问 / 题库匹配） | `gpt-4o-mini` |
| `AI_VISION_MODEL` | 视觉模型（图片诊断） | `gpt-4o` |
| `STATIC_DIR` | 前端静态目录 | `../dist`（相对 `server-dist`） |

示例：

```bash
export AI_BASE_URL=https://api.openai.com/v1
export AI_API_KEY=sk-...
export AI_TEXT_MODEL=gpt-4o-mini
export AI_VISION_MODEL=gpt-4o
node server-dist/index.js
```

或复制 `server-dist/config.example.json` 为 `config.json` 后填写。

## 数据与隐私

- **API Key**：只保存在部署环境（环境变量 / `config.json`），由 Node 后台转发模型请求；学生浏览器不再填写或保存端点与 Key
- **图片**：仅在内存中临时持有，随诊断请求经后台发给视觉模型，不写文件、不入库
- **历史记录**：只存在本机 IndexedDB（`chem-qisi` 数据库），不上传服务器；升级后会清除旧版 localStorage 中的模型凭据，不影响题图、诊断报告与学习对话

## 目录结构

```
src/                  # 前端源码
├── lib/ai.ts         # 统一走 /api/chat（含基址）
├── lib/prompts.ts    # 诊断 / 引导 / 追问 / 总结提示词
└── ...
server/               # 后台源码（构建复制到 server-dist/）
scripts/build-server.mjs
dist/                 # 构建产物：前端静态
server-dist/          # 构建产物：独立后台（node index.js）
```

## Roadmap

- [ ] 流式输出（SSE 打字机效果）
- [ ] 历史记录搜索 / 导出
- [ ] 移动端深度适配
