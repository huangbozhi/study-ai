import type { SseApiConfig, SseParsedResponse } from '@/schemas/sse-chat-models'
import { sseParsedResponseSchema } from '@/schemas/sse-chat-models'
import { uid } from '@/utils/uid'

// ======================== 类型定义 ========================

export interface SseStreamHandlers {
  onStart: (messageId: string) => void
  onChunk: (messageId: string, delta: string) => void
  onDone: (messageId: string, data: SseParsedResponse) => void
  onError: (messageId: string, error: string) => void
}

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

// ======================== Prompt 构建 ========================

const STRUCTURED_PROMPT = `你是一个严谨的前端 AI 助手。你必须严格按以下 JSON 格式输出，不要输出任何其他内容：

{
  "summary": "简短摘要（1-2句话）",
  "answer": "完整回答（支持 Markdown 格式）",
  "suggestions": ["建议1", "建议2"],
  "citations": [
    {"id": "来源ID", "title": "来源标题", "source": "来源URL或描述"}
  ]
}

规则：
1. 直接输出 JSON，不要包含 \`\`\`json 标记
2. summary 和 answer 为必填字段
3. suggestions 和 citations 可为空数组
4. answer 字段支持 Markdown 格式`

function buildMessages(userContent: string, history: ChatMessage[]): ChatMessage[] {
  return [
    { role: 'user' as const, content: STRUCTURED_PROMPT },
    ...history,
    { role: 'user' as const, content: userContent },
  ]
}

// ======================== SSE 流式核心 ========================

export async function streamSSECompletion(
  userContent: string,
  history: ChatMessage[],
  handlers: SseStreamHandlers,
  config: SseApiConfig,
  signal?: AbortSignal,
): Promise<void> {
  const messageId = uid('sse-msg')
  handlers.onStart(messageId)

  try {
    // 构建请求体（OpenAI 兼容格式，适用于智谱 GLM、DeepSeek、Moonshot 等）
    const requestBody = {
      model: config.model,
      messages: buildMessages(userContent, history),
      temperature: config.temperature,
      max_tokens: config.maxTokens,
      stream: true,
    }

    const response = await fetch(`${config.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify(requestBody),
      signal,
    })

    if (!response.ok) {
      const errorText = await response.text()
      let errorMessage = `API 错误 (${response.status})`
      try {
        const errorJson = JSON.parse(errorText)
        errorMessage = errorJson.error?.message || errorJson.message || errorMessage
      } catch {
        errorMessage = errorText || errorMessage
      }
      throw new Error(errorMessage)
    }

    if (!response.body) {
      throw new Error('响应体为空，浏览器不支持 ReadableStream')
    }

    await processSSEStream(response, handlers, messageId)
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    handlers.onError(messageId, error instanceof Error ? error.message : '未知错误')
  }
}

// ======================== SSE 流解析 ========================

async function processSSEStream(
  response: Response,
  handlers: SseStreamHandlers,
  messageId: string,
): Promise<void> {
  const reader = response.body!.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let fullContent = ''

  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break

      // 解码二进制数据块
      buffer += decoder.decode(value, { stream: true })

      // 按行分割，保留不完整的最后一行
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''

      for (const line of lines) {
        const delta = parseSSELine(line)
        if (delta === null) continue

        if (delta === '[DONE]') {
          // 流结束，校验完整内容
          const parsed = validateStructuredOutput(fullContent)
          handlers.onDone(messageId, parsed)
          return
        }

        fullContent += delta
        handlers.onChunk(messageId, delta)
      }
    }

    // 流自然结束（未收到 [DONE]），也做一次校验
    if (fullContent) {
      const parsed = validateStructuredOutput(fullContent)
      handlers.onDone(messageId, parsed)
    }
  } finally {
    reader.releaseLock()
  }
}

/**
 * 解析单行 SSE 数据
 * OpenAI 兼容格式（适用于智谱 GLM、DeepSeek、Moonshot 等）：
 * data: {"choices":[{"delta":{"content":"..."}}]}
 */
function parseSSELine(line: string): string | null {
  const trimmed = line.trim()
  if (!trimmed || trimmed.startsWith(':')) return null
  if (!trimmed.startsWith('data: ')) return null

  const data = trimmed.slice(6)
  if (data === '[DONE]') return '[DONE]'

  try {
    const parsed = JSON.parse(data)
    // OpenAI 兼容格式：choices[0].delta.content
    return parsed.choices?.[0]?.delta?.content ?? null
  } catch {
    return null
  }
}

// ======================== 结构化 JSON 校验 ========================

/**
 * 校验 LLM 输出的 JSON，成功返回解析结果，失败返回降级数据
 */
export function validateStructuredOutput(rawContent: string): SseParsedResponse {
  try {
    const json = JSON.parse(rawContent)
    return sseParsedResponseSchema.parse(json)
  } catch {
    // 降级处理：将原始文本包装为标准格式
    return sseParsedResponseSchema.parse({
      summary: 'AI 回复',
      answer: rawContent,
      suggestions: [],
      citations: [],
    })
  }
}
