import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { useUserStore } from '@/stores/userStore'

// ======================== 路由配置 ========================

export const routes: RouteRecordRaw[] = [
  // ========== 登录页（无需认证，无布局）==========
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/LoginView.vue'),
    meta: {
      title: '登录',
      requiresAuth: false,
    },
  },
  // ========== 主布局路由（需要认证）==========
  {
    path: '/',
    component: () => import('@/layouts/AppLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        redirect: '/home',
      },
      {
        path: 'home',
        name: 'home',
        component: () => import('@/views/HomeView.vue'),
        meta: {
          title: '首页',
          icon: 'HomeFilled',
          showInMenu: false,
        },
      },
      // ========== 对话AI ==========
      {
        path: 'chat',
        name: 'chat',
        component: () => import('@/views/ChatView.vue'),
        meta: {
          title: '自定义AI对话',
          icon: 'ChatLineRound',
          group: 'chat',
        },
      },
      {
        path: 'sse-chat',
        name: 'sse-chat',
        component: () => import('@/views/SseChatView.vue'),
        meta: {
          title: 'SSE AI对话',
          icon: 'Connection',
          group: 'chat',
        },
      },
      // ========== RAG ==========
      {
        path: 'rag',
        name: 'rag',
        component: () => import('@/views/rag/RagIntroView.vue'),
        meta: {
          title: 'RAG 简介',
          icon: 'InfoFilled',
          group: 'rag',
        },
      },
      {
        path: 'rag/chat',
        name: 'rag-chat',
        component: () => import('@/views/rag/RagChatView.vue'),
        meta: {
          title: 'RAG 问答',
          icon: 'ChatDotRound',
          group: 'rag',
        },
      },
      // ========== MCP-SKILL ==========
      {
        path: 'mcp',
        name: 'mcp',
        component: () => import('@/views/mcp/McpIntroView.vue'),
        meta: {
          title: 'MCP-SKILL 简介',
          icon: 'InfoFilled',
          group: 'mcp',
        },
      },
      // ========== AGENT ==========
      {
        path: 'agent',
        name: 'agent',
        component: () => import('@/views/agent/AgentIntroView.vue'),
        meta: {
          title: 'AGENT 简介',
          icon: 'InfoFilled',
          group: 'agent',
        },
      },
      // ========== 配置 ==========
      {
        path: 'config',
        name: 'config',
        component: () => import('@/views/ConfigView.vue'),
        meta: {
          title: '模型配置',
          icon: 'Tools',
          group: 'config',
        },
      },
    ],
  },
  // ========== 404 ==========
  {
    path: '/:pathMatch(.*)*',
    redirect: '/home',
  },
]

// ======================== 菜单分组配置 ========================

export interface MenuItem {
  path: string
  title: string
  icon: string
}

export interface MenuGroup {
  id: string
  title: string
  icon: string
  children: MenuItem[]
}

export const menuGroups: MenuGroup[] = [
  {
    id: 'chat',
    title: '对话AI',
    icon: 'ChatDotRound',
    children: [
      { path: '/chat', title: '自定义AI对话', icon: 'ChatLineRound' },
      { path: '/sse-chat', title: 'SSE AI对话', icon: 'Connection' },
    ],
  },
  {
    id: 'rag',
    title: 'RAG',
    icon: 'Collection',
    children: [
      { path: '/rag', title: 'RAG 简介', icon: 'InfoFilled' },
      { path: '/rag/chat', title: 'RAG 问答', icon: 'ChatDotRound' },
    ],
  },
  {
    id: 'mcp',
    title: 'MCP-SKILL',
    icon: 'SetUp',
    children: [{ path: '/mcp', title: 'MCP-SKILL 简介', icon: 'InfoFilled' }],
  },
  {
    id: 'agent',
    title: 'AGENT',
    icon: 'UserFilled',
    children: [{ path: '/agent', title: 'AGENT 简介', icon: 'InfoFilled' }],
  },
  {
    id: 'config',
    title: '配置',
    icon: 'Setting',
    children: [{ path: '/config', title: '模型配置', icon: 'Tools' }],
  },
]

// ======================== Router 实例 ========================

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

// ======================== 路由守卫 ========================

router.beforeEach((to, _from, next) => {
  const userStore = useUserStore()

  // 检查并清理过期状态
  userStore.checkAndClearExpired()

  // 设置页面标题
  document.title = `${to.meta.title || 'AI Agent'} - AI AGENT 学习路线`

  // 不需要认证的页面直接放行
  if (to.meta.requiresAuth === false) {
    // 已登录用户访问登录页，重定向到首页
    if (to.path === '/login' && userStore.isLoggedIn) {
      next('/home')
      return
    }
    next()
    return
  }

  // 需要认证的页面
  if (!userStore.isLoggedIn) {
    // 未登录，重定向到登录页，并记录原目标地址
    next({
      path: '/login',
      query: { redirect: to.fullPath },
    })
    return
  }

  next()
})

export default router
