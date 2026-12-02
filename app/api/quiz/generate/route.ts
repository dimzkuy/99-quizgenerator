import { generateQuiz } from '@/lib/gemini/generate-quiz'
import { QUIZ_ERROR_STATUS, QuizError } from '@/lib/quiz/errors'
import { generateQuizRequestSchema } from '@/lib/quiz/request-schema'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function errorResponse(error: QuizError): Response {
  return Response.json(
    { error: { code: error.code } },
    { status: QUIZ_ERROR_STATUS[error.code], headers: { 'Cache-Control': 'no-store' } },
  )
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
