import { useState } from 'react'
import { DpoApiError, getRecommendations } from '../../api/dpo'
import type { Recommendation, RecommendedCourse } from '../../api/dpo.types'
import { demoRecommendation } from './demoRecommendation'
import './dpo-recommendations.css'

type RecommendationResult = Pick<Recommendation, 'mode' | 'courses'>

type ViewState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; result: RecommendationResult }

type PageProps = {
  demo?: boolean
  standalone?: boolean
}

const priceFormatter = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  minimumFractionDigits: 0,
})

function getErrorMessage(error: unknown): string {
  if (error instanceof DpoApiError) {
    if (error.status === 401) {
      return 'Войдите в систему, чтобы получить подбор курсов.'
    }

    if (error.status === 403) {
      return 'Подбор доступен под аккаунтом сотрудника.'
    }

    return error.message
  }

  return 'Не удалось получить подбор. Проверьте соединение и попробуйте ещё раз.'
}

function CourseCard({ course }: { course: RecommendedCourse }) {
  return (
    <article className="dpo-card dpo-course">
      <div className="dpo-course__heading">
        <div>
          <p className="dpo-muted">{course.provider}</p>
          <h3>{course.title}</h3>
        </div>

        {course.label === 'best' && (
          <span className="dpo-badge">Рекомендуем первым</span>
        )}
      </div>

      <p className="dpo-course__details">
        <strong>
          {course.price === 0 ? 'Бесплатно' : priceFormatter.format(course.price)}
        </strong>
        <span>
          {course.duration_h === null
            ? 'Длительность не указана'
            : `${course.duration_h} ч`}
        </span>
      </p>

      {course.rationale && (
        <p className="dpo-course__reason">
          <strong>Почему этот курс:</strong> {course.rationale}
        </p>
      )}

      <a
        className="dpo-link"
        href={course.url}
        target="_blank"
        rel="noopener noreferrer"
      >
        Открыть курс ↗
      </a>
    </article>
  )
}

export function DpoRecommendationsPage({
  demo = false,
  standalone = false,
}: PageProps) {
  const [view, setView] = useState<ViewState>({ status: 'idle' })

  async function loadRecommendations() {
    setView({ status: 'loading' })

    try {
      const result = demo ? demoRecommendation : await getRecommendations()
      setView({ status: 'success', result })
    } catch (error) {
      setView({ status: 'error', message: getErrorMessage(error) })
    }
  }

  return (
    <section
      className={standalone ? 'dpo-page dpo-page--standalone' : 'dpo-page'}
      aria-labelledby="dpo-page-title"
    >
      {standalone && (
        <header className="dpo-header">
          <div className="dpo-header__inner">
            <strong>Accreditation Zone</strong>
            <span>Платформа профессионального развития</span>
          </div>
        </header>
      )}

      <div className="dpo-content">
        <div className="dpo-card dpo-intro">
          <div>
            <h1 id="dpo-page-title">Подбор курсов</h1>
            <p className="dpo-muted">
              Подберём курсы по результатам вашей аккредитации.
            </p>
            {demo && <p className="dpo-demo">Деморежим · пример выдачи</p>}
          </div>

          <button
            className="dpo-button"
            type="button"
            disabled={view.status === 'loading'}
            onClick={loadRecommendations}
          >
            {view.status === 'loading' ? 'Подбираем…' : 'Получить подбор'}
          </button>
        </div>

        {view.status === 'loading' && (
          <p className="dpo-muted" role="status">
            Проверяем профиль и ищем подходящие курсы.
          </p>
        )}

        {view.status === 'error' && (
          <p className="dpo-notice dpo-notice--error" role="alert">
            {view.message}
          </p>
        )}

        {view.status === 'success' && (
          <section className="dpo-results" aria-labelledby="dpo-results-title">
            <h2 id="dpo-results-title">Результаты подбора</h2>
            <p className="dpo-muted" role="status">
              {view.result.mode === 'growth'
                ? 'Режим: дальнейшее развитие'
                : 'Режим: устранение пробелов'}
              {' · '}
              Курсов: {view.result.courses.length}
            </p>

            {view.result.courses.length === 0 ? (
              <p className="dpo-notice">
                Сейчас в каталоге нет подходящих курсов для вашего профиля.
              </p>
            ) : (
              <div className="dpo-course-list">
                {view.result.courses.map((course) => (
                  <CourseCard key={course.course_id} course={course} />
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </section>
  )
}