import type { Recommendation } from '../../api/dpo.types'

export const demoRecommendation: Pick<
  Recommendation,
  'recommendation_id' | 'mode' | 'courses'
> = {
  recommendation_id: 1,
  mode: 'gaps',
  courses: [
    {
      rank: 1,
      label: 'best',
      course_id: 18,
      title: 'Интерактивный тренажёр по SQL',
      url: 'https://stepik.org/course/63054/promo',
      provider: 'Stepik',
      price: 0,
      duration_h: 24,
      contribution: 0.44,
      score: 72,
      rationale:
        'Подходит для начала: в курсе есть практика выборок, группировки и соединения таблиц.',
    },
    {
      rank: 2,
      label: 'extra',
      course_id: 20,
      title: 'Оконные функции SQL',
      url: 'https://stepik.org/course/95367/promo',
      provider: 'Stepik',
      price: 1500,
      duration_h: null,
      contribution: 0.25,
      score: 63,
      rationale:
        'Следующий шаг после основ SQL: поможет освоить оконные функции для аналитических запросов.',
    },
  ],
}