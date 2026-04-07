import { z } from 'zod'

export const chatRoleSchema = z.enum(['system', 'user', 'assistant'])

export const messageStatusSchema = z.enum([
  'idle',
  'streaming',
  'success',
  'error',
  'interrupted',
])

export const citationSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  source: z.string().min(1),
})

export const chatMessageSchema = z.object({
  id: z.string().min(1),
  role: chatRoleSchema,
  content: z.string(),
  status: messageStatusSchema.default('idle'),
  createdAt: z.string().datetime(),
  errorMessage: z.string().optional(),
  citations: z.array(citationSchema).default([]),
})

export const chatSessionSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  messages: z.array(chatMessageSchema),
})

export type ChatRole = z.infer<typeof chatRoleSchema>
export type MessageStatus = z.infer<typeof messageStatusSchema>
export type Citation = z.infer<typeof citationSchema>
export type ChatMessage = z.infer<typeof chatMessageSchema>
export type ChatSession = z.infer<typeof chatSessionSchema>
