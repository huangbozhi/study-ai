<script setup lang="ts">
import { ref, watch, nextTick, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useRagChatStore } from '@/stores/ragChatStore'
import RagSessionList from '@/components/rag-chat/RagSessionList.vue'
import RagMessageList from '@/components/rag-chat/RagMessageList.vue'
import RagChatInput from '@/components/rag-chat/RagChatInput.vue'

const ragStore = useRagChatStore()
const {
  sessions,
  currentSessionId,
  messages,
  input,
  loading,
  sessionsLoading,
  canSend,
  apiConfig,
  showConfig,
} = storeToRefs(ragStore)

// 消息列表组件引用
const messageListRef = ref<InstanceType<typeof RagMessageList> | null>(null)

// 初始化加载会话列表
onMounted(() => {
  ragStore.loadSessions()
})

// 发送消息
function handleSend() {
  ragStore.sendMessage()
  messageListRef.value?.scrollToBottom()
}

// 监听 loading 状态
watch(loading, async (isLoading, wasLoading) => {
  if (isLoading && !wasLoading) {
    await nextTick()
    messageListRef.value?.scrollToBottom()
  }
})

// 切换会话
function handleSelectSession(sessionId: string) {
  ragStore.switchSession(sessionId)
}

// 创建新会话
function handleCreateSession() {
  ragStore.createNewSession()
}

// 删除会话
function handleDeleteSession(sessionId: string) {
  ragStore.removeSession(sessionId)
}

// 重试消息
function handleRetry(messageId: string) {
  ragStore.retryMessage(messageId)
}
</script>

<template>
  <div class="rag-chat-view">
    <!-- 左侧会话列表 -->
    <RagSessionList
      :sessions="sessions"
      :current-session-id="currentSessionId"
      :loading="sessionsLoading"
      @select="handleSelectSession"
      @create="handleCreateSession"
      @delete="handleDeleteSession"
    />

    <!-- 右侧对话区（复用 SSE Chat 样式） -->
    <div class="rag-chat-view__main">
      <header class="sse-chat-view__header">
        <div class="sse-chat-view__header-info">
          <h2>RAG 智能问答</h2>
          <p>基于知识库检索的精准问答 + 引用溯源</p>
        </div>
        <div class="sse-chat-view__header-actions">
          <el-button plain @click="showConfig = !showConfig">
            {{ showConfig ? '收起配置' : '检索配置' }}
          </el-button>
          <el-button plain @click="ragStore.createNewSession">新建会话</el-button>
        </div>
      </header>

      <!-- 检索配置面板 -->
      <Transition name="slide-down">
        <div v-if="showConfig" class="sse-chat-view__config">
          <div class="sse-chat-view__config-row">
            <label>Top-K 检索数量</label>
            <el-input-number
              :model-value="apiConfig.retrievalConfig?.topK ?? 5"
              :min="1"
              :max="20"
              @update:model-value="ragStore.updateRetrievalConfig({ topK: $event })"
            />
          </div>

          <div class="sse-chat-view__config-row sse-chat-view__config-row--full">
            <label>相似度阈值: {{ (apiConfig.retrievalConfig?.similarityThreshold ?? 0.5).toFixed(2) }}</label>
            <el-slider
              :model-value="apiConfig.retrievalConfig?.similarityThreshold ?? 0.5"
              :min="0"
              :max="1"
              :step="0.05"
              @update:model-value="(v: number | number[]) => ragStore.updateRetrievalConfig({ similarityThreshold: Array.isArray(v) ? v[0] : v })"
            />
          </div>

          <div class="sse-chat-view__config-row">
            <label>混合检索</label>
            <el-switch
              :model-value="apiConfig.retrievalConfig?.hybridSearch ?? false"
              @update:model-value="(v: string | number | boolean) => ragStore.updateRetrievalConfig({ hybridSearch: !!v })"
            />
          </div>

          <div class="sse-chat-view__config-row">
            <label>API 地址</label>
            <el-input
              :model-value="apiConfig.baseUrl"
              placeholder="/api/rag"
              @update:model-value="ragStore.updateApiConfig({ baseUrl: $event })"
            />
          </div>
        </div>
      </Transition>

      <div class="sse-chat-view__body">
        <RagMessageList
          ref="messageListRef"
          :messages="messages"
          :loading="loading"
          @retry="handleRetry"
        />
      </div>

      <footer class="sse-chat-view__footer">
        <RagChatInput
          :model-value="input"
          :loading="loading"
          :can-send="canSend"
          @update:model-value="ragStore.setInput"
          @send="handleSend"
          @stop="ragStore.stopGeneration"
        />
      </footer>
    </div>
  </div>
</template>

<style>
/* 样式已在 main.scss 中全局引入 */
</style>
