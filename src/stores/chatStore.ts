import { defineStore } from 'pinia'

import { streamChatCompletion } from '@/api/chat'
import type { ChatMessage } from '@/schemas/chat-models'
import { buildPrompt } from '@/utils/promptBuilder'
import { uid } from '@/utils/uid'

interface ChatState {
  sessionId: string
  messages: ChatMessage[]
  input: string
  loading: boolean
  activeMessageId: string | null
  abortController: AbortController | null
  systemPrompt: string
  ragChunks: string[]
}

const createMessage = (role: ChatMessage['role'], content: string): ChatMessage => ({
  id: uid(role),
  role,
  content,
  status: 'idle',
  createdAt: new Date().toISOString(),
  citations: [],
})

const seedMessages = (): ChatMessage[] => [
  {
    ...createMessage(
      'assistant',
      '你好，我是你的 AI 对话组件演示助手。当前已支持 Markdown 渲染、代码高亮、停止生成与重试。',
    ),
    status: 'success',
  },
]

export const useChatStore = defineStore('chat', {
  state: (): ChatState => ({
    sessionId: uid('session'),
    messages: seedMessages(),
    input: '',
    loading: false,
    activeMessageId: null,
    abortController: null,
    systemPrompt:
      '你是一个严谨的前端 AI 助手，输出必须清晰、结构化、优先使用 Markdown，并在需要时返回可被 Zod 校验的 JSON。',
    ragChunks: [],
  }),
  getters: {
    canSend: (state) => Boolean(state.input.trim()) && !state.loading,
  },
  actions: {
    setInput(value: string) {
      this.input = value
    },
    appendChunk(messageId: string, delta: string) {
      const target = this.messages.find((message) => message.id === messageId)
      if (!target) {
        return
      }

      target.content += delta
      target.status = 'streaming'
    },
    finalizeMessage(messageId: string, citations: ChatMessage['citations']) {
      const target = this.messages.find((message) => message.id === messageId)
      if (!target) {
        return
      }

      target.status = 'success'
      target.citations = citations
    },
    markError(messageId: string, errorMessage: string) {
      const target = this.messages.find((message) => message.id === messageId)
      if (!target) {
        return
      }

      target.status = errorMessage === '已手动中断生成' ? 'interrupted' : 'error'
      target.errorMessage = errorMessage
    },
    async sendMessage(overridePrompt?: string) {
      const prompt = (overridePrompt ?? this.input).trim()
      if (!prompt || this.loading) {
        return
      }

      const userMessage = {
        ...createMessage('user', prompt),
        status: 'success' as const,
      }
      const assistantMessage = createMessage('assistant', '')

      this.messages.push(userMessage, assistantMessage)
      this.loading = true
      this.activeMessageId = assistantMessage.id
      this.abortController = new AbortController()
      this.input = ''

      try {
        await streamChatCompletion(
          {
            sessionId: this.sessionId,
            messages: this.messages,
            prompt: buildPrompt({
              systemPrompt: this.systemPrompt,
              userPrompt: prompt,
              ragChunks: this.ragChunks,
            }),
          },
          {
            onStart: (messageId) => {
              assistantMessage.id = messageId
              this.activeMessageId = messageId
            },
            onChunk: (messageId, delta) => {
              this.appendChunk(messageId, delta)
            },
            onDone: (messageId, data) => {
              const target = this.messages.find((message) => message.id === messageId)
              if (!target) {
                return
              }

              target.content = data.answer
              this.finalizeMessage(messageId, data.citations)
            },
            onError: (messageId, error) => {
              this.markError(messageId, error)
            },
          },
          this.abortController.signal,
        )
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          this.markError(assistantMessage.id, '已手动中断生成')
        } else {
          this.markError(
            assistantMessage.id,
            error instanceof Error ? error.message : '生成失败，请稍后重试',
          )
        }
      } finally {
        this.loading = false
        this.activeMessageId = null
        this.abortController = null
      }
    },
    stopGeneration() {
      this.abortController?.abort()
    },
    async retryMessage(messageId: string) {
      const index = this.messages.findIndex((message) => message.id === messageId)
      if (index <= 0) {
        return
      }

      const previousUserMessage = [...this.messages]
        .slice(0, index)
        .reverse()
        .find((message) => message.role === 'user')

      if (!previousUserMessage) {
        return
      }

      this.messages = this.messages.filter((message) => message.id !== messageId)
      await this.sendMessage(previousUserMessage.content)
    },
    resetSession() {
      this.stopGeneration()
      this.sessionId = uid('session')
      this.messages = seedMessages()
      this.input = ''
      this.loading = false
      this.activeMessageId = null
      this.abortController = null
    },
  },
})
