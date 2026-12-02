'use client'

import { useRef, useState } from 'react'

import { QuizHeader } from '@/components/quiz/quiz-header'
import { QuizResults } from '@/components/quiz/quiz-results'
import { QuizSetupForm } from '@/components/quiz/quiz-setup-form'
import { QuizTaker } from '@/components/quiz/quiz-taker'
import { getMessages } from '@/lib/i18n/messages'
import { QuizRequestError, requestQuiz } from '@/lib/quiz/api-client'
import { DEFAULT_SETTINGS } from '@/lib/quiz/constants'
import type { QuizErrorCode } from '@/lib/quiz/errors'
import { isQuizComplete } from '@/lib/quiz/scoring'
import type { AnswerSet, OptionKey, Quiz, QuizSettings, UiLocale } from '@/types/quiz'

type QuizView = 'setup' | 'quiz' | 'results'

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

export function QuizApp() {
  const [locale, setLocale] = useState<UiLocale>('en')
  const [view, setView] = useState<QuizView>('setup')
  const [settings, setSettings] = useState<QuizSettings>(DEFAULT_SETTINGS)
  const [quiz, setQuiz] = useState<Quiz | null>(null)
  const [answers, setAnswers] = useState<AnswerSet>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isGenerating, setIsGenerating] = useState(false)
  const [errorCode, setErrorCode] = useState<QuizErrorCode | null>(null)
  const [retryAfterSeconds, setRetryAfterSeconds] = useState<number | null>(null)
  const isRequestInFlight = useRef(false)

  const messages = getMessages(locale)

  function updateSettings(patch: Partial<QuizSettings>) {
    setSettings((current) => ({ ...current, ...patch }))
  }

  async function handleGenerate() {
    if (isRequestInFlight.current) return
    isRequestInFlight.current = true
    setIsGenerating(true)
    setErrorCode(null)
    setRetryAfterSeconds(null)

    try {
      const nextQuiz = await requestQuiz(settings)
      setQuiz(nextQuiz)
      setAnswers(nextQuiz.questions.map(() => null))
      setCurrentIndex(0)
      setView('quiz')
      scrollToTop()
    } catch (error) {
      setQuiz(null)
      setAnswers([])
      setCurrentIndex(0)
      setErrorCode(error instanceof QuizRequestError ? error.code : 'INTERNAL_ERROR')
      setRetryAfterSeconds(error instanceof QuizRequestError ? (error.retryAfterSeconds ?? null) : null)
      setView('setup')
    } finally {
      isRequestInFlight.current = false
      setIsGenerating(false)
    }
  }

  function handleSelectAnswer(questionIndex: number, option: OptionKey) {
    setAnswers((current) => current.map((answer, index) => (index === questionIndex ? option : answer)))
  }

  function handleSubmit() {
    if (!isQuizComplete(answers)) return
    setView('results')
    scrollToTop()
  }

  function handleNavigate(questionIndex: number) {
    if (!quiz || questionIndex < 0 || questionIndex >= quiz.questions.length) return
    setCurrentIndex(questionIndex)
  }

  function handleBackToSetup() {
    setView('setup')
    setQuiz(null)
    setAnswers([])
    setCurrentIndex(0)
  }

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900">
      <QuizHeader locale={locale} messages={messages} onLocaleChange={setLocale} />

      <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        {view === 'setup' && (
          <QuizSetupForm
            settings={settings}
            messages={messages}
            isGenerating={isGenerating}
            errorCode={errorCode}
            retryAfterSeconds={retryAfterSeconds}
            onChange={updateSettings}
            onSubmit={handleGenerate}
          />
        )}

        {view === 'quiz' && quiz && (
          <QuizTaker
            quiz={quiz}
            answers={answers}
            currentIndex={currentIndex}
            messages={messages}
            onSelectAnswer={handleSelectAnswer}
            onNavigate={handleNavigate}
            onSubmit={handleSubmit}
            onBackToSetup={handleBackToSetup}
          />
        )}

        {view === 'results' && quiz && (
          <QuizResults
            quiz={quiz}
            answers={answers}
            messages={messages}
            isGenerating={isGenerating}
            onGenerateAnother={handleGenerate}
          />
        )}
      </main>
    </div>
  )
}
