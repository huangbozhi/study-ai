<script setup lang="ts">
import { ref, watch } from 'vue'
import type { RagMessage } from '@/schemas/rag-models'
import RagMessageBubble from './RagMessageBubble.vue'

const props = defineProps<{
  messages: RagMessage[]
  loading: boolean
}>()

const emit = defineEmits<{
  retry: [messageId: string]
}>()

const listRef = ref<HTMLElement | null>(null)

// rAF 节流滚动
let scrollRafId: number | null = null

function scrollToBottom(smooth = false) {
  if (scrollRafId !== null) return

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

// 监听消息变化
watch(
  () => {
    const msgs = props.messages
    if (msgs.length === 0) return ''
    const last = msgs[msgs.length - 1]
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
    <RagMessageBubble
      v-for="message in messages"
      :key="message.id"
      :message="message"
      :loading="loading"
      @retry="emit('retry', $event)"
    />
  </div>
</template>
