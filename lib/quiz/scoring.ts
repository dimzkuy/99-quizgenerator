import type { AnswerSet, QuizQuestion, ScoreSummary } from '@/types/quiz'

export function isQuizComplete(answers: AnswerSet): boolean {
  return answers.length > 0 && answers.every((answer) => answer !== null)
}

export function scoreQuiz(questions: readonly QuizQuestion[], answers: AnswerSet): ScoreSummary {
  const total = questions.length
  const correct = questions.filter((question, index) => answers[index] === question.correctOption).length

  return {
    total,
    correct,
    incorrect: total - correct,
    percentage: total === 0 ? 0 : Math.round((correct / total) * 100),
  }
}
