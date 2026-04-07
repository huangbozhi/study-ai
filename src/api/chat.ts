import type { AssistantResponse } from '@/schemas/llm-responses'

import { assistantResponseSchema, streamEventSchema } from '@/schemas/llm-responses'
import type { ChatMessage } from '@/schemas/chat-models'
import { http } from './axios'
import { wait } from '@/utils/time'
import { uid } from '@/utils/uid'

export interface SendMessagePayload {
  sessionId: string
  messages: ChatMessage[]
  prompt: string
}

export interface StreamHandlers {
  onStart?: (messageId: string) => void
  onChunk?: (messageId: string, delta: string) => void
  onDone?: (messageId: string, data: AssistantResponse) => void
  onError?: (messageId: string, error: string) => void
}

const createMockResponse = (prompt: string): AssistantResponse =>
  assistantResponseSchema.parse({
    summary: '已生成模拟响应',
    answer: `### 模拟回复\n\n你刚刚输入的是：\n\n> ${prompt}\n\n\`\`\`ts\nconst nextStep = "接入真实流式接口"\nconsole.log(nextStep)\n\`\`\`\n\n可以继续扩展为 Prompt 编排、RAG、MCP 与 Agent。`,
    suggestions: ['接入真实 SSE 接口', '增加会话持久化', '扩展 RAG 检索上下文'],
    citations: [
      {
        id: 'roadmap-1',
        title: '项目路线图',
        source: 'local://roadmap',
      },
    ],
  })

export const sendMessageRequest = async (payload: SendMessagePayload) => {
  const response = await http.post('/chat', payload)
  return assistantResponseSchema.parse(response.data)
}

export const streamChatCompletion = async (
  payload: SendMessagePayload,
  handlers: StreamHandlers,
  signal?: AbortSignal,
) => {
  const messageId = uid('assistant')
  handlers.onStart?.(messageId)

  if (import.meta.env.VITE_CHAT_MODE !== 'api') {
    const mock = createMockResponse(payload.prompt)
    const chunks = mock.answer.match(/.{1,20}/g) ?? [mock.answer]

    for (const delta of chunks) {
      if (signal?.aborted) {
        throw new DOMException('Generation stopped by user', 'AbortError')
      }

      await wait(80)
      const event = streamEventSchema.parse({
        type: 'chunk',
        messageId,
        delta,
      })

      if (event.type === 'chunk') {
        handlers.onChunk?.(event.messageId, event.delta)
      }
    }

    const doneEvent = streamEventSchema.parse({
      type: 'done',
      messageId,
      data: mock,
    })

    if (doneEvent.type === 'done') {
      handlers.onDone?.(doneEvent.messageId, doneEvent.data)
    }
    return
  }

  const response = await fetch(`${import.meta.env.VITE_API_BASE_URL ?? '/api'}/chat/stream`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
    signal,
  })

  if (!response.ok || !response.body) {
    throw new Error('Streaming request failed')
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { value, done } = await reader.read()

    if (done) {
      break
    }

    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''

    for (const line of lines) {
      if (!line.trim()) {
        continue
      }

      const event = streamEventSchema.parse(JSON.parse(line))

      if (event.type === 'chunk') {
        handlers.onChunk?.(event.messageId, event.delta)
      }

      if (event.type === 'done') {
        handlers.onDone?.(event.messageId, event.data)
      }

      if (event.type === 'error') {
        handlers.onError?.(event.messageId, event.error)
      }
    }
  }
}
