import { QuestionCard } from '@/components/quiz/question-card'
import { Button } from '@/components/ui/button'
import type { Messages } from '@/lib/i18n/messages'
import { isQuizComplete } from '@/lib/quiz/scoring'
import { cn } from '@/lib/utils'
import type { AnswerSet, OptionKey, Quiz } from '@/types/quiz'

interface QuizTakerProps {
  quiz: Quiz
  answers: AnswerSet
  currentIndex: number
  messages: Messages
  onSelectAnswer: (questionIndex: number, option: OptionKey) => void
  onNavigate: (questionIndex: number) => void
  onSubmit: () => void
  onBackToSetup: () => void
}

export function QuizTaker({
  quiz,
  answers,
  currentIndex,
  messages,
  onSelectAnswer,
  onNavigate,
  onSubmit,
  onBackToSetup,
}: QuizTakerProps) {
  const total = quiz.questions.length
  const question = quiz.questions[currentIndex]
  const answeredCount = answers.filter((answer) => answer !== null).length
  const progressPercent = total === 0 ? 0 : Math.round((answeredCount / total) * 100)
  const remainingCount = total - answeredCount
  const isComplete = isQuizComplete(answers)
  const isFirst = currentIndex === 0
  const isLast = currentIndex === total - 1

  return (
    <section aria-labelledby="quiz-title" className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 id="quiz-title" className="text-2xl font-semibold tracking-tight text-slate-900">
            {quiz.title}
          </h1>
          <p className="text-sm text-slate-600" aria-live="polite">
            {messages.questionOf(currentIndex + 1, total)}
          </p>
        </div>
        <Button variant="outline" onClick={onBackToSetup}>
          {messages.backToSetupButton}
        </Button>
      </div>

      <div className="space-y-2">
        <div className="flex justify-between text-xs font-medium text-slate-600">
          <span>{messages.answeredOf(answeredCount, total)}</span>
          <span>{progressPercent}%</span>
        </div>
        <div
          role="progressbar"
          aria-label={messages.quizProgressLabel}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPercent}
          aria-valuetext={messages.answeredOf(answeredCount, total)}
          className="h-2 overflow-hidden rounded-full bg-slate-200"
        >
          <div className="h-full rounded-full bg-blue-600 transition-[width]" style={{ width: `${progressPercent}%` }} />
        </div>
      </div>

      <nav aria-label={messages.questionNavigatorLabel}>
        <ol className="flex flex-wrap gap-2">
          {quiz.questions.map((_, index) => {
            const isAnswered = answers[index] !== null
            const isCurrent = index === currentIndex

            return (
              <li key={index}>
                <button
                  type="button"
                  onClick={() => onNavigate(index)}
                  aria-current={isCurrent ? 'step' : undefined}
                  aria-label={messages.questionNavigatorItem(index + 1, isAnswered)}
                  className={cn(
                    'flex size-9 items-center justify-center rounded-lg border text-sm font-medium tabular-nums transition-colors focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 focus-visible:outline-none',
                    isCurrent
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : isAnswered
                        ? 'border-blue-200 bg-blue-50 text-blue-800 hover:border-blue-400'
                        : 'border-slate-300 bg-white text-slate-700 hover:border-blue-300',
                  )}
                >
                  {index + 1}
                </button>
              </li>
            )
          })}
        </ol>
      </nav>

      <QuestionCard
        key={currentIndex}
        question={question}
        questionNumber={currentIndex + 1}
        mode={quiz.language}
        selectedOption={answers[currentIndex]}
        onSelect={(option) => onSelectAnswer(currentIndex, option)}
      />

      <div className="flex items-center justify-between gap-3">
        <Button variant="outline" onClick={() => onNavigate(currentIndex - 1)} disabled={isFirst}>
          {messages.previousButton}
        </Button>
        <Button variant="outline" onClick={() => onNavigate(currentIndex + 1)} disabled={isLast}>
          {messages.nextButton}
        </Button>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <p id="submit-hint" className="text-sm text-slate-600">
          {isComplete ? '' : messages.submitHint(remainingCount)}
        </p>
        <Button
          onClick={onSubmit}
          disabled={!isComplete}
          aria-describedby="submit-hint"
          className="h-11 bg-blue-600 px-6 text-white hover:bg-blue-700"
        >
          {messages.submitButton}
        </Button>
      </div>
    </section>
  )
}
