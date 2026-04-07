<script setup lang="ts">
import { ref, watch } from 'vue'

import type { SseMessage } from '@/schemas/sse-chat-models'
import SseMessageBubble from './SseMessageBubble.vue'

const props = defineProps<{
  messages: SseMessage[]
  loading: boolean
}>()

const emit = defineEmits<{
  retry: [messageId: string]
}>()

const listRef = ref<HTMLElement | null>(null)

// 使用 rAF 节流滚动，避免每个 chunk 都触发强制同步布局
let scrollRafId: number | null = null

function scrollToBottom(smooth = false) {
  if (scrollRafId !== null) return // 已有待执行的滚动

  scrollRafId = requestAnimationFrame(() => {
    const el = listRef.value
    if (!el) {
      scrollRafId = null
      return
    }

    if (smooth) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
    } else {
      el.scrollTop = el.scrollHeight
    }
    scrollRafId = null
  })
}

// 只监听消息数量和最后一条消息的 status 变化（不再逐字符监听）
watch(
  () => {
    const msgs = props.messages
    if (msgs.length === 0) return ''
    const last = msgs[msgs.length - 1]
    // 用 content 长度近似判断是否有新内容（避免 .join 开销）
    return `${msgs.length}:${last.id}:${last.status}:${last.content.length}`
  },
  () => scrollToBottom(),
  { immediate: true },
)

defineExpose({
  scrollToBottom,
})
</script>

<template>
  <div ref="listRef" class="sse-message-list">
    <SseMessageBubble
      v-for="message in messages"
      :key="message.id"
      :message="message"
      :loading="loading"
      @retry="emit('retry', $event)"
    />
  </div>
</template>
