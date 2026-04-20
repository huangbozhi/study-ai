<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, Lock } from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/userStore'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const form = ref({
  username: '',
  password: '',
})

const loading = ref(false)
const showPassword = ref(false)

// 表单校验
const canSubmit = computed(() => form.value.username.trim() && form.value.password.trim())

// 当前时间显示
const currentTime = ref(new Date())
setInterval(() => {
  currentTime.value = new Date()
}, 1000)

const formattedTime = computed(() => {
  return currentTime.value.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
})

async function handleLogin() {
  if (!canSubmit.value) return

  loading.value = true

  // 模拟网络延迟
  await new Promise((resolve) => setTimeout(resolve, 500))

  const result = userStore.login(form.value.username.trim(), form.value.password)
  loading.value = false

  if (result.success) {
    ElMessage.success('登录成功')
    // 跳转到原本要访问的页面，或首页
    const redirect = (route.query.redirect as string) || '/home'
    router.push(redirect)
  } else {
    ElMessage.error(result.message)
  }
}
</script>

<template>
  <div class="login-view">
    <!-- 背景装饰 -->
    <div class="login-view__bg">
      <div class="login-view__bg-orb login-view__bg-orb--1"></div>
      <div class="login-view__bg-orb login-view__bg-orb--2"></div>
      <div class="login-view__bg-grid"></div>
    </div>

    <!-- 时间显示 -->
    <div class="login-view__time">{{ formattedTime }}</div>

    <!-- 登录卡片 -->
    <div class="login-card">
      <div class="login-card__header">
        <div class="login-card__logo">
          <el-icon :size="32"><Cpu /></el-icon>
        </div>
        <h1>AI AGENT 学习路线</h1>
        <p>请登录以继续访问系统</p>
      </div>

      <el-form class="login-card__form" @submit.prevent="handleLogin">
        <el-form-item>
          <el-input
            v-model="form.username"
            placeholder="请输入用户名"
            size="large"
            :prefix-icon="User"
          />
        </el-form-item>

        <el-form-item>
          <el-input
            v-model="form.password"
            :type="showPassword ? 'text' : 'password'"
            placeholder="请输入密码"
            size="large"
            :prefix-icon="Lock"
            @keyup.enter="handleLogin"
          >
            <template #suffix>
              <el-icon
                class="login-card__eye"
                @click="showPassword = !showPassword"
              >
                <View v-if="showPassword" />
                <Hide v-else />
              </el-icon>
            </template>
          </el-input>
        </el-form-item>

        <el-button
          type="primary"
          size="large"
          class="login-card__submit"
          :loading="loading"
          :disabled="!canSubmit"
          @click="handleLogin"
        >
          {{ loading ? '登录中...' : '登 录' }}
        </el-button>
      </el-form>
    </div>

    <!-- 底部信息 -->
    <div class="login-view__footer">
      <span>Vue3 + TypeScript</span>
      <span>AI 全栈 v0.3</span>
    </div>
  </div>
</template>
