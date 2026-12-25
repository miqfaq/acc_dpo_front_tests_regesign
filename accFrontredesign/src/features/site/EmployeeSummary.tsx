import { useEffect, useState } from 'react'
import { getCompetencies, listAccreditations, type Accreditation } from '../../api/accreditationTests'
import { getEnrollmentReassessment, listEnrollments } from '../../api/dpo'
import type { Enrollment, Reassessment } from '../../api/dpo.types'
import { EnrollmentStatusBadge } from '../dpo/EnrollmentStatusBadge'

type Result<T> = { data: T } | { error: true } | null

const reassessmentNames = {
  ready: 'Переоценён',
  awaiting_retest: 'Ожидает повторного теста',
  no_baseline: 'Нет исходного балла',
  no_current_skill: 'Навык отсутствует в текущем профиле',
}

const dateFormat = new Intl.DateTimeFormat('ru', { dateStyle: 'medium' })

function showDate(value: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : dateFormat.format(date)
}

function CourseProgress({ enrollment, names }: {
  enrollment: Enrollment
  names: Record<string, string>
}) {
  const [result, setResult] = useState<Result<Reassessment>>(null)
  const [busy, setBusy] = useState(false)

  async function loadReassessment() {
    setBusy(true)
    try {
      setResult({ data: await getEnrollmentReassessment(enrollment.id) })
    } catch {
      setResult({ error: true })
    } finally {
      setBusy(false)
    }
  }

  return (
    <li className="employee-summary__entry">
      <strong>Курс №{enrollment.course_id}</strong>
      <EnrollmentStatusBadge status={enrollment.status} />
      <dl>
        <div><dt>Запись</dt><dd>{showDate(enrollment.created_at)}</dd></div>
        <div><dt>Начало</dt><dd>{showDate(enrollment.started_at)}</dd></div>
        <div><dt>Завершение</dt><dd>{showDate(enrollment.completed_at)}</dd></div>
      </dl>
      {enrollment.status === 'completed' && (
        <div className="employee-summary__retest">
          <button type="button" className="site-button site-photo__choose"
            disabled={busy} onClick={() => void loadReassessment()}>
            {busy ? 'Загрузка…' : result ? 'Обновить переоценку' : 'Показать переоценку'}
          </button>
          {result && 'error' in result && <p className="site-error" role="alert">Не удалось получить переоценку.</p>}
          {result && 'data' in result && (
            result.data.skills.length ? <ul>
              {result.data.skills.map((skill) => (
                <li key={skill.skill}>
                  <strong>{names[skill.skill] ?? skill.skill}</strong>
                  {' · '}{reassessmentNames[skill.status]}
                  {skill.status === 'ready' && skill.delta !== null && (
                    <span> · {skill.before_level} → {skill.after_level} ({skill.delta > 0 ? '+' : ''}{skill.delta}) · {showDate(skill.reassessed_at)}</span>
                  )}
                </li>
              ))}
            </ul> : <p className="site-muted">Данных по навыкам для переоценки пока нет.</p>
          )}
        </div>
      )}
    </li>
  )
}

export function EmployeeSummary() {
  const [skills, setSkills] = useState<Result<Accreditation[]>>(null)
  const [enrollments, setEnrollments] = useState<Result<Enrollment[]>>(null)
  const [names, setNames] = useState<Record<string, string>>({})

  useEffect(() => {
    let active = true
    void listAccreditations().then(
      (data) => { if (active) setSkills({ data }) },
      () => { if (active) setSkills({ error: true }) },
    )
    void listEnrollments().then(
      (data) => { if (active) setEnrollments({ data }) },
      () => { if (active) setEnrollments({ error: true }) },
    )
    void getCompetencies().then((data) => {
      if (active) setNames(Object.fromEntries(data.map(({ code, name }) => [code, name])))
    }).catch(() => {
      // Skill codes remain available if the dictionary cannot be loaded.
    })
    return () => { active = false }
  }, [])

  const skillRows = skills && 'data' in skills ? skills.data : []
  const courseRows = enrollments && 'data' in enrollments ? enrollments.data : []
  const reached = skillRows.filter(({ rating, target }) => rating >= target).length
  const nearest = skillRows
    .filter(({ rating, target }) => rating < target)
    .sort((a, b) => (a.target - a.rating) - (b.target - b.rating))[0]
  const completed = courseRows.filter(({ status }) => status === 'completed').length
  const inProgress = courseRows.filter(({ status }) => status === 'in_progress').length
  const total = courseRows.length
  const notStarted = total - completed - inProgress
  const firstStop = total ? notStarted / total * 100 : 0
  const secondStop = total ? (notStarted + inProgress) / total * 100 : 0

  return (
    <section className="employee-summary" aria-labelledby="employee-summary-heading">
      <h2 id="employee-summary-heading">Сводка сотрудника</h2>
      <dl className="employee-summary__metrics">
        <div>
          <dt>Личные цели достигнуты</dt>
          <dd>{skills && 'data' in skills ? `${reached} из ${skillRows.length}` : '—'}</dd>
          {skillRows.length > 0 && (
            <div className="employee-summary__goals" aria-hidden="true">
              {skillRows.map(({ uid }, index) => (
                <span key={uid} className={index < reached ? 'employee-summary__goal--reached' : undefined} />
              ))}
            </div>
          )}
          {skills && 'data' in skills && (
            <p className="employee-summary__goal-note">
              {nearest
                ? <>Ближайшая цель — <strong>{names[nearest.skill] ?? nearest.skill}</strong> · осталось {nearest.target - nearest.rating} б.</>
                : skillRows.length ? 'Все личные цели достигнуты' : 'Личные цели пока не заданы'}
            </p>
          )}
        </div>
        <div><dt>Моё обучение</dt><dd className="employee-summary__chart">
          {enrollments && 'data' in enrollments ? <>
            <div className="employee-summary__chart-total">
              <div className="employee-summary__ring" style={{
                background: total ? `conic-gradient(var(--waiting) 0 ${firstStop}%, var(--active) ${firstStop}% ${secondStop}%, var(--done) ${secondStop}% 100%)` : undefined,
              }}>
                <strong>{total}</strong>
              </div>
              <span>Всего записей</span>
            </div>
            <ul>
              <li><i className="employee-summary__waiting" />Ещё не начаты <strong>{notStarted}</strong></li>
              <li><i className="employee-summary__active" />В процессе <strong>{inProgress}</strong></li>
              <li><i className="employee-summary__done" />Завершены <strong>{completed}</strong></li>
            </ul>
          </> : <span>{enrollments ? 'Данные недоступны' : 'Загружаем записи…'}</span>}
        </dd></div>
      </dl>

      <div className="site-card employee-summary__panel">
        <div className="employee-summary__heading">
          <h3>Уровни навыков</h3>
          <a className="site-link" href="/accreditation">К аккредитации</a>
        </div>
        <p className="site-muted">Шкала от 0 до 100. Засечка на полосе показывает личную цель.</p>
        {!skills && <p role="status">Загружаем навыки…</p>}
        {skills && 'error' in skills && <p className="site-error" role="alert">Не удалось загрузить навыки.</p>}
        {skills && 'data' in skills && !skillRows.length && <p>Добавь навык в разделе аккредитации, чтобы увидеть его здесь.</p>}
        <ul className="employee-summary__list">
          {skillRows.map((skill) => (
            <li className="employee-summary__skill" key={skill.uid}>
              <strong>{names[skill.skill] ?? skill.skill}</strong>
              <span className="site-muted">{skill.direction}</span>
              <div className="employee-summary__bar" aria-hidden="true">
                <span style={{ width: `${skill.rating}%` }} />
                <i style={{ left: `clamp(0px, ${skill.target}%, calc(100% - 3px))` }} />
              </div>
              <span>Рейтинг {skill.rating} · Самооценка {skill.self_rating} · Личная цель {skill.target}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="site-card employee-summary__panel">
        <div className="employee-summary__heading">
          <h3>Обучение и переоценка</h3>
          <a className="site-link" href="/dpo">Перейти в ДПО</a>
        </div>
        {!enrollments && <p role="status">Загружаем записи…</p>}
        {enrollments && 'error' in enrollments && <p className="site-error" role="alert">Не удалось загрузить записи на курсы.</p>}
        {enrollments && 'data' in enrollments && !courseRows.length && <p>Записей на курсы пока нет.</p>}
        <ul className="employee-summary__list">
          {courseRows.map((enrollment) => <CourseProgress key={enrollment.id} enrollment={enrollment} names={names} />)}
        </ul>
      </div>
    </section>
  )
}
