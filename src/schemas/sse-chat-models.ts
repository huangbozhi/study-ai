import { z } from 'zod'

// ======================== LLM 结构化输出 Schema ========================

export const sseParsedResponseSchema = z.object({
  summary: z.string().min(1),
  answer: z.string().min(1),
  suggestions: z.array(z.string()).default([]),
  citations: z
    .array(
      z.object({
        id: z.string().min(1),
        title: z.string().min(1),
        source: z.string().min(1),
      }),
    )
    .default([]),
})

export type SseParsedResponse = z.infer<typeof sseParsedResponseSchema>

// ======================== SSE 消息模型 ========================

export const sseMessageStatusSchema = z.enum([
  'idle',
  'streaming',
  'success',
  'error',
  'interrupted',
])

export const sseMessageSchema = z.object({
  id: z.string().min(1),
  role: z.enum(['user', 'assistant']),
  content: z.string(),
  status: sseMessageStatusSchema.default('idle'),
  createdAt: z.string().datetime(),
  errorMessage: z.string().optional(),
  parsed: sseParsedResponseSchema.optional(),
})

export type SseMessageStatus = z.infer<typeof sseMessageStatusSchema>
export type SseMessage = z.infer<typeof sseMessageSchema>

// ======================== 模型提供商预设 ========================

export const MODEL_PRESETS = {
  openai: {
    name: 'OpenAI GPT',
    baseUrl: 'https://api.openai.com/v1',
    models: ['gpt-4o-mini', 'gpt-4o', 'gpt-4-turbo', 'gpt-3.5-turbo'],
    defaultModel: 'gpt-4o-mini',
  },
  zhipu: {
    name: '智谱 GLM',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    models: ['glm-4-flash', 'glm-4', 'glm-4-plus', 'glm-4-air'],
    defaultModel: 'glm-4-flash',
  },
  deepseek: {
    name: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com/v1',
    models: ['deepseek-chat', 'deepseek-coder'],
    defaultModel: 'deepseek-chat',
  },
  moonshot: {
    name: 'Moonshot Kimi',
    baseUrl: 'https://api.moonshot.cn/v1',
    models: ['moonshot-v1-8k', 'moonshot-v1-32k', 'moonshot-v1-128k'],
    defaultModel: 'moonshot-v1-8k',
  },
} as const

export type ModelProvider = keyof typeof MODEL_PRESETS

// ======================== SSE API 配置 ========================

export const sseApiConfigSchema = z.object({
  provider: z.enum(['openai', 'zhipu', 'deepseek', 'moonshot', 'custom']).default('zhipu'),
  baseUrl: z.string().min(1).default('https://open.bigmodel.cn/api/paas/v4'),
  apiKey: z.string().default(''),
  model: z.string().min(1).default('glm-4-flash'),
  temperature: z.number().min(0).max(2).default(0.7),
  maxTokens: z.number().int().positive().default(2048),
})

export type SseApiConfig = z.infer<typeof sseApiConfigSchema>

// ======================== 辅助函数 ========================

/** 根据提供商获取默认配置 */
export function getPresetConfig(provider: ModelProvider): Partial<SseApiConfig> {
  const preset = MODEL_PRESETS[provider]
  return {
    provider,
    baseUrl: preset.baseUrl,
    model: preset.defaultModel,
  }
}
