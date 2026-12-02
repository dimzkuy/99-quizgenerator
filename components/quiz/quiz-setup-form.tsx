import type { FormEvent } from 'react'

import { SegmentedControl } from '@/components/quiz/segmented-control'
import { Button } from '@/components/ui/button'
import type { Messages } from '@/lib/i18n/messages'
import {
  DIFFICULTIES,
  EXAMPLE_TOPICS,
  QUESTION_COUNTS,
  QUIZ_LANGUAGES,
  REFERENCE_MATERIAL_MAX_LENGTH,
  TOPIC_MAX_LENGTH,
} from '@/lib/quiz/constants'
import type { QuizErrorCode } from '@/lib/quiz/errors'
import type { QuizSettings } from '@/types/quiz'

interface QuizSetupFormProps {
  settings: QuizSettings
  messages: Messages
  isGenerating: boolean
  errorCode: QuizErrorCode | null
  retryAfterSeconds: number | null
  onChange: (patch: Partial<QuizSettings>) => void
  onSubmit: () => void
}

export function QuizSetupForm({
  settings,
  messages,
  isGenerating,
  errorCode,
  retryAfterSeconds,
  onChange,
  onSubmit,
}: QuizSetupFormProps) {
  const questionCountOptions = QUESTION_COUNTS.map((count) => ({ value: count, label: String(count) }))
  const difficultyOptions = DIFFICULTIES.map((difficulty) => ({
    value: difficulty,
    label: messages.difficulties[difficulty],
  }))
  const languageOptions = QUIZ_LANGUAGES.map((language) => ({
    value: language,
    label: messages.languages[language],
  }))

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmit()
  }

  return (
    <section aria-labelledby="setup-heading" className="space-y-8">
      <div className="space-y-3">
        <h1 id="setup-heading" className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
          {messages.headline}
        </h1>
        <p className="max-w-2xl text-base text-slate-600">{messages.subheadline}</p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate={false}
        className="space-y-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8"
      >
        <h2 className="text-lg font-semibold text-slate-900">{messages.createQuizTitle}</h2>

        <div className="space-y-2">
          <label htmlFor="topic" className="block text-sm font-medium text-slate-800">
            {messages.topicLabel}
          </label>
          <input
            id="topic"
            name="topic"
            type="text"
            required
            maxLength={TOPIC_MAX_LENGTH}
            value={settings.topic}
            placeholder={messages.topicPlaceholder}
            onChange={(event) => onChange({ topic: event.target.value })}
            className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-base text-slate-900 placeholder:text-slate-400 focus-visible:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-600/30 focus-visible:outline-none"
          />
          <div className="space-y-2 pt-1">
            <p className="text-xs font-medium text-slate-500">{messages.exampleTopicsLabel}</p>
            <ul className="flex flex-wrap gap-2">
              {EXAMPLE_TOPICS.map((topic) => (
                <li key={topic}>
                  <button
                    type="button"
                    onClick={() => onChange({ topic })}
                    className="rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:outline-none"
                  >
                    {topic}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <SegmentedControl
            legend={messages.questionCountLabel}
            name="questionCount"
            options={questionCountOptions}
            value={settings.questionCount}
            onChange={(questionCount) => onChange({ questionCount })}
          />
          <SegmentedControl
            legend={messages.difficultyLabel}
            name="difficulty"
            options={difficultyOptions}
            value={settings.difficulty}
            onChange={(difficulty) => onChange({ difficulty })}
          />
        </div>

        <SegmentedControl
          legend={messages.languageLabel}
          name="language"
          options={languageOptions}
          value={settings.language}
          onChange={(language) => onChange({ language })}
        />

        <div className="space-y-2">
          <label htmlFor="referenceMaterial" className="block text-sm font-medium text-slate-800">
            {messages.referenceLabel}
          </label>
          <textarea
            id="referenceMaterial"
            name="referenceMaterial"
            rows={5}
            maxLength={REFERENCE_MATERIAL_MAX_LENGTH}
            value={settings.referenceMaterial}
            aria-describedby="referenceMaterial-help referenceMaterial-count"
            onChange={(event) => onChange({ referenceMaterial: event.target.value })}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 placeholder:text-slate-400 focus-visible:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-600/30 focus-visible:outline-none"
          />
          <div className="flex items-start justify-between gap-4">
            <p id="referenceMaterial-help" className="text-xs text-slate-500">
              {messages.referenceHelp}
            </p>
            <p id="referenceMaterial-count" className="shrink-0 text-xs text-slate-500 tabular-nums">
              {messages.referenceCounter(settings.referenceMaterial.length, REFERENCE_MATERIAL_MAX_LENGTH)}
            </p>
          </div>
        </div>

        {errorCode && (
          <div role="alert" className="space-y-1 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <p>{messages.errors[errorCode]}</p>
            {errorCode === 'AI_RATE_LIMITED' && retryAfterSeconds !== null && (
              <p>{messages.rateLimitRetryHint(retryAfterSeconds)}</p>
            )}
          </div>
        )}

        <div className="space-y-2">
          <Button
            type="submit"
            disabled={isGenerating}
            aria-busy={isGenerating}
            className="h-11 w-full bg-blue-600 text-base text-white hover:bg-blue-700"
          >
            {isGenerating ? messages.generatingButton : messages.generateButton}
          </Button>
          {isGenerating && (
            <p role="status" className="text-center text-xs text-slate-500">
              {messages.generatingHelp}
            </p>
          )}
        </div>
      </form>
    </section>
  )
}
