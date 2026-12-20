import type { Enrollment, Reassessment } from '../../api/dpo.types'

export function getDemoReassessment(record: Enrollment): Reassessment {
  if (record.status !== 'completed' || record.completed_at === null) {
    throw new Error('Переоценка доступна после завершения курса.')
  }

  const ready = record.course_id === 18

  return {
    enrollment_id: record.id,
    course_id: record.course_id,
    completed_at: record.completed_at,
    skills: [
      {
        skill: 'SQL',
        status: ready ? 'ready' : 'awaiting_retest',
        before_level: 40,
        after_level: ready ? 65 : null,
        delta: ready ? 25 : null,
        reassessed_at: ready
          ? new Date(Date.parse(record.completed_at) + 60_000).toISOString()
          : null,
      },
    ],
  }
}