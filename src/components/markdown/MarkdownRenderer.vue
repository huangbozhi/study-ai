<script setup lang="ts">
import DOMPurify from 'dompurify'
import hljs from 'highlight.js/lib/core'
import javascript from 'highlight.js/lib/languages/javascript'
import json from 'highlight.js/lib/languages/json'
import typescript from 'highlight.js/lib/languages/typescript'
import MarkdownIt from 'markdown-it'
import { computed, ref, watch } from 'vue'

hljs.registerLanguage('javascript', javascript)
hljs.registerLanguage('typescript', typescript)
hljs.registerLanguage('json', json)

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

// 流式模式：防抖渲染
const debouncedContent = ref(props.content || '')
let debounceTimer: ReturnType<typeof setTimeout> | null = null

watch(
  () => props.content,
  (newVal) => {
    if (!props.streaming) {
      // 非流式模式直接更新
      debouncedContent.value = newVal || ''
      return
    }
    // 流式模式：短文本直接渲染，长文本防抖
    if ((newVal || '').length < 100) {
      debouncedContent.value = newVal || ''
      return
    }
    if (debounceTimer) clearTimeout(debounceTimer)
    debounceTimer = setTimeout(() => {
      debouncedContent.value = newVal || ''
      debounceTimer = null
    }, 60)
  },
  { immediate: true },
)

const renderedHtml = computed(() => DOMPurify.sanitize(markdown.render(debouncedContent.value || '')))
</script>

<template>
  <div class="markdown-body" v-html="renderedHtml"></div>
</template>
