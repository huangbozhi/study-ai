import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

import type { SseMessage, SseApiConfig, ModelProvider } from '@/schemas/sse-chat-models'
import { MODEL_PRESETS, getPresetConfig } from '@/schemas/sse-chat-models'
import { streamSSECompletion } from '@/api/sse-chat'
import { uid } from '@/utils/uid'

// ======================== State ========================

const createMessage = (role: SseMessage['role'], content: string): SseMessage => ({
  id: uid(role),
  role,
  content,
  status: 'idle',
  createdAt: new Date().toISOString(),
})

const defaultConfig = (): SseApiConfig => ({
  provider: (import.meta.env.VITE_SSE_PROVIDER as ModelProvider) ?? 'zhipu',
  baseUrl: import.meta.env.VITE_SSE_API_BASE_URL ?? MODEL_PRESETS.zhipu.baseUrl,
  apiKey: import.meta.env.VITE_SSE_API_KEY ?? '',
  model: import.meta.env.VITE_SSE_MODEL ?? MODEL_PRESETS.zhipu.defaultModel,
  temperature: 0.7,
  maxTokens: 2048,
})

// ======================== Store ========================

export const useSseChatStore = defineStore('sse-chat', () => {
  // --- State ---
  const messages = ref<SseMessage[]>([
    {
      ...createMessage(
        'assistant',
        '你好，我是 SSE AI 对话助手。支持多模型切换（OpenAI GPT / 智谱 GLM / DeepSeek / Kimi），使用真实 SSE 流式接口，支持结构化 JSON 输出与校验。',
      ),
      status: 'success',
    },
  ])

  // 消息索引 Map（O(1) 查找）
  const messageMap = computed(() => {
    const map = new Map<string, SseMessage>()
    for (const m of messages.value) {
      map.set(m.id, m)
    }
    return map
  })

  function getMessage(id: string): SseMessage | undefined {
    return messageMap.value.get(id)
  }

  const input = ref('')
  const loading = ref(false)
  const abortController = ref<AbortController | null>(null)
  const apiConfig = ref<SseApiConfig>(defaultConfig())
  const showConfig = ref(false)

  // --- Getters ---
  const canSend = computed(() => Boolean(input.value.trim()) && !loading.value)
  const modelPresets = computed(() => MODEL_PRESETS)
  const currentPreset = computed(() => MODEL_PRESETS[apiConfig.value.provider as ModelProvider] ?? null)
  const availableModels = computed(() => currentPreset.value?.models ?? [apiConfig.value.model])

  // --- Actions ---

  function setInput(value: string) {
    input.value = value
  }

  function appendChunk(messageId: string, delta: string) {
    const target = getMessage(messageId)
    if (!target) return
    target.content += delta
    target.status = 'streaming'
  }

  function finalizeMessage(messageId: string, parsed: SseMessage['parsed']) {
    const target = getMessage(messageId)
    if (!target) return
    target.status = 'success'
    target.parsed = parsed
  }

  function markError(messageId: string, errorMessage: string) {
    const target = getMessage(messageId)
    if (!target) return
    target.status = errorMessage === '已手动中断生成' ? 'interrupted' : 'error'
    target.errorMessage = errorMessage
  }

  /** 切换模型提供商 */
  function switchProvider(provider: ModelProvider) {
    const preset = getPresetConfig(provider)
    apiConfig.value = {
      ...apiConfig.value,
      ...preset,
    }
  }

  async function sendMessage(overridePrompt?: string) {
    const prompt = (overridePrompt ?? input.value).trim()
    if (!prompt || loading.value) return

    // 创建用户消息和助手占位消息
    const userMessage: SseMessage = { ...createMessage('user', prompt), status: 'success' }
    const assistantMessage = createMessage('assistant', '')

    messages.value.push(userMessage, assistantMessage)
    loading.value = true
    abortController.value = new AbortController()
    input.value = ''

    // 构建历史消息（不含刚添加的占位消息）
    const history = messages.value
      .filter((m) => m.role === 'user' || (m.role === 'assistant' && m.status === 'success'))
      .slice(0, -1)
      .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }))

    try {
      await streamSSECompletion(
        prompt,
        history,
        {
          onStart: (id) => {
            assistantMessage.id = id
          },
          onChunk: (id, delta) => appendChunk(id, delta),
          onDone: (id, data) => {
            const target = getMessage(id)
            if (target) {
              target.content = data.answer
            }
            finalizeMessage(id, data)
          },
          onError: (id, error) => markError(id, error),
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

  function stopGeneration() {
    abortController.value?.abort()
  }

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

  function resetSession() {
    stopGeneration()
    messages.value = [
      {
        ...createMessage('assistant', '新会话已创建。请输入你的问题。'),
        status: 'success',
      },
    ]
    input.value = ''
    loading.value = false
    abortController.value = null
  }

  function updateApiConfig(patch: Partial<SseApiConfig>) {
    apiConfig.value = { ...apiConfig.value, ...patch }
  }

  return {
    // state
    messages,
    input,
    loading,
    abortController,
    apiConfig,
    showConfig,
    // getters
    canSend,
    modelPresets,
    currentPreset,
    availableModels,
    // actions
    setInput,
    sendMessage,
    stopGeneration,
    retryMessage,
    resetSession,
    updateApiConfig,
    switchProvider,
  }
})
