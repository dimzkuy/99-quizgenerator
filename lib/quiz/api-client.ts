import { isQuizErrorCode, type QuizErrorCode } from '@/lib/quiz/errors'
import type { Quiz, QuizSettings } from '@/types/quiz'

export const GENERATE_QUIZ_ENDPOINT = '/api/quiz/generate'

export class QuizRequestError extends Error {
  readonly code: QuizErrorCode

  constructor(code: QuizErrorCode) {
    super(code)
    this.name = 'QuizRequestError'
    this.code = code
  }
}

export async function requestQuiz(settings: QuizSettings): Promise<Quiz> {
  let response: Response
  try {
    response = await fetch(GENERATE_QUIZ_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings),
    })
  } catch {
    throw new QuizRequestError('NETWORK_ERROR')
  }

  const payload: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    const code = readErrorCode(payload)
    throw new QuizRequestError(code ?? 'INTERNAL_ERROR')
  }

  const quiz = readQuiz(payload)
  if (!quiz) {
    throw new QuizRequestError('AI_INVALID_OUTPUT')
  }

  return quiz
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
