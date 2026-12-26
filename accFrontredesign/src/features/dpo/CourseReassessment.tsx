import { useState } from 'react'
import { DpoApiError, getEnrollmentReassessment } from '../../api/dpo'
import type {
  Enrollment,
  Reassessment,
  SkillReassessment,
  SkillReassessmentStatus,
} from '../../api/dpo.types'
import { getDemoReassessment } from './demoReassessment'

type ReassessmentView =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; result: Reassessment }

const statusMessages: Record<
  Exclude<SkillReassessmentStatus, 'ready'>,
  string
> = {
  awaiting_retest: 'Ожидаем подтверждения повторного теста после курса.',
  no_baseline: 'В сохранённом подборе нет исходного балла по этому навыку.',
  no_current_skill: 'В текущем профиле нет данных по этому навыку.',
}

function formatDelta(delta: number): string {
  return delta > 0 ? `+${delta}` : String(delta)
}

function SkillResult({ item, demo }: { item: SkillReassessment; demo: boolean }) {
  const query = new URLSearchParams({ retest: item.skill })
  if (demo) query.set('demo', '1')

  return (
    <li className="dpo-reassessment__skill">
      <strong>{item.skill}</strong>

      {item.status === 'ready' ? (
        <p className="dpo-reassessment__numbers">
          <span>Было: <strong>{item.before_level ?? '—'}</strong></span>
          <span>Стало: <strong>{item.after_level ?? '—'}</strong></span>
          <span>
            Разница: <strong>{item.delta === null ? '—' : formatDelta(item.delta)}</strong>
          </span>
        </p>
      ) : (
        <>
          {item.before_level !== null && (
            <p className="dpo-muted">Исходный балл: {item.before_level}</p>
          )}
          <p className="dpo-muted">{statusMessages[item.status]}</p>
          {item.status === 'awaiting_retest' && (
            <a className="dpo-link" href={`/accreditation?${query}`}>
              Пройти повторный тест
            </a>
          )}
        </>
      )}
    </li>
  )
}

type CourseReassessmentProps = {
  record: Enrollment
  demo: boolean
  disabled: boolean
}

export function CourseReassessment({
  record,
  demo,
  disabled,
}: CourseReassessmentProps) {
  const [view, setView] = useState<ReassessmentView>({ status: 'idle' })

  async function loadReassessment() {
    setView({ status: 'loading' })

    try {
      const result = demo
        ? getDemoReassessment(record)
        : await getEnrollmentReassessment(record.id)

      setView({ status: 'success', result })
    } catch (error) {
      const message =
        error instanceof DpoApiError && error.status === 401
          ? 'Войдите в систему, чтобы посмотреть переоценку.'
          : error instanceof DpoApiError
            ? error.message
            : 'Не удалось получить переоценку. Попробуйте ещё раз.'

      setView({ status: 'error', message })
    }
  }

  return (
    <div className="dpo-reassessment">
      <button
        className="dpo-button"
        type="button"
        disabled={disabled || view.status === 'loading'}
        onClick={() => void loadReassessment()}
      >
        {view.status === 'loading'
          ? 'Загружаем…'
          : view.status === 'success'
            ? 'Обновить переоценку'
            : 'Посмотреть переоценку'}
      </button>

      {view.status === 'loading' && (
        <p className="dpo-muted" role="status">Загружаем результаты по навыкам.</p>
      )}

      {view.status === 'error' && (
        <p className="dpo-notice dpo-notice--error" role="alert">
          {view.message}
        </p>
      )}

      {view.status === 'success' && (
        <div className="dpo-reassessment__result">
          <h4>Переоценка навыков</h4>

          {view.result.skills.length === 0 ? (
            <p className="dpo-muted">
              Для этого курса нет навыков для переоценки.
            </p>
          ) : (
            <ul className="dpo-reassessment__skills">
              {view.result.skills.map((item) => (
                <SkillResult key={item.skill} item={item} demo={demo} />
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
