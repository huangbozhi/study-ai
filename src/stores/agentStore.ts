import { defineStore } from 'pinia'

interface AgentState {
  promptTemplate: string
  ragEnabled: boolean
  mcpEnabled: boolean
  agentMode: 'chat' | 'rag' | 'tool' | 'agent'
}

export const useAgentStore = defineStore('agent', {
  state: (): AgentState => ({
    promptTemplate: '你是一个支持工具调用与上下文增强的智能体。',
    ragEnabled: false,
    mcpEnabled: false,
    agentMode: 'chat',
  }),
  actions: {
    setAgentMode(mode: AgentState['agentMode']) {
      this.agentMode = mode
    },
    toggleRag(enabled: boolean) {
      this.ragEnabled = enabled
    },
    toggleMcp(enabled: boolean) {
      this.mcpEnabled = enabled
    },
  },
})
