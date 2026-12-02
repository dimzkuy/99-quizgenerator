import { LocalizedLines } from '@/components/quiz/localized-lines'
import { Button } from '@/components/ui/button'
import type { Messages } from '@/lib/i18n/messages'
import { scoreQuiz } from '@/lib/quiz/scoring'
import type { AnswerSet, Quiz, QuizOption } from '@/types/quiz'

interface QuizResultsProps {
  quiz: Quiz
  answers: AnswerSet
  messages: Messages
  isGenerating: boolean
  onGenerateAnother: () => void
}

const PASS_THRESHOLD = 80
const DEVELOPING_THRESHOLD = 50

function findOption(options: QuizOption[], key: string | null): QuizOption | undefined {
  return options.find((option) => option.key === key)
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <dt className="text-xs font-medium text-slate-600">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">{value}</dd>
    </div>
  )
}

export function QuizResults({ quiz, answers, messages, isGenerating, onGenerateAnother }: QuizResultsProps) {
  const score = scoreQuiz(quiz.questions, answers)
  const feedback =
    score.percentage >= PASS_THRESHOLD
      ? messages.feedback.strong
      : score.percentage >= DEVELOPING_THRESHOLD
        ? messages.feedback.developing
        : messages.feedback.needsPractice

  return (
    <section aria-labelledby="results-title" className="space-y-8">
      <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        <div className="space-y-1">
          <h1 id="results-title" className="text-2xl font-semibold tracking-tight text-slate-900">
            {messages.resultsTitle}
          </h1>
          <p className="text-sm text-slate-600">{quiz.title}</p>
        </div>

        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatTile label={messages.scoreLabel} value={messages.scoreValue(score.correct, score.total)} />
          <StatTile label={messages.percentageLabel} value={`${score.percentage}%`} />
          <StatTile label={messages.correctLabel} value={String(score.correct)} />
          <StatTile label={messages.incorrectLabel} value={String(score.incorrect)} />
        </dl>

        <p className="text-sm text-slate-700">{feedback}</p>

        <Button
          onClick={onGenerateAnother}
          disabled={isGenerating}
          className="h-11 bg-blue-600 px-6 text-white hover:bg-blue-700"
        >
          {isGenerating ? messages.generatingButton : messages.generateAnotherButton}
        </Button>
      </div>

      <section aria-labelledby="review-title" className="space-y-4">
        <h2 id="review-title" className="text-lg font-semibold text-slate-900">
          {messages.reviewHeading}
        </h2>

        <ol className="space-y-4">
          {quiz.questions.map((question, index) => {
            const selectedKey = answers[index]
            const isCorrect = selectedKey === question.correctOption
            const selectedOption = findOption(question.options, selectedKey)
            const correctOption = findOption(question.options, question.correctOption)

            return (
              <li key={index} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-semibold text-slate-600">{messages.questionOf(index + 1, quiz.questions.length)}</p>
                  <span
                    className={
                      isCorrect
                        ? 'rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800'
                        : 'rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-800'
                    }
                  >
                    {isCorrect ? messages.resultCorrect : messages.resultIncorrect}
                  </span>
                </div>

                <div className="text-base font-medium text-slate-900">
                  <LocalizedLines text={question.prompt} mode={quiz.language} />
                </div>

                <dl className="grid gap-3 text-sm">
                  <div className="space-y-0.5">
                    <dt className="text-xs font-medium text-slate-600">{messages.yourAnswerLabel}</dt>
                    <dd className="text-slate-800">
                      {selectedOption ? (
                        <>
                          <span className="font-semibold">{selectedOption.key}. </span>
                          <LocalizedLines text={selectedOption.text} mode={quiz.language} className="inline" />
                        </>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </dd>
                  </div>
                  <div className="space-y-0.5">
                    <dt className="text-xs font-medium text-slate-600">{messages.correctAnswerLabel}</dt>
                    <dd className="text-slate-800">
                      {correctOption && (
                        <>
                          <span className="font-semibold">{correctOption.key}. </span>
                          <LocalizedLines text={correctOption.text} mode={quiz.language} className="inline" />
                        </>
                      )}
                    </dd>
                  </div>
                  <div className="space-y-0.5 rounded-lg bg-slate-50 p-3">
                    <dt className="text-xs font-medium text-slate-600">{messages.explanationLabel}</dt>
                    <dd className="text-slate-800">
                      <LocalizedLines text={question.explanation} mode={quiz.language} />
                    </dd>
                  </div>
                </dl>
              </li>
            )
          })}
        </ol>
      </section>
    </section>
  )
}
