import type { RagApiConfig, RagParsedResponse, RagRequest, RagSession, RagMessage } from '@/schemas/rag-models'
import { ragParsedResponseSchema } from '@/schemas/rag-models'
import { uid } from '@/utils/uid'

// ======================== 类型定义 ========================

export interface RagStreamHandlers {
  onStart: (messageId: string) => void
  onRetrieving: (messageId: string) => void // RAG 特有：检索阶段
  onChunk: (messageId: string, delta: string) => void
  onDone: (messageId: string, data: RagParsedResponse) => void
  onError: (messageId: string, error: string) => void
}

interface ChatHistory {
  role: 'user' | 'assistant'
  content: string
}

// ======================== RAG 流式问答 ========================

/**
 * RAG 问答流式接口
 *
 * @param query 用户问题
 * @param sessionId 会话 ID
 * @param history 历史对话
 * @param handlers 回调处理器
 * @param config API 配置
 * @param signal 中断信号
 */
export async function streamRAGCompletion(
  query: string,
  sessionId: string,
  history: ChatHistory[],
  handlers: RagStreamHandlers,
  config: RagApiConfig,
  signal?: AbortSignal,
): Promise<void> {
  const messageId = uid('rag-msg')
  handlers.onStart(messageId)

  try {
    // 构建请求体
    const requestBody: RagRequest = {
      query,
      sessionId,
      history: history.length > 0 ? history : undefined,
      retrievalConfig: config.retrievalConfig,
      includeRetrievalInfo: config.includeRetrievalInfo,
    }

    // 发起请求（无需 Authorization 头）
    const response = await fetch(`${config.baseUrl}/chat/stream`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // 无 Authorization 头，认证在后端处理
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

    // 通知进入检索阶段
    handlers.onRetrieving(messageId)

    // 处理 SSE 流
    await processRAGStream(response, handlers, messageId)
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    handlers.onError(messageId, error instanceof Error ? error.message : '未知错误')
  }
}

// ======================== SSE 流解析 ========================

async function processRAGStream(
  response: Response,
  handlers: RagStreamHandlers,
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

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''

      for (const line of lines) {
        const delta = parseSSELine(line)
        if (delta === null) continue

        if (delta === '[DONE]') {
          try {
            const parsed = validateRAGOutput(fullContent)
            handlers.onDone(messageId, parsed)
          } catch (parseError) {
            console.error('Failed to parse RAG output:', parseError)
            // 仍然调用 onDone，使用降级响应
            handlers.onDone(messageId, {
              summary: 'RAG 回复',
              answer: fullContent || '回复解析失败',
              suggestions: [],
              citations: [],
            })
          }
          return // 确保返回，不执行 finally 后的代码
        }

        fullContent += delta
        handlers.onChunk(messageId, delta)
      }
    }

    // 流自然结束
    if (fullContent) {
      try {
        const parsed = validateRAGOutput(fullContent)
        handlers.onDone(messageId, parsed)
      } catch (parseError) {
        console.error('Failed to parse RAG output:', parseError)
        handlers.onDone(messageId, {
          summary: 'RAG 回复',
          answer: fullContent || '回复解析失败',
          suggestions: [],
          citations: [],
        })
      }
    }
  } catch (streamError) {
    // 流读取错误
    console.error('Stream read error:', streamError)
    if (fullContent) {
      // 如果有部分内容，尝试使用
      try {
        const parsed = validateRAGOutput(fullContent)
        handlers.onDone(messageId, parsed)
      } catch {
        handlers.onDone(messageId, {
          summary: 'RAG 回复',
          answer: fullContent,
          suggestions: [],
          citations: [],
        })
      }
    } else {
      // 重新抛出错误，让上层处理
      throw streamError
    }
  } finally {
    try {
      reader.releaseLock()
    } catch {
      // 忽略 releaseLock 错误
    }
  }
}

/**
 * 解析 SSE 数据行
 * 格式: data: {"choices":[{"delta":{"content":"..."}}]}
 */
function parseSSELine(line: string): string | null {
  const trimmed = line.trim()
  if (!trimmed || trimmed.startsWith(':')) return null
  if (!trimmed.startsWith('data: ')) return null

  const data = trimmed.slice(6)
  if (data === '[DONE]') return '[DONE]'

  try {
    const parsed = JSON.parse(data)
    return parsed.choices?.[0]?.delta?.content ?? null
  } catch {
    return null
  }
}

// ======================== 结构化输出校验 ========================

/**
 * 从 markdown 内容中提取 JSON 代码块
 */
function extractJsonFromMarkdown(content: string): string | null {
  // 尝试匹配 ```json ... ``` 代码块
  const jsonBlockMatch = content.match(/```json\s*([\s\S]*?)\s*```/)
  if (jsonBlockMatch) {
    return jsonBlockMatch[1].trim()
  }

  // 尝试匹配 ``` ... ``` 代码块
  const codeBlockMatch = content.match(/```\s*([\s\S]*?)\s*```/)
  if (codeBlockMatch) {
    const blockContent = codeBlockMatch[1].trim()
    // 检查是否是 JSON
    if (blockContent.startsWith('{') && blockContent.endsWith('}')) {
      return blockContent
    }
  }

  return null
}

/**
 * 从内容中提取纯文本回答（去除 JSON 代码块）
 */
function extractCleanAnswer(content: string): string {
  // 移除 ```json ... ``` 代码块（包括前后可能的空白）
  let cleaned = content.replace(/```json\s*[\s\S]*?```/g, '').trim()
  // 移除 ``` ... ``` 代码块（如果没有语言标识）
  cleaned = cleaned.replace(/```\s*[\s\S]*?```/g, '').trim()
  // 移除多余的空行
  cleaned = cleaned.replace(/\n{3,}/g, '\n\n')
  return cleaned || content
}

/**
 * 从 Markdown 内容中解析结构化数据
 */
function parseMarkdownResponse(content: string): { summary: string; answer: string; suggestions: string[] } | null {
  // 提取摘要
  const summaryMatch = content.match(/\*\*摘要\*\*[：:]\s*(.+?)(?=\n|\*\*|$)/i)
  const summary = summaryMatch?.[1]?.trim() || ''

  // 提取相关问题
  const suggestionsMatch = content.match(/\*\*相关问题\*\*[：:]\s*\n([\s\S]*?)(?=\n\*\*|$)/i)
  let suggestions: string[] = []
  if (suggestionsMatch) {
    suggestions = suggestionsMatch[1]
      .split('\n')
      .map((s) => s.trim().replace(/^[-•]\s*/, ''))
      .filter((s) => s.length > 0)
  }

  // 提取详细回答（移除摘要和相关问题部分后的内容）
  let answer = content
  // 移除摘要行
  answer = answer.replace(/\*\*摘要\*\*[：:]\s*.+?\n?/i, '')
  // 移除相关问题部分
  answer = answer.replace(/\*\*相关问题\*\*[：:]\s*\n[\s\S]*/i, '')
  answer = answer.trim()

  // 如果成功提取了摘要或有内容，返回解析结果
  if (summary || answer) {
    return {
      summary: summary || 'RAG 回复',
      answer: answer || content,
      suggestions,
    }
  }

  return null
}

/**
 * 校验 RAG 输出的 JSON
 */
export function validateRAGOutput(rawContent: string): RagParsedResponse {
  // 1. 尝试直接解析 JSON（兼容旧格式）
  try {
    const json = JSON.parse(rawContent)
    try {
      return ragParsedResponseSchema.parse(json)
    } catch (zodError) {
      // Zod 校验失败，但 JSON 有效，尝试提取关键字段
      if (typeof json.answer === 'string' && json.answer.trim()) {
        console.warn('RAG response validation failed, using fallback:', zodError)
        return {
          summary: typeof json.summary === 'string' ? json.summary : 'RAG 回复',
          answer: json.answer,
          suggestions: Array.isArray(json.suggestions) ? json.suggestions.filter((s: unknown): s is string => typeof s === 'string') : [],
          citations: [],
          confidence: typeof json.confidence === 'number' ? json.confidence : undefined,
        }
      }
    }
  } catch {
    // JSON 解析失败，继续尝试其他方式
  }

  // 2. 尝试从 markdown 代码块中提取 JSON（兼容旧格式）
  const jsonStr = extractJsonFromMarkdown(rawContent)
  if (jsonStr) {
    try {
      const json = JSON.parse(jsonStr)
      try {
        const parsed = ragParsedResponseSchema.parse(json)
        const cleanAnswer = extractCleanAnswer(rawContent)
        if (cleanAnswer && cleanAnswer !== jsonStr) {
          return { ...parsed, answer: cleanAnswer }
        }
        return parsed
      } catch (zodError) {
        if (typeof json.answer === 'string' && json.answer.trim()) {
          console.warn('RAG response validation failed, using fallback:', zodError)
          const cleanAnswer = extractCleanAnswer(rawContent)
          return {
            summary: typeof json.summary === 'string' ? json.summary : 'RAG 回复',
            answer: cleanAnswer || json.answer,
            suggestions: Array.isArray(json.suggestions) ? json.suggestions.filter((s: unknown): s is string => typeof s === 'string') : [],
            citations: [],
            confidence: typeof json.confidence === 'number' ? json.confidence : undefined,
          }
        }
      }
    } catch {
      // JSON 解析失败，继续降级处理
    }
  }

  // 3. 尝试解析 Markdown 格式（新格式）
  const markdownParsed = parseMarkdownResponse(rawContent)
  if (markdownParsed) {
    return {
      summary: markdownParsed.summary,
      answer: markdownParsed.answer,
      suggestions: markdownParsed.suggestions,
      citations: [],
    }
  }

  // 4. 最终降级：直接使用原始内容
  return {
    summary: 'RAG 回复',
    answer: rawContent || '回复内容为空',
    suggestions: [],
    citations: [],
  }
}

// ======================== 会话管理 API ========================

/**
 * 获取会话列表
 */
export async function fetchSessions(baseUrl: string): Promise<RagSession[]> {
  const response = await fetch(`${baseUrl}/sessions`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  })

  if (!response.ok) {
    throw new Error(`获取会话列表失败: ${response.status}`)
  }

  const data = await response.json()
  return data.sessions ?? data ?? []
}

/**
 * 创建新会话
 */
export async function createSession(baseUrl: string, title?: string): Promise<RagSession> {
  const response = await fetch(`${baseUrl}/sessions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ title: title ?? '新对话' }),
  })

  if (!response.ok) {
    throw new Error(`创建会话失败: ${response.status}`)
  }

  return response.json()
}

/**
 * 删除会话
 */
export async function deleteSession(baseUrl: string, sessionId: string): Promise<void> {
  const response = await fetch(`${baseUrl}/sessions/${sessionId}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
    },
  })

  if (!response.ok) {
    throw new Error(`删除会话失败: ${response.status}`)
  }
}

/**
 * 获取会话消息历史
 */
export async function fetchSessionMessages(
  baseUrl: string,
  sessionId: string,
): Promise<RagMessage[]> {
  const response = await fetch(`${baseUrl}/sessions/${sessionId}/messages`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  })

  if (!response.ok) {
    throw new Error(`获取消息历史失败: ${response.status}`)
  }

  const data = await response.json()
  return data.messages ?? data ?? []
}

/**
 * 更新会话标题
 */
export async function updateSessionTitle(
  baseUrl: string,
  sessionId: string,
  title: string,
): Promise<void> {
  const response = await fetch(`${baseUrl}/sessions/${sessionId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ title }),
  })

  if (!response.ok) {
    throw new Error(`更新会话标题失败: ${response.status}`)
  }
}
