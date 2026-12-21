import { useEffect, useState, type FormEvent } from 'react'
import { DpoApiError } from '../../api/dpo'
import { getHrReport, type HrReport, type HrReportQuery } from '../../api/dpoHr'
import type { EnrollmentStatus } from '../../api/dpo.types'
import { getDemoHrReport } from './demoHrReport'
import '../dpo/dpo-recommendations.css'
import './hr-report.css'

const PAGE_SIZE = 10
const initialQuery: HrReportQuery = { limit: PAGE_SIZE, offset: 0 }

type FilterDraft = {
  userId: string
  courseId: string
  status: EnrollmentStatus | ''
}

const emptyFilters: FilterDraft = { userId: '', courseId: '', status: '' }

type ReportView =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; report: HrReport }

const statusLabels: Record<EnrollmentStatus, string> = {
  enrolled: 'Записан',
  in_progress: 'В процессе',
  completed: 'Завершён',
}

const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  dateStyle: 'short',
  timeStyle: 'short',
})

function formatDate(value: string | null): string {
  if (value === null) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : dateFormatter.format(date)
}

function getErrorMessage(error: unknown): string {
  if (error instanceof DpoApiError) {
    if (error.status === 401) return 'Войдите в систему, чтобы открыть отчёт.'
    if (error.status === 403) return 'Отчёт доступен только HR.'
    return error.message
  }

  return 'Не удалось загрузить отчёт. Попробуйте ещё раз.'
}

type Props = {
  demo?: boolean
  standalone?: boolean
}

export function HrReportPage({ demo = false, standalone = false }: Props) {
  const [filters, setFilters] = useState<FilterDraft>(emptyFilters)
  const [query, setQuery] = useState<HrReportQuery>(initialQuery)
  const [view, setView] = useState<ReportView>({ status: 'loading' })
  const [validationError, setValidationError] = useState('')
  const loading = view.status === 'loading'

  useEffect(() => {
    let active = true
    const load = demo ? getDemoHrReport : getHrReport

    void load(query)
      .then((report) => {
        if (active) setView({ status: 'ready', report })
      })
      .catch((error) => {
        if (active) setView({ status: 'error', message: getErrorMessage(error) })
      })

    return () => { active = false }
  }, [demo, query])

  function loadReport(nextQuery: HrReportQuery) {
    setView({ status: 'loading' })
    setQuery(nextQuery)
  }

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setValidationError('')

    const courseId = filters.courseId === '' ? undefined : Number(filters.courseId)

    if (courseId !== undefined && (!Number.isSafeInteger(courseId) || courseId <= 0)) {
      setValidationError('Номер курса должен быть целым положительным числом.')
      return
    }

    loadReport({
      ...initialQuery,
      user_id: filters.userId.trim() || undefined,
      course_id: courseId,
      status: filters.status || undefined,
    })
  }

  function resetFilters() {
    setFilters(emptyFilters)
    setValidationError('')
    loadReport({ ...initialQuery })
  }

  return (
    <section
      className={standalone ? 'dpo-page dpo-page--standalone' : 'dpo-page'}
      aria-labelledby="hr-title"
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
        <div className="dpo-card hr-stack">
          <div>
            <h1 id="hr-title">Отчёт по обучению</h1>
            <p className="dpo-muted">Записи сотрудников на курсы и их текущие статусы.</p>
            {demo && <p className="dpo-demo">Деморежим · пример отчёта</p>}
          </div>

          <form className="hr-filters" onSubmit={applyFilters}>
            <label>
              ID сотрудника
              <input
                value={filters.userId}
                maxLength={64}
                placeholder="UUID сотрудника"
                onChange={(event) =>
                  setFilters({ ...filters, userId: event.target.value })}
                disabled={loading}
              />
            </label>

            <label>
              Номер курса
              <input
                type="number"
                min="1"
                step="1"
                value={filters.courseId}
                onChange={(event) =>
                  setFilters({ ...filters, courseId: event.target.value })}
                disabled={loading}
              />
            </label>

            <label>
              Статус
              <select
                value={filters.status}
                onChange={(event) =>
                  setFilters({ ...filters, status: event.target.value as FilterDraft['status'] })}
                disabled={loading}
              >
                <option value="">Все статусы</option>
                <option value="enrolled">Записан</option>
                <option value="in_progress">В процессе</option>
                <option value="completed">Завершён</option>
              </select>
            </label>

            <div className="hr-actions">
              <button className="dpo-button" type="submit" disabled={loading}>
                Применить
              </button>
              <button className="hr-secondary" type="button" onClick={resetFilters} disabled={loading}>
                Сбросить
              </button>
            </div>
          </form>

          {validationError && (
            <p className="dpo-notice dpo-notice--error" role="alert">{validationError}</p>
          )}
        </div>

        {view.status === 'loading' && (
          <p className="dpo-muted" role="status">Загружаем отчёт…</p>
        )}

        {view.status === 'error' && (
          <div className="dpo-card hr-stack">
            <p className="dpo-notice dpo-notice--error" role="alert">{view.message}</p>
            <div>
              <button className="hr-secondary" type="button" onClick={() => loadReport({ ...query })}>
                Повторить запрос
              </button>
            </div>
          </div>
        )}

        {view.status === 'ready' && (
          <section className="dpo-card hr-stack" aria-labelledby="hr-results-title">
            <h2 id="hr-results-title">Записи на обучение</h2>
            <p className="dpo-muted" role="status">
              Найдено записей: {view.report.total}
            </p>

            {view.report.items.length === 0 ? (
              <p className="dpo-notice">По этим фильтрам записей нет.</p>
            ) : (
              <div className="hr-table-wrap" role="region" aria-label="Таблица записей" tabIndex={0}>
                <table className="hr-table">
                  <thead>
                    <tr>
                      <th scope="col">№ записи</th>
                      <th scope="col">Сотрудник</th>
                      <th scope="col">Курс</th>
                      <th scope="col">Статус</th>
                      <th scope="col">Дата записи</th>
                      <th scope="col">Начало</th>
                      <th scope="col">Завершение</th>
                    </tr>
                  </thead>
                  <tbody>
                    {view.report.items.map((row) => (
                      <tr key={row.id}>
                        <td>{row.id}</td>
                        <td><span className="hr-user-id">{row.user_id}</span></td>
                        <td>
                          {row.course_title}
                          <div className="dpo-muted">Курс № {row.course_id}</div>
                        </td>
                        <td><span className="dpo-badge">{statusLabels[row.status]}</span></td>
                        <td>{formatDate(row.created_at)}</td>
                        <td>{formatDate(row.started_at)}</td>
                        <td>{formatDate(row.completed_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {(query.offset > 0 || view.report.total > query.limit) && (
              <nav className="hr-actions" aria-label="Страницы отчёта">
                <button
                  className="hr-secondary"
                  type="button"
                  disabled={query.offset === 0}
                  onClick={() => loadReport({
                    ...query,
                    offset: Math.max(0, query.offset - query.limit),
                  })}
                >
                  Назад
                </button>

                <span className="dpo-muted">
                  Страница {Math.floor(query.offset / query.limit) + 1}
                </span>

                <button
                  className="hr-secondary"
                  type="button"
                  disabled={query.offset + query.limit >= view.report.total}
                  onClick={() => loadReport({
                    ...query,
                    offset: query.offset + query.limit,
                  })}
                >
                  Дальше
                </button>
              </nav>
            )}
          </section>
        )}
      </div>
    </section>
  )
}