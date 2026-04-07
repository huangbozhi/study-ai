<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'

import type { ChatMessage } from '@/schemas/chat-models'
import MessageBubble from './MessageBubble.vue'

const props = defineProps<{
  messages: ChatMessage[]
  loading: boolean
}>()

const emit = defineEmits<{
  retry: [messageId: string]
}>()

const listRef = ref<HTMLElement | null>(null)

watch(
  () => props.messages.map((m) => `${m.id}:${m.content.length}`).join('|'),
  async () => {
    await nextTick()
    const el = listRef.value
    if (!el) return
    el.scrollTop = el.scrollHeight
  },
  { immediate: true },
)
</script>

<template>
  <div ref="listRef" class="message-list">
    <MessageBubble
      v-for="message in messages"
      :key="message.id"
      :message="message"
      :loading="loading"
      @retry="emit('retry', $event)"
    />
  </div>
</template>
