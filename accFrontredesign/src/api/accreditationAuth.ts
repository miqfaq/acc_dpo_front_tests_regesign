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
  photo?: string | null
}

export type ProfileDetails = Pick<SessionProfile,
  'firstName' | 'lastName' | 'midName' | 'department' | 'position' | 'area' | 'target_role'>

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

export async function saveProfilePhoto(photo: string): Promise<SessionProfile> {
  const profile = await readSession()
  if (!profile) throw new Error('Войдите снова, чтобы сохранить фото.')

  // The API updates the complete profile, so read current values before saving.
  const { uid, role, firstName, lastName, midName, department, position, area, target_role } = profile
  const fields = { firstName, lastName, midName, department, position, area, target_role }
  if (Object.values(fields).some((value) => typeof value !== 'string')) {
    throw new Error('Сервис вернул неполный профиль. Фото пока нельзя сохранить.')
  }

  const response = await request('/profile/updateUser', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ uid, role, ...fields, photo }),
  })
  if (response.status === 204) throw new Error('Сервис не нашёл профиль для сохранения.')

  const saved = await getProfile()
  if (saved.uid !== uid || saved.photo !== photo) {
    throw new Error('Сервис не подтвердил сохранение фото. Обновите страницу и проверьте профиль.')
  }
  return saved
}

export async function saveProfileDetails(
  current: SessionProfile,
  changes: ProfileDetails,
): Promise<SessionProfile> {
  const profile = await readSession()
  if (!profile || profile.uid !== current.uid || profile.role !== current.role) {
    throw new Error('Сессия или роль изменилась. Обновите страницу и войдите снова.')
  }
  const fields = {
    firstName: changes.firstName ?? profile.firstName ?? '',
    lastName: changes.lastName ?? profile.lastName ?? '',
    midName: changes.midName ?? profile.midName ?? '',
    department: changes.department ?? profile.department ?? '',
    position: changes.position ?? profile.position ?? '',
    area: (profile.role === 'user' ? changes.area ?? profile.area : profile.area) ?? '',
    target_role: (profile.role === 'user' ? changes.target_role ?? profile.target_role : profile.target_role) ?? '',
  }

  const response = await request('/profile/updateUser', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ uid: profile.uid, role: profile.role, ...fields, photo: profile.photo ?? '' }),
  })
  if (response.status === 204) throw new Error('Сервис не нашёл профиль для сохранения.')

  const saved = await getProfile()
  if (saved.uid !== profile.uid || Object.entries(fields).some(([key, value]) => (
    (saved[key as keyof ProfileDetails] ?? '') !== value
  ))) {
    throw new Error('Сервис не подтвердил сохранение данных. Обновите страницу и проверьте профиль.')
  }
  return saved
}

export async function register(login: string, password: string): Promise<void> {
  await request('/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ login, password }),
  })
}

export async function signOut(): Promise<void> {
  await request('/auth/logout', { method: 'POST' })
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
      throw new Error('Вход прошёл, но браузер не передал сессию. Обновите страницу и попробуйте снова.')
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
