<script setup lang="ts">
import { markRaw } from 'vue'
import {
  Collection,
  Search,
  Document,
  Connection,
  Upload,
  ChatDotRound,
} from '@element-plus/icons-vue'

// 预处理数据，直接存储图标组件引用
const features = markRaw([
  {
    iconComponent: Collection,
    title: '文档向量化',
    description: '将文档分块并转换为高维向量表示，支持多种 Embedding 模型',
  },
  {
    iconComponent: Search,
    title: '语义检索',
    description: '基于向量相似度的语义搜索，比关键词匹配更智能',
  },
  {
    iconComponent: Document,
    title: '上下文注入',
    description: '将检索到的相关文档作为上下文注入到 Prompt 中',
  },
  {
    iconComponent: Connection,
    title: '多数据源',
    description: '支持 PDF、Markdown、HTML、数据库等多种数据源接入',
  },
])

const roadmap = [
  { status: 'done', text: 'RAG 架构设计' },
  { status: 'done', text: '向量数据库选型（pgvector/milvus）' },
  { status: 'progress', text: '文档解析与分块 Pipeline' },
  { status: 'pending', text: 'Embedding 模型集成' },
  { status: 'pending', text: '混合检索（向量 + BM25）' },
  { status: 'pending', text: '引用溯源与高亮' },
]
</script>

<template>
  <div class="intro-view">
    <header class="intro-view__header">
      <div class="intro-view__header-content">
        <h1>
          <el-icon :size="28"><Collection /></el-icon>
          RAG 检索增强生成
        </h1>
        <p>Retrieval-Augmented Generation - 让 AI 基于你的私有知识库回答问题</p>
      </div>
      <el-tag type="info" size="large">开发中</el-tag>
    </header>

    <div class="intro-view__body">
      <!-- 核心概念 -->
      <section class="intro-view__section">
        <h2>什么是 RAG？</h2>
        <div class="intro-view__concept">
          <div class="intro-view__concept-card">
            <div class="intro-view__concept-icon">
              <el-icon :size="32"><Upload /></el-icon>
            </div>
            <h3>1. 索引阶段</h3>
            <p>将文档分块 → 向量化 → 存入向量数据库</p>
          </div>
          <div class="intro-view__concept-arrow">→</div>
          <div class="intro-view__concept-card">
            <div class="intro-view__concept-icon">
              <el-icon :size="32"><Search /></el-icon>
            </div>
            <h3>2. 检索阶段</h3>
            <p>用户问题向量化 → 相似度搜索 → Top-K 文档块</p>
          </div>
          <div class="intro-view__concept-arrow">→</div>
          <div class="intro-view__concept-card">
            <div class="intro-view__concept-icon">
              <el-icon :size="32"><ChatDotRound /></el-icon>
            </div>
            <h3>3. 生成阶段</h3>
            <p>Prompt + 检索上下文 → LLM 生成回答</p>
          </div>
        </div>
      </section>

      <!-- 运行原理 -->
      <section class="intro-view__section">
        <h2>运行原理</h2>
        <div class="intro-view__principle">
          <div class="intro-view__principle-block">
            <div class="intro-view__principle-header">
              <el-tag type="warning" size="small">离线阶段</el-tag>
              <span class="intro-view__principle-title">用户输入前</span>
            </div>
            <div class="intro-view__principle-stages">
              <div class="intro-view__principle-stage">
                <div class="intro-view__principle-stage-num">1</div>
                <div class="intro-view__principle-stage-content">
                  <h4>文档分片（Chunking）</h4>
                  <p>将原始文档按语义边界或固定长度切分为较小的文本块，通常 200-1000 tokens。合理的分片策略能保持语义完整性，避免上下文断裂。</p>
                </div>
              </div>
              <div class="intro-view__principle-arrow">↓</div>
              <div class="intro-view__principle-stage">
                <div class="intro-view__principle-stage-num">2</div>
                <div class="intro-view__principle-stage-content">
                  <h4>向量化索引（Indexing）</h4>
                  <p>使用 Embedding 模型将每个文本块转换为高维向量，并构建向量索引（如 HNSW、IVF），存入向量数据库（Milvus、Pinecone、pgvector 等），为后续相似度搜索做准备。</p>
                </div>
              </div>
            </div>
          </div>
          <div class="intro-view__principle-divider"></div>
          <div class="intro-view__principle-block">
            <div class="intro-view__principle-header">
              <el-tag type="success" size="small">在线阶段</el-tag>
              <span class="intro-view__principle-title">用户输入后</span>
            </div>
            <div class="intro-view__principle-stages">
              <div class="intro-view__principle-stage">
                <div class="intro-view__principle-stage-num">3</div>
                <div class="intro-view__principle-stage-content">
                  <h4>语义召回（Retrieval）</h4>
                  <p>将用户问题转换为向量，在向量数据库中进行相似度搜索，召回 Top-K 个最相关的文档块。支持混合检索（向量 + 关键词）提升召回准确率。</p>
                </div>
              </div>
              <div class="intro-view__principle-arrow">↓</div>
              <div class="intro-view__principle-stage">
                <div class="intro-view__principle-stage-num">4</div>
                <div class="intro-view__principle-stage-content">
                  <h4>重排序（Reranking）</h4>
                  <p>对召回的文档块进行精细排序，使用 Cross-Encoder 等模型计算问题与文档的深层语义相关性，筛选出最相关的内容，提升最终答案质量。</p>
                </div>
              </div>
              <div class="intro-view__principle-arrow">↓</div>
              <div class="intro-view__principle-stage">
                <div class="intro-view__principle-stage-num">5</div>
                <div class="intro-view__principle-stage-content">
                  <h4>增强生成（Generation）</h4>
                  <p>将重排后的文档块作为上下文注入 Prompt，结合用户问题一起发送给 LLM，生成基于私有知识库的精准回答，并附带引用来源。</p>
                </div>
              </div>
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
