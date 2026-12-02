import type { QuestionCount, QuizLanguage, QuizSettings } from '@/types/quiz'

export const QUESTION_COUNTS = [5, 10, 15, 20] as const satisfies readonly QuestionCount[]

export const DIFFICULTIES = ['easy', 'medium', 'hard'] as const

export const QUIZ_LANGUAGES = ['english', 'indonesian', 'bilingual'] as const satisfies readonly QuizLanguage[]

export const OPTION_KEYS = ['A', 'B', 'C', 'D'] as const

export const TOPIC_MAX_LENGTH = 120

export const REFERENCE_MATERIAL_MAX_LENGTH = 8000

export const EXAMPLE_TOPICS = [
  'Property Market Fundamentals',
  'Property Agent Skills',
  'Real Estate Marketing',
  'Mortgage and KPR',
  'Property Market Trends in Jakarta',
] as const

export const DEFAULT_SETTINGS: QuizSettings = {
  topic: '',
  questionCount: 10,
  difficulty: 'medium',
  language: 'bilingual',
  referenceMaterial: '',
}
