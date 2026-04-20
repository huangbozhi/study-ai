<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  modelValue: string
  loading: boolean
  canSend: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
  send: []
  stop: []
}>()

const placeholder = computed(() =>
  props.loading ? 'RAG 正在检索和生成...' : '请输入问题，将从知识库检索相关内容',
)

const handleKeydown = (event: Event | KeyboardEvent) => {
  if (!(event instanceof KeyboardEvent)) return

  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault()
    emit('send')
  }
}
</script>

<template>
  <div class="sse-chat-input">
    <el-input
      :model-value="modelValue"
      :autosize="{ minRows: 3, maxRows: 8 }"
      :placeholder="placeholder"
      :disabled="loading"
      resize="none"
      type="textarea"
      @update:model-value="emit('update:modelValue', $event)"
      @keydown="handleKeydown"
    />

    <div class="sse-chat-input__actions">
      <span>Enter 发送，Shift + Enter 换行 | RAG 检索增强 + 引用溯源</span>
      <div>
        <el-button v-if="loading" type="danger" plain @click="emit('stop')">
          停止生成
        </el-button>
        <el-button v-else type="primary" :disabled="!canSend" @click="emit('send')">
          发送消息
        </el-button>
      </div>
    </div>
  </div>
</template>
