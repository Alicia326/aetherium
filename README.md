# 万象书 ClassFix —— 化学学习辅助

> 先思考，后解析。拍照诊断错因 + AI 苏格拉底式引导学习。

**万象书（ClassFix）** 是一个面向初三与高中学生的化学学习辅助工具，覆盖**课前预习、课后辅导、学后检验**的完整学习闭环。基于大模型驱动，学生打开即用、无需配置任何凭据。

## 🔗 在线使用

| 站点 | 地址 | 说明 |
| --- | --- | --- |
| 学习网站 | https://chem-qisi.app.workbuddy.host/?sharecode=RJB6HV4VNV | 主应用：图片诊断 / 引导学习 / 真题挑战 / 学习记录 |
| 产品官网 | https://classfix.app.workbuddy.host/?sharecode=53X2LKYCDT | 产品介绍、使用指南、安装包下载入口、反馈板块 |

无需安装，浏览器打开即用（推荐 Chrome / Edge）。

## 👥 适用人群

- **初三学生**：入门化学概念（物质变化、金属活动性、溶液、酸碱盐等），对应人教版初中教材
- **高中学生**：必修与选择性必修（元素化合物、化学反应原理、有机化学基础等），对应人教版高中 5 本教材
- 也适合**化学教师**作为课堂引导素材生成器或课后个性化辅导工具使用

## ✨ 功能特性

- **📷 图片诊断**：上传题目 / 笔记照片，AI 按题型结构化定位错因、给出类比与学习建议，并可一键跳转到对应知识点的引导学习
- **🧠 引导学习**：苏格拉底式两阶段引导——先出类比锚点和递进问题，学生写下思考后再给完整解析与错因分析，支持继续追问
- **📝 生成学习总结**：基于整段对话一键生成总结卡（核心要点 / 易错点 / 下一步建议），随历史记录保存
- **🎯 历年真题挑战**：内置近 25 年中高考真题题库（430+ 道，源自 C-MHChem 数据集）+ 12 道精选题，做错自动换题，支持**按学习专题智能筛选**
- **📚 人教版教材体系**：初中 + 高中必修/选择性必修共 6 本教材章节，按已学章节自动选取类比锚点
- **🗂️ 本地历史记录**：诊断报告与学习对话自动保存在浏览器 IndexedDB，刷新不丢
- **🖥️ 随课件发布的模型后台**：浏览器只请求本站 Node 后台；模型端点与 Key 由部署者配置，学生无需填写任何凭据

## 📖 使用方法

1. **打开网站**：点击上方「学习网站」链接，无需注册、无需安装、无需配置 API
2. **课前预习**：进入「引导学习」→ 填写学习主题（如「钠元素的性质」）与学段 → AI 先出引导问题，写下你的思考后再看完整解析
3. **课后辅导**：把错题 / 作业拍成照片 → 进入「图片诊断」上传 → AI 定位错因、给出类比与建议
4. **学后检验**：在引导学习页底部做「历年真题挑战」（可按专题筛选）；学完点「生成学习总结」自查要点
5. **回看记录**：「学习记录」标签页随时查看历史诊断与对话，支持删除与清空

> 💡 学习数据（诊断报告、对话、真题记录）只保存在你自己的浏览器里；模型凭据只存在于服务端，学生侧零配置。

## 🛠 技术栈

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

## 🚀 快速开始（开发）

```bash
pnpm install --frozen-lockfile
pnpm run dev:server   # 后台，默认 http://127.0.0.1:3000
pnpm dev              # 前端，默认 http://localhost:5173（/api 已代理到后台）
```

开发前请配置模型（环境变量或 `server/config.json`，参见下方「部署者配置」）。

## 📦 构建与产物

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

## 🌍 部署基址（页面 / 资源 / API）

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

## ⚙️ 部署者配置（模型与监听）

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

## 📂 目录结构

```
├── product-site/         # 产品官网（介绍 / 下载入口 / 反馈板块）
├── legacy/               # 旧版纯静态页面（index.html + styles.css + app.js）
├── server/               # 后台源码（构建复制到 server-dist/）
├── scripts/              # 题库转换、后台构建脚本
├── dist/                 # 构建产物：前端静态
├── server-dist/          # 构建产物：独立后台（node index.js）
└── src/
    ├── main.tsx          # 入口
    ├── App.tsx           # 布局 + Tab 导航
    ├── types.ts          # 全局类型
    ├── data/             # 教材章节、服务商预设、真题题库
    ├── lib/              # AI 调用（统一走 /api/chat）、prompt、zod schema、筛题匹配、历史存储
    ├── store/            # zustand：会话状态
    ├── hooks/            # 拖拽上传等
    └── components/
        ├── ui/           # shadcn 风格基础组件
        ├── diagnose/     # 图片诊断
        ├── guide/        # 引导学习（含真题挑战、学习总结）
        └── history/      # 历史记录
```

## 🔒 数据与隐私

- **API Key**：只保存在部署环境（环境变量 / `config.json`），由 Node 后台转发模型请求；学生浏览器不填写、不保存任何端点与 Key
- **图片**：仅在内存中临时持有，随诊断请求经后台发给视觉模型，不写文件、不入库
- **历史记录**：只存在本机 IndexedDB（`chem-qisi` 数据库），不上传服务器；升级后会清除旧版 localStorage 中的模型凭据，不影响题图、诊断报告与学习对话

## 🗺 Roadmap

- [ ] 桌面端 / 移动端安装包（官网下载位已预留）
- [ ] 用户反馈渠道（官网板块已预留）
- [ ] 流式输出（SSE 打字机效果）
- [ ] 历史记录搜索 / 导出
- [ ] 移动端深度适配
- [ ] 可选的云端同步

---

真题题库数据来自 [C-MHChem](https://huggingface.co/datasets/AI4Chem/C-MHChem-Benchmark-Chinese-Middle-high-school-Chemistry-Test)（MIT 许可），仅用于学习用途。
