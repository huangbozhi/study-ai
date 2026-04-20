<script setup lang="ts">
import { computed } from 'vue'
import { Loading } from '@element-plus/icons-vue'
import type { RagMessage } from '@/schemas/rag-models'
import MarkdownRenderer from '@/components/markdown/MarkdownRenderer.vue'

const props = defineProps<{
  message: RagMessage
  loading: boolean
}>()

const emit = defineEmits<{
  retry: [messageId: string]
}>()

const isAssistant = computed(() => props.message.role === 'assistant')
const isStreaming = computed(
  () => props.message.status === 'streaming' || props.message.status === 'retrieving',
)

const statusText = computed(() => {
  if (props.message.status === 'retrieving') return '检索知识库中...'
  if (props.message.status === 'streaming') return '生成回答中...'
  if (props.message.status === 'interrupted') return '已中断'
  if (props.message.status === 'error') return '失败'
  return props.message.role === 'assistant' ? 'RAG 助手' : '你'
})

/**
 * 智能检测内容是否为 JSON 格式
 */
function isJsonLikeContent(content: string): boolean {
  if (!content || typeof content !== 'string') return false
  const trimmed = content.trim()
  return trimmed.startsWith('{')
}

/**
 * 从流式 JSON 内容中实时提取字段值
 * 即使 JSON 不完整，也能提取已有字段
 */
interface StreamingJsonFields {
  summary: string
  answer: string
  suggestions: string[]
  confidence: number | null
  hasAnyContent: boolean
}

function extractStreamingJsonFields(content: string): StreamingJsonFields {
  const result: StreamingJsonFields = {
    summary: '',
    answer: '',
    suggestions: [],
    confidence: null,
    hasAnyContent: false,
  }

  if (!content || typeof content !== 'string') return result

  const trimmed = content.trim()
  if (!trimmed.startsWith('{')) return result

  // 提取 summary 字段
  const summaryMatch = trimmed.match(/"summary"\s*:\s*"((?:[^"\\]|\\.)*)(?:"|$)/)
  if (summaryMatch) {
    result.summary = summaryMatch[1].replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\\\/g, '\\')
    result.hasAnyContent = true
  }

  // 提取 answer 字段
  const answerMatch = trimmed.match(/"answer"\s*:\s*"((?:[^"\\]|\\.)*)(?:"|$)/)
  if (answerMatch) {
    result.answer = answerMatch[1].replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\\\/g, '\\')
    result.hasAnyContent = true
  }

  // 提取 suggestions 数组（可能不完整）
  const suggestionsMatch = trimmed.match(/"suggestions"\s*:\s*\[((?:[^\[\]]|\[(?:[^\[\]])*\])*)/)
  if (suggestionsMatch) {
    const arrayContent = suggestionsMatch[1]
    // 匹配数组中的字符串
    const stringMatches = arrayContent.matchAll(/"((?:[^"\\]|\\.)*)"/g)
    for (const match of stringMatches) {
      if (match[1].trim()) {
        result.suggestions.push(match[1].replace(/\\"/g, '"').replace(/\\\\/g, '\\'))
      }
    }
    if (result.suggestions.length > 0) {
      result.hasAnyContent = true
    }
  }

  // 提取 confidence 字段
  const confidenceMatch = trimmed.match(/"confidence"\s*:\s*([\d.]+)/)
  if (confidenceMatch) {
    result.confidence = parseFloat(confidenceMatch[1])
    result.hasAnyContent = true
  }

  return result
}

/**
 * 从完整 JSON 中提取 answer 字段
 */
function extractAnswerFromJson(content: string): string | null {
  if (!content || typeof content !== 'string') return null
  const trimmed = content.trim()

  if (!trimmed.startsWith('{')) return null

  try {
    const json = JSON.parse(trimmed)
    if (typeof json.answer === 'string' && json.answer.trim()) {
      return json.answer
    }
  } catch {
    // JSON 解析失败
  }

  return null
}

/**
 * 流式输出时的解析字段
 */
const streamingFields = computed(() => {
  if (!isStreaming.value) return null

  const content = props.message.content
  if (!content) return null

  // 如果不是 JSON 格式，返回 null（使用原始内容显示）
  if (!isJsonLikeContent(content)) return null

  return extractStreamingJsonFields(content)
})

/**
 * 流式输出时的显示内容
 * 如果是 JSON 格式，返回空（由模板单独显示各字段）
 * 如果不是 JSON，返回原始内容
 */
const streamingDisplayContent = computed(() => {
  if (!isStreaming.value) return null

  const content = props.message.content
  if (!content) return ''

  // 如果是 JSON 格式，不显示原始内容
  if (isJsonLikeContent(content)) {
    return ''
  }

  return content
})

/** 获取实际要显示的回答内容 */
const displayAnswer = computed(() => {
  // 流式输出时使用特殊处理
  if (isStreaming.value) {
    return streamingDisplayContent.value ?? ''
  }

  const parsed = props.message.parsed
  const content = props.message.content

  // 1. 如果有 parsed 且 answer 不像 JSON，直接使用
  if (parsed?.answer) {
    const extracted = extractAnswerFromJson(parsed.answer)
    if (extracted) {
      return extracted
    }
    return parsed.answer
  }

  // 2. 如果没有 parsed，尝试从 content 中提取
  if (content) {
    const extracted = extractAnswerFromJson(content)
    if (extracted) {
      return extracted
    }
    return content
  }

  return '无法获取回复内容'
})

/** 检查是否有有效的结构化数据 */
const hasValidParsed = computed(() => {
  const parsed = props.message.parsed
  if (!parsed) return false
  // 检查 parsed.answer 是否不是原始 JSON
  if (parsed.answer && !extractAnswerFromJson(parsed.answer)) {
    return true
  }
  // 即使 answer 是 JSON，如果有其他字段也算有效
  return Boolean(parsed.summary || parsed.citations?.length || parsed.suggestions?.length)
})

/** 引用来源列表 */
const citations = computed(() => props.message.parsed?.citations ?? [])

/** 检索信息 */
const retrievalInfo = computed(() => props.message.parsed?.retrievalInfo)

/** 置信度 */
const confidence = computed(() => props.message.parsed?.confidence)

/** 格式化时间 */
const formatTime = (dateStr: string): string => {
  return new Date(dateStr).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
}
</script>

<template>
  <article
    :class="[
      'sse-message-bubble',
      `sse-message-bubble--${message.role}`,
      {
        'sse-message-bubble--streaming': message.status === 'streaming',
        'sse-message-bubble--retrieving': message.status === 'retrieving',
      },
    ]"
  >
    <header class="sse-message-bubble__header">
      <span>{{ statusText }}</span>
      <time>{{ formatTime(message.createdAt) }}</time>
    </header>

    <div class="sse-message-bubble__body">
      <!-- 结构化输出展示 -->
      <template v-if="hasValidParsed && message.parsed">
        <!-- 摘要 -->
        <div v-if="message.parsed.summary" class="sse-message-bubble__summary">
          <strong>摘要：</strong>{{ message.parsed.summary }}
        </div>

        <!-- 主要回答 - 使用 displayAnswer 处理可能的嵌套 JSON -->
        <MarkdownRenderer :content="displayAnswer" />

        <!-- 引用来源 -->
        <div v-if="citations.length" class="sse-message-bubble__citations">
          <strong>引用来源 ({{ citations.length }})</strong>
          <div class="sse-message-bubble__citation-list">
            <div
              v-for="(c, idx) in citations"
              :key="c.id"
              class="sse-message-bubble__citation-item"
            >
              <span class="sse-message-bubble__citation-num">{{ idx + 1 }}</span>
              <div class="sse-message-bubble__citation-content">
                <div class="sse-message-bubble__citation-title">{{ c.title }}</div>
                <div class="sse-message-bubble__citation-source">{{ c.source }}</div>
                <div v-if="c.snippet" class="sse-message-bubble__citation-snippet">
                  {{ c.snippet }}
                </div>
                <div v-if="c.score" class="sse-message-bubble__citation-score">
                  相关度: {{ (c.score * 100).toFixed(0) }}%
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 检索信息 -->
        <div v-if="retrievalInfo" class="sse-message-bubble__retrieval-info">
          <el-tag size="small" type="info">
            检索耗时: {{ retrievalInfo.latencyMs ?? 0 }}ms
          </el-tag>
          <el-tag v-if="retrievalInfo.retrievedCount" size="small" type="info">
            召回文档: {{ retrievalInfo.retrievedCount }}篇
          </el-tag>
        </div>

        <!-- 置信度 -->
        <div v-if="confidence !== undefined" class="sse-message-bubble__confidence">
          <el-progress
            :percentage="confidence * 100"
            :stroke-width="6"
            :format="(p: number) => `置信度: ${p.toFixed(0)}%`"
          />
        </div>

        <!-- 建议追问 -->
        <div v-if="message.parsed.suggestions?.length" class="sse-message-bubble__suggestions">
          <strong>相关问题：</strong>
          <el-tag
            v-for="s in message.parsed.suggestions"
            :key="s"
            size="small"
            type="info"
            class="sse-message-bubble__tag"
          >
            {{ s }}
          </el-tag>
        </div>
      </template>

      <!-- 流式中或无结构化数据时 -->
      <template v-else>
        <!-- 检索阶段提示 -->
        <div v-if="message.status === 'retrieving'" class="sse-message-bubble__retrieving">
          <el-icon class="is-loading"><Loading /></el-icon>
          <span>正在检索知识库...</span>
        </div>

        <!-- 流式输出时 -->
        <template v-else-if="message.status === 'streaming'">
          <!-- JSON 格式：实时解析显示各字段 -->
          <template v-if="streamingFields && streamingFields.hasAnyContent">
            <!-- 摘要 -->
            <div v-if="streamingFields.summary" class="sse-message-bubble__summary streaming">
              <strong>摘要：</strong>{{ streamingFields.summary }}<span class="sse-message-bubble__cursor"></span>
            </div>

            <!-- 主要回答 -->
            <template v-if="streamingFields.answer">
              <MarkdownRenderer
                :content="streamingFields.answer"
                :streaming="true"
              />
              <span v-if="!streamingFields.suggestions.length" class="sse-message-bubble__cursor"></span>
            </template>

            <!-- 建议追问（流式中） -->
            <div v-if="streamingFields.suggestions.length" class="sse-message-bubble__suggestions streaming">
              <strong>相关问题：</strong>
              <el-tag
                v-for="s in streamingFields.suggestions"
                :key="s"
                size="small"
                type="info"
                class="sse-message-bubble__tag"
              >
                {{ s }}
              </el-tag>
              <span class="sse-message-bubble__cursor"></span>
            </div>

            <!-- 置信度（流式中） -->
            <div v-if="streamingFields.confidence !== null" class="sse-message-bubble__confidence streaming">
              <el-progress
                :percentage="streamingFields.confidence * 100"
                :stroke-width="6"
                :format="(p: number) => `置信度: ${p.toFixed(0)}%`"
              />
            </div>
          </template>

          <!-- 非 JSON 格式：直接显示 markdown 内容 -->
          <template v-else-if="displayAnswer">
            <MarkdownRenderer
              :content="displayAnswer"
              :streaming="true"
            />
            <span class="sse-message-bubble__cursor"></span>
          </template>

          <!-- 无内容时显示加载 -->
          <div v-else class="sse-message-bubble__loading">
            <el-icon class="is-loading"><Loading /></el-icon>
            <span>正在生成回答...</span>
          </div>
        </template>

        <!-- 非流式输出 -->
        <template v-else>
          <MarkdownRenderer
            v-if="isAssistant"
            :content="displayAnswer"
            :streaming="false"
          />
          <p v-else>{{ message.content }}</p>
        </template>
      </template>
    </div>

    <p v-if="message.errorMessage" class="sse-message-bubble__error">
      {{ message.errorMessage }}
    </p>

    <footer v-if="message.role === 'assistant'" class="sse-message-bubble__footer">
      <el-button
        v-if="message.status === 'error' || message.status === 'interrupted'"
        link
        type="primary"
        @click="emit('retry', message.id)"
      >
        重试
      </el-button>
    </footer>
  </article>
</template>

<style scoped>
.sse-message-bubble__retrieving,
.sse-message-bubble__loading {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--el-text-color-secondary);
  font-size: 14px;
}

.sse-message-bubble__summary.streaming {
  background: var(--el-fill-color-light);
  padding: 12px 16px;
  border-radius: 8px;
  margin-bottom: 12px;
  border-left: 3px solid var(--el-color-primary);
}

.sse-message-bubble__suggestions.streaming {
  margin-top: 12px;
}

.sse-message-bubble__cursor {
  display: inline-block;
  width: 2px;
  height: 1em;
  background-color: var(--el-color-primary);
  animation: blink 1s infinite;
  vertical-align: text-bottom;
  margin-left: 2px;
}

@keyframes blink {
  0%, 50% {
    opacity: 1;
  }
  51%, 100% {
    opacity: 0;
  }
}
</style>
