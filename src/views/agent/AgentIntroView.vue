<script setup lang="ts">
import { markRaw } from 'vue'
import {
  UserFilled,
  Refresh,
  Share,
  Timer,
  RefreshRight,
  List,
  User,
  Collection,
} from '@element-plus/icons-vue'

// 预注册图标组件（使用 markRaw 避免响应式追踪）
const iconMap = markRaw<Record<string, any>>({
  UserFilled,
  Refresh,
  Share,
  Timer,
  RefreshRight,
  List,
  User,
  Collection,
})

// 预处理数据，直接存储图标组件引用
const features = markRaw([
  {
    iconComponent: UserFilled,
    title: '自主决策',
    description: 'Agent 能够根据目标自主规划步骤，选择合适的工具执行任务',
  },
  {
    iconComponent: Refresh,
    title: '迭代反思',
    description: '执行结果反馈到下一轮决策，持续优化直到达成目标',
  },
  {
    iconComponent: Share,
    title: '多 Agent 协作',
    description: '多个专业 Agent 分工协作，复杂任务分解为子任务并行处理',
  },
  {
    iconComponent: Timer,
    title: '长期记忆',
    description: '支持会话记忆、知识图谱、向量存储等多层次记忆机制',
  },
])

const agentTypes = markRaw([
  {
    name: 'ReAct Agent',
    description: '推理-行动循环，适合需要多次工具调用的任务',
    iconComponent: RefreshRight,
  },
  {
    name: 'Plan-and-Execute',
    description: '先规划完整方案，再逐步执行，适合复杂任务',
    iconComponent: List,
  },
  {
    name: 'Multi-Agent',
    description: '多 Agent 协作，每个 Agent 扮演不同角色',
    iconComponent: User,
  },
  {
    name: 'RAG Agent',
    description: '结合检索增强，基于知识库回答问题',
    iconComponent: Collection,
  },
])

const roadmap = [
  { status: 'done', text: 'Agent 架构设计' },
  { status: 'done', text: 'ReAct 模式实现' },
  { status: 'progress', text: '工具调用链路' },
  { status: 'pending', text: '多 Agent 编排' },
  { status: 'pending', text: '记忆系统' },
  { status: 'pending', text: '可视化工作流' },
]
</script>

<template>
  <div class="intro-view">
    <header class="intro-view__header">
      <div class="intro-view__header-content">
        <h1>
          <el-icon :size="28"><UserFilled /></el-icon>
          AGENT 智能体
        </h1>
        <p>让 AI 从"对话者"进化为"执行者"，自主完成复杂任务</p>
      </div>
      <el-tag type="success" size="large">核心功能</el-tag>
    </header>

    <div class="intro-view__body">
      <!-- Agent 工作流 -->
      <section class="intro-view__section">
        <h2>Agent 工作原理</h2>
        <div class="intro-view__workflow">
          <div class="intro-view__workflow-step">
            <div class="intro-view__workflow-number">1</div>
            <h3>目标输入</h3>
            <p>用户描述需要完成的任务</p>
          </div>
          <div class="intro-view__workflow-arrow">→</div>
          <div class="intro-view__workflow-step">
            <div class="intro-view__workflow-number">2</div>
            <h3>思考规划</h3>
            <p>LLM 分析任务，规划执行步骤</p>
          </div>
          <div class="intro-view__workflow-arrow">→</div>
          <div class="intro-view__workflow-step">
            <div class="intro-view__workflow-number">3</div>
            <h3>工具调用</h3>
            <p>选择合适的工具执行子任务</p>
          </div>
          <div class="intro-view__workflow-arrow">→</div>
          <div class="intro-view__workflow-step">
            <div class="intro-view__workflow-number">4</div>
            <h3>结果反馈</h3>
            <p>评估结果，继续或完成任务</p>
          </div>
        </div>
      </section>

      <!-- Agent 类型 -->
      <section class="intro-view__section">
        <h2>支持的 Agent 类型</h2>
        <div class="intro-view__agent-types">
          <div v-for="type in agentTypes" :key="type.name" class="intro-view__agent-type">
            <el-icon :size="28"><component :is="type.iconComponent" /></el-icon>
            <h3>{{ type.name }}</h3>
            <p>{{ type.description }}</p>
          </div>
        </div>
      </section>

      <!-- 功能特性 -->
      <section class="intro-view__section">
        <h2>核心能力</h2>
        <div class="intro-view__features">
          <div v-for="feature in features" :key="feature.title" class="intro-view__feature">
            <el-icon :size="24"><component :is="feature.iconComponent" /></el-icon>
            <h3>{{ feature.title }}</h3>
            <p>{{ feature.description }}</p>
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
