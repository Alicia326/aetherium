<!-- RDFZ lesson integration -->
# 万象记接入说明

## 实际发布方式

保留 class 模式，使用 service 配方、bridge=true、schoolData=true、useRuntime=true。根目录 index.html 引用 src/main.tsx，是实际教学入口，需要编译。legacy 是旧版供应商直连应用，product-site 是产品介绍页，本次均不发布，不替代教学入口。

沿用 package.json 的 build:rdfz：先 TypeScript 检查，再 Vite 构建 dist，最后 scripts/build-rdfz.mjs 生成 server-dist/rdfz.js、同目录 package.json 和 rdfz-runtime/server.cjs。平台把 dist 复制到 public，把 server-dist 的内容复制到 server，入口相对导入仍成立，无需安装服务端依赖。官方 SDK 原件由平台提供，不修改。健康路径 /api/health 在身份校验和业务处理之前返回，不初始化存储、不写盘。现有依赖声明与锁文件保持原样。

Vite 按 NEXT_PUBLIC_BASE_PATH 生成资源地址。src/lib/base.ts 按当前页面 URL 解析业务挂载根，兼容无尾斜杠入口，并保留 /_teacher/<classId>/ 或 /_teacher/_shared/ 前缀。题库仍随 Vite 的 public 资源发布。

## 教师入口与权限

普通课件页 /lesson/<id>（含作者预览）只提供学生或匿名视图，不会注入 context.teacher。教师查看全班结果与判分必须从平台「查看作答/结果」入口 /lesson/<id>/results 打开，按班选定后挂载 /_teacher/<classId>/，共享模式挂载 /_teacher/_shared/。class 模式要求学校已建班并设置本课件使用班级。

当前仓库没有教师结果后台、服务端成绩或提交接口，本次不新增后台、结果页或虚构结果。未来教师接口必须独立校验当前请求 context.teacher，不能添加学号、手机号白名单、环境变量提权或学生端调试按钮。

## 学生登录与数据边界

页面启动不自动弹登录框。src/lib/identity.ts 先注册消息监听，再读取课件服务端 /api/session；消息必须同时满足 event.source === window.parent 与 event.origin === location.origin。宿主身份快照只触发会话同步，按字段值去重，旧异步会话响应通过版本号丢弃，不刷新或导航整个 iframe。身份切换或退出时取消旧模型请求，清理临时模型上下文和子组件状态，再确认当前服务端会话。

显式学生登录按钮位于 TopBar。登录仅由用户点击或主动模型操作触发：从 src/lib/identity.ts 导入 requestLessonLogin 后调用 requestLessonLogin()，或使用 window.rdfzLessonIdentity.requestLessonLogin()。函数在当前 frameElement 派发 rdfz:lesson-identity。关闭登录框不会影响标签切换、浏览题目、上传本机图片等匿名交互。首次未登录模型操作停止本次请求，完成登录后由用户再次点击继续。

读取已确认身份使用 currentLessonStudent()；需要重新确认时 await refreshLessonStudent()。身份消息不是业务授权依据，/api/chat 每次检查当前请求 context.student 和 dataScope，不接受前端用户 ID 作为授权。

历史记录继续保存在原有本机 IndexedDB，不上传、不声明已同步；本机匿名草稿与服务端已登录数据分开保存、不自动认领。本机历史仍是设备本地记录，不因切换平台身份自动归属新学生。当前没有服务端个人数据读写，因此不创建存储或迁移旧记录。未来新增按身份保存、提交、附件或缓存时，必须在服务端校验当前请求 context.student/context.teacher，并在身份确认后使用 context.dataScope.dataRoot，按所有者授权；不能按姓名或邮箱自动认领旧账号记录。

## 平台模型与并发锁

当前真实模型链路为 src/lib/ai.ts → 当前挂载根 api/chat → server/rdfz.js → 当前请求 runtimeServices.chatCompletion({ messages, signal: request.signal })，非流式结果读取 result.content。图片 data URL 转换为 {type:'image',image:{data,mimeType}}，保留原提示词、图片和错误处理；诊断、引导、追问、总结、真题筛选和解析复用这条路径。无需配 API Key，不指定供应商模型名与 temperature。原调用签名中的模型类别和 temperature 仅为兼容既有调用方保留，不发给平台。匿名请求无模型权限。

未来服务端业务请求同样可在处理函数内调用 await runtimeServices.chatCompletion({messages,maxTokens,timeoutMs,signal:request.signal})，读取结果 .content；需要流式显示时使用当前请求 runtimeServices.chatCompletionStream。不得缓存并复用已结束请求的 runtimeServices 或身份。

严禁在 withStoreWriteLock 写锁回调内执行模型、lookupStudent 或任何耗时网络调用。应先读取快照，在锁外调用平台，最后短时间加锁，按最新记录合并写回。按 dataRoot 隔离存储、初始化和后台任务，不把初始化请求的身份缓存到共享服务。当前模型处理在有效请求内完成，没有定时任务或写锁。

原独立服务入口和开发模式保留；平台仅发布 build:rdfz 的服务入口，因此供应商配置不参与平台运行。原页面中关于部署者模型配置的旧提示不代表平台需要凭据，平台模式以本说明和页首提示为准。

## 核对范围

已阅读教学入口、调用方、身份模块、存储、Vite 配置和服务打包脚本。未执行仓库脚本、安装依赖、构建、启动或浏览器测试；冷启动及健康检查由平台验证。
