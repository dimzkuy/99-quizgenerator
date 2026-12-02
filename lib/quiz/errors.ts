export const QUIZ_ERROR_CODES = [
  'VALIDATION_FAILED',
  'CONFIG_MISSING',
  'AI_AUTH_FAILED',
  'AI_REQUEST_REJECTED',
  'AI_RATE_LIMITED',
  'AI_UNAVAILABLE',
  'AI_TIMEOUT',
  'AI_INVALID_OUTPUT',
  'NETWORK_ERROR',
  'INTERNAL_ERROR',
] as const

export type QuizErrorCode = (typeof QUIZ_ERROR_CODES)[number]

export const QUIZ_ERROR_STATUS: Record<QuizErrorCode, number> = {
  VALIDATION_FAILED: 400,
  CONFIG_MISSING: 500,
  AI_AUTH_FAILED: 500,
  AI_REQUEST_REJECTED: 500,
  AI_RATE_LIMITED: 429,
  AI_UNAVAILABLE: 503,
  AI_TIMEOUT: 504,
  AI_INVALID_OUTPUT: 502,
  NETWORK_ERROR: 503,
  INTERNAL_ERROR: 500,
}

export class QuizError extends Error {
  readonly code: QuizErrorCode
  readonly retryAfterSeconds: number | undefined

  constructor(code: QuizErrorCode, options: { retryAfterSeconds?: number } = {}) {
    super(code)
    this.name = 'QuizError'
    this.code = code
    this.retryAfterSeconds = options.retryAfterSeconds
  }
}

export function isQuizErrorCode(value: unknown): value is QuizErrorCode {
  return typeof value === 'string' && (QUIZ_ERROR_CODES as readonly string[]).includes(value)
}
