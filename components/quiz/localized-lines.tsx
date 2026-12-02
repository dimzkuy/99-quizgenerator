import { getDisplayLines } from '@/lib/quiz/display'
import { cn } from '@/lib/utils'
import type { LocalizedText, QuizLanguage } from '@/types/quiz'

interface LocalizedLinesProps {
  text: LocalizedText
  mode: QuizLanguage
  className?: string
}

export function LocalizedLines({ text, mode, className }: LocalizedLinesProps) {
  return (
    <span className={cn('block space-y-1', className)}>
      {getDisplayLines(text, mode).map((line) => (
        <span key={line.lang} lang={line.lang} className="block">
          {line.text}
        </span>
      ))}
    </span>
  )
}
