import { z } from 'zod'

import { DIFFICULTIES, QUIZ_LANGUAGES, REFERENCE_MATERIAL_MAX_LENGTH, TOPIC_MAX_LENGTH } from '@/lib/quiz/constants'

export const generateQuizRequestSchema = z.object({
  topic: z.string().trim().min(1).max(TOPIC_MAX_LENGTH),
  questionCount: z.union([z.literal(5), z.literal(10), z.literal(15), z.literal(20)]),
  difficulty: z.enum(DIFFICULTIES),
  language: z.enum(QUIZ_LANGUAGES),
  referenceMaterial: z.string().trim().max(REFERENCE_MATERIAL_MAX_LENGTH).default(''),
})

export type GenerateQuizRequest = z.infer<typeof generateQuizRequestSchema>
