import { useId } from 'react'
import { LocalizedLines } from '@/components/quiz/localized-lines'
import { getDisplayLines } from '@/lib/quiz/display'
import { cn } from '@/lib/utils'
import type { OptionKey, QuizLanguage, QuizQuestion } from '@/types/quiz'

interface QuestionCardProps {
  question: QuizQuestion
  questionNumber: number
  mode: QuizLanguage
  selectedOption: OptionKey | null
  onSelect: (option: OptionKey) => void
}

export function QuestionCard({ question, questionNumber, mode, selectedOption, onSelect }: QuestionCardProps) {
  const groupName = `question-${questionNumber}`
  const promptId = useId()

  return (
    <div
      role="radiogroup"
      aria-labelledby={promptId}
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div id={promptId} className="text-base font-semibold text-slate-900">
        <LocalizedLines text={question.prompt} mode={mode} />
      </div>

      <div className="space-y-3">
        {question.options.map((option) => {
          const id = `${groupName}-${option.key}`
          const isSelected = option.key === selectedOption

          return (
            <label
              key={option.key}
              htmlFor={id}
              className={cn(
                'flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-blue-600 has-[:focus-visible]:ring-offset-2',
                isSelected
                  ? 'border-blue-600 bg-blue-50'
                  : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50',
              )}
            >
              <input
                id={id}
                type="radio"
                name={groupName}
                value={option.key}
                checked={isSelected}
                onChange={() => onSelect(option.key)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={cn(
                  'flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold',
                  isSelected ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300 text-slate-600',
                )}
              >
                {option.key}
              </span>
              <span className="space-y-1 text-sm text-slate-800">
                {getDisplayLines(option.text, mode).map((line) => (
                  <span key={line.lang} lang={line.lang} className="block">
                    {line.text}
                  </span>
                ))}
              </span>
            </label>
          )
        })}
      </div>
    </div>
  )
}
