import { useState } from 'react'
import { DpoApiError, getRecommendations } from '../../api/dpo'
import type { Recommendation, RecommendedCourse } from '../../api/dpo.types'
import { demoRecommendation } from './demoRecommendation'
import { MyTraining } from './MyTraining'
import { useTraining } from './useTraining'
import { SiteBrand } from '../site/SiteBrand'
import './dpo-recommendations.css'

type RecommendationResult = Pick<
  Recommendation,
  'recommendation_id' | 'mode' | 'courses'
>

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

function CourseCard({
  course,
  enrolled,
  busy,
  onEnroll,
}: {
  course: RecommendedCourse
  enrolled: boolean
  busy: boolean
  onEnroll: () => void
}) {
  return (
    <article className={course.label === 'best' ? 'dpo-card dpo-course dpo-course--best' : 'dpo-card dpo-course'}>
      <div className="dpo-course__heading">
        <div>
          <p className="dpo-muted">{course.provider}</p>
          <h3>{course.title}</h3>
        </div>

        {course.label === 'best' && (
          <span className="dpo-badge dpo-course__priority">Рекомендуем первым</span>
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

      <div className="dpo-course-actions">
        <a
          className="dpo-link"
          href={course.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          Открыть курс ↗
        </a>

        <button
          className="dpo-button"
          type="button"
          disabled={enrolled || busy}
          onClick={onEnroll}
        >
          {enrolled ? 'Вы записаны' : 'Записаться'}
        </button>
      </div>
    </article>
  )
}

export function DpoRecommendationsPage({
  demo = false,
  standalone = false,
}: PageProps) {
  const [view, setView] = useState<ViewState>({ status: 'idle' })
  const [section, setSection] = useState<'recommendations' | 'training'>(
    'recommendations',
  )
  const [courseTitles, setCourseTitles] = useState<Record<number, string>>({})
  const training = useTraining(demo)

  function openTraining() {
    setSection('training')
    void training.refresh()
  }

  async function loadRecommendations() {
    setView({ status: 'loading' })

    try {
      const result = demo ? demoRecommendation : await getRecommendations()
      setCourseTitles((previous) => ({
        ...previous,
        ...Object.fromEntries(
          result.courses.map((course) => [course.course_id, course.title]),
        ),
      }))
      setView({ status: 'success', result })
    } catch (error) {
      setView({ status: 'error', message: getErrorMessage(error) })
    }
  }

  return (
    <section
      className={standalone ? 'dpo-page dpo-page--standalone' : 'dpo-page'}
      aria-label="Дополнительное профессиональное образование"
    >
      {standalone && (
        <header className="dpo-header">
          <div className="dpo-header__inner">
            <SiteBrand />
          </div>
        </header>
      )}

      <div className="dpo-content dpo-content--wide">
        <div className="dpo-section-switch" role="group" aria-label="Раздел ДПО">
          <button
            type="button"
            aria-pressed={section === 'recommendations'}
            disabled={training.busy}
            onClick={() => setSection('recommendations')}
          >
            Подбор курсов
          </button>
          <button
            type="button"
            aria-pressed={section === 'training'}
            disabled={training.busy}
            onClick={openTraining}
          >
            Моё обучение
          </button>
        </div>

        {training.error && (
          <p className="dpo-notice dpo-notice--error" role="alert">
            {training.error}
          </p>
        )}

        {section === 'training' ? (
          <MyTraining
            records={training.records}
            courseTitles={courseTitles}
            loaded={training.loaded}
            busy={training.busy}
            demo={demo}
            onRefresh={() => void training.refresh()}
            onChangeStatus={(record, status) =>
              void training.changeStatus(record, status)
            }
          />
        ) : (
          <>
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
                onClick={() => void loadRecommendations()}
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
                      <CourseCard
                        key={course.course_id}
                        course={course}
                        enrolled={training.records.some(
                          (record) => record.course_id === course.course_id,
                        )}
                        busy={training.busy}
                        onEnroll={() =>
                          void training.enroll({
                            recommendation_id: view.result.recommendation_id,
                            course_id: course.course_id,
                          })
                        }
                      />
                    ))}
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </div>
    </section>
  )
}
