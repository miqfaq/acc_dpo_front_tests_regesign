const API = '/api/accreditation'


export type SessionProfile = {
  uid: string
  role: string
  firstName?: string | null
  lastName?: string | null
  midName?: string | null
  department?: string | null
  position?: string | null
  area?: string | null
  target_role?: string | null
}

export class AuthApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'AuthApiError'
    this.status = status
  }
}

export async function request(path: string, options: RequestInit = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    credentials: 'same-origin',
    cache: 'no-store',
  })

  if (!response.ok) {
    throw new AuthApiError(
      response.status,
      `Сервис входа вернул ошибку (${response.status}).`,
    )
  }

  return response
}

async function getProfile(): Promise<SessionProfile> {
  const response = await request('/profile/getuserinfo')

  if (response.status === 204) {
    throw new Error('Аккаунт найден, но сервис не вернул профиль.')
  }

  const body: unknown = await response.json()
  const payload =
    typeof body === 'object' && body !== null && 'data' in body
      ? body.data
      : body

  if (
    typeof payload !== 'object' ||
    payload === null ||
    !('uid' in payload) ||
    typeof payload.uid !== 'string' ||
    !payload.uid.trim() ||
    !('role' in payload) ||
    typeof payload.role !== 'string' ||
    !payload.role.trim()
  ) {
    throw new Error('Сервис входа не вернул ID пользователя или его роль.')
  }

  return payload as SessionProfile
}

export async function signIn(
  login: string,
  password: string,
): Promise<SessionProfile> {
  try {
    await request('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ login, password }),
    })
  } catch (error) {
    if (error instanceof AuthApiError && error.status === 401) {
      throw new Error('Проверьте логин и пароль.')
    }
    throw error
  }

  try {
    return await getProfile()
  } catch (error) {
    if (error instanceof AuthApiError && error.status === 401) {
      throw new Error('Вход прошёл, но браузер не передал сессию. Откройте сайт через localhost и попробуйте снова.')
    }
    throw error
  }
}

export async function readSession(): Promise<SessionProfile | null> {
  try {
    return await getProfile()
  } catch (error) {
    if (!(error instanceof AuthApiError) || error.status !== 401) throw error
  }

  // Если срок сессии истёк, однажды пробуем обновить её через cookie.
  try {
    await request('/auth/refresh', { method: 'POST' })
    return await getProfile()
  } catch (error) {
    if (
      error instanceof AuthApiError &&
      (error.status === 401 || error.status === 403)
    ) {
      return null
    }
    throw error
  }
}