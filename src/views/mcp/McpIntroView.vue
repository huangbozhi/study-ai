<script setup lang="ts">
import { markRaw } from 'vue'
import {
  Connection,
  SetUp,
  Link,
  Lock,
} from '@element-plus/icons-vue'

// 预处理数据，直接存储图标组件引用
const features = markRaw([
  {
    iconComponent: Connection,
    title: '标准化协议',
    description: 'Anthropic 开源的模型上下文协议，统一 LLM 与外部工具的交互方式',
  },
  {
    iconComponent: SetUp,
    title: 'Skills 工具集',
    description: '预定义的工具函数，让 AI 能够执行搜索、计算、API 调用等操作',
  },
  {
    iconComponent: Link,
    title: '多客户端支持',
    description: '支持 Claude Desktop、Cursor、Continue 等 MCP 兼容客户端',
  },
  {
    iconComponent: Lock,
    title: '安全沙箱',
    description: '工具执行在隔离环境中，支持权限控制和审计日志',
  },
])

const skills = [
  { name: 'web_search', description: '网络搜索，获取实时信息' },
  { name: 'code_executor', description: '代码执行沙箱，支持 Python/Node' },
  { name: 'file_manager', description: '文件读写操作' },
  { name: 'database', description: '数据库查询与操作' },
  { name: 'api_gateway', description: '第三方 API 调用网关' },
]

const roadmap = [
  { status: 'done', text: 'MCP 协议研究' },
  { status: 'progress', text: 'MCP Server 开发' },
  { status: 'pending', text: 'Skills 工具库集成' },
  { status: 'pending', text: '权限与安全机制' },
  { status: 'pending', text: '可视化工具编排' },
]
</script>

<template>
  <div class="intro-view">
    <header class="intro-view__header">
      <div class="intro-view__header-content">
        <h1>
          <el-icon :size="28"><SetUp /></el-icon>
          MCP-SKILL 工具协议
        </h1>
        <p>Model Context Protocol - 让 AI 能够调用外部工具和服务</p>
      </div>
      <el-tag type="warning" size="large">规划中</el-tag>
    </header>

    <div class="intro-view__body">
      <!-- 架构图 -->
      <section class="intro-view__section">
        <h2>MCP 架构</h2>
        <div class="intro-view__arch">
          <div class="intro-view__arch-layer">
            <div class="intro-view__arch-box intro-view__arch-box--client">
              <h4>MCP Client</h4>
              <p>Claude / Cursor / 自定义应用</p>
            </div>
          </div>
          <div class="intro-view__arch-connector">↕ MCP Protocol</div>
          <div class="intro-view__arch-layer">
            <div class="intro-view__arch-box intro-view__arch-box--server">
              <h4>MCP Server</h4>
              <p>工具注册 · 资源管理 · Prompt 模板</p>
            </div>
          </div>
          <div class="intro-view__arch-connector">↕</div>
          <div class="intro-view__arch-layer intro-view__arch-layer--tools">
            <div class="intro-view__arch-box intro-view__arch-box--tool">
              <h4>Skills</h4>
            </div>
            <div class="intro-view__arch-box intro-view__arch-box--tool">
              <h4>Resources</h4>
            </div>
            <div class="intro-view__arch-box intro-view__arch-box--tool">
              <h4>Prompts</h4>
            </div>
          </div>
        </div>
      </section>

      <!-- 功能特性 -->
      <section class="intro-view__section">
        <h2>核心功能</h2>
        <div class="intro-view__features">
          <div v-for="feature in features" :key="feature.title" class="intro-view__feature">
            <el-icon :size="24"><component :is="feature.iconComponent" /></el-icon>
            <h3>{{ feature.title }}</h3>
            <p>{{ feature.description }}</p>
          </div>
        </div>
      </section>

      <!-- 内置 Skills -->
      <section class="intro-view__section">
        <h2>计划支持的 Skills</h2>
        <div class="intro-view__skills">
          <div v-for="skill in skills" :key="skill.name" class="intro-view__skill">
            <code>{{ skill.name }}</code>
            <p>{{ skill.description }}</p>
          </div>
        </div>
      </section>

      <!-- 开发路线 -->
      <section class="intro-view__section">
        <h2>开发路线</h2>
        <ul class="intro-view__roadmap">
          <li v-for="item in roadmap" :key="item.text" :class="`intro-view__roadmap-item--${item.status}`">
            <span class="intro-view__roadmap-dot"></span>
            {{ item.text }}
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>
