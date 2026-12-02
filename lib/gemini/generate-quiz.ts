import 'server-only'

import { ApiError, GoogleGenAI } from '@google/genai'

import { QuizError, type QuizErrorCode } from '@/lib/quiz/errors'
import { createGeneratedQuizJsonSchema, normalizeGeneratedQuiz } from '@/lib/quiz/quiz-schema'
import { buildGenerationPrompt } from '@/lib/prompts/generation-prompt'
import { QUIZ_SYSTEM_PROMPT } from '@/lib/prompts/system-prompt'
import type { GenerateQuizRequest } from '@/lib/quiz/request-schema'
import type { Quiz } from '@/types/quiz'

const REQUEST_TIMEOUT_MS = 120_000
const MAX_OUTPUT_TOKENS = 32_768

interface GeminiConfig {
  apiKey: string
  model: string
}

function readGeminiConfig(): GeminiConfig {
  const apiKey = process.env.GEMINI_API_KEY?.trim()
  const model = process.env.GEMINI_MODEL?.trim()

  if (!apiKey || !model) {
    throw new QuizError('CONFIG_MISSING')
  }

  return { apiKey, model }
}

function mapApiErrorCode(status: number): QuizErrorCode {
  if (status === 401 || status === 403) return 'AI_AUTH_FAILED'
  if (status === 400 || status === 404) return 'AI_REQUEST_REJECTED'
  if (status === 429) return 'AI_RATE_LIMITED'
  if (status >= 500) return 'AI_UNAVAILABLE'
  return 'INTERNAL_ERROR'
}

function toQuizError(error: unknown): QuizError {
  if (error instanceof QuizError) return error

  if (error instanceof ApiError) {
    console.error('[quiz] Gemini request failed with status', error.status)
    return new QuizError(mapApiErrorCode(error.status))
  }

  console.error('[quiz] Gemini request failed before receiving a response')
  return new QuizError('AI_UNAVAILABLE')
}

function stripCodeFence(text: string): string {
  const trimmed = text.trim()
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/)
  return fenced ? fenced[1] : trimmed
}

export async function generateQuiz(request: GenerateQuizRequest): Promise<Quiz> {
  const { apiKey, model } = readGeminiConfig()
  const client = new GoogleGenAI({ apiKey, httpOptions: { timeout: REQUEST_TIMEOUT_MS } })

  let responseText: string | undefined
  try {
    const response = await client.models.generateContent({
      model,
      contents: buildGenerationPrompt(request),
      config: {
        systemInstruction: QUIZ_SYSTEM_PROMPT,
        responseMimeType: 'application/json',
        responseJsonSchema: createGeneratedQuizJsonSchema(request.language, request.questionCount),
        maxOutputTokens: MAX_OUTPUT_TOKENS,
      },
    })
    responseText = response.text
  } catch (error) {
    throw toQuizError(error)
  }

  if (!responseText) {
    throw new QuizError('AI_INVALID_OUTPUT')
  }

  let parsedJson: unknown
  try {
    parsedJson = JSON.parse(stripCodeFence(responseText))
  } catch {
    throw new QuizError('AI_INVALID_OUTPUT')
  }

  const quiz = normalizeGeneratedQuiz(parsedJson, {
    topic: request.topic,
    difficulty: request.difficulty,
    language: request.language,
    questionCount: request.questionCount,
  })

  if (!quiz) {
    throw new QuizError('AI_INVALID_OUTPUT')
  }

  return quiz
}
