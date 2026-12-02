import type { Messages } from '@/lib/i18n/messages'
import { cn } from '@/lib/utils'
import type { UiLocale } from '@/types/quiz'

const LOCALE_OPTIONS: readonly { value: UiLocale; label: string }[] = [
  { value: 'en', label: 'EN' },
  { value: 'id', label: 'ID' },
]

interface QuizHeaderProps {
  locale: UiLocale
  messages: Messages
  onLocaleChange: (locale: UiLocale) => void
}

export function QuizHeader({ locale, messages, onLocaleChange }: QuizHeaderProps) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <p className="text-sm font-semibold tracking-tight text-blue-700">{messages.brandName}</p>
        <div
          role="group"
          aria-label={messages.interfaceLanguageLabel}
          className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1"
        >
          {LOCALE_OPTIONS.map((option) => {
            const isActive = option.value === locale

            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isActive}
                onClick={() => onLocaleChange(option.value)}
                className={cn(
                  'rounded-md px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600',
                  isActive ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900',
                )}
              >
                {option.label}
              </button>
            )
          })}
        </div>
      </div>
    </header>
  )
}
