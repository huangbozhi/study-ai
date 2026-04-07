<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useUserStore } from '@/stores/userStore'
import { useThemeStore, type ThemeColor } from '@/stores/themeStore'
import { menuGroups } from '@/router/index'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()
const themeStore = useThemeStore()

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

const formattedTime = computed(() => {
  const now = currentTime.value
  return now.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
})

const greeting = computed(() => {
  const hour = currentTime.value.getHours()
  if (hour < 6) return '夜深了'
  if (hour < 9) return '早上好'
  if (hour < 12) return '上午好'
  if (hour < 14) return '中午好'
  if (hour < 18) return '下午好'
  if (hour < 22) return '晚上好'
  return '夜深了'
})

// 面包屑
const breadcrumbs = computed(() => {
  const crumbs: { title: string; path?: string }[] = []

  // 查找当前路由所属的分组
  for (const group of menuGroups) {
    const child = group.children.find((c) => c.path === route.path)
    if (child) {
      crumbs.push({ title: group.title })
      crumbs.push({ title: child.title, path: child.path })
      break
    }
  }

  // 如果是首页
  if (route.path === '/home') {
    crumbs.push({ title: '首页', path: '/home' })
  }

  return crumbs
})

// 主题颜色选项
const themeColors: { value: ThemeColor; label: string }[] = [
  { value: 'cyan', label: '青色' },
  { value: 'purple', label: '紫色' },
  { value: 'green', label: '绿色' },
  { value: 'orange', label: '橙色' },
  { value: 'pink', label: '粉色' },
]

function goToHome() {
  router.push('/home')
}

function handleLogout() {
  userStore.logout()
  router.push('/login')
}
</script>

<template>
  <header class="top-header">
    <!-- 左侧：系统名称（宽度与侧边栏对齐） -->
    <div class="top-header__left" @click="goToHome">
      <div class="top-header__logo-icon">
        <el-icon :size="18"><Cpu /></el-icon>
      </div>
      <h1 class="top-header__title">AI AGENT 学习路线</h1>
    </div>

    <!-- 中间：面包屑 -->
    <div class="top-header__center">
      <el-breadcrumb separator="/">
        <el-breadcrumb-item v-for="(crumb, index) in breadcrumbs" :key="index" :to="crumb.path">
          {{ crumb.title }}
        </el-breadcrumb-item>
      </el-breadcrumb>
    </div>

    <!-- 右侧：时间、主题、用户 -->
    <div class="top-header__right">
      <!-- 时间 -->
      <span class="top-header__time">{{ formattedTime }}</span>

      <!-- 主题切换 -->
      <el-dropdown trigger="click" @command="themeStore.setPrimaryColor">
        <el-button class="top-header__btn" circle>
          <el-icon :size="16"><Brush /></el-icon>
        </el-button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item
              v-for="color in themeColors"
              :key="color.value"
              :command="color.value"
              :class="{ 'is-active': themeStore.primaryColor === color.value }"
            >
              <span :class="['theme-dot', `theme-dot--${color.value}`]"></span>
              {{ color.label }}
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>

      <!-- 深色模式切换 -->
      <el-tooltip :content="themeStore.isDark ? '亮色模式' : '深色模式'" placement="bottom">
        <el-button class="top-header__btn" circle @click="themeStore.toggleDarkMode">
          <el-icon :size="16">
            <Sunny v-if="themeStore.isDark" />
            <Moon v-else />
          </el-icon>
        </el-button>
      </el-tooltip>

      <!-- 用户信息 -->
      <el-dropdown trigger="click">
        <div class="top-header__user">
          <el-avatar :size="28" class="top-header__avatar">
            {{ userStore.displayName?.charAt(0).toUpperCase() || 'U' }}
          </el-avatar>
          <div class="top-header__user-info">
            <span class="top-header__greeting">{{ greeting }}</span>
            <span class="top-header__username">{{ userStore.displayName }}</span>
          </div>
        </div>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item>个人设置</el-dropdown-item>
            <el-dropdown-item divided @click="handleLogout">退出登录</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
  </header>
</template>
