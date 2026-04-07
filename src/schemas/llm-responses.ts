import { z } from 'zod'

export const assistantResponseSchema = z.object({
  summary: z.string().min(1),
  answer: z.string().min(1),
  suggestions: z.array(z.string().min(1)).default([]),
  citations: z
    .array(
      z.object({
        id: z.string().min(1),
        title: z.string().min(1),
        source: z.string().min(1),
      }),
    )
    .default([]),
})

export const streamEventSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('start'),
    messageId: z.string().min(1),
  }),
  z.object({
    type: z.literal('chunk'),
    messageId: z.string().min(1),
    delta: z.string(),
  }),
  z.object({
    type: z.literal('done'),
    messageId: z.string().min(1),
    data: assistantResponseSchema,
  }),
  z.object({
    type: z.literal('error'),
    messageId: z.string().min(1),
    error: z.string().min(1),
  }),
])

export const retryPayloadSchema = z.object({
  sessionId: z.string().min(1),
  messageId: z.string().min(1),
})

export type AssistantResponse = z.infer<typeof assistantResponseSchema>
export type StreamEvent = z.infer<typeof streamEventSchema>
export type RetryPayload = z.infer<typeof retryPayloadSchema>
