<script setup lang="ts">
import { computed } from 'vue'

import type { SseMessage } from '@/schemas/sse-chat-models'
import MarkdownRenderer from '@/components/markdown/MarkdownRenderer.vue'

const props = defineProps<{
  message: SseMessage
  loading: boolean
}>()

const emit = defineEmits<{
  retry: [messageId: string]
}>()

const isAssistant = computed(() => props.message.role === 'assistant')

const statusText = computed(() => {
  if (props.message.status === 'streaming') return 'SSE 流式中'
  if (props.message.status === 'interrupted') return '已中断'
  if (props.message.status === 'error') return '失败'
  return props.message.role === 'assistant' ? 'AI 助手' : '你'
})

/** 是否有结构化解析结果 */
const hasParsed = computed(() => Boolean(props.message.parsed))
</script>

<template>
  <article
    :class="[
      'sse-message-bubble',
      `sse-message-bubble--${message.role}`,
      { 'sse-message-bubble--streaming': message.status === 'streaming' },
    ]"
  >
    <header class="sse-message-bubble__header">
      <span>{{ statusText }}</span>
      <time>{{
        new Date(message.createdAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
      }}</time>
    </header>

    <div class="sse-message-bubble__body">
      <!-- 结构化输出展示 -->
      <template v-if="hasParsed && message.parsed">
        <div v-if="message.parsed.summary" class="sse-message-bubble__summary">
          <strong>摘要：</strong>{{ message.parsed.summary }}
        </div>
        <MarkdownRenderer :content="message.parsed.answer || message.content" />
        <div v-if="message.parsed.suggestions.length" class="sse-message-bubble__suggestions">
          <strong>建议：</strong>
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
        <div v-if="message.parsed.citations.length" class="sse-message-bubble__citations">
          <strong>引用来源：</strong>
          <span
            v-for="c in message.parsed.citations"
            :key="c.id"
            class="sse-message-bubble__citation"
          >
            {{ c.title }} - {{ c.source }}
          </span>
        </div>
      </template>
      <!-- 流式中或无结构化数据时，展示原始 Markdown -->
      <template v-else>
        <MarkdownRenderer v-if="isAssistant" :content="message.content" />
        <p v-else>{{ message.content }}</p>
      </template>
    </div>

    <p v-if="message.errorMessage" class="sse-message-bubble__error">{{ message.errorMessage }}</p>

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
