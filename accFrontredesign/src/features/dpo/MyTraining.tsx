import type {
  Enrollment,
  EnrollmentNextStatus,
  EnrollmentStatus,
} from '../../api/dpo.types'
import { CourseReassessment } from './CourseReassessment'

const statusLabels: Record<EnrollmentStatus, string> = {
  enrolled: 'Записан',
  in_progress: 'В процессе',
  completed: 'Завершён',
}

type MyTrainingProps = {
  records: Enrollment[]
  courseTitles: Record<number, string>
  loaded: boolean
  busy: boolean
  demo: boolean
  onRefresh: () => void
  onChangeStatus: (
    record: Enrollment,
    nextStatus: EnrollmentNextStatus,
  ) => void
}

export function MyTraining({
  records,
  courseTitles,
  loaded,
  busy,
  demo,
  onRefresh,
  onChangeStatus,
}: MyTrainingProps) {
  return (
    <section className="dpo-results" aria-labelledby="dpo-training-title">
      <div className="dpo-card dpo-intro">
        <div>
          <h1 id="dpo-training-title">Моё обучение</h1>
          <p className="dpo-muted">Курсы, на которые вы записались.</p>
        </div>

        <button
          className="dpo-button"
          type="button"
          disabled={busy}
          onClick={onRefresh}
        >
          Обновить список
        </button>
      </div>

      {busy && <p className="dpo-muted" role="status">Подождите…</p>}

      {!busy && !loaded && (
        <p className="dpo-notice">Список не загружен. Нажмите «Обновить список».</p>
      )}

      {loaded && records.length === 0 && (
        <p className="dpo-notice">Вы пока не записаны ни на один курс.</p>
      )}

      <div className="dpo-course-list">
        {records.map((record) => (
          <article className="dpo-card dpo-training-record" key={record.id}>
            <div>
              <h3>{courseTitles[record.course_id] ?? `Курс № ${record.course_id}`}</h3>
              <p className="dpo-muted">{statusLabels[record.status]}</p>
            </div>

            {record.status === 'enrolled' && (
              <button
                className="dpo-button"
                type="button"
                disabled={busy}
                onClick={() => onChangeStatus(record, 'in_progress')}
              >
                Начать
              </button>
            )}

            {record.status === 'in_progress' && (
              <button
                className="dpo-button"
                type="button"
                disabled={busy}
                onClick={() => onChangeStatus(record, 'completed')}
              >
                Завершить
              </button>
            )}

            {record.status === 'completed' && (
              <CourseReassessment
                record={record}
                demo={demo}
                disabled={busy}
              />
            )}
          </article>
        ))}
      </div>
    </section>
  )
}
