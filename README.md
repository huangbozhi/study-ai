# AI Conversation Playground

基于 Vue 3 + TypeScript 的 AI 对话组件工程骨架，内置 **Markdown 渲染**、**代码高亮**、**流式输出**、**停止生成**、**失败重试**，并使用 **Zod** 对模型返回的结构化 JSON 做强校验。

## 技术栈

- Vue 3
- TypeScript
- Vite
- Pinia
- Axios
- Element Plus
- Zod
- Markdown-it
- Highlight.js
- ESLint
- Prettier
- Stylelint
- Husky
- lint-staged

## 已实现能力

- Markdown 消息渲染
- 代码块语法高亮
- Mock 流式响应
- 生成中断
- 失败/中断后的重试
- Pinia 会话状态管理
- Zod 校验模型响应结构
- 预留 Prompt / RAG / MCP / Agent 扩展入口

## 目录结构

```text
ai-conversation-app/
├─ src/
│  ├─ api/
│  │  ├─ axios.ts
│  │  └─ chat.ts
│  ├─ assets/styles/
│  │  ├─ main.scss
│  │  └─ markdown.scss
│  ├─ components/
│  │  ├─ chat/
│  │  │  ├─ ChatContainer.vue
│  │  │  ├─ ChatInput.vue
│  │  │  ├─ MessageBubble.vue
│  │  │  └─ MessageList.vue
│  │  └─ markdown/
│  │     └─ MarkdownRenderer.vue
│  ├─ schemas/
│  │  ├─ chat-models.ts
│  │  └─ llm-responses.ts
│  ├─ stores/
│  │  ├─ agentStore.ts
│  │  └─ chatStore.ts
│  ├─ utils/
│  │  ├─ promptBuilder.ts
│  │  ├─ time.ts
│  │  └─ uid.ts
│  ├─ App.vue
│  └─ main.ts
├─ eslint.config.js
├─ .prettierrc.mjs
├─ .stylelintrc.mjs
├─ lint-staged.config.mjs
└─ vite.config.ts
```

## 快速开始

```bash
npm install
npm run dev
```

默认使用 mock 流式模式，可直接体验组件交互。

## 环境变量

可在 `.env.local` 中配置：

```bash
VITE_API_BASE_URL=/api
VITE_CHAT_MODE=mock
```

说明：

- `VITE_CHAT_MODE=mock`：使用本地模拟流式输出
- `VITE_CHAT_MODE=api`：切换到真实后端流式接口

## 核心设计

### 1. 对话状态管理

[chatStore.ts](src/stores/chatStore.ts) 负责：

- 当前会话消息列表
- 输入框状态
- 流式生成状态
- AbortController 中断控制
- 重试与新建会话

### 2. 流式交互层

[chat.ts](src/api/chat.ts) 提供两种模式：

- mock 模式：本地切片模拟流式输出
- api 模式：基于 `fetch + ReadableStream` 读取服务端流

### 3. Markdown 与代码高亮

[MarkdownRenderer.vue](src/components/markdown/MarkdownRenderer.vue) 使用：

- `markdown-it` 解析 Markdown
- `highlight.js` 处理代码高亮
- `dompurify` 做 HTML 清洗

### 4. Zod 强校验

结构化输出定义在：

- [llm-responses.ts](src/schemas/llm-responses.ts)
- [chat-models.ts](src/schemas/chat-models.ts)

适合后续扩展：

- 工具调用结果校验
- Agent 中间态校验
- RAG 检索结果校验
- MCP 返回数据校验

## 代码质量

### 可用脚本

```bash
npm run dev
npm run build
npm run typecheck
npm run lint
npm run lint:eslint
npm run lint:style
npm run format
```

### Git Hooks

项目已准备：

- Husky
- lint-staged
- pre-commit 自动执行 ESLint / Prettier / Stylelint

说明：当前目录不是 Git 仓库时，`prepare` 不会强制初始化 hooks；进入真实仓库后执行一次：

```bash
npm run prepare
```

## 后续技术演进建议

### 1. 流式交互与 Prompt 工程

建议继续补充：

- system prompt 模板管理
- 多轮上下文裁剪
- Prompt 版本管理
- 输出格式约束策略

入口文件：

- [promptBuilder.ts](src/utils/promptBuilder.ts)
- [chatStore.ts](src/stores/chatStore.ts)

### 2. RAG 与向量化数据流

建议新增：

- 检索参数面板
- 文档切片与召回结果展示
- 上下文注入策略
- 引用来源可视化

当前已预留：

- `ragChunks`
- `citations`

### 3. MCP 协议与 Skills 开发

建议拆分：

- MCP client 层
- tool schema 层
- skills 注册层
- tool result 渲染层

当前已预留：

- [agentStore.ts](src/stores/agentStore.ts)
- Zod schema 扩展能力

### 4. Agent 智能体与全栈集成

建议后续加入：

- tool calling loop
- planner / executor 分层
- 会话记忆
- 后端任务状态同步
- 可观测性日志

## 推荐下一步

1. 接入真实 SSE / fetch stream 后端接口
2. 增加消息持久化与多会话管理
3. 为结构化输出增加统一错误提示 UI
4. 扩展 RAG 检索面板
5. 增加 MCP/Agent 调试面板

## 当前说明

本项目当前更偏向 **前期工程骨架 + AI 对话组件原型**，适合作为后续学习以下方向的统一起点：

- 流式交互与 Prompt 工程
- RAG 与向量化数据流
- MCP 协议与 Skills 开发
- Agent 智能体与全栈集成
