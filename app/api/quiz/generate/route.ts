import { generateQuiz } from '@/lib/gemini/generate-quiz'
import { QUIZ_ERROR_STATUS, QuizError } from '@/lib/quiz/errors'
import { generateQuizRequestSchema } from '@/lib/quiz/request-schema'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
// Covers the server's 120s generation budget plus request parsing and response overhead.
export const maxDuration = 150

function errorResponse(error: QuizError): Response {
  const headers: Record<string, string> = { 'Cache-Control': 'no-store' }
  if (error.retryAfterSeconds !== undefined) {
    headers['Retry-After'] = String(error.retryAfterSeconds)
  }

  return Response.json({ error: { code: error.code } }, { status: QUIZ_ERROR_STATUS[error.code], headers })
}

export async function POST(request: Request): Promise<Response> {
  const body: unknown = await request.json().catch(() => null)
  const parsed = generateQuizRequestSchema.safeParse(body)

  if (!parsed.success) {
    return errorResponse(new QuizError('VALIDATION_FAILED'))
  }

  try {
    const quiz = await generateQuiz(parsed.data)
    return Response.json({ quiz }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    if (error instanceof QuizError) {
      return errorResponse(error)
    }

    console.error('[quiz] Unexpected error while generating quiz')
    return errorResponse(new QuizError('INTERNAL_ERROR'))
  }
}
