import { requestDpo } from './dpo'
import type { Enrollment, EnrollmentStatus } from './dpo.types'

export type HrEnrollment = Enrollment & {
  user_id: string
  course_title: string
}

export type HrReport = {
  items: HrEnrollment[]
  total: number
}

export type HrReportQuery = {
  user_id?: string
  course_id?: number
  status?: EnrollmentStatus
  limit: number
  offset: number
}

export function getHrReport(query: HrReportQuery): Promise<HrReport> {
  const params = new URLSearchParams({
    limit: String(query.limit),
    offset: String(query.offset),
  })

  if (query.user_id) params.set('user_id', query.user_id)
  if (query.course_id !== undefined) {
    params.set('course_id', String(query.course_id))
  }
  if (query.status) params.set('status', query.status)

  return requestDpo<HrReport>(`/hr/enrollments?${params.toString()}`, {
    method: 'GET',
  })
}