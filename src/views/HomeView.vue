<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/userStore'

const router = useRouter()
const userStore = useUserStore()

// 当前时间
const currentTime = ref(new Date())
let timeInterval: number | null = null

onMounted(() => {
  timeInterval = window.setInterval(() => {
    currentTime.value = new Date()
  }, 1000)
})

onUnmounted(() => {
  if (timeInterval) {
    clearInterval(timeInterval)
  }
})

const formattedDate = computed(() => {
  const now = currentTime.value
  return now.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  })
})

const formattedTime = computed(() => {
  const now = currentTime.value
  return now.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
})

const greeting = computed(() => {
  const hour = currentTime.value.getHours()
  if (hour < 6) return '夜深了，注意休息'
  if (hour < 9) return '早上好，新的一天开始了'
  if (hour < 12) return '上午好，工作顺利'
  if (hour < 14) return '中午好，记得午休'
  if (hour < 18) return '下午好，继续加油'
  if (hour < 22) return '晚上好，放松一下'
  return '夜深了，注意休息'
})

const quickLinks = [
  { title: '自定义AI对话', desc: 'Mock 流式对话模式', icon: 'ChatLineRound', path: '/chat' },
  { title: 'SSE AI对话', desc: '真实流式接口调用', icon: 'Connection', path: '/sse-chat' },
  { title: 'RAG 检索增强', desc: '知识库问答系统', icon: 'Collection', path: '/rag' },
  { title: 'MCP-SKILL', desc: '工具协议与技能', icon: 'SetUp', path: '/mcp' },
  { title: 'AGENT 智能体', desc: '自主任务执行', icon: 'UserFilled', path: '/agent' },
  { title: '模型配置', desc: '管理 API 配置', icon: 'Setting', path: '/config' },
]

function handleLoginClick() {
  userStore.openLoginDialog()
}

function navigateTo(path: string) {
  router.push(path)
}
</script>

<template>
  <div class="home-view">
    <!-- 欢迎区域 -->
    <section class="home-view__welcome">
      <div class="home-view__time">
        <div class="home-view__time-display">{{ formattedTime }}</div>
        <div class="home-view__date-display">{{ formattedDate }}</div>
      </div>

      <div class="home-view__greeting">
        <h1>
          {{ greeting }}
          <template v-if="userStore.isLoggedIn">
            ，<span class="home-view__username">{{ userStore.displayName }}</span>
          </template>
        </h1>
        <p v-if="!userStore.isLoggedIn" class="home-view__login-hint">
          <span @click="handleLoginClick">登录</span>以获取个性化体验
        </p>
      </div>
    </section>

    <!-- 快捷入口 -->
    <section class="home-view__shortcuts">
      <h2>快捷入口</h2>
      <div class="home-view__shortcuts-grid">
        <div
          v-for="link in quickLinks"
          :key="link.path"
          class="home-view__shortcut-card"
          @click="navigateTo(link.path)"
        >
          <el-icon :size="32"><component :is="link.icon" /></el-icon>
          <h3>{{ link.title }}</h3>
          <p>{{ link.desc }}</p>
        </div>
      </div>
    </section>

    <!-- 学习进度 -->
    <section class="home-view__progress">
      <h2>学习路线</h2>
      <div class="home-view__timeline">
        <div class="home-view__timeline-item home-view__timeline-item--done">
          <div class="home-view__timeline-dot"></div>
          <div class="home-view__timeline-content">
            <h4>第一阶段：对话基础</h4>
            <p>掌握 LLM API 调用、流式输出、Prompt 工程</p>
          </div>
        </div>
        <div class="home-view__timeline-item home-view__timeline-item--progress">
          <div class="home-view__timeline-dot"></div>
          <div class="home-view__timeline-content">
            <h4>第二阶段：RAG 检索增强</h4>
            <p>向量数据库、文档解析、语义检索</p>
          </div>
        </div>
        <div class="home-view__timeline-item home-view__timeline-item--pending">
          <div class="home-view__timeline-dot"></div>
          <div class="home-view__timeline-content">
            <h4>第三阶段：MCP-SKILL</h4>
            <p>工具协议、Skills 开发、外部服务集成</p>
          </div>
        </div>
        <div class="home-view__timeline-item home-view__timeline-item--pending">
          <div class="home-view__timeline-dot"></div>
          <div class="home-view__timeline-content">
            <h4>第四阶段：AGENT 智能体</h4>
            <p>自主决策、多 Agent 协作、复杂任务编排</p>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
