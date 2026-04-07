import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export interface UserInfo {
  id: string
  username: string
  email: string
  avatar?: string
}

// 登录凭据
const ADMIN_CREDENTIALS = {
  username: 'admin',
  password: '01234567',
}

// Token 有效期：7天（毫秒）
const TOKEN_EXPIRY = 7 * 24 * 60 * 60 * 1000

// 生成简单 token
function generateToken(): string {
  const timestamp = Date.now().toString(36)
  const random = Math.random().toString(36).substring(2, 15)
  return `${timestamp}-${random}`
}

export const useUserStore = defineStore('user', () => {
  // State
  const token = ref<string | null>(localStorage.getItem('auth_token'))
  const loginTime = ref<number | null>(
    localStorage.getItem('login_time') ? Number(localStorage.getItem('login_time')) : null,
  )
  const userInfo = ref<UserInfo | null>(
    localStorage.getItem('user_info') ? JSON.parse(localStorage.getItem('user_info')!) : null,
  )

  // Getters
  const isLoggedIn = computed(() => {
    if (!token.value || !loginTime.value) return false
    // 检查是否过期
    return Date.now() - loginTime.value < TOKEN_EXPIRY
  })

  const displayName = computed(() => {
    if (isLoggedIn.value && userInfo.value) {
      return userInfo.value.username
    }
    return null
  })

  const isTokenExpired = computed(() => {
    if (!loginTime.value) return true
    return Date.now() - loginTime.value >= TOKEN_EXPIRY
  })

  // Actions
  function login(username: string, password: string): { success: boolean; message: string } {
    // 校验账号密码
    if (username !== ADMIN_CREDENTIALS.username || password !== ADMIN_CREDENTIALS.password) {
      return { success: false, message: '用户名或密码错误' }
    }

    // 生成 token
    const newToken = generateToken()
    const now = Date.now()

    // 设置用户信息
    userInfo.value = {
      id: '1',
      username: username,
      email: `${username}@example.com`,
    }

    token.value = newToken
    loginTime.value = now

    // 持久化存储
    localStorage.setItem('auth_token', newToken)
    localStorage.setItem('login_time', now.toString())
    localStorage.setItem('user_info', JSON.stringify(userInfo.value))

    return { success: true, message: '登录成功' }
  }

  function logout() {
    token.value = null
    loginTime.value = null
    userInfo.value = null

    // 清除存储
    localStorage.removeItem('auth_token')
    localStorage.removeItem('login_time')
    localStorage.removeItem('user_info')
  }

  // 检查并清理过期状态
  function checkAndClearExpired() {
    if (token.value && isTokenExpired.value) {
      logout()
      return true
    }
    return false
  }

  return {
    // state
    token,
    loginTime,
    userInfo,
    // getters
    isLoggedIn,
    displayName,
    isTokenExpired,
    // actions
    login,
    logout,
    checkAndClearExpired,
  }
})
