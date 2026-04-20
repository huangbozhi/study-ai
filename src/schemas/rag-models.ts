import { z } from 'zod'

// ======================== RAG 检索配置 ========================

export const ragRetrievalConfigSchema = z.object({
  /** 向量数据库中返回的文档数量 */
  topK: z.number().int().min(1).max(20).default(5),
  /** 相似度阈值 (0-1) */
  similarityThreshold: z.number().min(0).max(1).default(0.5),
  /** 是否启用混合检索 (向量 + 关键词) */
  hybridSearch: z.boolean().default(false),
  /** 知识库ID列表 (指定检索范围) */
  knowledgeBaseIds: z.array(z.string()).optional(),
})

export type RagRetrievalConfig = z.infer<typeof ragRetrievalConfigSchema>

// ======================== RAG 请求参数 ========================

export const ragRequestSchema = z.object({
  /** 用户问题 */
  query: z.string().min(1).max(4000),
  /** 会话 ID（必填，用于多轮对话） */
  sessionId: z.string().min(1),
  /** 历史对话 */
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string(),
      }),
    )
    .optional(),
  /** 检索配置 */
  retrievalConfig: ragRetrievalConfigSchema.optional(),
  /** 是否返回检索过程信息 */
  includeRetrievalInfo: z.boolean().default(true),
})

export type RagRequest = z.infer<typeof ragRequestSchema>

// ======================== RAG 引用来源 ========================

export const ragCitationSchema = z.object({
  /** 引用ID */
  id: z.string().min(1),
  /** 文档标题 */
  title: z.string().min(1),
  /** 来源描述 */
  source: z.string().min(1),
  /** 相关度分数 (0-1) */
  score: z.number().min(0).max(1).optional(),
  /** 引用的具体文本片段 */
  snippet: z.string().optional(),
  /** 文档元数据 */
  metadata: z.record(z.string(), z.any()).optional(),
})

export type RagCitation = z.infer<typeof ragCitationSchema>

// ======================== RAG 检索过程信息 ========================

export const ragRetrievalInfoSchema = z.object({
  /** 检索耗时 (毫秒) */
  latencyMs: z.number().optional(),
  /** 召回文档数量 */
  retrievedCount: z.number().optional(),
  /** 是否使用了混合检索 */
  hybridUsed: z.boolean().optional(),
  /** 重排序信息 */
  rerankInfo: z
    .object({
      used: z.boolean(),
      model: z.string().optional(),
    })
    .optional(),
})

export type RagRetrievalInfo = z.infer<typeof ragRetrievalInfoSchema>

// ======================== RAG 结构化响应 ========================

export const ragParsedResponseSchema = z.object({
  /** 简短摘要 */
  summary: z.string().min(1),
  /** 完整回答 (Markdown 格式) */
  answer: z.string().min(1),
  /** 建议追问 */
  suggestions: z.array(z.string()).default([]),
  /** 引用来源列表 */
  citations: z.array(ragCitationSchema).default([]),
  /** 检索过程信息 */
  retrievalInfo: ragRetrievalInfoSchema.optional(),
  /** 置信度 (0-1) */
  confidence: z.number().min(0).max(1).optional(),
})

export type RagParsedResponse = z.infer<typeof ragParsedResponseSchema>

// ======================== RAG 消息状态 ========================

export const ragMessageStatusSchema = z.enum([
  'idle', // 初始状态
  'streaming', // 流式输出中
  'retrieving', // 检索中 (RAG 特有)
  'generating', // 生成中 (检索完成后)
  'success', // 成功
  'error', // 错误
  'interrupted', // 中断
])

export type RagMessageStatus = z.infer<typeof ragMessageStatusSchema>

// ======================== RAG 消息模型 ========================

export const ragMessageSchema = z.object({
  id: z.string().min(1),
  role: z.enum(['user', 'assistant']),
  content: z.string(),
  status: ragMessageStatusSchema.default('idle'),
  createdAt: z.string().datetime(),
  errorMessage: z.string().optional(),
  /** 结构化解析结果 */
  parsed: ragParsedResponseSchema.optional(),
})

export type RagMessage = z.infer<typeof ragMessageSchema>

// ======================== RAG 会话模型 ========================

export const ragSessionSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  messageCount: z.number().int().min(0).default(0),
})

export type RagSession = z.infer<typeof ragSessionSchema>

// ======================== RAG 会话列表项（前端展示用）========================

export interface RagSessionItem {
  id: string
  title: string
  updatedAt: string
  messageCount: number
}

// ======================== RAG API 配置 ========================

export const ragApiConfigSchema = z.object({
  /** API 基础地址 */
  baseUrl: z.string().min(1).default('/api/rag'),
  /** 生成模型 */
  model: z.string().min(1).default('default'),
  /** 检索配置 */
  retrievalConfig: ragRetrievalConfigSchema.optional(),
  /** 是否包含检索信息 */
  includeRetrievalInfo: z.boolean().default(true),
  /** Temperature */
  temperature: z.number().min(0).max(2).default(0.7),
  /** 最大 Token 数 */
  maxTokens: z.number().int().positive().default(2048),
})

export type RagApiConfig = z.infer<typeof ragApiConfigSchema>
