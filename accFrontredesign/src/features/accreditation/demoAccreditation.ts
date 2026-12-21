import type {
  Accreditation,
  Competency,
  TestQuestion,
} from '../../api/accreditationTests'

export const demoAccreditation: Accreditation = {
  uid: '00000000-0000-4000-8000-000000000801',
  direction: 'BACKEND',
  skill: 'PYTHON',
  self_rating: 30,
  target: 89,
  rating: 40,
}

export const demoCompetencies: Competency[] = [
  {
    code: 'PYTHON',
    name: 'Язык Python',
    direction: 'BACKEND',
    skills: [
      {
        code: 'DATA_TYPES',
        name: 'Типы данных и структуры (list, dict, set, tuple)',
      },
    ],
  },
]

const baseQuestion = {
  difficulty: 1,
  direction: 'BACKEND',
  skill: 'PYTHON',
  ability: 'DATA_TYPES',
}

export const demoQuestions: TestQuestion[] = [
  {
    ...baseQuestion,
    question_id: '00000000-0000-4000-8000-000000000811',
    question_text: 'Какой тип подходит для хранения уникальных значений?',
    answer_list: [
      { answer_id: '00000000-0000-4000-8000-000000000821', answer_text: 'list' },
      { answer_id: '00000000-0000-4000-8000-000000000822', answer_text: 'set' },
      { answer_id: '00000000-0000-4000-8000-000000000823', answer_text: 'str' },
    ],
  },
  {
    ...baseQuestion,
    question_id: '00000000-0000-4000-8000-000000000812',
    question_text: 'Какие из этих типов изменяемые?',
    answer_list: [
      { answer_id: '00000000-0000-4000-8000-000000000824', answer_text: 'list' },
      { answer_id: '00000000-0000-4000-8000-000000000825', answer_text: 'dict' },
      { answer_id: '00000000-0000-4000-8000-000000000826', answer_text: 'tuple' },
    ],
  },
]