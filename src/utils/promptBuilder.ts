export interface PromptContext {
  systemPrompt: string
  userPrompt: string
  ragChunks?: string[]
}

export const buildPrompt = ({ systemPrompt, userPrompt, ragChunks = [] }: PromptContext) => {
  const contextBlock = ragChunks.length
    ? `\n\n<context>\n${ragChunks.join('\n---\n')}\n</context>`
    : ''

  return `${systemPrompt}${contextBlock}\n\n<user_input>\n${userPrompt}\n</user_input>`
}
