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
  props.loading ? '模型输出中，可随时停止…' : '请输入你的问题，将使用真实 SSE 流式接口',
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
      resize="none"
      type="textarea"
      @update:model-value="emit('update:modelValue', $event)"
      @keydown="handleKeydown"
    />

    <div class="sse-chat-input__actions">
      <span>Enter 发送，Shift + Enter 换行 | SSE 流式 + JSON 结构化输出</span>
      <div>
        <el-button v-if="loading" type="danger" plain @click="emit('stop')">停止生成</el-button>
        <el-button v-else type="primary" :disabled="!canSend" @click="emit('send')">
          发送消息
        </el-button>
      </div>
    </div>
  </div>
</template>
