<script setup lang="ts">
import { computed } from 'vue'

import type { ChatMessage } from '@/schemas/chat-models'
import MarkdownRenderer from '@/components/markdown/MarkdownRenderer.vue'

const props = defineProps<{
  message: ChatMessage
  loading: boolean
}>()

const emit = defineEmits<{
  retry: [messageId: string]
}>()

const isAssistant = computed(() => props.message.role === 'assistant')

const statusText = computed(() => {
  if (props.message.status === 'streaming') return 'Mock 流式中'
  if (props.message.status === 'interrupted') return '已中断'
  if (props.message.status === 'error') return '失败'
  return props.message.role === 'assistant' ? 'AI 助手' : '你'
})
</script>

<template>
  <article
    :class="[
      'message-bubble',
      `message-bubble--${message.role}`,
      { 'message-bubble--streaming': message.status === 'streaming' },
    ]"
  >
    <header class="message-bubble__header">
      <span>{{ statusText }}</span>
      <time>{{
        new Date(message.createdAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
      }}</time>
    </header>

    <div class="message-bubble__body">
      <MarkdownRenderer v-if="isAssistant" :content="message.content" />
      <p v-else>{{ message.content }}</p>
    </div>

    <p v-if="message.errorMessage" class="message-bubble__error">{{ message.errorMessage }}</p>

    <footer v-if="message.role === 'assistant'" class="message-bubble__footer">
      <el-button
        v-if="message.status === 'error' || message.status === 'interrupted'"
        link
        type="primary"
        @click="emit('retry', message.id)"
      >
        重试
      </el-button>
    </footer>

    <div v-if="message.citations?.length" class="message-bubble__citations">
      <span v-for="item in message.citations" :key="item.id">{{ item.title }}</span>
    </div>
  </article>
</template>
