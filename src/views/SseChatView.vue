<script setup lang="ts">
import { computed, ref, watch, nextTick } from 'vue'
import { storeToRefs } from 'pinia'
import { useSseChatStore } from '@/stores/sseChatStore'
import type { ModelProvider } from '@/schemas/sse-chat-models'
import SseChatInput from '@/components/sse-chat/SseChatInput.vue'
import SseMessageList from '@/components/sse-chat/SseMessageList.vue'

const sseStore = useSseChatStore()
const { messages, input, loading, canSend, apiConfig, showConfig, modelPresets, availableModels } =
  storeToRefs(sseStore)

// 消息列表组件引用
const messageListRef = ref<InstanceType<typeof SseMessageList> | null>(null)

const providerOptions = computed(() =>
  Object.entries(modelPresets.value).map(([key, value]) => ({
    value: key,
    label: value.name,
  })),
)

const modelOptions = computed(() =>
  availableModels.value.map((m) => ({ value: m, label: m })),
)

function handleProviderChange(provider: ModelProvider) {
  sseStore.switchProvider(provider)
}

// 发送消息时滚动到底部
async function handleSend(prompt?: string) {
  sseStore.sendMessage(prompt)
  await nextTick()
  messageListRef.value?.scrollToBottom()
}

// 监听 loading 状态，流式输出时确保滚动到底部
watch(loading, async (isLoading, wasLoading) => {
  // 流开始时滚动到底部
  if (isLoading && !wasLoading) {
    await nextTick()
    messageListRef.value?.scrollToBottom()
  }
})
</script>

<template>
  <div class="sse-chat-view">
    <header class="sse-chat-view__header">
      <div class="sse-chat-view__header-info">
        <h2>SSE AI 对话</h2>
        <p>真实 SSE 流式接口 + 多模型切换 + 结构化 JSON 输出</p>
      </div>
      <div class="sse-chat-view__header-actions">
        <el-button plain @click="showConfig = !showConfig">
          {{ showConfig ? '收起配置' : '模型配置' }}
        </el-button>
        <el-button plain @click="sseStore.resetSession">新建会话</el-button>
      </div>
    </header>

    <!-- API 配置面板 -->
    <Transition name="slide-down">
      <div v-if="showConfig" class="sse-chat-view__config">
        <!-- 模型提供商选择 -->
        <div class="sse-chat-view__config-row">
          <label>模型提供商</label>
          <el-select
            :model-value="apiConfig.provider"
            @update:model-value="handleProviderChange($event as ModelProvider)"
          >
            <el-option
              v-for="item in providerOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </div>

        <!-- 模型选择 -->
        <div class="sse-chat-view__config-row">
          <label>模型</label>
          <el-select
            :model-value="apiConfig.model"
            @update:model-value="sseStore.updateApiConfig({ model: $event })"
          >
            <el-option
              v-for="item in modelOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </div>

        <!-- API 地址 -->
        <div class="sse-chat-view__config-row">
          <label>API 地址</label>
          <el-input
            :model-value="apiConfig.baseUrl"
            placeholder="https://api.openai.com/v1"
            @update:model-value="sseStore.updateApiConfig({ baseUrl: $event })"
          />
        </div>

        <!-- API Key -->
        <div class="sse-chat-view__config-row">
          <label>API Key</label>
          <el-input
            :model-value="apiConfig.apiKey"
            type="password"
            show-password
            placeholder="请输入 API Key"
            @update:model-value="sseStore.updateApiConfig({ apiKey: $event })"
          />
        </div>

        <!-- Temperature -->
        <div class="sse-chat-view__config-row sse-chat-view__config-row--full">
          <label>Temperature: {{ apiConfig.temperature }}</label>
          <el-slider
            :model-value="apiConfig.temperature"
            :min="0"
            :max="2"
            :step="0.1"
            @update:model-value="(v: number | number[]) => sseStore.updateApiConfig({ temperature: Array.isArray(v) ? v[0] : v })"
          />
        </div>
      </div>
    </Transition>

    <div class="sse-chat-view__body">
      <SseMessageList
        ref="messageListRef"
        :messages="messages"
        :loading="loading"
        @retry="sseStore.retryMessage"
      />
    </div>

    <footer class="sse-chat-view__footer">
      <SseChatInput
        :model-value="input"
        :loading="loading"
        :can-send="canSend"
        @update:model-value="sseStore.setInput"
        @send="handleSend"
        @stop="sseStore.stopGeneration"
      />
    </footer>
  </div>
</template>
