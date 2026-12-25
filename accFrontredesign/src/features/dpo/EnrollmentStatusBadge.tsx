import type { EnrollmentStatus } from '../../api/dpo.types'

const statusLabels: Record<EnrollmentStatus, string> = {
  enrolled: 'Записан',
  in_progress: 'В процессе',
  completed: 'Завершён',
}

export function EnrollmentStatusBadge({ status }: { status: EnrollmentStatus }) {
  return <span className={`enrollment-status enrollment-status--${status}`}>{statusLabels[status]}</span>
}
