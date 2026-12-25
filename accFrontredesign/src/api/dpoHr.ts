import { requestDpo, requestDpoResponse } from './dpo'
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

function reportFilters(query: HrReportQuery): URLSearchParams {
  const params = new URLSearchParams()
  if (query.user_id) params.set('user_id', query.user_id)
  if (query.course_id !== undefined) {
    params.set('course_id', String(query.course_id))
  }
  if (query.status) params.set('status', query.status)
  return params
}

export function getHrReport(query: HrReportQuery): Promise<HrReport> {
  const params = reportFilters(query)
  params.set('limit', String(query.limit))
  params.set('offset', String(query.offset))
  return requestDpo<HrReport>(`/hr/enrollments?${params.toString()}`, {
    method: 'GET',
  })
}

export async function exportHrReport(query: HrReportQuery): Promise<Blob> {
  const response = await requestDpoResponse(`/hr/enrollments/export?${reportFilters(query)}`, { method: 'GET' })
  return response.blob()
}
