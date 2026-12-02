export type QuizLanguage = 'english' | 'indonesian' | 'bilingual'

export type Difficulty = 'easy' | 'medium' | 'hard'

export type QuestionCount = 5 | 10 | 15 | 20

export type OptionKey = 'A' | 'B' | 'C' | 'D'

export type LanguageCode = 'en' | 'id'

export type UiLocale = 'en' | 'id'

export type LocalizedText = Partial<Record<LanguageCode, string>>

export interface QuizOption {
  key: OptionKey
  text: LocalizedText
}

export interface QuizQuestion {
  prompt: LocalizedText
  options: QuizOption[]
  correctOption: OptionKey
  explanation: LocalizedText
}

export interface Quiz {
  title: string
  topic: string
  language: QuizLanguage
  difficulty: Difficulty
  questions: QuizQuestion[]
}

export interface QuizSettings {
  topic: string
  questionCount: QuestionCount
  difficulty: Difficulty
  language: QuizLanguage
  referenceMaterial: string
}

export type AnswerSet = (OptionKey | null)[]

export interface ScoreSummary {
  total: number
  correct: number
  incorrect: number
  percentage: number
}
