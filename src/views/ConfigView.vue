<script setup lang="ts">
import { ref, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useConfigStore, MODEL_PROVIDERS, type ModelConfig } from '@/stores/configStore'

const configStore = useConfigStore()

// 对话框状态
const dialogVisible = ref(false)
const dialogMode = ref<'add' | 'edit'>('add')
const editingId = ref<string | null>(null)

// 表单数据
const formData = ref({
  provider: 'openai',
  modelName: '',
  apiUrl: '',
  apiKey: '',
})

// 表单校验规则
const rules = {
  provider: [{ required: true, message: '请选择模型提供商', trigger: 'change' }],
  modelName: [{ required: true, message: '请输入模型名称', trigger: 'blur' }],
  apiUrl: [{ required: true, message: '请输入 API 地址', trigger: 'blur' }],
  apiKey: [{ required: true, message: '请输入 API Key', trigger: 'blur' }],
}

// 计算属性
const dialogTitle = computed(() => (dialogMode.value === 'add' ? '新增配置' : '编辑配置'))

// 打开新增对话框
function handleAdd() {
  dialogMode.value = 'add'
  editingId.value = null
  formData.value = {
    provider: 'openai',
    modelName: '',
    apiUrl: 'https://api.openai.com/v1',
    apiKey: '',
  }
  dialogVisible.value = true
}

// 打开编辑对话框
function handleEdit(row: ModelConfig) {
  dialogMode.value = 'edit'
  editingId.value = row.id
  formData.value = {
    provider: row.provider,
    modelName: row.modelName,
    apiUrl: row.apiUrl,
    apiKey: row.apiKey,
  }
  dialogVisible.value = true
}

// 处理提供商变化，自动填充默认 URL
function handleProviderChange(provider: string) {
  const defaults: Record<string, string> = {
    openai: 'https://api.openai.com/v1',
    zhipu: 'https://open.bigmodel.cn/api/paas/v4',
    deepseek: 'https://api.deepseek.com/v1',
    moonshot: 'https://api.moonshot.cn/v1',
    anthropic: 'https://api.anthropic.com/v1',
  }
  formData.value.apiUrl = defaults[provider] || ''
}

// 提交表单
function handleSubmit() {
  if (!formData.value.modelName || !formData.value.apiUrl || !formData.value.apiKey) {
    ElMessage.warning('请填写完整信息')
    return
  }

  if (dialogMode.value === 'add') {
    configStore.addConfig({
      provider: formData.value.provider,
      modelName: formData.value.modelName,
      apiUrl: formData.value.apiUrl,
      apiKey: formData.value.apiKey,
    })
    ElMessage.success('新增成功')
  } else if (editingId.value) {
    configStore.updateConfig(editingId.value, {
      provider: formData.value.provider,
      modelName: formData.value.modelName,
      apiUrl: formData.value.apiUrl,
      apiKey: formData.value.apiKey,
    })
    ElMessage.success('更新成功')
  }

  dialogVisible.value = false
}

// 删除配置
async function handleDelete(row: ModelConfig) {
  try {
    await ElMessageBox.confirm(`确定要删除配置「${row.modelName}」吗？`, '确认删除', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning',
    })
    configStore.deleteConfig(row.id)
    ElMessage.success('删除成功')
  } catch {
    // 用户取消
  }
}

// 分页处理
function handlePageChange(page: number) {
  configStore.setPage(page)
}

function handleSizeChange(size: number) {
  configStore.setPageSize(size)
}

// 搜索处理
function handleSearch(query: string) {
  configStore.setSearchQuery(query)
}

// 获取提供商标签
function getProviderLabel(provider: string): string {
  return MODEL_PROVIDERS.find((p) => p.value === provider)?.label || provider
}

// 显示 API Key（脱敏）
function maskApiKey(key: string): string {
  if (!key || key.length < 8) return key
  return `${key.slice(0, 4)}${'•'.repeat(8)}${key.slice(-4)}`
}
</script>

<template>
  <div class="config-view">
    <!-- 头部 -->
    <header class="config-view__header">
      <div class="config-view__header-info">
        <h2>模型配置管理</h2>
        <p>管理各个模型提供商的 API 配置信息</p>
      </div>
      <div class="config-view__header-actions">
        <el-button type="primary" @click="handleAdd">
          <el-icon><Plus /></el-icon>
          新增配置
        </el-button>
      </div>
    </header>

    <!-- 主体内容 -->
    <div class="config-view__body">
      <!-- 搜索栏 -->
      <div class="config-view__toolbar">
        <el-input
          :model-value="configStore.searchQuery"
          placeholder="搜索模型名称、提供商、API 地址..."
          clearable
          class="config-view__search"
          @update:model-value="handleSearch"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
      </div>

      <!-- 表格容器 -->
      <div class="config-view__table-container">
        <el-table :data="configStore.paginatedConfigs" class="config-view__table" height="100%">
          <el-table-column label="模型提供商" prop="provider" width="140">
            <template #default="{ row }">
              <el-tag size="small" class="config-view__tag">{{ getProviderLabel(row.provider) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="模型名称" prop="modelName" width="180" />
          <el-table-column label="API 地址" prop="apiUrl" min-width="260">
            <template #default="{ row }">
              <code class="config-view__code">{{ row.apiUrl }}</code>
            </template>
          </el-table-column>
          <el-table-column label="API Key" prop="apiKey" width="200">
            <template #default="{ row }">
              <code class="config-view__code">{{ maskApiKey(row.apiKey) || '未设置' }}</code>
            </template>
          </el-table-column>
          <el-table-column label="更新时间" prop="updatedAt" width="180">
            <template #default="{ row }">
              <span class="config-view__time">{{ new Date(row.updatedAt).toLocaleString('zh-CN') }}</span>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="140" fixed="right">
            <template #default="{ row }">
              <el-button type="primary" link size="small" @click="handleEdit(row)">
                编辑
              </el-button>
              <el-button type="danger" link size="small" @click="handleDelete(row)">
                删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <!-- 分页（固定底部）-->
      <div class="config-view__pagination">
        <span class="config-view__total">共 {{ configStore.total }} 条</span>
        <el-pagination
          :current-page="configStore.currentPage"
          :page-size="configStore.pageSize"
          :page-sizes="[5, 10, 20, 50]"
          :total="configStore.total"
          layout="sizes, prev, pager, next"
          @current-change="handlePageChange"
          @size-change="handleSizeChange"
        />
      </div>
    </div>

    <!-- 新增/编辑对话框 -->
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="500px">
      <el-form :model="formData" :rules="rules" label-width="100px">
        <el-form-item label="模型提供商" prop="provider">
          <el-select
            v-model="formData.provider"
            placeholder="请选择模型提供商"
            @change="handleProviderChange"
          >
            <el-option
              v-for="provider in MODEL_PROVIDERS"
              :key="provider.value"
              :label="provider.label"
              :value="provider.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="模型名称" prop="modelName">
          <el-input v-model="formData.modelName" placeholder="如：gpt-4o-mini、glm-4-flash" />
        </el-form-item>
        <el-form-item label="API 地址" prop="apiUrl">
          <el-input v-model="formData.apiUrl" placeholder="https://api.openai.com/v1" />
        </el-form-item>
        <el-form-item label="API Key" prop="apiKey">
          <el-input
            v-model="formData.apiKey"
            type="password"
            show-password
            placeholder="请输入 API Key"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>
