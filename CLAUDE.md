# CLAUDE.md

本文件为 Claude Code (claude.ai/code) 在此仓库中工作时提供指导。

## 项目概述

基于 Vue 3 + TypeScript 的 AI 对话演练场，支持 Markdown 渲染、代码高亮、流式输出和 Zod 结构校验。设计为学习 Prompt 工程、RAG、MCP 和 Agent 开发的工程骨架。

## 常用命令

```bash
npm run dev          # 启动开发服务器
npm run build        # 生产构建（会先执行类型检查）
npm run typecheck    # 运行 vue-tsc 类型检查
npm run lint         # 同时运行 ESLint 和 Stylelint
npm run lint:eslint  # 仅运行 ESLint
npm run lint:style   # 仅运行 Stylelint
npm run format       # 使用 Prettier 格式化代码
```

## 环境变量

创建 `.env.local` 文件进行本地配置：

```bash
VITE_API_BASE_URL=/api          # API 基础地址
VITE_CHAT_MODE=mock             # 'mock' 本地模拟，'api' 连接真实后端
VITE_SSE_PROVIDER=zhipu         # SSE 提供商: 'zhipu' | 'openai' | 'deepseek' | 'moonshot'
VITE_SSE_API_BASE_URL=...       # SSE API 端点
VITE_SSE_API_KEY=...            # SSE API 密钥
VITE_SSE_MODEL=...              # 模型名称
```

## 架构设计

### 两种对话模式

1. **自定义对话 (`/chat`)** - 使用 `chatStore.ts` + `chat.ts`
   - Mock 模式：本地模拟流式输出，分块返回响应
   - API 模式：连接 `/api/chat/stream` 端点
   - 响应数据使用 `assistantResponseSchema` 校验

2. **SSE 对话 (`/sse-chat`)** - 使用 `sseChatStore.ts` + `sse-chat.ts`
   - 直连 OpenAI 兼容 API（智谱 GLM、DeepSeek、Moonshot 等）
   - 使用 `fetch + ReadableStream` 实现真实 SSE 流式传输
   - 模型预设配置在 `sse-chat-models.ts` 中

### Store 结构

- `chatStore.ts` - 自定义对话状态（消息列表、加载状态、中断控制器、RAG 切片）
- `sseChatStore.ts` - SSE 对话状态，支持多提供商切换
- `agentStore.ts` - Agent 模式标志（RAG、MCP、工具调用）- 当前为预留骨架
- `userStore.ts` - 认证状态（基于 localStorage，Token 有效期 7 天）
- `configStore.ts` / `themeStore.ts` - 应用配置

### API 层

- `axios.ts` - Axios 实例，从环境变量读取基础 URL
- `chat.ts` - Mock 流式 + 真实 API 流式处理
- `sse-chat.ts` - SSE 协议解析、OpenAI 兼容格式处理、结构化输出校验

### 流式处理模式

两种对话实现都遵循相同的回调模式：

```typescript
interface StreamHandlers {
  onStart: (messageId: string) => void
  onChunk: (messageId: string, delta: string) => void
  onDone: (messageId: string, data: ParsedResponse) => void
  onError: (messageId: string, error: string) => void
}
```

通过向流式函数传入 `AbortController.signal` 实现中断控制。

### Zod Schema 校验

- `chat-models.ts` - `ChatMessage`、`ChatSession`、`Citation` 模型定义
- `llm-responses.ts` - `AssistantResponse`、`StreamEvent`（ discriminated union）模型定义
- `sse-chat-models.ts` - SSE 专用模型及提供商预设配置

所有 API 响应在使用前都经过 Zod 校验。

### 路由与认证

- 路由定义在 `router/index.ts`，使用 `requiresAuth` 元信息标记需认证页面
- 登录凭据：`admin` / `01234567`（硬编码在 `userStore.ts` 中）
- 路由守卫检查 `userStore.isLoggedIn`，未认证时重定向到 `/login`

### 组件组织

- `components/chat/` - 自定义对话 UI（ChatContainer、ChatInput、MessageList、MessageBubble）
- `components/sse-chat/` - SSE 对话 UI 组件
- `components/markdown/` - MarkdownRenderer，使用 markdown-it + highlight.js + DOMPurify
- `components/layout/` - NavMenu、TopHeader 布局组件
- `layouts/` - AppLayout（主框架，包含导航）
- `views/` - 页面组件（ChatView、SseChatView、HomeView 等）

## 扩展入口

项目为以下 AI 模式预留了扩展接口：

- **Prompt 工程**：扩展 `promptBuilder.ts` 实现系统提示词和上下文管理
- **RAG**：chatStore 中的 `ragChunks` 字段、消息 schema 中的 `citations` - 已为检索集成做好准备
- **MCP/Tools**：`agentStore.ts` 中有 `mcpEnabled` 标志 - 可添加 MCP 客户端层
- **Agent**：agentStore 中的 `agentMode` 支持 'chat' | 'rag' | 'tool' | 'agent' 四种模式
