import 'server-only'

import { ApiError, GoogleGenAI } from '@google/genai'

import { QuizError, type QuizErrorCode } from '@/lib/quiz/errors'
import { createGeneratedQuizJsonSchema, normalizeGeneratedQuiz } from '@/lib/quiz/quiz-schema'
import { buildGenerationPrompt } from '@/lib/prompts/generation-prompt'
import { QUIZ_SYSTEM_PROMPT } from '@/lib/prompts/system-prompt'
import type { GenerateQuizRequest } from '@/lib/quiz/request-schema'
import type { Quiz } from '@/types/quiz'

// Total time for all attempts combined, so retries never run past the client's wait.
const GENERATION_BUDGET_MS = 120_000
const MAX_OUTPUT_TOKENS = 32_768
const MAX_RETRIES = 2
const RETRY_BASE_DELAY_MS = 800
const RETRY_MAX_DELAY_MS = 4_000
const RETRYABLE_PROVIDER_STATUSES = new Set([500, 502, 503, 504])
// The SDK does not expose the provider's Retry-After header, so clients get a fixed wait hint.
const RATE_LIMIT_RETRY_AFTER_SECONDS = 60

interface GeminiConfig {
  apiKey: string
  model: string
}

interface AttemptFailure {
  code: QuizErrorCode
  providerStatus: number | null
  retryable: boolean
}

interface GenerationLog {
  outcome: 'succeeded' | 'retrying' | 'failed'
  model: string
  retryCount: number
  providerStatus: number | null
  errorCode: QuizErrorCode | null
  durationMs: number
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

function classifyFailure(error: unknown, attemptTimeout: AbortSignal): AttemptFailure {
  if (attemptTimeout.aborted) {
    return { code: 'AI_TIMEOUT', providerStatus: null, retryable: false }
  }

  if (error instanceof ApiError) {
    return {
      code: mapApiErrorCode(error.status),
      providerStatus: error.status,
      retryable: RETRYABLE_PROVIDER_STATUSES.has(error.status),
    }
  }

  return { code: 'AI_UNAVAILABLE', providerStatus: null, retryable: true }
}

function quizErrorFor(code: QuizErrorCode): QuizError {
  return new QuizError(code, {
    retryAfterSeconds: code === 'AI_RATE_LIMITED' ? RATE_LIMIT_RETRY_AFTER_SECONDS : undefined,
  })
}

// Equal jitter: each delay falls between half the exponential ceiling and the full ceiling.
function computeRetryDelayMs(retryIndex: number): number {
  const ceiling = Math.min(RETRY_MAX_DELAY_MS, RETRY_BASE_DELAY_MS * 2 ** retryIndex)
  return Math.round(ceiling / 2 + Math.random() * (ceiling / 2))
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

// Logs only fixed, non-sensitive fields. Prompts, reference material, headers, and the API key never reach the log.
function logGeneration(log: GenerationLog): void {
  const message = `[quiz] Gemini generation ${log.outcome}`
  const fields = JSON.stringify(log)

  if (log.outcome === 'failed') {
    console.error(message, fields)
  } else if (log.outcome === 'retrying') {
    console.warn(message, fields)
  } else {
    console.info(message, fields)
  }
}

async function generateResponseText(
  client: GoogleGenAI,
  model: string,
  request: GenerateQuizRequest,
): Promise<string | undefined> {
  const startedAt = Date.now()
  const deadline = startedAt + GENERATION_BUDGET_MS

  for (let retryCount = 0; ; retryCount++) {
    const remainingMs = deadline - Date.now()
    if (remainingMs <= 0) {
      logGeneration({
        outcome: 'failed',
        model,
        retryCount,
        providerStatus: null,
        errorCode: 'AI_TIMEOUT',
        durationMs: Date.now() - startedAt,
      })
      throw quizErrorFor('AI_TIMEOUT')
    }

    const attemptTimeout = AbortSignal.timeout(remainingMs)

    try {
      const response = await client.models.generateContent({
        model,
        contents: buildGenerationPrompt(request),
        config: {
          systemInstruction: QUIZ_SYSTEM_PROMPT,
          responseMimeType: 'application/json',
          responseJsonSchema: createGeneratedQuizJsonSchema(request.language, request.questionCount),
          maxOutputTokens: MAX_OUTPUT_TOKENS,
          abortSignal: attemptTimeout,
        },
      })

      logGeneration({
        outcome: 'succeeded',
        model,
        retryCount,
        providerStatus: null,
        errorCode: null,
        durationMs: Date.now() - startedAt,
      })
      return response.text
    } catch (error) {
      const failure = classifyFailure(error, attemptTimeout)
      const retryDelayMs = computeRetryDelayMs(retryCount)
      const fitsBudget = Date.now() + retryDelayMs < deadline
      const shouldRetry = failure.retryable && retryCount < MAX_RETRIES && fitsBudget

      logGeneration({
        outcome: shouldRetry ? 'retrying' : 'failed',
        model,
        retryCount,
        providerStatus: failure.providerStatus,
        errorCode: failure.code,
        durationMs: Date.now() - startedAt,
      })

      if (!shouldRetry) {
        throw quizErrorFor(failure.code)
      }

      await sleep(retryDelayMs)
    }
  }
}

function stripCodeFence(text: string): string {
  const trimmed = text.trim()
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/)
  return fenced ? fenced[1] : trimmed
}

export async function generateQuiz(request: GenerateQuizRequest): Promise<Quiz> {
  const { apiKey, model } = readGeminiConfig()
  const client = new GoogleGenAI({ apiKey })

  const responseText = await generateResponseText(client, model, request)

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
