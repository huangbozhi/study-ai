<script setup lang="ts">
import { Plus, Delete, Loading } from '@element-plus/icons-vue'
import type { RagSession } from '@/schemas/rag-models'

defineProps<{
  sessions: RagSession[]
  currentSessionId: string | null
  loading: boolean
}>()

const emit = defineEmits<{
  select: [sessionId: string]
  create: []
  delete: [sessionId: string]
}>()

// 格式化时间
function formatTime(dateStr: string): string {
  const date = new Date(dateStr)
  const now = new Date()
  const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24))

  if (diffDays === 0) return '今天'
  if (diffDays === 1) return '昨天'
  if (diffDays < 7) return `${diffDays}天前`
  return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })
}
</script>

<template>
  <aside class="rag-session-list">
    <header class="rag-session-list__header">
      <h3>历史会话</h3>
      <el-button :icon="Plus" size="small" @click="emit('create')">新建</el-button>
    </header>

    <div class="rag-session-list__body">
      <div
        v-for="session in sessions"
        :key="session.id"
        :class="[
          'rag-session-list__item',
          { 'rag-session-list__item--active': session.id === currentSessionId },
        ]"
        @click="emit('select', session.id)"
      >
        <div class="rag-session-list__item-content">
          <div class="rag-session-list__item-title">{{ session.title }}</div>
          <div class="rag-session-list__item-meta">
            <span>{{ formatTime(session.updatedAt) }}</span>
            <span>{{ session.messageCount }} 条</span>
          </div>
        </div>
        <el-button
          class="rag-session-list__item-delete"
          :icon="Delete"
          link
          size="small"
          @click.stop="emit('delete', session.id)"
        />
      </div>

      <div v-if="sessions.length === 0 && !loading" class="rag-session-list__empty">
        暂无历史会话
      </div>

      <div v-if="loading" class="rag-session-list__loading">
        <el-icon class="is-loading"><Loading /></el-icon>
        <span>加载中...</span>
      </div>
    </div>
  </aside>
</template>
