import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export interface ModelConfig {
  id: string
  provider: string
  modelName: string
  apiUrl: string
  apiKey: string
  createdAt: string
  updatedAt: string
}

// 预设的模型提供商
export const MODEL_PROVIDERS = [
  { value: 'openai', label: 'OpenAI' },
  { value: 'zhipu', label: '智谱 GLM' },
  { value: 'deepseek', label: 'DeepSeek' },
  { value: 'moonshot', label: 'Moonshot Kimi' },
  { value: 'anthropic', label: 'Anthropic Claude' },
  { value: 'custom', label: '自定义' },
] as const

// 默认配置数据
const defaultConfigs: ModelConfig[] = [
  {
    id: '1',
    provider: 'zhipu',
    modelName: 'glm-4-flash',
    apiUrl: 'https://open.bigmodel.cn/api/paas/v4',
    apiKey: '••••••••••••',
    createdAt: '2026-04-01T10:00:00Z',
    updatedAt: '2026-04-01T10:00:00Z',
  },
  {
    id: '2',
    provider: 'openai',
    modelName: 'gpt-4o-mini',
    apiUrl: 'https://api.openai.com/v1',
    apiKey: '••••••••••••',
    createdAt: '2026-04-02T10:00:00Z',
    updatedAt: '2026-04-02T10:00:00Z',
  },
  {
    id: '3',
    provider: 'deepseek',
    modelName: 'deepseek-chat',
    apiUrl: 'https://api.deepseek.com/v1',
    apiKey: '••••••••••••',
    createdAt: '2026-04-03T10:00:00Z',
    updatedAt: '2026-04-03T10:00:00Z',
  },
]

export const useConfigStore = defineStore('config', () => {
  // State
  const configs = ref<ModelConfig[]>([...defaultConfigs])
  const searchQuery = ref('')
  const currentPage = ref(1)
  const pageSize = ref(10)

  // Getters
  const filteredConfigs = computed(() => {
    if (!searchQuery.value.trim()) {
      return configs.value
    }
    const query = searchQuery.value.toLowerCase()
    return configs.value.filter(
      (config) =>
        config.provider.toLowerCase().includes(query) ||
        config.modelName.toLowerCase().includes(query) ||
        config.apiUrl.toLowerCase().includes(query),
    )
  })

  const paginatedConfigs = computed(() => {
    const start = (currentPage.value - 1) * pageSize.value
    const end = start + pageSize.value
    return filteredConfigs.value.slice(start, end)
  })

  const total = computed(() => filteredConfigs.value.length)

  const totalPages = computed(() => Math.ceil(total.value / pageSize.value))

  // Actions
  function addConfig(config: Omit<ModelConfig, 'id' | 'createdAt' | 'updatedAt'>) {
    const newConfig: ModelConfig = {
      ...config,
      id: `config-${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    configs.value.push(newConfig)
  }

  function updateConfig(id: string, updates: Partial<Omit<ModelConfig, 'id' | 'createdAt'>>) {
    const index = configs.value.findIndex((c) => c.id === id)
    if (index !== -1) {
      configs.value[index] = {
        ...configs.value[index],
        ...updates,
        updatedAt: new Date().toISOString(),
      }
    }
  }

  function deleteConfig(id: string) {
    const index = configs.value.findIndex((c) => c.id === id)
    if (index !== -1) {
      configs.value.splice(index, 1)
    }
  }

  function setSearchQuery(query: string) {
    searchQuery.value = query
    currentPage.value = 1 // 搜索时重置页码
  }

  function setPage(page: number) {
    currentPage.value = Math.max(1, Math.min(page, totalPages.value))
  }

  function setPageSize(size: number) {
    pageSize.value = size
    currentPage.value = 1
  }

  return {
    // state
    configs,
    searchQuery,
    currentPage,
    pageSize,
    // getters
    filteredConfigs,
    paginatedConfigs,
    total,
    totalPages,
    // actions
    addConfig,
    updateConfig,
    deleteConfig,
    setSearchQuery,
    setPage,
    setPageSize,
  }
})
