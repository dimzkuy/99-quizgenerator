import type { LanguageCode, LocalizedText, QuizLanguage } from '@/types/quiz'

export interface DisplayLine {
  lang: LanguageCode
  text: string
}

const LANGUAGES_BY_MODE: Record<QuizLanguage, LanguageCode[]> = {
  english: ['en'],
  indonesian: ['id'],
  bilingual: ['en', 'id'],
}

export function getDisplayLines(text: LocalizedText, mode: QuizLanguage): DisplayLine[] {
  return LANGUAGES_BY_MODE[mode].flatMap((lang) => {
    const value = text[lang]
    return value ? [{ lang, text: value }] : []
  })
}
