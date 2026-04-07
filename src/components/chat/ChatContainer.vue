<script setup lang="ts">
import { computed } from 'vue'

import { useChatStore } from '@/stores/chatStore'
import ChatInput from './ChatInput.vue'
import MessageList from './MessageList.vue'

const chatStore = useChatStore()

const statusLabel = computed(() => (chatStore.loading ? '模型正在流式输出中…' : '已就绪'))
const roadmap = [
  '流式交互与 Prompt 工程',
  'RAG 与向量化数据流',
  'MCP 协议与 Skills 开发',
  'Agent 智能体与全栈集成',
]
</script>

<template>
  <section class="chat-page">
    <aside class="chat-page__sidebar">
      <div>
        <p class="chat-page__eyebrow">AI Playground</p>
        <h1>Vue3 对话组件工程骨架</h1>
        <p class="chat-page__description">
          内置 Markdown 代码高亮、可中断/重试的流式对话流程，并为 RAG、MCP、Agent
          扩展预留清晰边界。
        </p>
      </div>

      <div class="chat-page__panel">
        <span>状态</span>
        <strong>{{ statusLabel }}</strong>
      </div>

      <div class="chat-page__panel">
        <span>后续学习路线</span>
        <ul>
          <li v-for="item in roadmap" :key="item">{{ item }}</li>
        </ul>
      </div>
    </aside>

    <main class="chat-page__main">
      <header class="chat-page__header">
        <div>
          <h2>智能对话演示</h2>
          <p>当前为 mock 流式模式，可直接切换到真实 API。</p>
        </div>
        <el-button plain @click="chatStore.resetSession">新建会话</el-button>
      </header>

      <MessageList
        :messages="chatStore.messages"
        :loading="chatStore.loading"
        @retry="chatStore.retryMessage"
      />

      <ChatInput
        :model-value="chatStore.input"
        :loading="chatStore.loading"
        :can-send="chatStore.canSend"
        @update:model-value="chatStore.setInput"
        @send="chatStore.sendMessage"
        @stop="chatStore.stopGeneration"
      />
    </main>
  </section>
</template>
