import type {
  DpoHealth,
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

async function requestDpo<T>(
  path: string,
  options: { method: 'GET' } | { method: 'POST'; body: unknown },
): Promise<T> {
  const headers = new Headers({ Accept: 'application/json' })

  if (options.method === 'POST') {
    headers.set('Content-Type', 'application/json')
    headers.set('X-DPO-Request', '1')
  }

  const response = await fetch(`${DPO_BASE_URL}${path}`, {
    method: options.method,
    credentials: 'same-origin',
    headers,
    body: options.method === 'POST' ? JSON.stringify(options.body) : undefined,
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

  return (await response.json()) as T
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