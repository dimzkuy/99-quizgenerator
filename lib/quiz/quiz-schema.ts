import { z } from 'zod'

import { OPTION_KEYS } from '@/lib/quiz/constants'
import type { LocalizedText, Quiz, QuizLanguage, QuizOption, QuizQuestion } from '@/types/quiz'

const MAX_TEXT_LENGTH = 1200
const OPTIONS_PER_QUESTION = OPTION_KEYS.length

const plainText = z.string().trim().min(1).max(MAX_TEXT_LENGTH)
const bilingualText = z.object({ en: plainText, id: plainText })

type TextSchemaValue = z.infer<typeof plainText> | z.infer<typeof bilingualText>

function isBilingual(language: QuizLanguage): boolean {
  return language === 'bilingual'
}

function textValueSchema(language: QuizLanguage) {
  return isBilingual(language) ? bilingualText : plainText
}

function textJsonSchema(language: QuizLanguage) {
  if (!isBilingual(language)) {
    return { type: 'string' }
  }

  return {
    type: 'object',
    description: 'Text provided in English (en) and Bahasa Indonesia (id).',
    properties: {
      en: { type: 'string' },
      id: { type: 'string' },
    },
    required: ['en', 'id'],
    additionalProperties: false,
  }
}

function questionSchema(language: QuizLanguage) {
  const text = textValueSchema(language)

  return z
    .object({
      question: text,
      options: z
        .array(z.object({ key: z.enum(OPTION_KEYS), text }))
        .length(OPTIONS_PER_QUESTION),
      correct_answer: z.enum(OPTION_KEYS),
      explanation: text,
    })
    .superRefine((question, ctx) => {
      const keys = question.options.map((option) => option.key)
      const hasExpectedKeys = OPTION_KEYS.every((key, index) => keys[index] === key)

      if (!hasExpectedKeys) {
        ctx.addIssue({
          code: 'custom',
          message: 'Options must be labelled A, B, C, D in order.',
          path: ['options'],
        })
      }
    })
}

export function createGeneratedQuizSchema(language: QuizLanguage, questionCount: number) {
  return z.object({
    title: plainText,
    questions: z.array(questionSchema(language)).length(questionCount),
  })
}

export function createGeneratedQuizJsonSchema(language: QuizLanguage, questionCount: number) {
  const text = textJsonSchema(language)

  return {
    type: 'object',
    properties: {
      title: { type: 'string' },
      questions: {
        type: 'array',
        minItems: questionCount,
        maxItems: questionCount,
        items: {
          type: 'object',
          properties: {
            question: text,
            options: {
              type: 'array',
              minItems: OPTIONS_PER_QUESTION,
              maxItems: OPTIONS_PER_QUESTION,
              items: {
                type: 'object',
                properties: {
                  key: { type: 'string', enum: [...OPTION_KEYS] },
                  text,
                },
                required: ['key', 'text'],
              },
            },
            correct_answer: { type: 'string', enum: [...OPTION_KEYS] },
            explanation: text,
          },
          required: ['question', 'options', 'correct_answer', 'explanation'],
        },
      },
    },
    required: ['title', 'questions'],
  }
}

function normalizeText(value: TextSchemaValue, language: QuizLanguage): LocalizedText {
  if (typeof value === 'string') {
    return language === 'indonesian' ? { id: value } : { en: value }
  }

  return { en: value.en, id: value.id }
}

export interface QuizGenerationMeta {
  topic: string
  difficulty: Quiz['difficulty']
  language: QuizLanguage
  questionCount: number
}

export function normalizeGeneratedQuiz(raw: unknown, meta: QuizGenerationMeta): Quiz | null {
  const parsed = createGeneratedQuizSchema(meta.language, meta.questionCount).safeParse(raw)

  if (!parsed.success) {
    return null
  }

  const questions: QuizQuestion[] = parsed.data.questions.map((question) => ({
    prompt: normalizeText(question.question, meta.language),
    options: question.options.map(
      (option): QuizOption => ({
        key: option.key,
        text: normalizeText(option.text, meta.language),
      }),
    ),
    correctOption: question.correct_answer,
    explanation: normalizeText(question.explanation, meta.language),
  }))

  return {
    title: parsed.data.title,
    topic: meta.topic,
    language: meta.language,
    difficulty: meta.difficulty,
    questions,
  }
}
