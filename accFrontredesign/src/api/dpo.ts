import type {
  DpoHealth,
  Enrollment,
  EnrollmentNextStatus,
  EnrollmentRequest,
  Reassessment,
  Recommendation,
  RecommendationRequest,
} from './dpo.types'


const DPO_BASE_URL = '/api/dpo'

export class DpoApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'DpoApiError'
    this.status = status
  }
}

export async function requestDpoResponse(
  path: string,
  options: { method: 'GET' } | { method: 'POST' | 'PATCH'; body: unknown },
): Promise<Response> {
  const headers = new Headers()

  if (options.method !== 'GET') {
    headers.set('Content-Type', 'application/json')
    headers.set('X-DPO-Request', '1')
  }

  const response = await fetch(`${DPO_BASE_URL}${path}`, {
    method: options.method,
    credentials: 'same-origin',
    headers,
    body: options.method === 'GET' ? undefined : JSON.stringify(options.body),
  })

  if (!response.ok) {
    const errorBody = (await response.json().catch(() => null)) as {
      detail?: unknown
    } | null

    const message =
      typeof errorBody?.detail === 'string'
        ? errorBody.detail
        : `ДПО вернул ошибку (${response.status})`

    throw new DpoApiError(response.status, message)
  }

  return response
}

export async function requestDpo<T>(
  path: string,
  options: Parameters<typeof requestDpoResponse>[1],
): Promise<T> {
  return (await (await requestDpoResponse(path, options)).json()) as T
}

export function getDpoHealth(): Promise<DpoHealth> {
  return requestDpo<DpoHealth>('/health', { method: 'GET' })
}

export function getRecommendations(
  body: RecommendationRequest = {},
): Promise<Recommendation> {
  return requestDpo<Recommendation>('/recommendations', {
    method: 'POST',
    body,
  })
}

export function createEnrollment(body: EnrollmentRequest): Promise<Enrollment> {
  return requestDpo<Enrollment>('/enrollments', {
    method: 'POST',
    body,
  })
}

export function listEnrollments(): Promise<Enrollment[]> {
  return requestDpo<Enrollment[]>('/enrollments', { method: 'GET' })
}

export function updateEnrollmentStatus(
  enrollmentId: number,
  status: EnrollmentNextStatus,
): Promise<Enrollment> {
  return requestDpo<Enrollment>(`/enrollments/${enrollmentId}/status`, {
    method: 'PATCH',
    body: { status },
  })
}

export function getEnrollmentReassessment(
  enrollmentId: number,
): Promise<Reassessment> {
  return requestDpo<Reassessment>(`/enrollments/${enrollmentId}/reassessment`, {
    method: 'GET',
  })
}
