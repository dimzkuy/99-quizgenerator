import { isQuizErrorCode, type QuizErrorCode } from '@/lib/quiz/errors'
import type { Quiz, QuizSettings } from '@/types/quiz'

export const GENERATE_QUIZ_ENDPOINT = '/api/quiz/generate'

// Longer than the server's total generation budget so the server's own timeout response wins when it fires.
const CLIENT_REQUEST_TIMEOUT_MS = 150_000

export class QuizRequestError extends Error {
  readonly code: QuizErrorCode
  readonly retryAfterSeconds: number | undefined

  constructor(code: QuizErrorCode, retryAfterSeconds?: number) {
    super(code)
    this.name = 'QuizRequestError'
    this.code = code
    this.retryAfterSeconds = retryAfterSeconds
  }
}

export async function requestQuiz(settings: QuizSettings): Promise<Quiz> {
  let response: Response
  try {
    response = await fetch(GENERATE_QUIZ_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings),
      signal: AbortSignal.timeout(CLIENT_REQUEST_TIMEOUT_MS),
    })
  } catch (error) {
    const isTimeout = error instanceof DOMException && error.name === 'TimeoutError'
    throw new QuizRequestError(isTimeout ? 'AI_TIMEOUT' : 'NETWORK_ERROR')
  }

  const payload: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    const code = readErrorCode(payload) ?? fallbackErrorCode(response.status)
    throw new QuizRequestError(code, readRetryAfterSeconds(response))
  }

  const quiz = readQuiz(payload)
  if (!quiz) {
    throw new QuizRequestError('AI_INVALID_OUTPUT')
  }

  return quiz
}

function readRetryAfterSeconds(response: Response): number | undefined {
  const seconds = Number(response.headers.get('Retry-After'))
  return Number.isInteger(seconds) && seconds > 0 ? seconds : undefined
}

// Covers responses without a quiz error body, such as platform-level 429 or 504 pages.
function fallbackErrorCode(status: number): QuizErrorCode {
  if (status === 429) return 'AI_RATE_LIMITED'
  if (status === 503) return 'AI_UNAVAILABLE'
  if (status === 504) return 'AI_TIMEOUT'
  return 'INTERNAL_ERROR'
}

function readErrorCode(payload: unknown): QuizErrorCode | null {
  if (typeof payload !== 'object' || payload === null || !('error' in payload)) {
    return null
  }

  const error = payload.error
  if (typeof error !== 'object' || error === null || !('code' in error)) {
    return null
  }

  return isQuizErrorCode(error.code) ? error.code : null
}

function readQuiz(payload: unknown): Quiz | null {
  if (typeof payload !== 'object' || payload === null || !('quiz' in payload)) {
    return null
  }

  return payload.quiz && typeof payload.quiz === 'object' ? (payload.quiz as Quiz) : null
}
