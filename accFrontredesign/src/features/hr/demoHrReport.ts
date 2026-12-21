import type {
  HrEnrollment,
  HrReport,
  HrReportQuery,
} from '../../api/dpoHr'
import type { EnrollmentStatus } from '../../api/dpo.types'

const courses = [
  { id: 18, title: 'Интерактивный тренажёр по SQL' },
  { id: 20, title: 'Оконные функции SQL' },
  { id: 15, title: '«Поколение Python»: курс для начинающих' },
  { id: 23, title: 'Docker для начинающих + практический опыт' },
]

const employees = [
  '00000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000002',
  '00000000-0000-4000-8000-000000000003',
]

const statuses: EnrollmentStatus[] = ['enrolled', 'in_progress', 'completed']

function dateAt(day: number, hour: number): string {
  return new Date(Date.UTC(2026, 11, day, hour)).toISOString()
}

const demoRows: HrEnrollment[] = Array.from({ length: 12 }, (_, index) => {
  const course = courses[index % courses.length]
  const status = statuses[index % statuses.length]
  const day = index + 1

  return {
    id: day,
    recommendation_id: 100 + day,
    user_id: employees[(Math.floor(index / courses.length) + index) % employees.length],
    course_id: course.id,
    course_title: course.title,
    status,
    created_at: dateAt(day, 9),
    started_at: status === 'enrolled' ? null : dateAt(day, 10),
    completed_at: status === 'completed' ? dateAt(day, 12) : null,
  }
}).reverse()

export async function getDemoHrReport(query: HrReportQuery): Promise<HrReport> {
  const matches = demoRows.filter((row) =>
    (query.user_id === undefined || row.user_id === query.user_id) &&
    (query.course_id === undefined || row.course_id === query.course_id) &&
    (query.status === undefined || row.status === query.status),
  )

  return {
    items: matches.slice(query.offset, query.offset + query.limit),
    total: matches.length,
  }
}