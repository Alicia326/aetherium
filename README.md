# 化学启思 · 独立思考的化学学习伙伴

> 先思考，后解析。拍照诊断错因 + AI 苏格拉底式引导学习。

原版为单个 `app.js` + 手写 HTML/CSS 的纯静态页面（见 [aetherium 仓库](https://github.com/Alicia326/aetherium)），本项目是它的正式工程化重构版本。

## 功能

- **📷 图片诊断**：上传题目 / 笔记照片，AI 按题型结构化定位错因、给出类比与学习建议，并可一键跳转到对应知识点的引导学习
- **🧠 引导学习**：苏格拉底式两阶段引导——先出类比锚点和递进问题，学生写下思考后再给完整解析与错因分析，支持继续追问
- **📚 人教版教材体系**：初中 + 高中必修/选择性必修共 6 本教材章节，按已学章节自动选取类比锚点
- **🗂️ 本地历史记录**：诊断报告与学习对话自动保存在浏览器 IndexedDB，刷新不丢
- **⚙️ 任意 OpenAI 兼容接口**：内置 OpenAI / DeepSeek / 通义千问 / Kimi / 智谱 GLM 预设，也可自定义；文本模型与视觉模型分开配置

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
| 存储 | localStorage（API 配置）+ IndexedDB（历史记录，`idb`） |
| 质量 | ESLint + tsc，统一 LF（`.gitattributes` / `.editorconfig`） |

## 快速开始

```bash
pnpm install
pnpm dev       # 开发（默认 http://localhost:5173）
pnpm build     # 类型检查 + 产出 dist/
pnpm preview   # 预览构建产物
pnpm lint      # ESLint
pnpm typecheck # 仅类型检查
```

首次使用请点右上角「设置」，填入任意 OpenAI 兼容接口的 Base URL 与 API Key。

## 数据与隐私

- **API Key**：只保存在浏览器 `localStorage`，请求由浏览器直连模型接口（注意接口需支持 CORS），不经任何后端
- **图片**：仅在内存中临时持有，随诊断请求直接发给视觉模型，不写文件、不入库
- **历史记录**：只存在本机 IndexedDB（`chem-qisi` 数据库），不上传服务器
- 项目本身无后端、无数据库、无任何遥测

## 目录结构

```
src/
├── main.tsx              # 入口（含旧版配置迁移）
├── App.tsx               # 布局 + Tab 导航
├── types.ts              # 全局类型
├── data/                 # 教材章节、服务商预设（纯数据）
├── lib/                  # AI 调用、prompt、zod schema、历史存储、守卫
├── store/                # zustand：配置（持久化）/ 会话（内存）
├── hooks/                # 拖拽上传等
└── components/
    ├── ui/               # shadcn 风格基础组件
    ├── diagnose/         # 图片诊断
    ├── guide/            # 引导学习
    └── history/          # 历史记录
```

## Roadmap

- [ ] 流式输出（SSE 打字机效果）
- [ ] 历史记录搜索 / 导出
- [ ] 移动端深度适配
- [ ] 可选的云端同步（后端服务）
