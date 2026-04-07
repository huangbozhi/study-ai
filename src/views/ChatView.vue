<script setup lang="ts">
import { useChatStore } from '@/stores/chatStore'
import ChatInput from '@/components/chat/ChatInput.vue'
import MessageList from '@/components/chat/MessageList.vue'

const chatStore = useChatStore()
</script>

<template>
  <div class="chat-view">
    <header class="chat-view__header">
      <div class="chat-view__header-info">
        <h2>自定义AI对话</h2>
        <p>Mock 流式模式 · 支持 Prompt / RAG / Agent 场景演示</p>
      </div>
      <div class="chat-view__header-actions">
        <el-button plain @click="chatStore.resetSession">新建会话</el-button>
      </div>
    </header>

    <div class="chat-view__body">
      <MessageList
        :messages="chatStore.messages"
        :loading="chatStore.loading"
        @retry="chatStore.retryMessage"
      />
    </div>

    <footer class="chat-view__footer">
      <ChatInput
        :model-value="chatStore.input"
        :loading="chatStore.loading"
        :can-send="chatStore.canSend"
        @update:model-value="chatStore.setInput"
        @send="chatStore.sendMessage"
        @stop="chatStore.stopGeneration"
      />
    </footer>
  </div>
</template>
