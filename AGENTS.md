<!-- RDFZ lesson integration -->

# 万象书课件接入

根目录 `index.html` 是 Vite 教学入口。`pnpm run build` 编译前端到 `dist/`，并把 `server/platform.js` 与官方 SDK 放到 `server-dist/`。平台发布 `dist/` 为静态目录，运行 `server-dist/index.js`。服务入口调用 `startLessonApplication`；无需身份的 `/api/health` 用于就绪检查。构建时由平台提供 `NEXT_PUBLIC_BASE_PATH`，使资源和 API 保留课件挂载路径。

图片诊断、引导学习、追问、真题匹配及总结沿用原提示词和前端处理流程。`/api/chat` 在当前请求内将题图 data URL 转为平台图像消息，调用 `runtimeServices.chatCompletion({ messages, maxTokens, timeoutMs, signal })`，读取返回值的 `content`。平台选择模型；无需供应商 Key。原 `server/index.js` 仍是独立运行入口，不属于平台发布包。

当前学习记录只保存在浏览器 IndexedDB，未同步到班级数据目录；课件没有按身份提交给教师的业务，也没有教师界面。`src/lib/identity.ts` 随真实前端入口发布，预留 `requestLessonLogin()`：未来需要用户主动登录时，在相应按钮或受保护操作中调用它；不要在页面加载或身份消息中调用。可通过 `getLessonStudent()` 读取已确认的学生，或 `await refreshLessonStudent()` 从 `/api/session` 重新确认。未来增加按身份提交的业务时，服务端须在每个请求中依据 `context.student` 或 `context.teacher` 校验权限，并在确认后使用 `context.dataScope.dataRoot`。浏览器快照不能作为业务授权依据。

本候选依据源码核对构建脚本、服务入口、模型调用及发布后的 SDK 相对路径；只读分析未执行构建或启动测试。
