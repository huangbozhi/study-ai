<script setup lang="ts">
import DOMPurify from 'dompurify'
import hljs from 'highlight.js/lib/core'
import javascript from 'highlight.js/lib/languages/javascript'
import json from 'highlight.js/lib/languages/json'
import typescript from 'highlight.js/lib/languages/typescript'
import python from 'highlight.js/lib/languages/python'
import bash from 'highlight.js/lib/languages/bash'
import sql from 'highlight.js/lib/languages/sql'
import MarkdownIt from 'markdown-it'
import { computed, ref, watch, onUnmounted } from 'vue'

// 注册更多语言支持
hljs.registerLanguage('javascript', javascript)
hljs.registerLanguage('typescript', typescript)
hljs.registerLanguage('json', json)
hljs.registerLanguage('python', python)
hljs.registerLanguage('bash', bash)
hljs.registerLanguage('sql', sql)

const props = defineProps<{
  content: string
  /** 是否正在流式输出，启用防抖 */
  streaming?: boolean
}>()

const escapeHtml = (value: string) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')

// 创建 Markdown 解析器实例
const markdown = new MarkdownIt({
  html: false,
  linkify: true,
  breaks: true,
  highlight(code: string, language: string): string {
    const normalized = language && hljs.getLanguage(language) ? language : 'plaintext'
    const highlighted: string =
      normalized === 'plaintext'
        ? escapeHtml(code)
        : hljs.highlight(code, { language: normalized }).value

    return `<pre class="hljs"><code>${highlighted}</code></pre>`
  },
})

// 流式模式：智能防抖渲染
const debouncedContent = ref(props.content || '')
let debounceTimer: ReturnType<typeof setTimeout> | null = null
let rafId: number | null = null

// 清理定时器
function cleanup() {
  if (debounceTimer) {
    clearTimeout(debounceTimer)
    debounceTimer = null
  }
  if (rafId) {
    cancelAnimationFrame(rafId)
    rafId = null
  }
}

onUnmounted(cleanup)

watch(
  () => props.content,
  (newVal) => {
    if (!props.streaming) {
      // 非流式模式直接更新
      debouncedContent.value = newVal || ''
      return
    }

    // 流式模式优化策略：
    // 1. 短文本（< 200 字符）直接渲染
    // 2. 中等文本（< 1000 字符）使用 rAF
    // 3. 长文本使用防抖（100ms）
    const len = (newVal || '').length

    if (len < 200) {
      debouncedContent.value = newVal || ''
      return
    }

    if (len < 1000) {
      // 使用 rAF 保证流畅
      if (rafId) cancelAnimationFrame(rafId)
      rafId = requestAnimationFrame(() => {
        debouncedContent.value = newVal || ''
        rafId = null
      })
      return
    }

    // 长文本防抖
    if (debounceTimer) clearTimeout(debounceTimer)
    debounceTimer = setTimeout(() => {
      debouncedContent.value = newVal || ''
      debounceTimer = null
    }, 100)
  },
  { immediate: true },
)

const renderedHtml = computed(() => {
  const content = debouncedContent.value || ''
  if (!content) return ''

  try {
    // 使用 DOMPurify 防止 XSS
    return DOMPurify.sanitize(markdown.render(content), {
      ALLOWED_TAGS: [
        'p', 'br', 'strong', 'em', 'u', 's', 'del', 'ins',
        'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
        'ul', 'ol', 'li',
        'blockquote', 'pre', 'code',
        'a', 'img',
        'table', 'thead', 'tbody', 'tr', 'th', 'td',
        'hr', 'span', 'div',
      ],
      ALLOWED_ATTR: ['href', 'src', 'alt', 'title', 'class', 'target', 'rel'],
    })
  } catch {
    return content
  }
})
</script>

<template>
  <div class="markdown-body" v-html="renderedHtml"></div>
</template>
