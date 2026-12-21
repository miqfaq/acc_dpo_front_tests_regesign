import { request as requestAccreditation } from './accreditationAuth'

export type Accreditation = {
  uid: string
  direction: string
  skill: string
  self_rating: number
  target: number
  rating: number
}

type NamedCode = {
  code: string
  name: string
}

export type Competency = NamedCode & {
  direction: string
  skills: NamedCode[]
}

type QuestionAnswer = {
  answer_id: string
  answer_text: string
}

export type TestQuestion = {
  question_id: string
  question_text: string
  answer_list: QuestionAnswer[]
  difficulty: number
  direction: string
  skill: string
  ability: string
}

export type SelectedAnswers = Record<string, string[]>

type SubmittedQuestion = {
  question_id: string
  question_text: string
  position: number
  difficulty: number
  direction: string
  skill: string
  ability: string
  answers: (QuestionAnswer & { is_selected: boolean })[]
}

export type AttemptBody = {
  attempt_id: string
  time_end: string
  direction: string
  skill: string
  target: string
  self_rating: number
  questions: SubmittedQuestion[]
}

export const targetNames: Record<number, string> = {
  39: 'Начальный',
  69: 'Базовый',
  89: 'Уверенный',
  100: 'Экспертный',
}

async function readArray<T>(path: string, allowNull = false): Promise<T[]> {
  const response = await requestAccreditation(path)
  const value: unknown = await response.json()

  if (value === null && allowNull) return []

  if (!Array.isArray(value)) {
    throw new Error('Сервис аккредитации вернул данные в неожиданном формате.')
  }

  return value as T[]
}

export function listAccreditations(): Promise<Accreditation[]> {
  return readArray<Accreditation>('/test_engine/getAcclist')
}

export function getCompetencies(): Promise<Competency[]> {
  return readArray<Competency>('/profile/getAccType')
}

export async function createAccreditation(
  competency: Competency,
  target: number,
  selfRating: number,
): Promise<void> {
  const targetName = targetNames[target]

  if (competency.direction.toUpperCase() !== 'BACKEND' || !targetName) {
    throw new Error('Выберите навык Backend и один из доступных уровней цели.')
  }

  if (!Number.isInteger(selfRating) || selfRating < 1 || selfRating > 100) {
    throw new Error('Укажите самооценку целым числом от 1 до 100.')
  }

  const response = await requestAccreditation('/profile/addAcc', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      direction: 'Backend',
      skill: competency.name,
      target: targetName,
      self_rating: selfRating,
    }),
  })

  if (response.status === 204) {
    throw new Error('Сервис не подтвердил создание аккредитации. Проверьте профиль.')
  }
}

export function getTestQuestions(accreditationId: string): Promise<TestQuestion[]> {
  const query = new URLSearchParams({ accId: accreditationId })
  return readArray<TestQuestion>(`/test_engine/test_generatre?${query}`, true)
}

export async function submitAttempt(
  accreditationId: string,
  body: AttemptBody,
): Promise<void> {
  const query = new URLSearchParams({ accreditation_id: accreditationId })

  await requestAccreditation(`/test_engine/submitattempt?${query}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

export function findCompetency(
  dictionary: Competency[],
  skill: string,
  direction: string,
): Competency | undefined {
  return dictionary.find((item) =>
    item.direction.toUpperCase() === direction.toUpperCase() &&
    (item.code === skill || item.name === skill),
  )
}

export function makeAttemptBody(
  accreditation: Accreditation,
  questions: TestQuestion[],
  selected: SelectedAnswers,
  dictionary: Competency[],
  attemptId: string,
): AttemptBody {
  const competency = findCompetency(
    dictionary, accreditation.skill, accreditation.direction,
  )
  const target = targetNames[accreditation.target]

  if (accreditation.direction.toUpperCase() !== 'BACKEND' || !competency || !target) {
    throw new Error('Не удалось определить название навыка, направления или цели.')
  }

  return {
    attempt_id: attemptId,
    time_end: new Date().toISOString(),
    direction: 'Backend',
    skill: competency.name,
    target,
    self_rating: accreditation.self_rating,
    questions: questions.map((question, index) => {
      const questionCompetency = findCompetency(
        dictionary, question.skill, question.direction,
      )
      const ability = questionCompetency?.skills.find(
        (item) => item.code === question.ability || item.name === question.ability,
      )
      const selectedIds = selected[question.question_id] ?? []

      if (
        questionCompetency?.code !== competency.code ||
        question.direction.toUpperCase() !== 'BACKEND' ||
        !ability
      ) {
        throw new Error('Не удалось сопоставить тему вопроса со справочником.')
      }

      if (!question.answer_list.some((answer) => selectedIds.includes(answer.answer_id))) {
        throw new Error('Выберите хотя бы один ответ на каждый вопрос.')
      }

      return {
        question_id: question.question_id,
        question_text: question.question_text,
        position: index + 1,
        difficulty: question.difficulty,
        direction: 'Backend',
        skill: competency.name,
        ability: ability.name,
        answers: question.answer_list.map((answer) => ({
          ...answer,
          is_selected: selectedIds.includes(answer.answer_id),
        })),
      }
    }),
  }
}