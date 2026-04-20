import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

import type {
  RagMessage,
  RagApiConfig,
  RagSession,
  RagRetrievalConfig,
} from '@/schemas/rag-models'
import {
  streamRAGCompletion,
  fetchSessions,
  createSession,
  deleteSession,
  fetchSessionMessages,
} from '@/api/rag-chat'
import { uid } from '@/utils/uid'

// ======================== 默认配置 ========================

const defaultRetrievalConfig = (): RagRetrievalConfig => ({
  topK: 5,
  similarityThreshold: 0.5,
  hybridSearch: false,
})

const defaultConfig = (): RagApiConfig => ({
  baseUrl: import.meta.env.VITE_RAG_API_BASE_URL ?? '/api/rag',
  model: 'default',
  retrievalConfig: defaultRetrievalConfig(),
  includeRetrievalInfo: true,
  temperature: 0.7,
  maxTokens: 2048,
})

// ======================== Store 定义 ========================

export const useRagChatStore = defineStore('rag-chat', () => {
  // --- State ---

  /** 会话列表 */
  const sessions = ref<RagSession[]>([])

  /** 当前会话 ID */
  const currentSessionId = ref<string | null>(null)

  /** 当前会话消息列表 */
  const messages = ref<RagMessage[]>([])

  /** 消息索引 Map (O(1) 查找) */
  const messageMap = computed(() => {
    const map = new Map<string, RagMessage>()
    for (const m of messages.value) {
      map.set(m.id, m)
    }
    return map
  })

  function getMessage(id: string): RagMessage | undefined {
    return messageMap.value.get(id)
  }

  /** 用户输入 */
  const input = ref('')

  /** 加载状态 */
  const loading = ref(false)

  /** 会话列表加载状态 */
  const sessionsLoading = ref(false)

  /** 中断控制器 */
  const abortController = ref<AbortController | null>(null)

  /** API 配置 */
  const apiConfig = ref<RagApiConfig>(defaultConfig())

  /** 显示配置面板 */
  const showConfig = ref(false)

  // --- Getters ---

  const canSend = computed(() => Boolean(input.value.trim()) && !loading.value)

  /** 当前会话 */
  const currentSession = computed(() => {
    if (!currentSessionId.value) return null
    return sessions.value.find((s) => s.id === currentSessionId.value) ?? null
  })

  // --- Actions ---

  function setInput(value: string) {
    input.value = value
  }

  /** 加载会话列表 */
  async function loadSessions() {
    sessionsLoading.value = true
    try {
      const list = await fetchSessions(apiConfig.value.baseUrl)
      sessions.value = list
      // 如果没有当前会话，选择第一个
      if (!currentSessionId.value && list.length > 0) {
        await switchSession(list[0].id)
      }
    } catch (error) {
      console.error('加载会话列表失败:', error)
    } finally {
      sessionsLoading.value = false
    }
  }

  /** 创建新会话 */
  async function createNewSession() {
    try {
      const session = await createSession(apiConfig.value.baseUrl, '新对话')
      sessions.value.unshift(session)
      currentSessionId.value = session.id
      // 重置消息列表
      messages.value = [
        {
          id: uid('rag-msg'),
          role: 'assistant',
          content: '你好，我是 RAG 智能问答助手。请输入你的问题，我将从知识库中检索相关内容来回答。',
          status: 'success',
          createdAt: new Date().toISOString(),
        },
      ]
    } catch (error) {
      console.error('创建会话失败:', error)
    }
  }

  /** 切换会话 */
  async function switchSession(sessionId: string) {
    if (currentSessionId.value === sessionId) return

    currentSessionId.value = sessionId
    loading.value = true

    try {
      const history = await fetchSessionMessages(apiConfig.value.baseUrl, sessionId)
      messages.value = history
    } catch (error) {
      console.error('加载消息历史失败:', error)
      messages.value = []
    } finally {
      loading.value = false
    }
  }

  /** 删除会话 */
  async function removeSession(sessionId: string) {
    try {
      await deleteSession(apiConfig.value.baseUrl, sessionId)
      sessions.value = sessions.value.filter((s) => s.id !== sessionId)

      // 如果删除的是当前会话，切换到其他会话
      if (currentSessionId.value === sessionId) {
        currentSessionId.value = sessions.value[0]?.id ?? null
        if (currentSessionId.value) {
          await switchSession(currentSessionId.value)
        } else {
          messages.value = []
        }
      }
    } catch (error) {
      console.error('删除会话失败:', error)
    }
  }

  /** 追加流式内容块 - 直接在数组中查找以确保响应式更新 */
  function appendChunk(messageId: string, delta: string) {
    const index = messages.value.findIndex((m) => m.id === messageId)
    if (index === -1) {
      console.warn('[appendChunk] 消息未找到:', messageId)
      return
    }
    // 直接修改数组元素，触发响应式更新
    const currentContent = messages.value[index].content
    const newContent = currentContent + delta
    messages.value[index] = {
      ...messages.value[index],
      content: newContent,
      status: 'streaming',
    }
    console.log('[appendChunk] 内容更新:', {
      messageId,
      delta: delta.substring(0, 50) + '...',
      contentLength: newContent.length,
    })
  }

  /** 标记为检索阶段 */
  function markRetrieving(messageId: string) {
    const index = messages.value.findIndex((m) => m.id === messageId)
    if (index === -1) return
    messages.value[index] = {
      ...messages.value[index],
      status: 'retrieving',
    }
  }

  /** 完成消息 */
  function finalizeMessage(messageId: string, parsed: RagMessage['parsed']) {
    const index = messages.value.findIndex((m) => m.id === messageId)
    if (index === -1) return
    messages.value[index] = {
      ...messages.value[index],
      status: 'success',
      parsed,
    }
  }

  /** 标记错误 */
  function markError(messageId: string, errorMessage: string) {
    const index = messages.value.findIndex((m) => m.id === messageId)
    if (index === -1) return
    // 直接修改数组元素，触发响应式更新
    messages.value[index] = {
      ...messages.value[index],
      status: errorMessage === '已手动中断生成' ? 'interrupted' : 'error',
      errorMessage,
    }
  }

  /** 更新检索配置 */
  function updateRetrievalConfig(patch: Partial<RagRetrievalConfig>) {
    const current = apiConfig.value.retrievalConfig ?? defaultRetrievalConfig()
    apiConfig.value.retrievalConfig = {
      ...current,
      ...patch,
    }
  }

  /** 更新 API 配置 */
  function updateApiConfig(patch: Partial<RagApiConfig>) {
    apiConfig.value = { ...apiConfig.value, ...patch }
  }

  /** 发送消息 */
  async function sendMessage(overridePrompt?: string) {
    const prompt = (overridePrompt ?? input.value).trim()
    if (!prompt || loading.value || !currentSessionId.value) return

    // 创建用户消息和助手占位消息
    const userMessage: RagMessage = {
      id: uid('rag-user'),
      role: 'user',
      content: prompt,
      status: 'success',
      createdAt: new Date().toISOString(),
    }
    const assistantMessage: RagMessage = {
      id: uid('rag-assistant'),
      role: 'assistant',
      content: '',
      status: 'idle',
      createdAt: new Date().toISOString(),
    }

    messages.value.push(userMessage, assistantMessage)
    loading.value = true
    abortController.value = new AbortController()
    input.value = ''

    // 构建历史消息 (排除当前用户消息和助手占位消息)
    const history = messages.value
      .filter((m) => m.role === 'user' || (m.role === 'assistant' && m.status === 'success'))
      .slice(0, -2)  // 排除最后两条：当前用户消息和助手占位消息
      .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }))

    try {
      // 保存实际的流式消息 ID（由 streamRAGCompletion 创建）
      let streamingMessageId = assistantMessage.id

      await streamRAGCompletion(
        prompt,
        currentSessionId.value,
        history,
        {
          onStart: (newMessageId) => {
            // 更新消息 ID 为流式接口返回的实际 ID
            streamingMessageId = newMessageId
            // 更新数组中最后一条消息的 ID
            const lastIndex = messages.value.length - 1
            if (lastIndex >= 0 && messages.value[lastIndex].id === assistantMessage.id) {
              messages.value[lastIndex] = {
                ...messages.value[lastIndex],
                id: newMessageId,
              }
            }
          },
          onRetrieving: () => markRetrieving(streamingMessageId),
          onChunk: (_, delta) => appendChunk(streamingMessageId, delta),
          onDone: (_, data) => {
            // 流式结束后，直接更新消息内容为解析后的答案
            const index = messages.value.findIndex((m) => m.id === streamingMessageId)
            if (index !== -1) {
              messages.value[index] = {
                ...messages.value[index],
                content: data.answer,
              }
            }
            finalizeMessage(streamingMessageId, data)
          },
          onError: (_, error) => markError(streamingMessageId, error),
        },
        apiConfig.value,
        abortController.value.signal,
      )
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        markError(assistantMessage.id, '已手动中断生成')
      } else {
        markError(
          assistantMessage.id,
          error instanceof Error ? error.message : '生成失败，请稍后重试',
        )
      }
    } finally {
      loading.value = false
      abortController.value = null
    }
  }

  /** 停止生成 */
  function stopGeneration() {
    abortController.value?.abort()
  }

  /** 重试消息 */
  async function retryMessage(messageId: string) {
    const index = messages.value.findIndex((m) => m.id === messageId)
    if (index <= 0) return

    const previousUserMessage = [...messages.value]
      .slice(0, index)
      .reverse()
      .find((m) => m.role === 'user')
    if (!previousUserMessage) return

    messages.value = messages.value.filter((m) => m.id !== messageId)
    await sendMessage(previousUserMessage.content)
  }

  /** 重置当前会话 */
  function resetCurrentSession() {
    stopGeneration()
    messages.value = [
      {
        id: uid('rag-msg'),
        role: 'assistant',
        content: '新会话已创建。请输入你的问题，我将从知识库中检索相关内容来回答。',
        status: 'success',
        createdAt: new Date().toISOString(),
      },
    ]
    input.value = ''
    loading.value = false
    abortController.value = null
  }

  return {
    // state
    sessions,
    currentSessionId,
    messages,
    input,
    loading,
    sessionsLoading,
    abortController,
    apiConfig,
    showConfig,
    // getters
    canSend,
    currentSession,
    getMessage,
    // actions
    setInput,
    loadSessions,
    createNewSession,
    switchSession,
    removeSession,
    sendMessage,
    stopGeneration,
    retryMessage,
    resetCurrentSession,
    updateApiConfig,
    updateRetrievalConfig,
  }
})
